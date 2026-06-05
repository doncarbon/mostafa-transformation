import { START_DATE, TOTAL_DAYS, DOW_SCHEDULE, WORKOUTS, MEALS_TRAINING, MEALS_REST, SMOKING_TARGETS, SLEEP_TARGETS, START_WEIGHT } from './data';
import type { WorkoutType } from './data';
import type { DayLog, WorkoutLog, AppData } from './store';

export const WATER_TARGET = 3000; // ml/jour
export const MEAL_COUNT = 4;
export const SUPP_COUNT = 4;

// On ancre « aujourd'hui » sur l'heure locale de Casablanca pour que le
// changement de jour soit cohérent quel que soit l'appareil / fuseau.
const TZ = 'Africa/Casablanca';
const tzFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric', month: '2-digit', day: '2-digit',
});

export function todayStr(): string {
  return tzFmt.format(new Date());
}

export function addDays(ds: string, n: number): string {
  const d = new Date(ds + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayNum(ds: string): number {
  const s = new Date(START_DATE + 'T00:00:00');
  const c = new Date(ds + 'T00:00:00');
  return Math.floor((c.getTime() - s.getTime()) / 864e5) + 1;
}

export function weekNum(ds: string): number {
  return Math.min(12, Math.max(1, Math.ceil(dayNum(ds) / 7)));
}

export function workoutType(ds: string): WorkoutType | null {
  const d = dayNum(ds);
  if (d < 1 || d > TOTAL_DAYS) return null;
  const date = new Date(ds + 'T12:00:00');
  return DOW_SCHEDULE[date.getDay()];
}

// Type d'entraînement effectif pour une date — respecte la substitution
// éventuelle stockée sur le DayLog (utile pour rattraper une séance ratée).
export function effectiveType(data: AppData | null | undefined, ds: string): WorkoutType | null {
  const log = data?.logs?.[ds];
  const ov = log?.typeOverride;
  if (ov === 'HAUT1' || ov === 'BAS1' || ov === 'HAUT2' || ov === 'BAS2' || ov === 'REST') {
    return ov;
  }
  return workoutType(ds);
}

// Prochain jour d'entraînement à partir de `ds`.
export function nextTrainingDay(ds: string, data?: AppData | null): { date: string; type: WorkoutType } | null {
  for (let i = 0; i < 14; i++) {
    const d = addDays(ds, i);
    const t = effectiveType(data, d);
    if (t && t !== 'REST') return { date: d, type: t };
  }
  return null;
}

export function isRestDay(ds: string): boolean {
  const t = workoutType(ds);
  return !t || t === 'REST';
}

export function formatDate(ds: string): string {
  const d = new Date(ds + 'T12:00:00');
  const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const months = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'];
  return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
}

export function formatDateShort(ds: string): string {
  const d = new Date(ds + 'T12:00:00');
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function getSmokingTarget(ds: string): number {
  return SMOKING_TARGETS[Math.min(weekNum(ds) - 1, 11)];
}

export function getSleepTarget(ds: string) {
  return SLEEP_TARGETS[Math.min(weekNum(ds) - 1, 11)];
}

export function getMeals(ds: string) {
  return isRestDay(ds) ? MEALS_REST : MEALS_TRAINING;
}

export function getTargetMacros(ds: string) {
  const rest = isRestDay(ds);
  // Jour d'entraînement ~1900 kcal · Jour de repos ~1750 kcal
  return rest
    ? { cal: 1750, p: 170, c: 110, f: 62 }
    : { cal: 1900, p: 175, c: 150, f: 63 };
}

export function initDayLog(ds: string): DayLog {
  const type = workoutType(ds);
  const rest = !type || type === 'REST';
  let wo: WorkoutLog | null = null;
  if (!rest && WORKOUTS[type]) {
    wo = {
      type,
      exercises: WORKOUTS[type].exercises.map(e => ({
        sets: Array.from({ length: e.sets }, () => ({ w: '', r: '', d: false })),
      })),
      cardio: false,
    };
  }
  return {
    weight: null, meals: [false, false, false, false],
    supps: [false, false, false, false], water: 0, workout: wo,
    cigs: 0, alcohol: 0, sleep: null, notes: '',
  };
}

export function getLog(data: AppData, ds: string): DayLog {
  if (!data.logs[ds]) {
    data.logs[ds] = initDayLog(ds);
  }
  return data.logs[ds];
}

export function completionPct(log: DayLog): number {
  let total = 0, done = 0;
  total += MEAL_COUNT; done += log.meals.slice(0, MEAL_COUNT).filter(Boolean).length;
  total += SUPP_COUNT; done += log.supps.filter(Boolean).length;
  total += 1; done += log.water >= WATER_TARGET ? 1 : 0;
  total += 1; done += log.weight ? 1 : 0;
  if (log.workout) {
    total += 1;
    done += log.workout.exercises.every(e => e.sets.every(s => s.d)) ? 1 : 0;
    total += 1; done += log.workout.cardio ? 1 : 0;
  }
  return total ? Math.round(done / total * 100) : 0;
}

export function getCurrentWeight(data: AppData): number {
  const weights = Object.entries(data.logs)
    .filter(([, v]) => v.weight)
    .sort((a, b) => a[0].localeCompare(b[0]));
  return weights.length ? weights[weights.length - 1][1].weight! : START_WEIGHT;
}

export function getWeightHistory(data: AppData): { date: string; weight: number }[] {
  return Object.entries(data.logs)
    .filter(([, v]) => v.weight)
    .map(([k, v]) => ({ date: k, weight: v.weight! }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function lastWorkoutWeights(data: AppData, type: string, beforeDate: string) {
  const keys = Object.keys(data.logs)
    .filter(k => k < beforeDate && (data.logs[k]?.workout?.type === type || workoutType(k) === type))
    .sort().reverse();
  for (const k of keys) {
    const wo = data.logs[k]?.workout;
    if (wo?.exercises?.some(e => e.sets.some(s => s.w))) return wo.exercises;
  }
  return null;
}
