"use client";
import { useMemo } from "react";
import { ArrowRight, ChevronRight, Flame } from "lucide-react";
import ExerciseImage from "../ExerciseImage";
import MuscleMap from "../MuscleMap";
import { GroupList, GroupRow, SectionLabel, fmt, shortDate, catTone } from "../ui";
import { flatItems } from "../../lib/data";
import { shared } from "../../lib/nav";

/* Titelbild: erste Übung des Hauptteils, nicht des Aufwärmblocks —
   sonst zeigen alle Routinen dasselbe Foto. */
const coverOf = (r, byId) => {
  const strength = (r.blocks || []).find((b) => b.kind === "strength");
  const id = (strength?.items?.[0] || (r.blocks || [])[0]?.items?.[0] || [])[0];
  return byId[id];
};

const WD = ["M", "D", "M", "D", "F", "S", "S"];

export default function Today({ routines, history, catalog, index, settings, onOpenRoutine, onOpenHistory }) {
  const byId = useMemo(() => Object.fromEntries(index.map((e) => [e.id, e])), [index]);

  const week = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const mon = new Date(today); mon.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const nx = new Date(d); nx.setDate(d.getDate() + 1);
      const day = history.filter((s) => s.startedAt >= +d && s.startedAt < +nx);
      const vol = day.reduce((a, s) => a + s.entries.reduce(
        (v, e) => v + e.sets.reduce((x, st) => x + (st.w || 0) * (st.r || 0), 0), 0), 0);
      return { date: d, vol, trained: day.length > 0, today: +d === +today, future: +d > +today };
    });
  }, [history]);

  const maxVol = Math.max(1, ...week.map((w) => w.vol));
  const weekTotal = week.reduce((a, w) => a + w.vol, 0);
  const trained = week.filter((w) => w.trained).length;

  const lead = useMemo(() => {
    const lastUse = {};
    for (const s of history) if (s.routineId && !(s.routineId in lastUse)) lastUse[s.routineId] = s.startedAt;
    return [...routines].sort((a, b) => (lastUse[a.id] ?? 0) - (lastUse[b.id] ?? 0))[0];
  }, [routines, history]);

  const rest = routines.filter((r) => r.id !== lead?.id);
  const hour = new Date().getHours();
  const greet = hour < 11 ? "Guten Morgen" : hour < 18 ? "Servus" : "Guten Abend";
  const musclesOf = (r) => [...new Set(flatItems(r).flatMap(([id]) => byId[id]?.primary || []))];

  return (
    <div className="pb-32">
      {/* ── Hero: Foto blutet in den Grund aus, kein Kartenrand ── */}
      {lead && (
        <section className="relative">
          <div className="relative bleed h-[62vh] min-h-[400px] max-h-[560px]">
            <ExerciseImage images={coverOf(lead, byId)?.images || []}
              name={coverOf(lead, byId)?.name || ""} alt=""
              variant="hero" rounded="rounded-none" className="absolute inset-0 w-full h-full"
              still preferEdb={false} {...shared(`routine-${lead.id}`)} />

            {/* Kopfzeile über dem Bild */}
            <div className="absolute inset-x-0 top-0 z-[4] px-5 pt-12">
              <p className="t-meta text-white/55">
                {new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}
              </p>
              <h1 className="t-hero text-[34px] text-white mt-2">{greet}</h1>
            </div>

            {/* Titelblock unten — eigener Verlauf darunter für Lesbarkeit */}
            <div className="absolute inset-x-0 bottom-0 z-[4] px-5 pb-7">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-[3px] h-[13px] rounded-full"
                  style={{ background: `rgb(${catTone(lead.id)})` }} />
                <span className="t-meta text-white/70">Als Nächstes</span>
              </div>
              <div className="t-hero text-[52px] text-white max-w-[70%]">{lead.name}</div>
              <p className="text-white/70 text-[13.5px] mt-3 font-medium">
                {flatItems(lead).length} Übungen · {lead.subtitle}
              </p>
              <button onPointerDown={() => onOpenRoutine(lead.id)}
                className="press tap mt-5 inline-flex items-center gap-2.5 h-12 pl-5 pr-4 rounded-full bg-white text-black text-[14.5px] font-bold">
                Starten
                <ArrowRight className="w-[17px] h-[17px]" strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ── Woche: eine große Zahl, Balken als Stütze ── */}
      <section className="px-5 pt-7 pb-8">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div className="min-w-0">
            <div className="t-meta text-ink4 mb-2.5">Volumen diese Woche</div>
            <div className="flex items-baseline gap-1.5">
              <span className="t-num text-[40px] font-bold leading-none">{fmt(weekTotal)}</span>
              <span className="text-[14px] text-ink4 font-semibold">{settings.unit}</span>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1.5 h-[30px] px-3 rounded-full card">
            <Flame className="w-3.5 h-3.5 text-accent" strokeWidth={2.4} />
            <span className="t-num text-[13px] font-bold">{trained}</span>
            <span className="text-[12px] text-ink4">/ 7</span>
          </div>
        </div>

        <div className="flex items-end gap-[7px] h-[46px]">
          {week.map((w, i) => (
            <div key={i} className="flex-1 h-full flex flex-col justify-end gap-2.5">
              <div className="relative w-full flex-1 flex items-end">
                <div style={{ height: w.vol ? `${Math.max(12, (w.vol / maxVol) * 100)}%` : "3px",
                              transition: "height 600ms var(--ease-out)" }}
                  className={`w-full rounded-[3px] ${w.trained ? "bg-accent" : w.today ? "bg-edge" : "bg-edge-soft"}`} />
              </div>
              <span className={`text-center text-[10.5px] font-bold leading-none
                ${w.today ? "text-ink" : w.future ? "text-ink4/50" : "text-ink4"}`}>{WD[i]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Weitere Pläne: EINE gruppierte Liste, kein Kastenstapel ── */}
      {rest.length > 0 && (
        <section className="pb-8">
          <SectionLabel>Weitere Pläne</SectionLabel>
          <div className="px-4">
            <GroupList inset={70} stagger>
              {rest.map((r) => (
                <GroupRow key={r.id} onClick={() => onOpenRoutine(r.id)}>
                  <div className="flex items-center gap-3.5 px-4 py-3">
                    <div className="relative shrink-0 w-[42px] h-[52px] rounded-[10px] recess grid place-items-center overflow-hidden">
                      <MuscleMap primary={musclesOf(r)} size={23} views={["front"]} />
                      <span className="absolute left-0 inset-y-2 w-[2.5px] rounded-full"
                        style={{ background: `rgb(${catTone(r.id)})` }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="t-title text-[15.5px] truncate">{r.name}</div>
                      <div className="text-ink4 text-[12.5px] mt-1 truncate">
                        {flatItems(r).length} Übungen · {r.subtitle}
                      </div>
                    </div>
                    <ChevronRight className="w-[17px] h-[17px] text-ink4 shrink-0" strokeWidth={2.2} />
                  </div>
                </GroupRow>
              ))}
            </GroupList>
          </div>
        </section>
      )}

      {/* ── Verlauf: ebenfalls gruppiert ── */}
      {history.length > 0 ? (
        <section>
          <SectionLabel action={
            <button onPointerDown={onOpenHistory} className="tap text-[12.5px] font-bold text-accent">Alle</button>
          }>Zuletzt</SectionLabel>
          <div className="px-4">
            <GroupList inset={16} stagger>
              {history.slice(0, 4).map((s) => {
                const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
                const vol = s.entries.reduce((v, e) => v + e.sets.reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0), 0);
                const mins = Math.round((s.endedAt - s.startedAt) / 60000);
                return (
                  <GroupRow key={s.id}>
                    <div className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5 mb-2">
                        <span className="w-[3px] h-[12px] rounded-full shrink-0"
                          style={{ background: `rgb(${catTone(s.routineId)})` }} />
                        <span className="t-title text-[15px] flex-1 truncate">{s.name}</span>
                        <span className="text-ink4 text-[11.5px]">{shortDate(s.startedAt)}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-[12.5px] pl-[13px]">
                        <span className="t-num font-bold">{mins}<span className="text-ink4 font-normal ml-0.5">min</span></span>
                        <span className="w-[3px] h-[3px] rounded-full bg-ink4/40" />
                        <span className="t-num font-bold">{sets}<span className="text-ink4 font-normal ml-1">Sätze</span></span>
                        <span className="w-[3px] h-[3px] rounded-full bg-ink4/40" />
                        <span className="t-num font-bold">{fmt(vol)}<span className="text-ink4 font-normal ml-0.5">{settings.unit}</span></span>
                      </div>
                    </div>
                  </GroupRow>
                );
              })}
            </GroupList>
          </div>
        </section>
      ) : (
        <div className="px-9 py-6 text-center">
          <p className="text-ink3 text-[13.5px] leading-[1.6]">
            Noch keine Einheit aufgezeichnet.<br />Starte oben — der Rest ergibt sich.
          </p>
        </div>
      )}
    </div>
  );
}
