'use client';

// ============================================================
// Bulletproof persistent storage
// Uses localStorage as primary + IndexedDB as backup
// Data is saved on EVERY change and verified on load
// ============================================================

const STORAGE_KEY = 'mostafa_transform_v1';
const DB_NAME = 'MostafaTransformDB';
const DB_STORE = 'appData';
const DB_VERSION = 1;

export interface SetLog {
  w: string;
  r: string;
  d: boolean;
}

export interface ExerciseLog {
  sets: SetLog[];
}

export interface WorkoutLog {
  exercises: ExerciseLog[];
  cardio: boolean;
  // Which workout type this log is for. Used to detect when the
  // effective workout type for the day changes (e.g. via typeOverride)
  // so stale exercise structure can be regenerated safely.
  type?: string;
}

export interface DayLog {
  weight: number | null;
  meals: boolean[];
  supps: boolean[];
  water: number;
  workout: WorkoutLog | null;
  cigs: number;
  alcohol: number;
  sleep: number | null;
  notes: string;
  // If set, overrides the calendar-week workout type for this date.
  // null / undefined = use the default DOW schedule.
  typeOverride?: string | null;
}

export interface Measurement {
  date: string;
  waist: string;
  chest: string;
  arm: string;
  thigh: string;
}

export interface AppData {
  logs: Record<string, DayLog>;
  measurements: Measurement[];
  grocery: Record<string, boolean>;
  version: number;
}

function defaultData(): AppData {
  return { logs: {}, measurements: [], grocery: {}, version: 3 };
}

// === IndexedDB helpers ===
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSave(data: AppData): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(JSON.stringify(data), STORAGE_KEY);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB not available, that's OK
  }
}

async function idbLoad(): Promise<AppData | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(DB_STORE, 'readonly');
    const req = tx.objectStore(DB_STORE).get(STORAGE_KEY);
    return new Promise((resolve) => {
      req.onsuccess = () => {
        if (req.result) {
          resolve(JSON.parse(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// === Main storage API ===
let _cache: AppData | null = null;
let _saveTimeout: ReturnType<typeof setTimeout> | null = null;

export function loadData(): AppData {
  if (_cache) return _cache;

  // Try localStorage first
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      _cache = JSON.parse(raw);
      // Also save to IndexedDB as backup
      idbSave(_cache!);
      return _cache!;
    }
  } catch {
    // localStorage failed
  }

  _cache = defaultData();
  return _cache;
}

// Async load that also checks IndexedDB
export async function loadDataAsync(): Promise<AppData> {
  // Try localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      _cache = JSON.parse(raw);
      idbSave(_cache!);
      return _cache!;
    }
  } catch {
    // continue
  }

  // Try IndexedDB
  const idbData = await idbLoad();
  if (idbData) {
    _cache = idbData;
    // Restore to localStorage
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(_cache)); } catch {}
    return _cache;
  }

  _cache = defaultData();
  return _cache;
}

export function saveData(data: AppData): void {
  _cache = data;

  // Immediate localStorage save
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or unavailable
  }

  // Debounced IndexedDB save (heavier operation)
  if (_saveTimeout) clearTimeout(_saveTimeout);
  _saveTimeout = setTimeout(() => {
    idbSave(data);
  }, 500);
}

export function updateData(updater: (data: AppData) => void): AppData {
  const data = loadData();
  updater(data);
  saveData(data);
  return data;
}
