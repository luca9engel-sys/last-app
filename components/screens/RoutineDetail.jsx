"use client";
import { useMemo } from "react";
import { ChevronLeft, Play, Clock, Layers, Hash, ChevronRight, Flame, Snowflake, Dumbbell } from "lucide-react";
import ExerciseImage from "../ExerciseImage";
import MuscleMap from "../MuscleMap";
import { GroupList, GroupRow, Badge, fmt, catTone } from "../ui";
import { nameOf, flatItems, BLOCK_KINDS } from "../../lib/data";
import { shared } from "../../lib/nav";

/* Titelbild: erste Übung des Hauptteils, nicht des Aufwärmblocks —
   sonst zeigen alle Routinen dasselbe Foto. */
const coverOf = (r, byId) => {
  const strength = (r.blocks || []).find((b) => b.kind === "strength");
  const id = (strength?.items?.[0] || (r.blocks || [])[0]?.items?.[0] || [])[0];
  return byId[id];
};

const BLOCK_ICON = { warmup: Snowflake, strength: Dumbbell, finisher: Flame };

export default function RoutineDetail({ routine, catalog, index, history, settings, onBack, onStart, onOpenExercise }) {
  const byId = useMemo(() => Object.fromEntries(index.map((e) => [e.id, e])), [index]);
  const items = flatItems(routine);
  const tone = catTone(routine.id);

  const stats = useMemo(() => {
    const sets = items.reduce((n, [, s]) => n + s, 0);
    const mins = Math.round((sets * (45 + settings.restDefault)) / 60);
    return { exercises: items.length, sets, mins };
  }, [items, settings.restDefault]);

  const muscles = useMemo(() => [...new Set(items.flatMap(([id]) => byId[id]?.primary || []))], [items, byId]);
  const secondary = useMemo(
    () => [...new Set(items.flatMap(([id]) => byId[id]?.secondary || []))].filter((m) => !muscles.includes(m)),
    [items, byId, muscles]);

  const lastRun = history.find((s) => s.routineId === routine.id);

  return (
    <div className="pb-32">
      {/* Hero — blutet aus, Titel auf eigenem Verlauf */}
      <div className="relative bleed h-[52vh] min-h-[330px] max-h-[460px]">
        <ExerciseImage images={coverOf(routine, byId)?.images || []} name={coverOf(routine, byId)?.name || ""} alt=""
          variant="hero" rounded="rounded-none" className="absolute inset-0 w-full h-full"
          still preferEdb={false} {...shared(`routine-${routine.id}`)} />

        <button onPointerDown={onBack} aria-label="Zurück"
          className="press tap absolute top-5 left-4 z-[5] w-10 h-10 rounded-full bg-white/16 backdrop-blur-xl grid place-items-center">
          <ChevronLeft className="w-5 h-5 text-white" strokeWidth={2.4} />
        </button>

        <div className="absolute right-4 top-5 z-[5]">
          <MuscleMap primary={muscles} secondary={secondary} size={42} views={["front", "back"]} onDark />
        </div>

        <div className="absolute inset-x-0 bottom-0 z-[5] px-5 pb-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-[3px] h-[13px] rounded-full" style={{ background: `rgb(${tone})` }} />
            <span className="t-meta text-white/70">Trainingsplan</span>
          </div>
          <h1 className="t-hero text-[54px] text-white max-w-[72%]">{routine.name}</h1>
          <p className="text-white/70 text-[13.5px] mt-3 font-medium">{routine.subtitle}</p>
        </div>
      </div>

      {/* Kennzahlen */}
      <section className="px-4 pt-5">
        <div className="glist" style={{ "--rule-inset": "0px" }}>
          <div className="grid grid-cols-3">
            {[[Layers, stats.exercises, "Übungen"], [Clock, stats.mins, "Minuten"], [Hash, stats.sets, "Sätze"]]
              .map(([Icon, val, label], i) => (
              <div key={label} className={`px-3 py-4 text-center ${i < 2 ? "border-r border-edgesoft" : ""}`}>
                <Icon className="w-[15px] h-[15px] text-ink4 mx-auto mb-2" strokeWidth={2.2} />
                <div className="t-num text-[19px] font-bold leading-none">{val}</div>
                <div className="t-meta text-ink4 mt-2">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ablauf: pro Block EINE gruppierte Liste */}
      <section className="px-4 pt-7">
        <div className="t-meta text-ink4 px-1 mb-3">Ablauf</div>
        <div className="space-y-5">
          {(routine.blocks || []).map((block, bi) => {
            const meta = BLOCK_KINDS[block.kind] || { label: block.kind };
            const Icon = BLOCK_ICON[block.kind] || Dumbbell;
            return (
              <div key={bi}>
                <div className="flex items-center gap-2.5 mb-2.5 px-1">
                  <Badge icon={Icon} tone="wash" size={24} />
                  <span className="t-title text-[14.5px]">{meta.label}</span>
                  <span className="text-ink4 text-[12px]">{block.items.length} Übungen</span>
                </div>

                <GroupList inset={70} stagger>
                  {block.items.map(([id, sets, reps], i) => {
                    const ex = byId[id];
                    if (!ex) return null;
                    const dur = ex.metric === "duration";
                    return (
                      <GroupRow key={i} onClick={() => onOpenExercise(id)}>
                        <div className="flex items-center gap-3 px-4 py-2.5">
                          <ExerciseImage images={ex.images} name={ex.name} alt="" still variant="thumb"
                            className="w-[42px] h-[42px] shrink-0" rounded="rounded-[10px]" />
                          <div className="flex-1 min-w-0">
                            <div className="text-[14.5px] font-semibold truncate">{nameOf(ex)}</div>
                            <div className="text-ink4 text-[12px] mt-0.5">
                              {sets} × {reps}{dur ? " Sek" : ""} · {catalog.equipment[ex.equipment]?.label}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-ink4 shrink-0" strokeWidth={2.2} />
                        </div>
                      </GroupRow>
                    );
                  })}
                </GroupList>
              </div>
            );
          })}
        </div>
      </section>

      {lastRun && (
        <section className="px-4 pt-7">
          <div className="t-meta text-ink4 px-1 mb-2.5">Zuletzt absolviert</div>
          <div className="glist px-4 py-3.5 flex items-center gap-5">
            <div className="flex-1">
              <div className="t-num text-[15px] font-bold">
                {Math.round((lastRun.endedAt - lastRun.startedAt) / 60000)}
                <span className="text-ink4 font-normal text-[12px] ml-1">min</span>
              </div>
              <div className="t-meta text-ink4 mt-1.5">Dauer</div>
            </div>
            <div className="flex-1">
              <div className="t-num text-[15px] font-bold">
                {fmt(lastRun.entries.reduce((v, e) => v + e.sets.reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0), 0))}
                <span className="text-ink4 font-normal text-[12px] ml-1">{settings.unit}</span>
              </div>
              <div className="t-meta text-ink4 mt-1.5">Volumen</div>
            </div>
            <span className="text-ink4 text-[12px]">
              {new Date(lastRun.startedAt).toLocaleDateString("de-DE", { day: "numeric", month: "short" })}
            </span>
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-7 pt-6 pointer-events-none"
        style={{ background: "linear-gradient(to top, rgb(var(--canvas)) 45%, rgb(var(--canvas) / 0))" }}>
        <div className="max-w-2xl mx-auto pointer-events-auto">
          <button onPointerDown={() => onStart(routine)}
            className="press tap w-full h-[54px] rounded-2xl bg-ink text-canvas flex items-center justify-center gap-2.5 text-[15px] font-bold">
            <Play className="w-[17px] h-[17px] fill-current" />
            Workout starten
          </button>
        </div>
      </div>
    </div>
  );
}
