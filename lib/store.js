/* ────────────────────────────────────────────────────────────
   Persistenz.
   Jede Methode entspricht genau einem Supabase-Aufruf.
   Beim Umstieg wird nur dieser Block ersetzt — die App spricht
   ausschließlich über repo.*, nie direkt mit dem Speicher.
   ──────────────────────────────────────────────────────────── */

const K = {
  routines: "last:routines",
  session: "last:session",
  history: "last:history",
  settings: "last:settings",
};

const read = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  if (typeof window === "undefined") return;
  try {
    if (value === null || value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Speicher voll oder blockiert — der nächste Schreibvorgang versucht es erneut */
  }
};

// Schema-Wächter: verwirft gespeicherte Routinen, deren Form nicht
// mehr zum aktuellen Code passt, statt sie stillschweigend als leer
// zu behandeln. Das ist der Unterschied zwischen "0 Übungen ohne
// Erklärung" und "alte Daten erkannt, sauber zurückgesetzt".
const routineShapeOk = (r) =>
  r && typeof r === "object" && Array.isArray(r.blocks) &&
  r.blocks.every((b) => b && Array.isArray(b.items));

export const repo = {
  // supabase.from('routines').select('*, routine_items(*)').order('position')
  loadRoutines: (fallback) => {
    const stored = read(K.routines, null);
    if (Array.isArray(stored) && stored.length > 0 && stored.every(routineShapeOk)) return stored;
    return fallback;
  },
  saveRoutines: (v) => write(K.routines, v),

  // supabase.from('sessions').select('*, session_sets(*)').is('ended_at', null).maybeSingle()
  loadSession: () => read(K.session, null),
  saveSession: (v) => write(K.session, v),

  // supabase.from('sessions').select('*, session_sets(*)').order('started_at', { ascending: false })
  loadHistory: () => read(K.history, []),
  saveHistory: (v) => write(K.history, v),

  // supabase.from('profiles').select().single()
  loadSettings: (fallback) => ({ ...fallback, ...read(K.settings, {}) }),
  saveSettings: (v) => write(K.settings, v),
};

export const DEFAULT_SETTINGS = {
  theme: "system",       // system | light | dark
  unit: "kg",            // kg | lb
  restDefault: 90,
  autoRest: true,
  barWeight: 20,
  trackRir: false,       // Reps in Reserve als drittes Feld
};

/* ────────────────────────────────────────────────────────────
   Session-Reducer
   ──────────────────────────────────────────────────────────── */
export function sessionReducer(state, action) {
  if (action.type === "START") return action.session;
  if (!state) return state;

  const mapEntry = (ei, fn) => ({
    ...state,
    entries: state.entries.map((e, i) => (i === ei ? fn(e) : e)),
  });

  switch (action.type) {
    case "SET_FIELD":
      return mapEntry(action.ei, (e) => ({
        ...e,
        sets: e.sets.map((s, j) => (j === action.si ? { ...s, [action.field]: action.value } : s)),
      }));

    case "TOGGLE_SET":
      return mapEntry(action.ei, (e) => ({
        ...e,
        sets: e.sets.map((s, j) =>
          j === action.si ? { ...s, done: !s.done, at: !s.done ? Date.now() : null } : s
        ),
      }));

    case "ADD_SET":
      return mapEntry(action.ei, (e) => {
        const last = e.sets[e.sets.length - 1] || { w: 0, r: 10 };
        return { ...e, sets: [...e.sets, { w: last.w, r: last.r, rir: last.rir ?? null, done: false, at: null }] };
      });

    case "REMOVE_SET":
      return mapEntry(action.ei, (e) =>
        e.sets.length > 1 ? { ...e, sets: e.sets.filter((_, j) => j !== action.si) } : e
      );

    case "SET_NOTE":
      return mapEntry(action.ei, (e) => ({ ...e, note: action.value }));

    case "ADD_EXERCISE":
      return {
        ...state,
        entries: [
          ...state.entries,
          {
            exerciseId: action.id,
            block: action.block ?? "strength",
            sets: [{ w: action.w ?? 0, r: action.r ?? 10, rir: null, done: false, at: null }],
          },
        ],
      };

    case "REMOVE_EXERCISE":
      return { ...state, entries: state.entries.filter((_, i) => i !== action.ei) };

    case "MOVE_EXERCISE": {
      const next = [...state.entries];
      const [moved] = next.splice(action.from, 1);
      next.splice(action.to, 0, moved);
      return { ...state, entries: next };
    }

    default:
      return state;
  }
}

/* ── Kennzahlen ── */
export const sessionVolume = (s) =>
  !s ? 0 : s.entries.reduce(
    (v, e) => v + e.sets.filter((x) => x.done).reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0), 0);

export const sessionSets = (s) =>
  !s ? [0, 0] : [
    s.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0),
    s.entries.reduce((n, e) => n + e.sets.length, 0),
  ];

/* ── Bestleistungen aus dem Verlauf ── */
export function derivePRs(history) {
  const map = {};
  for (const session of history) {
    for (const entry of session.entries || []) {
      for (const set of entry.sets) {
        if (!set.done) continue;
        const vol = (set.w || 0) * (set.r || 0);
        const cur = map[entry.exerciseId] || {
          topWeight: 0, topVolume: 0, topReps: 0, best: null, sets: 0, sessions: new Set(),
        };
        cur.sets += 1;
        cur.sessions.add(session.id);
        cur.topWeight = Math.max(cur.topWeight, set.w || 0);
        cur.topReps = Math.max(cur.topReps, set.r || 0);
        if (vol >= cur.topVolume) {
          cur.topVolume = vol;
          cur.best = { w: set.w, r: set.r, at: session.startedAt };
        }
        map[entry.exerciseId] = cur;
      }
    }
  }
  for (const k in map) map[k].sessionCount = map[k].sessions.size;
  return map;
}

export function lastPerformance(history, exerciseId) {
  for (const session of history) {
    const entry = (session.entries || []).find((e) => e.exerciseId === exerciseId);
    if (entry) {
      const done = entry.sets.filter((s) => s.done);
      if (done.length) return { sets: done, at: session.startedAt };
    }
  }
  return null;
}

/* ── Scheibenrechner ── */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function plateLoadout(target, bar = 20) {
  const perSide = (target - bar) / 2;
  if (perSide < 0) return { ok: false, plates: [], remainder: perSide, tooLight: true };
  let rest = perSide;
  const plates = [];
  for (const p of PLATES) {
    const n = Math.floor(rest / p + 1e-6);
    if (n > 0) { plates.push([p, n]); rest = +(rest - n * p).toFixed(3); }
  }
  return { ok: rest < 0.01, plates, remainder: rest, tooLight: false };
}
