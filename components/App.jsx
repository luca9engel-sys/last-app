"use client";
import { useState, useEffect, useReducer, useMemo, useCallback } from "react";
import { Home, Layers, LibraryBig, Clock, SlidersHorizontal, Dumbbell, Play } from "lucide-react";

import { buildIndex, SEED_ROUTINES, flatItems, nameOf } from "../lib/data";
import {
  repo, DEFAULT_SETTINGS, sessionReducer,
  derivePRs, lastPerformance, sessionSets,
} from "../lib/store";
import { useNavStack } from "../lib/nav";

import Today from "./screens/Today";
import RoutineDetail from "./screens/RoutineDetail";
import Workout from "./screens/Workout";
import { Library, ExerciseDetail, ExercisePicker } from "./screens/Library";
import { Routines, History, Settings } from "./screens/Manage";
import { Badge, Elapsed } from "./ui";

const TABS = [
  ["today", "Heute", Home],
  ["routines", "Pläne", Layers],
  ["library", "Übungen", LibraryBig],
  ["history", "Verlauf", Clock],
  ["more", "Mehr", SlidersHorizontal],
];

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState("today");

  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [routines, setRoutines] = useState(SEED_ROUTINES);
  const [history, setHistory] = useState([]);
  const [session, dispatch] = useReducer(sessionReducer, null);

  const nav = useNavStack({ type: "root" });
  const [pickerFor, setPickerFor] = useState(null);
  const [rest, setRest] = useState(null);

  /* ── Laden ── */
  useEffect(() => {
    let alive = true;
    (async () => {
      let data = { exercises: [], muscles: {}, equipment: {} };
      try {
        const res = await fetch("/exercises.json");
        data = await res.json();
      } catch { /* Katalog nicht ladbar -> leerer Fallback, App bleibt bedienbar */ }
      if (!alive) return;
      setCatalog(data);

      setSettingsState(repo.loadSettings(DEFAULT_SETTINGS));
      setRoutines(repo.loadRoutines(SEED_ROUTINES));
      setHistory(repo.loadHistory());

      // Session-Wächter: eine gespeicherte Session, die auf Übungs-IDs
      // aus einer älteren Katalogversion zeigt, wird verworfen statt
      // sie halb kaputt anzuzeigen — derselbe Schutz wie bei den
      // Routinen, nötig weil mehrere lokal getestete Versionen
      // denselben localhost:3000-Speicher teilen.
      const knownIds = new Set(data.exercises.map((e) => e.id));
      const s = repo.loadSession();
      const sessionOk = s && Array.isArray(s.entries) && s.entries.length > 0
        && s.entries.every((e) => knownIds.has(e.exerciseId));
      if (sessionOk) dispatch({ type: "START", session: s });
      else if (s) repo.saveSession(null);

      setReady(true);
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => { if (ready) repo.saveRoutines(routines); }, [routines, ready]);
  useEffect(() => { if (ready) repo.saveHistory(history); }, [history, ready]);
  useEffect(() => { if (ready) repo.saveSession(session); }, [session, ready]);

  const setSettings = useCallback((next) => {
    setSettingsState(next);
    repo.saveSettings(next);
  }, []);

  /* ── Theme ── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = settings.theme === "dark" || (settings.theme === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
      const meta = document.querySelector("meta[name=theme-color]");
      if (meta) meta.setAttribute("content", dark ? "#000000" : "#fafafa");
    };
    apply();
    if (settings.theme === "system") {
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [settings.theme]);

  /* ── Pausentimer ── */
  useEffect(() => {
    if (rest === null) return;
    if (rest.left <= -3) { setRest(null); return; }
    const t = setTimeout(() => setRest((r) => (r ? { ...r, left: r.left - 1 } : null)), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const index = useMemo(() => (catalog ? buildIndex(catalog) : []), [catalog]);
  const byId = useMemo(() => Object.fromEntries(index.map((e) => [e.id, e])), [index]);
  const prs = useMemo(() => derivePRs(history), [history]);

  /* ── Aktionen ── */
  const startWorkout = useCallback((routine) => {
    const entries = [];
    for (const block of routine.blocks || []) {
      for (const [id, sets, reps] of block.items) {
        const prev = lastPerformance(history, id);
        const w = prev?.sets?.[0]?.w ?? 0;
        entries.push({
          exerciseId: id,
          block: block.kind,
          sets: Array.from({ length: sets }, () => ({ w, r: reps, rir: null, done: false, at: null })),
        });
      }
    }
    dispatch({
      type: "START",
      session: {
        id: "s" + Date.now(), routineId: routine.id, name: routine.name,
        startedAt: Date.now(), entries,
      },
    });
    nav.reset({ type: "root" });
    setTab("today");
  }, [history, nav]);

  const finishWorkout = useCallback(() => {
    if (!session) return;
    const [done] = sessionSets(session);
    if (done > 0) {
      setHistory((h) => [{
        id: session.id, routineId: session.routineId, name: session.name,
        startedAt: session.startedAt, endedAt: Date.now(),
        entries: session.entries
          .map((e) => ({ exerciseId: e.exerciseId, block: e.block, sets: e.sets.filter((s) => s.done) }))
          .filter((e) => e.sets.length),
      }, ...h]);
    }
    dispatch({ type: "START", session: null });
    setRest(null);
    setTab("today");
  }, [session]);

  const resetData = useCallback(() => {
    setRoutines(SEED_ROUTINES);
    setHistory([]);
    dispatch({ type: "START", session: null });
    setRest(null);
    nav.reset({ type: "root" });
    setTab("today");
  }, [nav]);

  const beginRest = useCallback(() => {
    setRest({ left: settings.restDefault, length: settings.restDefault });
  }, [settings.restDefault]);

  const openExercise = useCallback((id) => nav.push({ type: "exercise", id }), [nav]);
  const openRoutine = useCallback((id) => nav.push({ type: "routine", id }), [nav]);

  /* ── Laden ── */
  if (!ready || !catalog) {
    return (
      <div className="min-h-screen bg-canvas grid place-items-center">
        <Dumbbell className="w-6 h-6 text-ink4 animate-pulse" />
      </div>
    );
  }

  const screen = nav.current;

  /* ── Gestapelte Ebenen ── */
  if (screen.type === "exercise" && byId[screen.id]) {
    return (
      <div className="min-h-screen bg-canvas">
        <ExerciseDetail
          ex={byId[screen.id]} catalog={catalog} prs={prs} history={history} settings={settings}
          onBack={nav.pop}
          onAddTo={session ? (id) => { dispatch({ type: "ADD_EXERCISE", id, r: 10 }); nav.pop(); } : null}
        />
      </div>
    );
  }

  if (screen.type === "routine") {
    const routine = routines.find((r) => r.id === screen.id);
    if (!routine) { nav.pop(); return null; }
    return (
      <div className="min-h-screen bg-canvas">
        <RoutineDetail
          routine={routine} catalog={catalog} index={index} history={history} settings={settings}
          onBack={nav.pop} onStart={startWorkout} onOpenExercise={openExercise}
        />
      </div>
    );
  }

  /* ── Laufendes Workout: Vollbild, keine Navigation ── */
  if (session) {
    return (
      <div className="min-h-screen bg-canvas">
        <Workout
          session={session} dispatch={dispatch} catalog={catalog} index={index}
          history={history} settings={settings}
          onFinish={finishWorkout}
          onOpenExercise={openExercise}
          onAddExercise={() => setPickerFor("session")}
          rest={rest} onRest={beginRest}
          onRestChange={(d) => setRest((r) => (r ? { ...r, left: r.left + d, length: Math.max(r.length, r.left + d) } : r))}
          onRestDismiss={() => setRest(null)}
        />
        <ExercisePicker
          open={pickerFor === "session"} onClose={() => setPickerFor(null)}
          catalog={catalog} index={index}
          onPick={(id) => { dispatch({ type: "ADD_EXERCISE", id, r: 10 }); setPickerFor(null); }}
        />
      </div>
    );
  }

  /* ── Wurzelebene mit Tabs ── */
  return (
    <div className="min-h-screen bg-canvas">
      <div className="max-w-2xl mx-auto">
        {tab === "today" && (
          <Today routines={routines} history={history} catalog={catalog} index={index}
            settings={settings} onOpenRoutine={openRoutine} onOpenHistory={() => setTab("history")} />
        )}
        {tab === "routines" && (
          <Routines routines={routines} setRoutines={setRoutines} catalog={catalog} index={index}
            onStart={startWorkout} onOpenExercise={openExercise} onPickFor={setPickerFor}
            onOpenRoutine={openRoutine} />
        )}
        {tab === "library" && <Library catalog={catalog} index={index} prs={prs} onOpen={openExercise} />}
        {tab === "history" && <History history={history} settings={settings} />}
        {tab === "more" && <Settings settings={settings} setSettings={setSettings} onResetData={resetData} />}
      </div>

      {/* Kapsel-Tabbar — schwebend, nicht randbündig */}
      <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-6 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto rounded-full shadow-4 px-1.5 py-1.5 flex"
          style={{ background: "rgb(var(--surface) / .88)", backdropFilter: "blur(24px) saturate(1.7)" }}>
          {TABS.map(([k, label, Icon]) => {
            const on = tab === k;
            return (
              <button key={k} onClick={() => setTab(k)} aria-label={label}
                className={`tap press-sm relative flex-1 h-[46px] rounded-full grid place-items-center transition-colors duration-250
                  ${on ? "text-canvas" : "text-ink4"}`}>
                {on && (
                  <span className="absolute inset-0 rounded-full bg-ink"
                    style={{ transition: "opacity .25s var(--ease-out)" }} />
                )}
                <span className="relative z-10 grid place-items-center gap-[3px]">
                  <Icon className="w-[19px] h-[19px]" strokeWidth={on ? 2.4 : 1.9} />
                  <span className="text-[9px] font-bold leading-none">{label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <ExercisePicker
        open={!!pickerFor && pickerFor !== "session"} onClose={() => setPickerFor(null)}
        catalog={catalog} index={index}
        onPick={(id) => {
          setRoutines((rs) => rs.map((r) => {
            if (r.id !== pickerFor) return r;
            const blocks = [...(r.blocks || [])];
            const target = blocks.findIndex((b) => b.kind === "strength");
            const at = target >= 0 ? target : blocks.length - 1;
            if (at < 0) return { ...r, blocks: [{ kind: "strength", items: [[id, 3, 10]] }] };
            blocks[at] = { ...blocks[at], items: [...blocks[at].items, [id, 3, 10]] };
            return { ...r, blocks };
          }));
          setPickerFor(null);
        }}
      />
    </div>
  );
}
