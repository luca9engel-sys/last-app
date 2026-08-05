"use client";
import { useState, useMemo } from "react";
import {
  MoreHorizontal, Trash2, Info, Timer as TimerIcon, X, Plus, Minus,
  Snowflake, Dumbbell, Flame, Calculator, ChevronDown,
} from "lucide-react";
import ExerciseImage from "../ExerciseImage";
import MuscleMap from "../MuscleMap";
import { Badge, Stepper, CheckButton, Confirm, Sheet, Progress, Elapsed, fmt } from "../ui";
import { nameOf, BLOCK_KINDS } from "../../lib/data";
import { sessionVolume, sessionSets, lastPerformance, plateLoadout } from "../../lib/store";

const BLOCK_ICON = { warmup: Snowflake, strength: Dumbbell, finisher: Flame };
const BACK_MUSCLES = ["lats", "traps", "mid_back", "lower_back", "glutes", "hamstrings", "triceps"];

export default function Workout({
  session, dispatch, catalog, index, history, settings,
  onFinish, onOpenExercise, onAddExercise,
  rest, onRest, onRestChange, onRestDismiss,
}) {
  const [menu, setMenu] = useState(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [plateFor, setPlateFor] = useState(null);

  const byId = useMemo(() => Object.fromEntries(index.map((e) => [e.id, e])), [index]);
  const [done, total] = sessionSets(session);
  const volume = sessionVolume(session);

  // Einträge nach Block gruppieren, Reihenfolge bleibt erhalten
  const groups = useMemo(() => {
    const out = [];
    session.entries.forEach((entry, ei) => {
      const kind = entry.block || "strength";
      const last = out[out.length - 1];
      if (last && last.kind === kind) last.rows.push({ entry, ei });
      else out.push({ kind, rows: [{ entry, ei }] });
    });
    return out;
  }, [session.entries]);

  const completeSet = (ei, si, wasDone) => {
    dispatch({ type: "TOGGLE_SET", ei, si });
    if (!wasDone && settings.autoRest) onRest();
  };

  return (
    <div className="pb-40">
      {/* Sticky Kopf */}
      <header className="sticky top-0 z-30 chrome chrome-edge">
        <div className="max-w-2xl mx-auto px-5 pt-3.5 pb-3 flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <div className="t-meta text-accent">{session.name}</div>
            <Elapsed from={session.startedAt} className="text-[26px] font-bold leading-none block mt-1.5" />
          </div>
          <div className="flex items-baseline gap-4 shrink-0 pb-0.5">
            <div className="text-right">
              <div className="t-num text-[14px] font-bold leading-none">
                {done}<span className="text-ink4 font-normal">/{total}</span>
              </div>
              <div className="t-meta text-ink4 mt-1.5">Sätze</div>
            </div>
            <div className="text-right">
              <div className="t-num text-[14px] font-bold leading-none">
                {fmt(volume)}<span className="text-[10px] text-ink4 font-normal ml-0.5">{settings.unit}</span>
              </div>
              <div className="t-meta text-ink4 mt-1.5">Volumen</div>
            </div>
          </div>
          <button onClick={() => setConfirmEnd(true)}
            className="press tap shrink-0 h-9 px-4 rounded-full bg-ink text-canvas text-[13px] font-bold shadow-2">
            Fertig
          </button>
        </div>
        <Progress value={total ? (done / total) * 100 : 0} className="rounded-none h-[2.5px]" />
      </header>

      <div className="max-w-2xl mx-auto">
        {groups.map((group, gi) => {
          const meta = BLOCK_KINDS[group.kind] || { label: group.kind };
          const Icon = BLOCK_ICON[group.kind] || Dumbbell;
          const groupDone = group.rows.every(({ entry }) => entry.sets.every((s) => s.done));

          return (
            <section key={gi} className="pt-6">
              {/* Blockkopf */}
              <div className="flex items-center gap-2.5 px-5 pb-3">
                <Badge icon={Icon} tone={groupDone ? "ok" : group.kind === "strength" ? "accent" : "wash"} size={24} />
                <span className="t-title text-[14px]">{meta.label}</span>
                <span className="h-px flex-1 bg-edgesoft" />
                <span className="t-num text-[11.5px] text-ink4">
                  {group.rows.reduce((n, { entry }) => n + entry.sets.filter((s) => s.done).length, 0)}
                  /{group.rows.reduce((n, { entry }) => n + entry.sets.length, 0)}
                </span>
              </div>

              <div className="px-4 space-y-2.5">
                {group.rows.map(({ entry, ei }) => {
                  const ex = byId[entry.exerciseId];
                  if (!ex) return null;
                  const last = lastPerformance(history, entry.exerciseId);
                  const weighted = ex.metric === "weight_reps";
                  const duration = ex.metric === "duration";
                  const allDone = entry.sets.every((s) => s.done);
                  const view = ex.primary.some((m) => BACK_MUSCLES.includes(m)) ? "back" : "front";

                  return (
                    <article key={ei}
                      className={`rounded-2xl bg-surface shadow-1 overflow-hidden
                        transition-opacity duration-300 ${allDone ? "opacity-[.55]" : ""}`}>
                      {/* Übungskopf */}
                      <div className="flex items-center gap-3 px-3 pt-3 pb-2.5">
                        <button onClick={() => onOpenExercise(ex.id)} className="press tap shrink-0">
                          <ExerciseImage images={ex.images} name={ex.name} alt={nameOf(ex)} variant="thumb"
                            className="w-[46px] h-[46px]" rounded="rounded-[11px]" />
                        </button>
                        <button onClick={() => onOpenExercise(ex.id)} className="tap flex-1 min-w-0 text-left">
                          <h2 className="t-title text-[15.5px] truncate">{nameOf(ex)}</h2>
                          <p className="text-ink4 text-[12px] mt-0.5 truncate">
                            {catalog.equipment[ex.equipment]?.label} · {ex.primary.map((m) => catalog.muscles[m]?.label).filter(Boolean).join(", ")}
                          </p>
                        </button>
                        <div className="shrink-0 opacity-80">
                          <MuscleMap primary={ex.primary} secondary={ex.secondary} size={19} views={[view]} />
                        </div>
                        <button onClick={() => setMenu(menu === ei ? null : ei)} aria-label="Optionen"
                          className="press-sm tap shrink-0 w-8 h-8 rounded-lg grid place-items-center text-ink4 active:bg-recess">
                          <MoreHorizontal className="w-[17px] h-[17px]" />
                        </button>
                      </div>

                      {menu === ei && (
                        <div className="enter flex gap-1.5 px-3 pb-2.5">
                          <button onClick={() => { onOpenExercise(ex.id); setMenu(null); }}
                            className="press tap flex-1 h-9 rounded-lg recess text-[12.5px] font-semibold flex items-center justify-center gap-1.5">
                            <Info className="w-3.5 h-3.5" /> Technik
                          </button>
                          {weighted && ex.equipment === "barbell" && (
                            <button onClick={() => { setPlateFor(entry.sets.find((s) => !s.done)?.w ?? entry.sets[0].w); setMenu(null); }}
                              className="press tap flex-1 h-9 rounded-lg recess text-[12.5px] font-semibold flex items-center justify-center gap-1.5">
                              <Calculator className="w-3.5 h-3.5" /> Scheiben
                            </button>
                          )}
                          <button onClick={() => { dispatch({ type: "REMOVE_EXERCISE", ei }); setMenu(null); }}
                            className="press tap h-9 px-3 rounded-lg recess text-[12.5px] font-semibold text-danger flex items-center gap-1.5">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Sätze — Stepper statt Freitextfeld.
                          Das behebt den Mis-Tap-Bug: klar getrennte
                          40px-Ziele statt schmaler Zahleneingaben. */}
                      <div className="px-3 pb-3 space-y-1.5">
                        {entry.sets.map((s, si) => {
                          const prev = last?.sets?.[si];
                          return (
                            <div key={si}
                              className={`rounded-[13px] px-2.5 py-2 transition-colors duration-200
                                ${s.done ? "bg-accent/[.07]" : "recess"}`}>
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className="t-num text-[11px] font-bold text-ink4 w-8">
                                  {String(si + 1).padStart(2, "0")}
                                </span>
                                {prev && (
                                  <span className="t-num text-[11px] text-ink4">
                                    zuletzt {weighted ? `${prev.w}×${prev.r}` : prev.r}
                                  </span>
                                )}
                                <span className="flex-1" />
                                {settings.trackRir && !duration && (
                                  <button
                                    onClick={() => dispatch({
                                      type: "SET_FIELD", ei, si, field: "rir",
                                      value: s.rir === null ? 2 : s.rir >= 4 ? null : s.rir + 1,
                                    })}
                                    className="tap text-[11px] font-bold px-2 h-[22px] rounded-md bg-surface text-ink3">
                                    RIR {s.rir ?? "–"}
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {weighted && (
                                  <div className="flex-1 min-w-0">
                                    <Stepper compact value={s.w} step={ex.increment || 2.5} unit={settings.unit}
                                      onChange={(v) => dispatch({ type: "SET_FIELD", ei, si, field: "w", value: v })} />
                                    <div className="t-meta text-ink4 text-center mt-1">{settings.unit}</div>
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <Stepper compact value={s.r} step={duration ? 5 : 1} unit={duration ? "Sekunden" : "Wiederholungen"}
                                    onChange={(v) => dispatch({ type: "SET_FIELD", ei, si, field: "r", value: v })} />
                                  <div className="t-meta text-ink4 text-center mt-1">{duration ? "Sek" : "Wdh"}</div>
                                </div>
                                <div className="pb-[18px]">
                                  <CheckButton done={s.done} size={38}
                                    onClick={() => completeSet(ei, si, s.done)} />
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex gap-1.5 pt-0.5">
                          <button onClick={() => dispatch({ type: "ADD_SET", ei })}
                            className="press tap flex-1 h-9 rounded-[11px] recess text-[12.5px] font-semibold text-ink3 flex items-center justify-center gap-1.5">
                            <Plus className="w-3.5 h-3.5" /> Satz
                          </button>
                          {entry.sets.length > 1 && (
                            <button onClick={() => dispatch({ type: "REMOVE_SET", ei, si: entry.sets.length - 1 })}
                              aria-label="Letzten Satz entfernen"
                              className="press tap w-11 h-9 rounded-[11px] recess text-ink4 grid place-items-center">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}

        <div className="px-4 pt-6">
          <button onClick={onAddExercise}
            className="press tap w-full h-12 rounded-xl border border-dashed border-edge text-ink4 text-[13.5px] font-semibold flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" /> Übung hinzufügen
          </button>
        </div>
      </div>

      {/* Pausentimer — schwebende Kapsel */}
      {rest !== null && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-6 pointer-events-none">
          <div className="max-w-2xl mx-auto pointer-events-auto rounded-2xl overflow-hidden shadow-4"
            style={{ background: "rgb(var(--surface) / .92)", backdropFilter: "blur(24px) saturate(1.6)" }}>
            <Progress value={Math.max(0, (rest.left / rest.length) * 100)} className="rounded-none h-[2.5px]" />
            <div className="flex items-center gap-3 px-4 py-3">
              <Badge icon={TimerIcon} tone={rest.left > 0 ? "wash" : "ok"} size={32} />
              <div className="flex-1 min-w-0">
                <div className="t-meta text-ink4">{rest.left > 0 ? "Pause" : "Bereit"}</div>
                <div className="t-num text-[17px] font-bold leading-tight mt-0.5">
                  {String(Math.floor(Math.max(0, rest.left) / 60)).padStart(2, "0")}:
                  {String(Math.max(0, rest.left) % 60).padStart(2, "0")}
                </div>
              </div>
              <button onClick={() => onRestChange(30)}
                className="press tap h-9 px-3.5 rounded-full recess text-[12.5px] font-bold">+30</button>
              <button onClick={onRestDismiss} aria-label="Pause beenden"
                className="press tap h-9 w-9 rounded-full recess grid place-items-center">
                <X className="w-4 h-4 text-ink3" strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </div>
      )}

      <Confirm open={confirmEnd} onClose={() => setConfirmEnd(false)}
        onConfirm={() => { setConfirmEnd(false); onFinish(); }}
        title="Workout beenden?"
        body={`${done} von ${total} Sätzen sind eingetragen. Nur eingetragene Sätze werden gespeichert.`}
        confirmLabel="Beenden" />

      <Sheet open={plateFor !== null} onClose={() => setPlateFor(null)} title="Scheiben pro Seite">
        <PlateCalc target={plateFor ?? 0} bar={settings.barWeight} unit={settings.unit} />
      </Sheet>
    </div>
  );
}

function PlateCalc({ target, bar, unit }) {
  const [barW, setBarW] = useState(bar);
  const r = plateLoadout(target, barW);
  const color = (p) =>
    p >= 25 ? "bg-[#d64545]" : p >= 20 ? "bg-[#2f6fb8]" : p >= 15 ? "bg-[#d9a021]" : p >= 10 ? "bg-[#2f8f5b]" : "bg-ink4";

  return (
    <div className="px-5">
      <div className="flex gap-2 mb-5">
        {[20, 15, 10].map((b) => (
          <button key={b} onClick={() => setBarW(b)}
            className={`press tap flex-1 h-10 rounded-xl text-[13px] font-bold transition-all duration-200
              ${barW === b ? "bg-ink text-canvas shadow-2" : "recess text-ink3"}`}>
            {b} {unit}
          </button>
        ))}
      </div>
      {r.tooLight && <p className="text-[13px] text-ink3 mb-4">Ziel liegt unter dem Stangengewicht.</p>}
      {!r.ok && !r.tooLight && (
        <p className="text-[13px] text-warn mb-4">
          Nicht exakt erreichbar — {r.remainder} {unit} bleiben pro Seite offen.
        </p>
      )}
      <div className="space-y-2">
        {r.plates.map(([p, n]) => (
          <div key={p} className="flex items-center gap-3.5 h-[52px] px-4 rounded-xl bg-surface shadow-1">
            <span className={`w-[9px] h-7 rounded-[3px] ${color(p)}`} />
            <span className="t-num text-[16px] font-bold flex-1">{p} {unit}</span>
            <span className="t-display text-[20px]">×{n}</span>
          </div>
        ))}
        {!r.plates.length && !r.tooLight && <p className="text-[13px] text-ink3">Nur die Stange.</p>}
      </div>
      <p className="text-ink4 text-[11.5px] mt-5">Gesamt {target} {unit}</p>
    </div>
  );
}
