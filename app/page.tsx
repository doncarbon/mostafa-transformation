'use client';

import { useEffect, useRef, useState } from 'react';
import { loadDataAsync, saveData } from './lib/store';
import type { AppData, Measurement } from './lib/store';
import {
  START_DATE, TOTAL_DAYS, START_WEIGHT, TARGET_WEIGHT,
  WORKOUTS, SUPPS, GROCERY,
} from './lib/data';
import {
  todayStr, addDays, dayNum, weekNum, workoutType, isRestDay,
  formatDate, formatDateShort, getSleepTarget,
  getMeals, getTargetMacros, getLog, completionPct,
  getCurrentWeight, getWeightHistory, lastWorkoutWeights,
  nextTrainingDay, effectiveType, WATER_TARGET,
} from './lib/helpers';
import type { WorkoutType } from './lib/data';

type Tab = 'today' | 'train' | 'eat' | 'progress' | 'guide';

export default function App() {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [timerSecs, setTimerSecs] = useState<number | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    loadDataAsync().then((d) => {
      // Migration : nettoie les structures de séance vides sur les jours
      // devenus repos. On ne touche jamais à un log réellement rempli.
      let changed = false;
      for (const [date, log] of Object.entries(d.logs)) {
        const type = workoutType(date);
        if ((!type || type === 'REST') && log.workout) {
          const hasRealData =
            log.workout.cardio ||
            log.workout.exercises.some((e) => e.sets.some((s) => s.w || s.r || s.d));
          if (!hasRealData) {
            log.workout = null;
            changed = true;
          }
        }
      }
      if (changed) saveData(d);
      setData(d);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (timerSecs === null) return;
    if (timerSecs <= 0) {
      try { navigator.vibrate?.(300); } catch {}
      setTimerSecs(null);
      return;
    }
    const id = setTimeout(() => setTimerSecs((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [timerSecs]);

  function mutate(fn: (d: AppData) => void) {
    if (!data) return;
    fn(data);
    saveData(data);
    setTick((t) => t + 1);
  }

  if (!ready || !data) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#0a0f0d]">
        <div className="text-center">
          <div className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">EL MOSTAFA</div>
          <div className="text-xs text-zinc-500 mt-2 tracking-widest">TRANSFORMATION</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-[#0a0f0d] text-white">
      <Header
        date={selectedDate}
        data={data}
        onPrev={() => setSelectedDate(addDays(selectedDate, -1))}
        onNext={() => setSelectedDate(addDays(selectedDate, 1))}
        onToday={() => setSelectedDate(todayStr())}
      />
      <main className="flex-1 overflow-y-auto scroll-area">
        <div className="max-w-xl mx-auto px-4 pb-24 pt-4">
          {dayNum(selectedDate) < 1 && (tab === 'today' || tab === 'train' || tab === 'eat') ? (
            <PreStartView date={selectedDate} />
          ) : (
            <>
              {tab === 'today' && <DashboardView data={data} date={selectedDate} mutate={mutate} />}
              {tab === 'train' && <TrainView data={data} date={selectedDate} mutate={mutate} onTimer={setTimerSecs} />}
              {tab === 'eat' && <EatView data={data} date={selectedDate} mutate={mutate} />}
            </>
          )}
          {tab === 'progress' && <ProgressView data={data} mutate={mutate} />}
          {tab === 'guide' && <GuideView date={selectedDate} />}
        </div>
      </main>
      <TabBar tab={tab} setTab={setTab} />
      {timerSecs !== null && <TimerOverlay secs={timerSecs} onClose={() => setTimerSecs(null)} onAdd={(n) => setTimerSecs((s) => (s ?? 0) + n)} />}
    </div>
  );
}

// ============================================================
// En-tête
// ============================================================
function Header({ date, data, onPrev, onNext, onToday }: { date: string; data: AppData | null; onPrev: () => void; onNext: () => void; onToday: () => void }) {
  const dn = dayNum(date);
  const preStart = dn < 1;
  const wk = weekNum(date);
  const pct = preStart ? 0 : Math.max(0, Math.min(100, Math.round((dn / TOTAL_DAYS) * 100)));
  const wt = effectiveType(data, date);
  const isToday = date === todayStr();
  return (
    <header className="glass border-b border-white/5 pt-safe">
      <div className="max-w-xl mx-auto px-4 pt-3 pb-2">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">El Mostafa</div>
            <div className="text-lg font-bold">
              {preStart ? 'Début 8 juin' : `Semaine ${wk} / 12 · Jour ${dn}`}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Phase</div>
            <div className="text-sm font-semibold text-emerald-400">SÈCHE</div>
          </div>
        </div>
        <div className="h-1 bg-white/5 rounded-full overflow-hidden mb-3">
          <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onPrev} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center active:scale-95 transition">
            <Icon name="chev-l" />
          </button>
          <button onClick={onToday} className="flex-1 h-8 rounded-full bg-white/5 hover:bg-white/10 text-sm font-medium active:scale-95 transition">
            {isToday ? "Aujourd'hui" : formatDate(date)}{wt && wt !== 'REST' && <span className="ml-2 text-[10px] text-emerald-400 uppercase tracking-wider">· {WORKOUTS[wt].title}</span>}
          </button>
          <button onClick={onNext} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center active:scale-95 transition">
            <Icon name="chev-r" />
          </button>
        </div>
      </div>
    </header>
  );
}

// ============================================================
// Barre d'onglets
// ============================================================
function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'today', label: 'Accueil', icon: 'home' },
    { id: 'train', label: 'Séance', icon: 'dumbbell' },
    { id: 'eat', label: 'Repas', icon: 'fork' },
    { id: 'progress', label: 'Suivi', icon: 'chart' },
    { id: 'guide', label: 'Guide', icon: 'book' },
  ];
  return (
    <nav className="glass border-t border-white/5">
      <div className="max-w-xl mx-auto px-2 pb-safe">
        <div className="flex items-center justify-around py-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl transition active:scale-95 ${tab === t.id ? 'text-emerald-400' : 'text-zinc-500'}`}
            >
              <Icon name={t.icon} />
              <span className="text-[10px] font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

// ============================================================
// Compte à rebours avant le début
// ============================================================
function PreStartView({ date }: { date: string }) {
  const daysUntil = Math.max(0, -dayNum(date) + 1);
  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-emerald-500/20 via-[#1a2228] to-[#11161a] rounded-3xl p-8 border border-emerald-500/20 text-center glow-accent">
        <div className="text-[10px] tracking-[0.25em] text-emerald-400 uppercase">{daysUntil === 0 ? "Aujourd'hui" : daysUntil === 1 ? 'Commence demain' : `Dans ${daysUntil} jours`}</div>
        <div className="text-5xl font-bold mt-3">{daysUntil}</div>
        <div className="text-sm text-zinc-400 mt-1">jour{daysUntil === 1 ? '' : 's'} avant le Jour 1</div>
        <div className="text-xs text-zinc-500 mt-4">Le programme commence le {formatDate(START_DATE)} 2026</div>
      </div>

      <div className="bg-[#11161a] rounded-2xl p-5 border border-white/5">
        <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-3">La veille au soir</div>
        <ul className="space-y-2.5 text-sm text-zinc-300">
          <li className="flex gap-3"><span className="text-emerald-400 shrink-0">01</span> Prenez vos photos « avant » (face, profil, dos) avec une bonne lumière. Même pose à répéter chaque semaine.</li>
          <li className="flex gap-3"><span className="text-emerald-400 shrink-0">02</span> Pesez-vous demain à 14h, à jeun avant le 1er repas. Notez le poids dans l&apos;app.</li>
          <li className="flex gap-3"><span className="text-emerald-400 shrink-0">03</span> Mesurez tour de taille, poitrine, bras et cuisse au mètre ruban. Notez dans Suivi → Ajouter.</li>
          <li className="flex gap-3"><span className="text-emerald-400 shrink-0">04</span> Préparez les courses. Liste complète dans Repas → Liste de courses.</li>
          <li className="flex gap-3"><span className="text-emerald-400 shrink-0">05</span> Préparez votre sac de sport pour la séance de 8h30.</li>
          <li className="flex gap-3"><span className="text-emerald-400 shrink-0">06</span> Couchez-vous à minuit comme d&apos;habitude — 8h de sommeil, c&apos;est parfait.</li>
        </ul>
      </div>

      <div className="bg-[#11161a] rounded-2xl p-5 border border-white/5">
        <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-3">Aperçu Jour 1 · Lundi</div>
        <div className="text-emerald-400 text-sm font-semibold">{WORKOUTS.HAUT1.title} · {WORKOUTS.HAUT1.sub}</div>
        <div className="text-xs text-zinc-400 mt-1">8 exercices · ~50 min · commence par un échauffement des épaules</div>
        <div className="text-xs text-zinc-500 mt-3">Lundi, ouvrez l&apos;onglet Séance pour noter vos séries. Touchez l&apos;icône ℹ sur un exercice pour la consigne et une vidéo.</div>
      </div>
    </div>
  );
}

// ============================================================
// Tableau de bord
// ============================================================
function DashboardView({ data, date, mutate }: { data: AppData; date: string; mutate: (fn: (d: AppData) => void) => void }) {
  const log = getLog(data, date);
  const pct = completionPct(log);
  const t = getTargetMacros(date);
  const meals = getMeals(date);
  const mealTotals = log.meals.reduce(
    (acc, done, i) => {
      if (done && meals[i]) { acc.cal += meals[i].cal; acc.p += meals[i].p; acc.c += meals[i].c; acc.f += meals[i].f; }
      return acc;
    },
    { cal: 0, p: 0, c: 0, f: 0 }
  );
  const curWeight = getCurrentWeight(data);
  const weightLoss = START_WEIGHT - curWeight;
  const walkTarget = 30;

  return (
    <div className="space-y-4">
      {/* Anneau de progression */}
      <div className="card-animate bg-gradient-to-br from-[#1a2228] to-[#11161a] rounded-3xl p-6 border border-white/5">
        <div className="flex items-center gap-5">
          <Ring pct={pct} size={100} />
          <div className="flex-1">
            <div className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Objectif du jour</div>
            <div className="text-3xl font-bold">{pct}%</div>
            <div className="text-xs text-zinc-400 mt-1">
              {pct === 100 ? 'Journée parfaite' : pct >= 80 ? 'Excellente journée' : pct >= 50 ? 'Continuez' : 'On y va'}
            </div>
          </div>
        </div>
      </div>

      {/* Poids + calories */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase">Poids</div>
          <div className="text-2xl font-bold mt-1">{curWeight.toFixed(1)}<span className="text-sm text-zinc-500 font-normal ml-1">kg</span></div>
          <div className={`text-xs mt-0.5 ${weightLoss > 0 ? 'text-emerald-400' : 'text-zinc-500'}`}>
            {weightLoss > 0 ? '-' : ''}{Math.abs(weightLoss).toFixed(1)}kg · objectif {TARGET_WEIGHT}kg
          </div>
        </div>
        <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase">Calories</div>
          <div className="text-2xl font-bold mt-1">{mealTotals.cal}<span className="text-sm text-zinc-500 font-normal ml-1">/ {t.cal}</span></div>
          <div className="h-1 bg-white/5 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, (mealTotals.cal / t.cal) * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Macros */}
      <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-3">Macros</div>
        <div className="grid grid-cols-3 gap-3">
          <MacroBar label="Protéines" val={mealTotals.p} target={t.p} color="bg-red-500" />
          <MacroBar label="Glucides" val={mealTotals.c} target={t.c} color="bg-blue-500" />
          <MacroBar label="Lipides" val={mealTotals.f} target={t.f} color="bg-yellow-500" />
        </div>
      </div>

      {/* Noter le poids */}
      <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase">Noter le poids</div>
          {log.weight && <span className="text-[10px] text-emerald-400">✓ {log.weight}kg</span>}
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            step="0.1"
            inputMode="decimal"
            placeholder="kg (à jeun, à 14h)"
            defaultValue={log.weight ?? ''}
            onBlur={(e) => {
              const v = parseFloat(e.target.value);
              mutate((d) => { getLog(d, date).weight = isNaN(v) ? null : v; });
            }}
            className="flex-1 bg-black/40 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500/50"
          />
        </div>
      </div>

      {/* Eau */}
      <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase">Eau</div>
          <div className="text-xs text-zinc-400">{(log.water / 1000).toFixed(1)}L / 3L</div>
        </div>
        <div className="flex gap-2">
          {[250, 500, -250].map((n) => (
            <button
              key={n}
              onClick={() => mutate((d) => { const l = getLog(d, date); l.water = Math.max(0, l.water + n); })}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition active:scale-95 ${n > 0 ? 'bg-blue-500/15 text-blue-300 hover:bg-blue-500/25' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
            >
              {n > 0 ? '+' : ''}{n}ml
            </button>
          ))}
        </div>
        <div className="h-1.5 bg-white/5 rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all" style={{ width: `${Math.min(100, (log.water / WATER_TARGET) * 100)}%` }} />
        </div>
      </div>

      {/* Suppléments */}
      <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-3">Suppléments</div>
        <div className="space-y-1.5">
          {SUPPS.map((g, i) => (
            <button
              key={i}
              onClick={() => mutate((d) => { const l = getLog(d, date); l.supps[i] = !l.supps[i]; })}
              className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition active:scale-[0.98] ${log.supps[i] ? 'bg-emerald-500/10' : 'bg-white/[0.02] hover:bg-white/5'}`}
            >
              <Checkbox on={log.supps[i]} />
              <div className="flex-1 text-left">
                <div className="text-sm font-medium">{g.group}</div>
                <div className="text-[10px] text-zinc-500">{g.items.length} élément{g.items.length === 1 ? '' : 's'}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Habitudes */}
      <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-3">Habitudes</div>
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="text-sm">Marche</div>
              <div className="text-xs"><span className={log.cigs >= walkTarget ? 'text-emerald-400' : 'text-zinc-300'}>{log.cigs} min</span><span className="text-zinc-500"> / {walkTarget}+ min</span></div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => mutate((d) => { const l = getLog(d, date); l.cigs = Math.max(0, l.cigs - 10); })} className="w-12 h-9 rounded-lg bg-white/5 hover:bg-white/10 active:scale-95 transition text-sm">−10</button>
              <button onClick={() => mutate((d) => { getLog(d, date).cigs += 10; })} className="flex-1 h-9 rounded-lg bg-emerald-500/15 text-emerald-300 text-sm font-medium hover:bg-emerald-500/25 active:scale-95 transition">+10 min</button>
              <button onClick={() => mutate((d) => { getLog(d, date).cigs += 15; })} className="flex-1 h-9 rounded-lg bg-emerald-500/15 text-emerald-300 text-sm font-medium hover:bg-emerald-500/25 active:scale-95 transition">+15 min</button>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="text-sm">Sommeil</div>
              <div className="text-xs text-zinc-500">Objectif : minuit → 8h</div>
            </div>
            <input
              type="number" min="0" max="14" step="0.5" inputMode="decimal" placeholder="heures"
              defaultValue={log.sleep ?? ''}
              onBlur={(e) => { const v = parseFloat(e.target.value); mutate((d) => { getLog(d, date).sleep = isNaN(v) ? null : v; }); }}
              className="w-full bg-black/40 rounded-xl px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-emerald-500/50"
            />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="card-animate bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-2">Notes</div>
        <textarea
          placeholder="Énergie, humeur, ressenti…"
          defaultValue={log.notes}
          onBlur={(e) => mutate((d) => { getLog(d, date).notes = e.target.value; })}
          rows={3}
          className="w-full bg-black/40 rounded-xl px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-emerald-500/50 resize-none"
        />
      </div>
    </div>
  );
}

// ============================================================
// Séance
// ============================================================
function TrainView({ data, date, mutate, onTimer }: { data: AppData; date: string; mutate: (fn: (d: AppData) => void) => void; onTimer: (s: number) => void }) {
  const type = effectiveType(data, date);
  const log = getLog(data, date);
  const overridden = !!log.typeOverride;
  const [swapOpen, setSwapOpen] = useState(false);

  function applySwap(newType: WorkoutType | null) {
    mutate((d) => {
      const l = getLog(d, date);
      if (newType === null) {
        delete l.typeOverride;
      } else {
        l.typeOverride = newType;
      }
      const fresh = newType ?? workoutType(date);
      if (l.workout && l.workout.type !== fresh) {
        const hasReal =
          l.workout.cardio ||
          l.workout.exercises.some((e) => e.sets.some((s) => s.w || s.r || s.d));
        if (!hasReal) l.workout = null;
      }
    });
    setSwapOpen(false);
  }

  if (!type || type === 'REST') {
    const next = nextTrainingDay(addDays(date, 1), data);
    const dow = new Date(date + 'T12:00:00').getDay();
    const weekendLabel = overridden
      ? 'Repos (modifié manuellement)'
      : dow === 3 ? 'Mercredi — repos actif (marche)'
      : dow === 6 ? 'Samedi — repos actif (marche)'
      : dow === 0 ? 'Dimanche — repos complet'
      : 'Repos programmé';
    return (
      <div className="space-y-3">
        <button
          onClick={() => setSwapOpen(true)}
          className="w-full p-3 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] active:scale-[0.99] transition flex items-center justify-between"
        >
          <div className="flex items-center gap-2 text-sm">
            <Icon name="swap" />
            <span className="text-zinc-300">{overridden ? 'Séance modifiée' : 'Faire une séance aujourd\'hui ?'}</span>
          </div>
          <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Changer</span>
        </button>
        <div className="bg-[#11161a] rounded-3xl p-8 border border-white/5 text-center">
          <div className="text-5xl mb-3">🚶</div>
          <div className="text-xl font-bold">Jour de repos</div>
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mt-1">{weekendLabel}</div>
          <div className="text-sm text-zinc-400 mt-3 max-w-xs mx-auto">La récupération fait grandir le muscle. Marchez 30-45 min, étirez-vous, atteignez vos protéines, dormez 8h.</div>
        </div>
        {next && (
          <div className="bg-gradient-to-br from-emerald-500/15 to-transparent rounded-2xl p-5 border border-emerald-500/20">
            <div className="text-[10px] tracking-[0.2em] text-emerald-400 uppercase">Prochaine séance</div>
            <div className="text-xl font-bold mt-1">{formatDate(next.date)}</div>
            <div className="text-sm text-zinc-300 mt-0.5">
              <span className="text-emerald-400 font-semibold">{WORKOUTS[next.type].title}</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">{WORKOUTS[next.type].sub}</div>
          </div>
        )}
        <div className="bg-[#11161a] rounded-2xl p-4 border border-white/5">
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-2">Aujourd&apos;hui compte aussi</div>
          <ul className="text-xs text-zinc-300 space-y-1.5">
            <li className="flex gap-2"><span className="text-zinc-600">·</span>Atteindre vos 4 repas et 3L d&apos;eau</li>
            <li className="flex gap-2"><span className="text-zinc-600">·</span>Vos 4 prises de suppléments</li>
            <li className="flex gap-2"><span className="text-zinc-600">·</span>30-45 min de marche (essentiel pour le ventre)</li>
            <li className="flex gap-2"><span className="text-zinc-600">·</span>Pesée du jour à noter</li>
            <li className="flex gap-2"><span className="text-zinc-600">·</span>Vinaigre de cidre après les repas</li>
          </ul>
        </div>
        {swapOpen && <SwapWorkoutSheet current={type} onSelect={applySwap} onClose={() => setSwapOpen(false)} />}
      </div>
    );
  }
  const plan = WORKOUTS[type];
  if (!log.workout || log.workout.type !== type || log.workout.exercises.length !== plan.exercises.length) {
    mutate((d) => {
      const l = getLog(d, date);
      l.workout = {
        type,
        exercises: plan.exercises.map((e) => ({ sets: Array.from({ length: e.sets }, () => ({ w: '', r: '', d: false })) })),
        cardio: false,
      };
    });
  }
  const prev = lastWorkoutWeights(data, type, date);
  const wo = log.workout!;
  const allSetsDone = wo.exercises.every((e) => e.sets.every((s) => s.d));

  return (
    <div className="space-y-3">
      <button
        onClick={() => setSwapOpen(true)}
        className="w-full p-3 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] active:scale-[0.99] transition flex items-center justify-between"
      >
        <div className="flex items-center gap-2 text-sm">
          <Icon name="swap" />
          <span className="text-zinc-300">{overridden ? 'Séance modifiée' : 'Autre séance aujourd\'hui ?'}</span>
        </div>
        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Changer</span>
      </button>
      <div className="bg-gradient-to-br from-emerald-500/15 to-transparent rounded-3xl p-5 border border-emerald-500/20">
        <div className="text-[10px] tracking-[0.2em] text-emerald-400 uppercase">{plan.title}{overridden && <span className="ml-2 text-zinc-500 normal-case tracking-normal">(modifiée)</span>}</div>
        <div className="text-2xl font-bold mt-1">{plan.sub}</div>
        <div className="text-xs text-zinc-400 mt-0.5">{plan.exercises.length} exercices · à 8h30, à jeun</div>
      </div>

      {swapOpen && <SwapWorkoutSheet current={type} onSelect={applySwap} onClose={() => setSwapOpen(false)} />}

      {plan.exercises.map((ex, i) => (
        <ExerciseCard
          key={i}
          ex={ex}
          sets={wo.exercises[i]?.sets || []}
          prev={prev?.[i]?.sets}
          onChange={(si, key, v) => mutate((d) => {
            const l = getLog(d, date);
            if (l.workout) {
              const s = l.workout.exercises[i].sets[si];
              if (key === 'd') s.d = v as boolean;
              else s[key as 'w' | 'r'] = v as string;
            }
          })}
          onTimer={() => onTimer(ex.rest)}
        />
      ))}

      <button
        onClick={() => mutate((d) => { const l = getLog(d, date); if (l.workout) l.workout.cardio = !l.workout.cardio; })}
        className={`w-full flex items-center gap-3 p-4 rounded-2xl border transition active:scale-[0.98] ${wo.cardio ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[#11161a] border-white/5 hover:bg-white/5'}`}
      >
        <Checkbox on={wo.cardio} />
        <div className="flex-1 text-left">
          <div className="font-medium">Marche / vélo final</div>
          <div className="text-[10px] text-zinc-500">15 min de marche rapide ou vélo doux après la séance</div>
        </div>
      </button>

      {allSetsDone && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 text-center glow-green">
          <div className="text-2xl">💪</div>
          <div className="font-semibold text-emerald-400 mt-1">Séance terminée</div>
        </div>
      )}
    </div>
  );
}

function ExerciseCard({ ex, sets, prev, onChange, onTimer }: {
  ex: { name: string; sets: number; reps: string; rest: number; cue?: string };
  sets: { w: string; r: string; d: boolean }[];
  prev?: { w: string; r: string; d: boolean }[];
  onChange: (si: number, key: 'w' | 'r' | 'd', v: string | boolean) => void;
  onTimer: () => void;
}) {
  const done = sets.length > 0 && sets.every((s) => s.d);
  const [showInfo, setShowInfo] = useState(false);
  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + ' technique musculation')}`;
  return (
    <div className={`bg-[#11161a] rounded-2xl border overflow-hidden ${done ? 'border-emerald-500/20' : 'border-white/5'}`}>
      <div className="p-4">
        <div className="flex items-start justify-between mb-3 gap-2">
          <div className="flex-1 min-w-0">
            <div className="font-semibold">{ex.name}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5">{ex.sets} série{ex.sets > 1 ? 's' : ''} · {ex.reps} reps · {ex.rest}s repos</div>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button
              onClick={() => setShowInfo((v) => !v)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center active:scale-95 transition ${showInfo ? 'bg-blue-500/20 text-blue-300' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
              aria-label="Voir la consigne"
            >
              <Icon name="info" />
            </button>
            <button onClick={onTimer} className="px-3 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-medium hover:bg-emerald-500/25 active:scale-95 transition flex items-center gap-1">
              <Icon name="timer" /> {ex.rest}s
            </button>
          </div>
        </div>
        {showInfo && (
          <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-3 mb-3 fade-in">
            {ex.cue && <div className="text-xs text-zinc-200 leading-relaxed">{ex.cue}</div>}
            <a
              href={ytUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-red-400 hover:text-red-300"
            >
              <Icon name="play" /> Voir des tutoriels vidéo
            </a>
          </div>
        )}
        <div className="space-y-1.5">
          <div className="grid grid-cols-[28px_1fr_1fr_40px_28px] gap-2 text-[10px] text-zinc-500 uppercase tracking-wider px-1">
            <div>Sér</div><div>kg</div><div>Reps</div><div>Préc</div><div></div>
          </div>
          {sets.map((s, si) => (
            <div key={si} className="grid grid-cols-[28px_1fr_1fr_40px_28px] gap-2 items-center">
              <div className="text-xs text-zinc-500 text-center">{si + 1}</div>
              <input
                type="number" step="0.5" inputMode="decimal"
                defaultValue={s.w}
                onBlur={(e) => onChange(si, 'w', e.target.value)}
                className="bg-black/40 rounded-lg px-2 py-1.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500/50 text-center"
              />
              <input
                type="number" inputMode="numeric"
                defaultValue={s.r}
                onBlur={(e) => onChange(si, 'r', e.target.value)}
                className="bg-black/40 rounded-lg px-2 py-1.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500/50 text-center"
              />
              <div className="text-[10px] text-zinc-600 text-center">
                {prev?.[si]?.w ? `${prev[si].w}×${prev[si].r}` : '—'}
              </div>
              <button
                onClick={() => onChange(si, 'd', !s.d)}
                className="flex items-center justify-center"
              >
                <Checkbox on={s.d} sm />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Nutrition
// ============================================================
function EatView({ data, date, mutate }: { data: AppData; date: string; mutate: (fn: (d: AppData) => void) => void }) {
  const log = getLog(data, date);
  const meals = getMeals(date);
  const [showGrocery, setShowGrocery] = useState(false);
  const t = getTargetMacros(date);
  const totals = log.meals.reduce(
    (acc, done, i) => (done && meals[i]) ? { cal: acc.cal + meals[i].cal, p: acc.p + meals[i].p, c: acc.c + meals[i].c, f: acc.f + meals[i].f } : acc,
    { cal: 0, p: 0, c: 0, f: 0 }
  );
  return (
    <div className="space-y-3">
      <div className="bg-gradient-to-br from-[#1a2228] to-[#11161a] rounded-3xl p-5 border border-white/5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">{isRestDay(date) ? 'Jour de repos' : "Jour d'entraînement"}</div>
            <div className="text-2xl font-bold">{totals.cal}<span className="text-sm text-zinc-500 font-normal"> / {t.cal} kcal</span></div>
            <div className="text-[10px] text-zinc-500 mt-0.5">Fenêtre 14h - 23h · jeûne intermittent</div>
          </div>
          <Ring pct={Math.min(100, (totals.cal / t.cal) * 100)} size={64} />
        </div>
        <div className="grid grid-cols-3 gap-3 mt-4">
          <MacroBar label="Protéines" val={totals.p} target={t.p} color="bg-red-500" />
          <MacroBar label="Glucides" val={totals.c} target={t.c} color="bg-blue-500" />
          <MacroBar label="Lipides" val={totals.f} target={t.f} color="bg-yellow-500" />
        </div>
      </div>

      {meals.map((m, i) => (
        <button
          key={i}
          onClick={() => mutate((d) => { const l = getLog(d, date); l.meals[i] = !l.meals[i]; })}
          className={`w-full text-left rounded-2xl border transition active:scale-[0.99] ${log.meals[i] ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-[#11161a] border-white/5 hover:bg-white/5'}`}
        >
          <div className="p-4">
            <div className="flex items-start gap-3">
              <Checkbox on={log.meals[i]} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">{m.name}</div>
                  <div className="text-[10px] text-zinc-500">{m.time}</div>
                </div>
                <ul className="mt-2 space-y-0.5">
                  {m.foods.map((f, fi) => (
                    <li key={fi} className="text-xs text-zinc-400 flex gap-2"><span className="text-zinc-600">·</span>{f}</li>
                  ))}
                </ul>
                <div className="flex gap-2 mt-3 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-white/5">{m.cal} kcal</span>
                  <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-300">P {m.p}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300">G {m.c}</span>
                  <span className="px-2 py-0.5 rounded bg-yellow-500/10 text-yellow-300">L {m.f}</span>
                </div>
              </div>
            </div>
          </div>
        </button>
      ))}

      <button
        onClick={() => setShowGrocery((v) => !v)}
        className="w-full bg-[#11161a] rounded-2xl border border-white/5 p-4 flex items-center justify-between hover:bg-white/5 active:scale-[0.99] transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400"><Icon name="cart" /></div>
          <div className="text-left">
            <div className="font-semibold">Liste de courses</div>
            <div className="text-[10px] text-zinc-500">Courses hebdomadaires · Casablanca</div>
          </div>
        </div>
        <Icon name={showGrocery ? 'chev-u' : 'chev-d'} />
      </button>
      {showGrocery && (
        <div className="space-y-3">
          {Object.entries(GROCERY).map(([cat, items]) => (
            <div key={cat} className="bg-[#11161a] rounded-2xl p-4 border border-white/5">
              <div className="text-[10px] tracking-[0.15em] text-emerald-400 uppercase mb-2">{cat}</div>
              <div className="space-y-1">
                {items.map((it) => {
                  const key = `${cat}|${it}`;
                  const done = !!data.grocery[key];
                  return (
                    <button
                      key={it}
                      onClick={() => mutate((d) => { d.grocery[key] = !d.grocery[key]; })}
                      className={`w-full flex items-center gap-2.5 p-2 rounded-lg text-left transition ${done ? 'opacity-50' : 'hover:bg-white/5'}`}
                    >
                      <Checkbox on={done} sm />
                      <span className={`text-sm ${done ? 'line-through text-zinc-500' : ''}`}>{it}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Suivi
// ============================================================
function ProgressView({ data, mutate }: { data: AppData; mutate: (fn: (d: AppData) => void) => void }) {
  const history = getWeightHistory(data);
  const curWeight = getCurrentWeight(data);
  const loss = START_WEIGHT - curWeight;
  const toGo = curWeight - TARGET_WEIGHT;
  const [showAddM, setShowAddM] = useState(false);

  let streak = 0;
  const sortedDates = Object.keys(data.logs).sort().reverse();
  for (const d of sortedDates) {
    if (completionPct(data.logs[d]) >= 70) streak++;
    else break;
  }
  const activeDays = Object.values(data.logs).filter((l) => completionPct(l) > 0).length;

  return (
    <div className="space-y-3">
      <div className="bg-gradient-to-br from-[#1a2228] to-[#11161a] rounded-3xl p-5 border border-white/5">
        <div className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Poids actuel</div>
        <div className="text-4xl font-bold mt-1">{curWeight.toFixed(1)}<span className="text-lg text-zinc-500 font-normal ml-2">kg</span></div>
        <div className="flex gap-4 mt-3 text-xs">
          <div><span className="text-zinc-500">Perdu :</span> <span className={loss > 0 ? 'text-emerald-400' : 'text-zinc-400'}>{loss.toFixed(1)}kg</span></div>
          <div><span className="text-zinc-500">Restant :</span> <span className="text-emerald-400">{Math.max(0, toGo).toFixed(1)}kg</span></div>
        </div>
      </div>

      <WeightChart history={history} />

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#11161a] rounded-2xl p-3 border border-white/5 text-center">
          <div className="text-2xl font-bold">{streak}</div>
          <div className="text-[10px] text-zinc-500 tracking-wider uppercase">Série</div>
        </div>
        <div className="bg-[#11161a] rounded-2xl p-3 border border-white/5 text-center">
          <div className="text-2xl font-bold">{activeDays}</div>
          <div className="text-[10px] text-zinc-500 tracking-wider uppercase">Jours actifs</div>
        </div>
        <div className="bg-[#11161a] rounded-2xl p-3 border border-white/5 text-center">
          <div className="text-2xl font-bold">{history.length}</div>
          <div className="text-[10px] text-zinc-500 tracking-wider uppercase">Pesées</div>
        </div>
      </div>

      <div className="bg-[#11161a] rounded-2xl p-4 border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase">Mensurations</div>
          <button onClick={() => setShowAddM((v) => !v)} className="px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-medium hover:bg-emerald-500/25 active:scale-95 transition">
            {showAddM ? 'Fermer' : '+ Ajouter'}
          </button>
        </div>
        {showAddM && <AddMeasurement onAdd={(m) => { mutate((d) => { d.measurements.push(m); d.measurements.sort((a, b) => a.date.localeCompare(b.date)); }); setShowAddM(false); }} />}
        {data.measurements.length === 0 ? (
          <div className="text-center py-4 text-xs text-zinc-500">Aucune mensuration. Ajoutez-en une par semaine.</div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-2 pb-1 text-[9px] text-zinc-600 uppercase tracking-wider">
              <div className="w-14">Date</div>
              <div className="flex-1 grid grid-cols-4 gap-2">
                <div>Taille</div><div>Poitr.</div><div>Bras</div><div>Cuisse</div>
              </div>
            </div>
            <div className="space-y-2">
              {[...data.measurements].reverse().slice(0, 8).map((m, i) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-white/[0.02]">
                  <div className="text-[10px] text-zinc-500 w-14">{formatDateShort(m.date)}</div>
                  <div className="flex-1 grid grid-cols-4 gap-2 text-[11px]">
                    <div>{m.waist || '—'}</div>
                    <div>{m.chest || '—'}</div>
                    <div>{m.arm || '—'}</div>
                    <div>{m.thigh || '—'}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AddMeasurement({ onAdd }: { onAdd: (m: Measurement) => void }) {
  const [m, setM] = useState<Measurement>({ date: todayStr(), waist: '', chest: '', arm: '', thigh: '' });
  const labels: Record<'waist' | 'chest' | 'arm' | 'thigh', string> = {
    waist: 'tour de taille (cm)', chest: 'poitrine (cm)', arm: 'bras (cm)', thigh: 'cuisse (cm)',
  };
  return (
    <div className="bg-black/40 rounded-xl p-3 mb-3 space-y-2">
      <input type="date" value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} className="w-full bg-white/5 rounded-lg px-3 py-2 text-sm outline-none" />
      <div className="grid grid-cols-2 gap-2">
        {(['waist', 'chest', 'arm', 'thigh'] as const).map((k) => (
          <input key={k} inputMode="decimal" placeholder={labels[k]} value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} className="bg-white/5 rounded-lg px-3 py-2 text-sm outline-none" />
        ))}
      </div>
      <button onClick={() => onAdd(m)} className="w-full py-2 rounded-lg bg-emerald-500 text-white text-sm font-semibold active:scale-95 transition">Enregistrer</button>
    </div>
  );
}

function WeightChart({ history }: { history: { date: string; weight: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const W = c.clientWidth, H = 180;
    c.width = W * dpr; c.height = H * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const pts = [{ date: START_DATE, weight: START_WEIGHT }, ...history];
    if (pts.length < 2) {
      ctx.fillStyle = '#5a6e68';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Notez votre poids pour voir la courbe', W / 2, H / 2);
      return;
    }
    const maxW = Math.max(...pts.map((p) => p.weight)) + 1;
    const minW = Math.min(TARGET_WEIGHT, ...pts.map((p) => p.weight)) - 1;
    const pad = 20;

    const yT = H - pad - ((TARGET_WEIGHT - minW) / (maxW - minW)) * (H - pad * 2);
    ctx.strokeStyle = 'rgba(52,211,153,0.4)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad, yT); ctx.lineTo(W - pad, yT); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#34d399'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(`objectif ${TARGET_WEIGHT}kg`, W - pad - 4, yT - 4);

    const pathPts = pts.map((p, i) => ({
      x: pad + (i / (pts.length - 1)) * (W - pad * 2),
      y: H - pad - ((p.weight - minW) / (maxW - minW)) * (H - pad * 2),
    }));
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(16,185,129,0.3)');
    grad.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.beginPath();
    ctx.moveTo(pathPts[0].x, H - pad);
    pathPts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pathPts[pathPts.length - 1].x, H - pad);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2;
    ctx.beginPath();
    pathPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.stroke();

    pathPts.forEach((p) => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981'; ctx.fill();
      ctx.strokeStyle = '#11161a'; ctx.lineWidth = 2; ctx.stroke();
    });
  }, [history]);
  return (
    <div className="bg-[#11161a] rounded-2xl p-4 border border-white/5">
      <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase mb-2">Évolution du poids</div>
      <canvas ref={canvasRef} style={{ width: '100%', height: 180 }} />
    </div>
  );
}

// ============================================================
// Guide
// ============================================================
function GuideView({ date }: { date: string }) {
  const wk = weekNum(date);
  const st = getSleepTarget(date);
  const t = getTargetMacros(date);
  const [open, setOpen] = useState<string | null>('phase');
  const section = (id: string, title: string, subtitle: string, body: React.ReactNode) => (
    <div className="bg-[#11161a] rounded-2xl border border-white/5 overflow-hidden">
      <button onClick={() => setOpen(open === id ? null : id)} className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition">
        <div className="text-left">
          <div className="font-semibold">{title}</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">{subtitle}</div>
        </div>
        <Icon name={open === id ? 'chev-u' : 'chev-d'} />
      </button>
      {open === id && <div className="p-4 pt-0 text-sm text-zinc-300 space-y-2">{body}</div>}
    </div>
  );
  const dayRows: { d: string; w: WorkoutType }[] = [
    { d: 'Lun', w: 'HAUT1' }, { d: 'Mar', w: 'BAS1' }, { d: 'Mer', w: 'REST' },
    { d: 'Jeu', w: 'HAUT2' }, { d: 'Ven', w: 'BAS2' }, { d: 'Sam', w: 'REST' }, { d: 'Dim', w: 'REST' },
  ];
  return (
    <div className="space-y-3">
      {section('phase', 'Objectif : Recomposition', '12 semaines · perdre le ventre, garder le muscle',
        <>
          <p>Passer de 84kg à 78kg (−6kg) en gardant un maximum de muscle. Déficit doux d&apos;environ 400-500 kcal/jour : ~1900 kcal les jours d&apos;entraînement, ~1750 kcal les jours de repos.</p>
          <p className="text-zinc-400">À 60 ans, la priorité est de <span className="text-emerald-400">préserver le muscle</span> : beaucoup de protéines (~175g/jour), musculation contrôlée et marche quotidienne. Pas de régime extrême.</p>
        </>
      )}
      {section('week-layout', 'Programme de la semaine', 'Lun · Mar · Jeu · Ven — 4 séances',
        <>
          <p className="text-zinc-400 mb-3">4 séances par semaine à 8h30, à jeun. Mercredi et week-end : repos actif (marche).</p>
          <div className="space-y-1.5">
            {dayRows.map(({ d, w }) => (
              <div key={d} className={`flex items-center gap-3 p-2.5 rounded-xl ${w === 'REST' ? 'bg-white/[0.02]' : 'bg-emerald-500/5'}`}>
                <div className="text-[10px] tracking-[0.15em] text-zinc-500 uppercase w-10">{d}</div>
                <div className={`flex-1 text-sm font-semibold ${w === 'REST' ? 'text-zinc-500' : 'text-emerald-400'}`}>{w === 'REST' ? 'Repos' : WORKOUTS[w].title}</div>
                <div className="text-[11px] text-zinc-500">{w === 'REST' ? 'Marche' : WORKOUTS[w].sub.split(',')[0]}</div>
              </div>
            ))}
          </div>
        </>
      )}
      {section('jeune', 'Jeûne intermittent', 'Fenêtre 14h - 23h',
        <>
          <p>On garde votre jeûne : premier repas à 14h, dernier repas vers 23h. Excellent pour la perte de graisse.</p>
          <p className="text-zinc-400">Vous vous entraînez à 8h30 <span className="text-emerald-400">à jeun</span> : c&apos;est idéal pour brûler la graisse. Pour protéger le muscle, vous pouvez prendre 8-10g d&apos;EAA/BCAA avant la séance (optionnel). Le premier vrai repas à 14h reste votre repas de récupération.</p>
        </>
      )}
      {section('week', `Cette semaine : Semaine ${wk}`, 'Vos repères actuels',
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Coucher" val={st.bed} />
          <Stat label="Réveil" val={st.wake} />
          <Stat label="Eau / jour" val="3 L" />
          <Stat label="Protéines" val={`${t.p} g`} />
        </div>
      )}
      {section('supps', 'Suppléments', '4 moments · voir les doses',
        <div className="space-y-2">
          {SUPPS.map((g, i) => (
            <div key={i} className="bg-white/[0.03] rounded-xl p-3">
              <div className="text-[10px] text-emerald-400 tracking-wider uppercase">{g.group}</div>
              <ul className="mt-1.5 space-y-0.5">
                {g.items.map((it, ii) => <li key={ii} className="text-xs text-zinc-300 flex gap-2"><span className="text-zinc-600">·</span>{it}</li>)}
              </ul>
            </div>
          ))}
          <p className="text-[11px] text-zinc-500 mt-1">À 60 ans, demandez l&apos;avis de votre médecin avant tout nouveau supplément. La créatine et les oméga-3 sont parmi les plus sûrs et utiles pour la force et les articulations.</p>
        </div>
      )}
      {section('marche', 'Marche quotidienne', 'La clé pour perdre le ventre',
        <>
          <p>Visez <span className="text-emerald-400">30 à 45 min de marche par jour</span>, tous les jours — même les jours de repos. C&apos;est l&apos;outil n°1 pour faire fondre la graisse du ventre sans fatiguer les articulations.</p>
          <p className="text-zinc-400">Astuce : une marche de 10-15 min après chaque repas aide à contrôler la glycémie et la digestion. Notez vos minutes dans l&apos;onglet Accueil.</p>
        </>
      )}
      {section('sommeil', 'Sommeil', 'Minuit → 8h (déjà excellent)',
        <>
          <p>Vous dormez de minuit à 8h, soit 8 heures : c&apos;est parfait, on le maintient.</p>
          <p className="text-zinc-400">Pas d&apos;écran 30 min avant le coucher. Chambre fraîche et sombre. Le magnésium le soir aide à la qualité du sommeil et à la récupération musculaire.</p>
        </>
      )}
      {section('acv', 'Vinaigre de cidre', 'Après les repas',
        <>
          <p>On garde votre habitude : 1 cuillère à soupe de vinaigre de cidre diluée dans un peu d&apos;eau après les repas.</p>
          <p className="text-zinc-400">Cela peut aider la satiété et la glycémie. Rincez la bouche à l&apos;eau ensuite pour protéger l&apos;émail des dents.</p>
        </>
      )}
      {section('conseils', 'Conseils spécial 60 ans', 'Articulations & récupération',
        <ul className="space-y-1.5">
          <li className="flex gap-2"><span className="text-emerald-400">·</span>Toujours s&apos;échauffer 5-7 min avant de charger. Non négociable.</li>
          <li className="flex gap-2"><span className="text-emerald-400">·</span>Ne jamais aller jusqu&apos;à l&apos;échec total : gardez 2-3 reps en réserve.</li>
          <li className="flex gap-2"><span className="text-emerald-400">·</span>La technique avant la charge. Mouvements lents et contrôlés.</li>
          <li className="flex gap-2"><span className="text-emerald-400">·</span>Privilégiez les machines et haltères, plus sûrs que la barre lourde.</li>
          <li className="flex gap-2"><span className="text-emerald-400">·</span>Les protéines sont cruciales : le corps en a plus besoin avec l&apos;âge.</li>
          <li className="flex gap-2"><span className="text-emerald-400">·</span>Une douleur articulaire vive = on arrête l&apos;exercice et on adapte.</li>
        </ul>
      )}
      {section('data', 'Sécurité des données', 'Vos données sont toujours sauvegardées',
        <>
          <p>Tout est enregistré sur cet appareil (localStorage + IndexedDB) à chaque clic. Aucune connexion requise, aucune perte de données.</p>
          <p className="text-zinc-400">Vous pouvez exporter une sauvegarde, ou tout réinitialiser.</p>
          <button
            onClick={() => {
              const raw = localStorage.getItem('mostafa_transform_v1') || '{}';
              const blob = new Blob([raw], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = `el-mostafa-transform-${todayStr()}.json`;
              a.click(); URL.revokeObjectURL(url);
            }}
            className="mt-2 w-full py-2.5 rounded-xl bg-emerald-500 text-white font-semibold active:scale-95 transition"
          >
            Exporter une sauvegarde (JSON)
          </button>
          <button
            onClick={() => {
              if (!confirm('Réinitialiser TOUTES les données ? Cela efface tous les jours, séances, repas, mensurations et courses. Action irréversible.')) return;
              try { localStorage.removeItem('mostafa_transform_v1'); } catch {}
              try { indexedDB.deleteDatabase('MostafaTransformDB'); } catch {}
              try {
                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
                }
                if ('caches' in window) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k)));
              } catch {}
              setTimeout(() => location.reload(), 200);
            }}
            className="mt-2 w-full py-2.5 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 font-semibold active:scale-95 transition flex items-center justify-center gap-2"
          >
            <Icon name="trash" /> Tout réinitialiser
          </button>
        </>
      )}
    </div>
  );
}

// ============================================================
// Composants partagés
// ============================================================
function Checkbox({ on, sm }: { on: boolean; sm?: boolean }) {
  const size = sm ? 'w-5 h-5' : 'w-6 h-6';
  const cls = sm ? 'cb-checked-sm' : 'cb-checked';
  return (
    <div className={`${size} rounded-md border shrink-0 transition ${on ? `bg-emerald-500 border-emerald-500 ${cls}` : 'bg-white/5 border-white/10'}`} />
  );
}

function Ring({ pct, size }: { pct: number; size: number }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.06)" strokeWidth="5" fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke="url(#rgrad)" strokeWidth="5" fill="none"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease-out' }}
        />
        <defs>
          <linearGradient id="rgrad" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-bold" style={{ fontSize: size / 4 }}>{Math.round(pct)}%</span>
      </div>
    </div>
  );
}

function MacroBar({ label, val, target, color }: { label: string; val: number; target: number; color: string }) {
  const pct = Math.min(100, (val / target) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[10px] font-bold text-zinc-400">{label}</span>
        <span className="text-[10px] text-zinc-500">{val}/{target}g</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, val }: { label: string; val: string }) {
  return (
    <div className="bg-white/[0.03] rounded-xl p-3">
      <div className="text-[10px] text-zinc-500 tracking-wider uppercase">{label}</div>
      <div className="text-lg font-semibold mt-0.5">{val}</div>
    </div>
  );
}

function SwapWorkoutSheet({ current, onSelect, onClose }: {
  current: WorkoutType | null;
  onSelect: (t: WorkoutType | null) => void;
  onClose: () => void;
}) {
  const opts: { t: WorkoutType; label: string; sub: string }[] = [
    { t: 'HAUT1', label: WORKOUTS.HAUT1.title, sub: WORKOUTS.HAUT1.sub },
    { t: 'BAS1', label: WORKOUTS.BAS1.title, sub: WORKOUTS.BAS1.sub },
    { t: 'HAUT2', label: WORKOUTS.HAUT2.title, sub: WORKOUTS.HAUT2.sub },
    { t: 'BAS2', label: WORKOUTS.BAS2.title, sub: WORKOUTS.BAS2.sub },
    { t: 'REST', label: 'Repos', sub: 'Jour de repos · récupération' },
  ];
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-4 fade-in" onClick={onClose}>
      <div className="bg-[#11161a] rounded-3xl p-6 w-full max-w-md border border-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Changer la séance du jour</div>
        <div className="text-lg font-semibold mt-1 mb-1">Choisissez votre séance</div>
        <div className="text-[11px] text-zinc-500 mb-4">Utile si vous avez raté un jour et voulez le rattraper. La structure vide se réinitialise ; les séries déjà notées sont conservées.</div>
        <div className="space-y-2">
          {opts.map((o) => (
            <button
              key={o.t}
              onClick={() => onSelect(o.t)}
              className={`w-full text-left p-3 rounded-xl transition active:scale-[0.98] ${current === o.t ? 'bg-emerald-500/15 border border-emerald-500/40' : 'bg-white/[0.03] hover:bg-white/[0.07] border border-transparent'}`}
            >
              <div className={`font-semibold text-sm ${current === o.t ? 'text-emerald-400' : 'text-white'}`}>{o.label}</div>
              <div className="text-[11px] text-zinc-400">{o.sub}</div>
            </button>
          ))}
        </div>
        <button
          onClick={() => onSelect(null)}
          className="w-full mt-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-medium active:scale-95 transition"
        >
          Revenir à la séance prévue
        </button>
        <button
          onClick={onClose}
          className="w-full mt-2 py-2 text-xs text-zinc-500"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}

function TimerOverlay({ secs, onClose, onAdd }: { secs: number; onClose: () => void; onAdd: (n: number) => void }) {
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-6">
      <div className="bg-[#11161a] rounded-3xl p-8 max-w-sm w-full border border-emerald-500/20 glow-accent">
        <div className="text-[10px] tracking-[0.2em] text-emerald-400 uppercase text-center">Minuteur de repos</div>
        <div className="text-7xl font-bold text-center mt-4 tabular-nums">{mm}:{ss}</div>
        <div className="grid grid-cols-3 gap-2 mt-6">
          <button onClick={() => onAdd(-15)} className="py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm active:scale-95 transition">−15s</button>
          <button onClick={() => onAdd(15)} className="py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm active:scale-95 transition">+15s</button>
          <button onClick={() => onAdd(30)} className="py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm active:scale-95 transition">+30s</button>
        </div>
        <button onClick={onClose} className="w-full mt-3 py-3 rounded-xl bg-emerald-500 text-white font-semibold active:scale-95 transition">
          Passer
        </button>
      </div>
    </div>
  );
}

// ============================================================
// Icônes
// ============================================================
function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    'chev-l': <path d="M15 18l-6-6 6-6" />,
    'chev-r': <path d="M9 6l6 6-6 6" />,
    'chev-u': <path d="M18 15l-6-6-6 6" />,
    'chev-d': <path d="M6 9l6 6 6-6" />,
    'home': <><path d="M3 12l9-9 9 9" /><path d="M5 10v10h14V10" /></>,
    'dumbbell': <><path d="M6.5 6.5l11 11" /><path d="M21 21l-1-1" /><path d="M3 3l1 1" /><path d="M18 22l4-4" /><path d="M2 6l4-4" /><path d="M3 10l7-7" /><path d="M14 21l7-7" /></>,
    'fork': <><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" /></>,
    'chart': <><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-5" /></>,
    'book': <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>,
    'timer': <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M9 2h6" /></>,
    'cart': <><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" /></>,
    'info': <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>,
    'play': <polygon points="6 4 20 12 6 20 6 4" />,
    'trash': <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
    'swap': <><path d="M7 16V4M7 4L3 8M7 4l4 4" /><path d="M17 8v12M17 20l4-4M17 20l-4-4" /></>,
  };
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
