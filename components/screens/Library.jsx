"use client";
import { useState, useMemo, useDeferredValue } from "react";
import { Search, X, ChevronLeft, Plus, Award, TrendingUp } from "lucide-react";
import ExerciseImage from "../ExerciseImage";
import MuscleMap from "../MuscleMap";
import { Chip, Tag, Sheet, GroupList, GroupRow, fmt, shortDate } from "../ui";
import { AREAS, CATEGORY_LABEL, MECHANIC_LABEL, LEVEL_LABEL, nameOf } from "../../lib/data";

/* ───────────────── Bibliothek ─────────────────
   Bildraster statt Textliste. Das Foto trägt die Fläche, der
   Name liegt darauf. Eine Übung ist visuell — man erkennt sie
   schneller am Bild als am Wort. */
export function Library({ catalog, index, prs, onOpen }) {
  const [q, setQ] = useState("");
  const [area, setArea] = useState("all");
  const [equip, setEquip] = useState("all");
  const dq = useDeferredValue(q);

  const list = useMemo(() => {
    const t = dq.trim().toLowerCase();
    return index.filter((e) => {
      if (equip !== "all" && e.equipment !== equip) return false;
      if (area !== "all" && !e.primary.some((m) => catalog.muscles[m]?.area === area)) return false;
      return !t || e._search.includes(t);
    });
  }, [index, dq, area, equip, catalog]);

  const groups = useMemo(() => {
    const g = new Map();
    for (const e of list) {
      const key = catalog.muscles[e.primary[0]]?.label || "Sonstige";
      if (!g.has(key)) g.set(key, []);
      g.get(key).push(e);
    }
    return [...g.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [list, catalog]);

  const filtered = area !== "all" || equip !== "all" || dq.trim();

  return (
    <div className="pb-32">
      <header className="px-5 pt-12 pb-5">
        <p className="t-meta text-ink4">Katalog</p>
        <h1 className="t-display text-[34px] mt-2">Übungen</h1>
        <p className="text-ink4 text-[13px] mt-2">
          {list.length === index.length ? `${index.length} verfügbar` : `${list.length} von ${index.length}`}
        </p>
      </header>

      <div className="sticky top-0 z-20 chrome chrome-edge pb-2.5">
        <div className="px-4">
          <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl recess">
            <Search className="w-[18px] h-[18px] text-ink4 shrink-0" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Übung, Muskel oder Gerät"
              className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-ink4" />
            {q && <button onPointerDown={() => setQ("")} aria-label="Suche leeren">
              <X className="w-4 h-4 text-ink4" /></button>}
          </div>
        </div>
        <div className="flex gap-1.5 px-4 pt-2.5 overflow-x-auto no-sb">
          <Chip active={area === "all" && equip === "all"}
            onClick={() => { setArea("all"); setEquip("all"); }}>Alle</Chip>
          {AREAS.map(([k, l]) => (
            <Chip key={k} active={area === k} onClick={() => setArea(area === k ? "all" : k)}>{l}</Chip>
          ))}
          <span className="shrink-0 w-px bg-edge my-1.5 mx-1" />
          {Object.entries(catalog.equipment).map(([k, v]) => (
            <Chip key={k} active={equip === k} onClick={() => setEquip(equip === k ? "all" : k)}>{v.label}</Chip>
          ))}
        </div>
      </div>

      {/* Bildraster je Muskelgruppe */}
      {groups.map(([label, items], gi) => (
        <section key={label} className="pt-6">
          <div className="flex items-baseline justify-between px-5 pb-3">
            <h2 className="t-title text-[17px]">{label}</h2>
            <span className="t-num text-[12px] text-ink4">{items.length}</span>
          </div>

          {/* Erste Zeile groß, Rest im Raster — Größenkontrast statt Gleichförmigkeit */}
          <div className="px-4">
            {!filtered && gi < 3 && items[0] && (
              <button onPointerDown={() => onOpen(items[0].id)}
                className="press tap relative block w-full aspect-[16/9] rounded-2xl overflow-hidden mb-2.5 text-left">
                <ExerciseImage images={items[0].images} name={items[0].name} alt=""
                  variant="hero" rounded="rounded-none" className="absolute inset-0 w-full h-full" still />
                <span className="absolute inset-0 z-[3]"
                  style={{ background: "linear-gradient(to top, rgb(0 0 0 / .82) 0%, rgb(0 0 0 / .18) 55%, transparent 100%)" }} />
                <div className="absolute inset-x-0 bottom-0 z-[4] p-4">
                  <div className="t-title text-[20px] text-white leading-tight">{nameOf(items[0])}</div>
                  <div className="text-white/65 text-[12px] mt-1.5 font-medium">
                    {catalog.equipment[items[0].equipment]?.label}
                    {prs[items[0].id]?.best && ` · ${prs[items[0].id].best.w}×${prs[items[0].id].best.r}`}
                  </div>
                </div>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5 stag">
              {items.slice(!filtered && gi < 3 ? 1 : 0).map((e) => (
                <button key={e.id} onPointerDown={() => onOpen(e.id)}
                  className="press tap relative block aspect-[4/5] rounded-2xl overflow-hidden text-left">
                  <ExerciseImage images={e.images} name={e.name} alt=""
                    variant="thumb" rounded="rounded-none" className="absolute inset-0 w-full h-full" still />
                  <span className="absolute inset-0 z-[3]"
                    style={{ background: "linear-gradient(to top, rgb(0 0 0 / .86) 0%, rgb(0 0 0 / .2) 52%, transparent 100%)" }} />
                  <div className="absolute inset-x-0 bottom-0 z-[4] p-3">
                    <div className="text-white text-[13.5px] font-semibold leading-tight line-clamp-2">{nameOf(e)}</div>
                    <div className="text-white/60 text-[11px] mt-1 truncate">
                      {catalog.equipment[e.equipment]?.label}
                    </div>
                  </div>
                  {prs[e.id]?.best && (
                    <span className="absolute top-2.5 right-2.5 z-[4] t-num text-[10.5px] font-bold text-white
                      bg-black/45 backdrop-blur-md px-1.5 h-[19px] inline-flex items-center rounded-md">
                      {prs[e.id].best.w}×{prs[e.id].best.r}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>
      ))}

      {!list.length && (
        <p className="text-ink3 text-sm text-center py-16 px-6">
          Nichts gefunden. Andere Schreibweise oder Filter zurücksetzen.
        </p>
      )}
    </div>
  );
}

/* ───────────────── Detailansicht ───────────────── */
export function ExerciseDetail({ ex, catalog, prs, history, settings, onBack, onAddTo }) {
  const [tab, setTab] = useState("how");
  const pr = prs[ex.id];

  const log = useMemo(() => {
    const out = [];
    for (const s of history) {
      const entry = (s.entries || []).find((e) => e.exerciseId === ex.id);
      if (entry?.sets?.length) out.push({ at: s.startedAt, name: s.name, sets: entry.sets });
    }
    return out;
  }, [history, ex.id]);

  const weighted = ex.metric === "weight_reps";

  return (
    <div className="min-h-screen bg-canvas pb-28">
      <header className="sticky top-0 z-30 bg-canvas/92 backdrop-blur-2xl border-b border-edgesoft">
        <div className="max-w-2xl mx-auto flex items-center gap-1 px-2 py-2.5">
          <button onClick={onBack} aria-label="Zurück"
            className="tap w-10 h-10 rounded-lg grid place-items-center text-ink3 hover:text-ink">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-semibold text-[15px] truncate flex-1">{nameOf(ex)}</span>
          {onAddTo && (
            <button onClick={() => onAddTo(ex.id)}
              className="tap h-9 px-3 rounded-lg bg-ink text-bg text-[13px] font-bold shrink-0">
              Hinzufügen
            </button>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto">
        {/* Animiertes Foto */}
        <div className="px-5 pt-4">
          <ExerciseImage images={ex.images} name={ex.name} alt={nameOf(ex)} rounded="rounded-2xl"
            variant="plain" className="w-full aspect-[3/2]" />
        </div>

        <div className="px-5 pt-5">
          <h1 className="t-display text-[30px]">{nameOf(ex)}</h1>
          {nameOf(ex) !== ex.name && <p className="text-ink4 text-[13px] mt-1">{ex.name}</p>}

          <div className="flex flex-wrap gap-1.5 mt-3.5">
            <Tag accent>{catalog.equipment[ex.equipment]?.label}</Tag>
            <Tag>{MECHANIC_LABEL[ex.mechanic] || ex.mechanic}</Tag>
            <Tag>{CATEGORY_LABEL[ex.category] || ex.category}</Tag>
            <Tag>{LEVEL_LABEL[ex.level] || ex.level}</Tag>
          </div>

          <div className="flex gap-5 mt-5 items-start">
            <MuscleMap primary={ex.primary} secondary={ex.secondary} size={70} className="shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <div className="t-meta text-ink4 mb-1.5">Primär</div>
                <div className="flex flex-wrap gap-1.5">
                  {ex.primary.map((m) => <Tag key={m} accent>{catalog.muscles[m]?.label}</Tag>)}
                </div>
              </div>
              {!!ex.secondary.length && (
                <div>
                  <div className="t-meta text-ink4 mb-1.5">Sekundär</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ex.secondary.map((m) => <Tag key={m}>{catalog.muscles[m]?.label}</Tag>)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-1 px-5 mt-6 border-b border-edgesoft">
          {[["how", "Ausführung"], ["records", "Rekorde"], ["log", `Verlauf${log.length ? ` (${log.length})` : ""}`]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`tap px-3.5 py-2.5 text-[14px] font-semibold border-b-2 -mb-px transition-colors
                ${tab === k ? "border-accent text-ink" : "border-transparent text-ink4"}`}>{l}</button>
          ))}
        </div>

        {tab === "how" && (
          <div className="px-5 py-5">
            {ex.steps.length ? (
              <ol className="space-y-4">
                {ex.steps.map((s, i) => (
                  <li key={i} className="flex gap-3.5">
                    <span className="num text-[11px] font-bold text-accent pt-1 shrink-0 w-5">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[14.5px] leading-relaxed text-ink3">{s}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-ink3 text-sm">Für diese Übung liegt keine Anleitung vor.</p>
            )}
            <p className="text-ink4 text-[11px] mt-7 leading-relaxed">
              Anleitung und Bilder aus dem freien Katalog free-exercise-db (Public Domain).
              Originaltext auf Englisch.
            </p>
          </div>
        )}

        {tab === "records" && (
          <div className="px-5 py-5">
            {!pr ? (
              <div className="text-center py-14">
                <Award className="w-7 h-7 text-ink4 mx-auto mb-3" />
                <p className="text-ink3 text-sm">Noch kein Satz aufgezeichnet.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 mb-5">
                  {[
                    ["Bestes Gewicht", weighted ? `${pr.topWeight}` : "—", weighted ? settings.unit : ""],
                    ["Bestes Volumen", fmt(pr.topVolume), settings.unit],
                    ["Einheiten", pr.sessionCount, ""],
                  ].map(([l, v, u]) => (
                    <div key={l} className="rounded-xl recess p-3.5">
                      <div className="num text-[19px] font-bold leading-none">
                        {v}<span className="text-[11px] font-normal text-ink4 ml-0.5">{u}</span>
                      </div>
                      <div className="t-meta text-ink4 mt-2 leading-tight">{l}</div>
                    </div>
                  ))}
                </div>
                <div className="t-meta text-ink4 mb-2">Bester Satz</div>
                <div className="flex items-center gap-3.5 rounded-xl recess p-4">
                  <TrendingUp className="w-5 h-5 text-accent shrink-0" />
                  <span className="num text-xl font-bold">
                    {weighted ? `${pr.best.w} ${settings.unit} × ${pr.best.r}` : `${pr.best.r} Wdh`}
                  </span>
                  <span className="flex-1" />
                  <span className="text-ink4 text-xs">{shortDate(pr.best.at)}</span>
                </div>
              </>
            )}
          </div>
        )}

        {tab === "log" && (
          <div>
            {!log.length && <p className="text-ink3 text-sm text-center py-14">Noch nicht trainiert.</p>}
            {log.map((s, i) => (
              <div key={i} className="px-5 py-3.5 border-b border-edgesoft">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[14px] font-medium">{s.name}</span>
                  <span className="num text-ink4 text-[12px]">{shortDate(s.at)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.sets.map((st, j) => (
                    <span key={j} className="num text-[12px] px-2 h-[26px] inline-flex items-center rounded-md recess text-ink3">
                      {weighted ? `${st.w}×${st.r}` : st.r}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────────── Übungsauswahl (Sheet) ───────────────── */
export function ExercisePicker({ open, onClose, catalog, index, onPick }) {
  const [q, setQ] = useState("");
  const [equip, setEquip] = useState("all");
  const dq = useDeferredValue(q);

  const list = useMemo(() => {
    const t = dq.trim().toLowerCase();
    return index
      .filter((e) => (equip === "all" || e.equipment === equip) && (!t || e._search.includes(t)))
      .slice(0, 120);
  }, [index, dq, equip]);

  return (
    <Sheet open={open} onClose={onClose} title="Übung wählen" full>
      <div className="px-5 sticky top-0 bg-canvas pb-2.5 z-10">
        <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl recess">
          <Search className="w-[18px] h-[18px] text-ink4 shrink-0" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Übung, Muskel oder Gerät"
            className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-ink4" />
        </div>
        <div className="flex gap-1.5 pt-2.5 overflow-x-auto no-sb">
          <Chip active={equip === "all"} onClick={() => setEquip("all")}>Alle</Chip>
          {Object.entries(catalog.equipment).map(([k, v]) => (
            <Chip key={k} active={equip === k} onClick={() => setEquip(k)}>{v.label}</Chip>
          ))}
        </div>
      </div>
      {list.map((e) => (
        <button key={e.id} onClick={() => onPick(e.id)}
          className="tap w-full flex items-center gap-3 px-5 py-2 border-b border-edgesoft hover:recess text-left">
          <ExerciseImage images={e.images} name={e.name} alt="" className="w-[46px] h-[46px] shrink-0" rounded="rounded-[11px]" still variant="thumb" />
          <div className="flex-1 min-w-0">
            <div className="font-medium text-[14.5px] truncate">{nameOf(e)}</div>
            <div className="text-ink4 text-[12px] truncate">
              {catalog.equipment[e.equipment]?.label} · {e.primary.map((m) => catalog.muscles[m]?.label).filter(Boolean).join(", ")}
            </div>
          </div>
          <Plus className="w-4 h-4 text-ink4 shrink-0" />
        </button>
      ))}
      {!list.length && <p className="text-ink3 text-sm text-center py-14">Nichts gefunden.</p>}
    </Sheet>
  );
}
