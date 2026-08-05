"use client";
import { useState, useMemo } from "react";
import { Plus, Minus, X, ChevronDown, ChevronUp, ChevronRight, Clock, Sun, Moon, Monitor, Check,
  Palette, Scale, Timer as TimerIcon, Zap, Weight, Database, Gauge,
  Snowflake, Dumbbell, Flame } from "lucide-react";
import ExerciseImage from "../ExerciseImage";
import MuscleMap from "../MuscleMap";
import { Badge, Toggle, Segmented, Stepper, Confirm, GroupList, GroupRow, SectionLabel, Sparkline, fmt, shortDate, catTone } from "../ui";
import { nameOf, BLOCK_KINDS } from "../../lib/data";

/* Titelbild: erste Übung des Hauptteils, nicht des Aufwärmblocks —
   sonst zeigen alle Routinen dasselbe Foto. */
const coverOf = (r, byId) => {
  const strength = (r.blocks || []).find((b) => b.kind === "strength");
  const id = (strength?.items?.[0] || (r.blocks || [])[0]?.items?.[0] || [])[0];
  return byId[id];
};

const BLOCK_ICON = { warmup: Snowflake, strength: Dumbbell, finisher: Flame };

/* ───────────────── Pläne ─────────────────
   Große Fotokarten statt Zeilenliste. Jede Routine bekommt
   Fläche, Bild und ihren Kategorieton — man erkennt den Plan,
   bevor man den Namen liest. Bearbeiten ist ein eigener,
   anders gestalteter Zustand, keine reingequetschte Zeile. */
export function Routines({ routines, setRoutines, catalog, index, onStart, onOpenExercise, onPickFor, onOpenRoutine }) {
  const [open, setOpen] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const byId = useMemo(() => Object.fromEntries(index.map((e) => [e.id, e])), [index]);
  const count = (r) => (r.blocks || []).reduce((n, b) => n + b.items.length, 0);

  const updateItem = (rid, bi, ii, patch) => {
    setRoutines((rs) => rs.map((r) => {
      if (r.id !== rid) return r;
      const blocks = r.blocks.map((b, k) => k !== bi ? b : {
        ...b, items: b.items.map((it, j) => {
          if (j !== ii) return it;
          const [id, sets, reps] = it;
          return [id, patch.sets ?? sets, patch.reps ?? reps];
        })
      });
      return { ...r, blocks };
    }));
  };

  const removeItem = (rid, bi, ii) => {
    setRoutines((rs) => rs.map((r) => {
      if (r.id !== rid) return r;
      const blocks = r.blocks.map((b, k) => k !== bi ? b : { ...b, items: b.items.filter((_, j) => j !== ii) });
      return { ...r, blocks };
    }));
  };

  const moveItem = (rid, bi, ii, dir) => {
    setRoutines((rs) => rs.map((r) => {
      if (r.id !== rid) return r;
      const blocks = r.blocks.map((b) => ({ ...b, items: [...b.items] }));
      const j = ii + dir;
      if (j >= 0 && j < blocks[bi].items.length) {
        const t = blocks[bi].items[ii];
        blocks[bi].items[ii] = blocks[bi].items[j];
        blocks[bi].items[j] = t;
        return { ...r, blocks };
      }
      const nb = bi + dir;
      if (nb < 0 || nb >= blocks.length) return r;
      const [item] = blocks[bi].items.splice(ii, 1);
      if (dir < 0) blocks[nb].items.push(item); else blocks[nb].items.unshift(item);
      return { ...r, blocks };
    }));
  };

  const editing = routines.find((r) => r.id === open);

  /* ── Bearbeiten: eigener Vollbild-Zustand ── */
  if (editing) {
    return (
      <div className="pb-32">
        <header className="sticky top-0 z-30 chrome chrome-edge px-4 py-3 flex items-center gap-3">
          <button onPointerDown={() => setOpen(null)} aria-label="Fertig"
            className="press tap h-9 px-3.5 rounded-full bg-ink text-canvas text-[13px] font-bold">
            Fertig
          </button>
          <div className="flex-1 min-w-0">
            <div className="t-meta text-ink4">Bearbeiten</div>
            <div className="t-title text-[15px] truncate mt-0.5">{editing.name}</div>
          </div>
          <span className="t-num text-[12px] text-ink4 shrink-0">{count(editing)} Übungen</span>
        </header>

        <div className="px-4 pt-5 space-y-6">
          {(editing.blocks || []).map((block, bi) => {
            const meta = BLOCK_KINDS[block.kind] || { label: block.kind };
            const Icon = BLOCK_ICON[block.kind] || Dumbbell;
            return (
              <div key={bi}>
                <div className="flex items-center gap-2.5 mb-2.5 px-1">
                  <Badge icon={Icon} tone="wash" size={24} />
                  <span className="t-title text-[14.5px]">{meta.label}</span>
                  <span className="text-ink4 text-[12px]">{block.items.length}</span>
                </div>
                <div className="space-y-2 stag">
                  {block.items.map(([id, sets, reps], ii) => {
                    const ex = byId[id];
                    if (!ex) return null;
                    const dur = ex.metric === "duration";
                    return (
                      <div key={ii} className="glist p-3" style={{ "--rule-inset": "0px" }}>
                        <div className="flex items-center gap-3 mb-3">
                          <div className="flex flex-col shrink-0">
                            <button onPointerDown={() => moveItem(editing.id, bi, ii, -1)} aria-label="Nach oben"
                              disabled={bi === 0 && ii === 0}
                              className="press-sm tap w-7 h-6 grid place-items-center text-ink4 disabled:opacity-20">
                              <ChevronUp className="w-4 h-4" strokeWidth={2.4} />
                            </button>
                            <button onPointerDown={() => moveItem(editing.id, bi, ii, 1)} aria-label="Nach unten"
                              disabled={bi === (editing.blocks?.length ?? 1) - 1 && ii === block.items.length - 1}
                              className="press-sm tap w-7 h-6 grid place-items-center text-ink4 disabled:opacity-20">
                              <ChevronDown className="w-4 h-4" strokeWidth={2.4} />
                            </button>
                          </div>
                          <ExerciseImage images={ex.images} name={ex.name} alt="" still variant="thumb"
                            className="w-11 h-11 shrink-0" rounded="rounded-[10px]" />
                          <button onPointerDown={() => onOpenExercise(id)}
                            className="tap flex-1 min-w-0 text-left">
                            <div className="text-[14px] font-semibold truncate">{nameOf(ex)}</div>
                            <div className="text-ink4 text-[11.5px] mt-0.5">{catalog.equipment[ex.equipment]?.label}</div>
                          </button>
                          <button onPointerDown={() => removeItem(editing.id, bi, ii)} aria-label="Entfernen"
                            className="press-sm tap w-8 h-8 rounded-lg grid place-items-center text-ink4 shrink-0">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 min-w-0">
                            <Stepper compact value={sets} min={1} unit="Sätze"
                              onChange={(v) => updateItem(editing.id, bi, ii, { sets: v })} />
                            <div className="t-meta text-ink4 text-center mt-1.5">Sätze</div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <Stepper compact value={reps} min={1} step={dur ? 5 : 1}
                              unit={dur ? "Sekunden" : "Wiederholungen"}
                              onChange={(v) => updateItem(editing.id, bi, ii, { reps: v })} />
                            <div className="t-meta text-ink4 text-center mt-1.5">{dur ? "Sek" : "Wdh"}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {!block.items.length && (
                    <p className="text-ink4 text-[12.5px] px-1 py-2">Noch keine Übung in diesem Block.</p>
                  )}
                </div>
              </div>
            );
          })}

          <button onPointerDown={() => onPickFor(editing.id)}
            className="press tap w-full h-12 rounded-xl border border-dashed border-edge text-ink3 text-[13.5px] font-semibold flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" /> Übung hinzufügen
          </button>
        </div>
      </div>
    );
  }

  /* ── Übersicht: große Fotokarten ── */
  return (
    <div className="pb-32">
      <header className="px-5 pt-12 pb-5">
        <p className="t-meta text-ink4">Deine Routinen</p>
        <h1 className="t-display text-[34px] mt-2">Pläne</h1>
      </header>

      <div className="px-4 space-y-3 stag">
        {routines.map((r) => {
          const first = coverOf(r, byId);
          const muscles = [...new Set((r.blocks || []).flatMap((b) => b.items).flatMap(([id]) => byId[id]?.primary || []))];
          const tone = catTone(r.id);
          return (
            <div key={r.id} className="relative rounded-2xl overflow-hidden shadow-1">
              <button onPointerDown={() => onOpenRoutine(r.id)}
                className="press tap relative block w-full aspect-[2/1] text-left">
                <ExerciseImage images={first?.images || []} name={first?.name || ""} alt=""
                  variant="hero" rounded="rounded-none" className="absolute inset-0 w-full h-full" still />
                <span className="absolute inset-0 z-[3]"
                  style={{ background: "linear-gradient(to top, rgb(0 0 0 / .88) 0%, rgb(0 0 0 / .3) 50%, rgb(0 0 0 / .1) 100%)" }} />
                <span className="absolute left-0 top-0 bottom-0 w-[3px] z-[4]"
                  style={{ background: `rgb(${tone})` }} />

                <div className="absolute right-3 top-3 z-[4] opacity-90">
                  <MuscleMap primary={muscles} size={30} views={["front"]} onDark />
                </div>

                <div className="absolute inset-x-0 bottom-0 z-[4] p-4">
                  <div className="t-title text-[24px] text-white leading-none">{r.name}</div>
                  <div className="text-white/65 text-[12.5px] mt-2 font-medium">
                    {count(r)} Übungen · {r.subtitle}
                  </div>
                </div>
              </button>

              <div className="flex gap-1.5 p-2.5 bg-surface">
                <button onPointerDown={() => setOpen(r.id)}
                  className="press tap flex-1 h-10 rounded-xl recess text-[13px] font-semibold">
                  Bearbeiten
                </button>
                <button onPointerDown={() => onStart(r)} disabled={!count(r)}
                  className="press tap flex-[2] h-10 rounded-xl bg-accent text-accentink text-[13px] font-bold disabled:opacity-35">
                  Starten
                </button>
                <button onPointerDown={() => setConfirmDel(r.id)} aria-label="Routine löschen"
                  className="press tap w-11 h-10 rounded-xl recess grid place-items-center text-ink4">
                  <X className="w-4 h-4" strokeWidth={2.3} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-4 pt-3">
        <button
          onPointerDown={() => setRoutines((rs) => [...rs, {
            id: "r" + Date.now(), name: "Neue Routine", subtitle: "",
            blocks: [{ kind: "warmup", items: [] }, { kind: "strength", items: [] }],
          }])}
          className="press tap w-full h-12 rounded-xl border border-dashed border-edge text-ink4 text-[13.5px] font-semibold flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" /> Routine anlegen
        </button>
      </div>

      <Confirm open={!!confirmDel} onClose={() => setConfirmDel(null)}
        onConfirm={() => { setRoutines((rs) => rs.filter((r) => r.id !== confirmDel)); setConfirmDel(null); }}
        title="Routine löschen?" body="Der Plan wird entfernt. Aufgezeichnete Einheiten bleiben im Verlauf."
        confirmLabel="Löschen" danger />
    </div>
  );
}

/* ───────────────── Verlauf ─────────────────
   Mit echtem Trendverlauf statt nur Zahlen. Die Sparkline ist
   der einzige Ort, an dem sich hier etwas bewegt — sie zeichnet
   sich einmal beim Erscheinen, danach ist sie ruhig. */
export function History({ history, settings }) {
  const months = useMemo(() => {
    const m = new Map();
    for (const s of history) {
      const key = new Date(s.startedAt).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(s);
    }
    return [...m.entries()];
  }, [history]);

  const volOf = (s) => s.entries.reduce((v, e) => v + e.sets.reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0), 0);

  const totals = useMemo(() => {
    const vol = history.reduce((a, s) => a + volOf(s), 0);
    const sets = history.reduce((a, s) => a + s.entries.reduce((n, e) => n + e.sets.length, 0), 0);
    const time = history.reduce((a, s) => a + (s.endedAt - s.startedAt), 0);
    return { vol, sets, time };
  }, [history]);

  // Volumen je Einheit, chronologisch — die letzten 12
  const trend = useMemo(
    () => [...history].reverse().slice(-12).map(volOf),
    [history]);

  return (
    <div className="pb-32">
      <header className="px-5 pt-12 pb-6">
        <p className="t-meta text-ink4">Auswertung</p>
        <h1 className="t-display text-[34px] mt-2">Fortschritt</h1>
      </header>

      {!history.length ? (
        <div className="text-center py-16 px-8">
          <Clock className="w-7 h-7 text-ink4 mx-auto mb-3" strokeWidth={1.8} />
          <p className="text-ink3 text-[13.5px] leading-relaxed">
            Beendete Workouts landen hier — mit Verlauf, Volumen und Bestwerten.
          </p>
        </div>
      ) : (
        <>
          {/* Trend */}
          <section className="px-4 pb-7">
            <div className="glist px-4 pt-4 pb-2" style={{ "--rule-inset": "0px" }}>
              <div className="flex items-end justify-between mb-1">
                <div>
                  <div className="t-meta text-ink4 mb-2">Volumen je Einheit</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="t-num text-[32px] font-bold leading-none">{fmt(trend[trend.length - 1] || 0)}</span>
                    <span className="text-[13px] text-ink4 font-semibold">{settings.unit}</span>
                  </div>
                </div>
                <span className="text-ink4 text-[11.5px] pb-1">letzte {trend.length}</span>
              </div>
              <Sparkline points={trend} height={72} />
            </div>
          </section>

          {/* Summen */}
          <section className="px-4 pb-7">
            <div className="glist grid grid-cols-3" style={{ "--rule-inset": "0px" }}>
              {[[fmt(totals.vol), settings.unit, "Gesamt"],
                [fmt(totals.sets), "", "Sätze"],
                [Math.round(totals.time / 3600000), "h", "Zeit"]].map(([v, u, l], i) => (
                <div key={l} className={`px-3 py-4 text-center ${i < 2 ? "border-r border-edgesoft" : ""}`}>
                  <div className="t-num text-[18px] font-bold leading-none">
                    {v}<span className="text-[11px] font-normal text-ink4 ml-0.5">{u}</span>
                  </div>
                  <div className="t-meta text-ink4 mt-2">{l}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Einheiten */}
          {months.map(([label, items]) => (
            <section key={label} className="pb-6">
              <SectionLabel>{label}</SectionLabel>
              <div className="px-4">
                <GroupList inset={16} stagger>
                  {items.map((s) => {
                    const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
                    return (
                      <GroupRow key={s.id}>
                        <div className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5 mb-2">
                            <span className="w-[3px] h-[12px] rounded-full shrink-0"
                              style={{ background: `rgb(${catTone(s.routineId)})` }} />
                            <span className="t-title text-[15px] flex-1 truncate">{s.name}</span>
                            <span className="text-ink4 text-[11.5px]">
                              {new Date(s.startedAt).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 text-[12.5px] pl-[13px]">
                            <span className="t-num font-bold">{Math.round((s.endedAt - s.startedAt) / 60000)}
                              <span className="text-ink4 font-normal ml-0.5">min</span></span>
                            <span className="w-[3px] h-[3px] rounded-full bg-ink4/40" />
                            <span className="t-num font-bold">{sets}<span className="text-ink4 font-normal ml-1">Sätze</span></span>
                            <span className="w-[3px] h-[3px] rounded-full bg-ink4/40" />
                            <span className="t-num font-bold">{fmt(volOf(s))}
                              <span className="text-ink4 font-normal ml-0.5">{settings.unit}</span></span>
                          </div>
                        </div>
                      </GroupRow>
                    );
                  })}
                </GroupList>
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

/* ───────────────── Einstellungen ───────────────── */
export function Settings({ settings, setSettings, onResetData }) {
  const [confirmReset, setConfirmReset] = useState(false);

  // Rows mit einem breiten Mehrfach-Segmented (3+ Optionen) und langem
  // Hinweistext gequetscht nebeneinander zu zwingen, drückt die Label-
  // Spalte auf Handybreite auf null zusammen — der Hinweistext bricht
  // dann Wort für Wort um, und die Steuerung landet mittendrin, weil
  // items-center sie in dieser überlangen Zeile vertikal zentriert.
  // Für breite Controls deshalb: Label+Hinweis oben, Control in voller
  // Breite darunter — kein Quetschen, keine Überlappung mehr möglich.
  const Row = ({ icon, label, hint, children, last, stack }) => (
    <div className="px-4 py-3">
      <div className={`flex items-center gap-3.5 ${stack ? "mb-3" : ""}`}>
        {icon && <Badge icon={icon} tone="wash" size={30} round={false} />}
        <div className="flex-1 min-w-0">
          <div className="text-[14.5px] font-semibold">{label}</div>
          {hint && <div className="text-ink4 text-[12px] mt-0.5 leading-snug">{hint}</div>}
        </div>
        {!stack && children}
      </div>
      {stack && <div className="pl-[45px]">{children}</div>}
    </div>
  );

  const Group = ({ title, children }) => (
    <section className="px-4 pt-7">
      <div className="t-meta text-ink4 px-1 pb-2.5">{title}</div>
      <div className="glist" style={{ "--rule-inset": "60px" }}>{children}</div>
    </section>
  );

  return (
    <div className="pb-32">
      <header className="px-5 pt-12 pb-2">
        <h1 className="t-display text-[36px]">Mehr</h1>
      </header>

      <Group title="Darstellung">
        <Row icon={Palette} label="Erscheinungsbild" hint="Folgt dem System, wenn Auto gewählt ist" stack last>
          <Segmented size="sm" value={settings.theme}
            onChange={(v) => setSettings({ ...settings, theme: v })}
            options={[["light", "Hell", Sun], ["dark", "Dunkel", Moon], ["system", "Auto", Monitor]]} />
        </Row>
      </Group>

      <Group title="Training">
        <Row icon={Scale} label="Einheit">
          <Segmented size="sm" value={settings.unit}
            onChange={(v) => setSettings({ ...settings, unit: v })}
            options={[["kg", "kg"], ["lb", "lb"]]} />
        </Row>
        <Row icon={TimerIcon} label="Pausenlänge" hint="Standard nach jedem Satz" stack>
          <Segmented size="sm" value={settings.restDefault}
            onChange={(v) => setSettings({ ...settings, restDefault: v })}
            options={[[60, "60s"], [90, "90s"], [120, "2m"], [180, "3m"]]} />
        </Row>
        <Row icon={Zap} label="Pause automatisch" hint="Startet, sobald ein Satz eingetragen wird">
          <Toggle checked={settings.autoRest} label="Pause automatisch starten"
            onChange={(v) => setSettings({ ...settings, autoRest: v })} />
        </Row>
        <Row icon={Gauge} label="RIR erfassen" hint="Reps in Reserve als drittes Feld je Satz">
          <Toggle checked={settings.trackRir} label="RIR erfassen"
            onChange={(v) => setSettings({ ...settings, trackRir: v })} />
        </Row>
        <Row icon={Weight} label="Stangengewicht" hint="Für den Scheibenrechner" last>
          <Segmented size="sm" value={settings.barWeight}
            onChange={(v) => setSettings({ ...settings, barWeight: v })}
            options={[[20, "20"], [15, "15"], [10, "10"]]} />
        </Row>
      </Group>

      <Group title="Daten">
        <button onClick={() => setConfirmReset(true)}
          className="tap w-full flex items-center gap-3.5 px-4 py-3 text-left active:bg-recess transition-colors">
          <Badge icon={Database} tone="danger" size={30} round={false} />
          <span className="text-[14.5px] font-semibold text-danger">Alle Daten löschen</span>
        </button>
      </Group>

      <p className="text-ink4 text-[11.5px] leading-[1.6] px-5 pt-7">
        Übungskatalog: free-exercise-db, Public Domain — 873 Übungen mit Anleitungen.<br />
        Daten liegen aktuell lokal im Browser.
      </p>

      <Confirm open={confirmReset} onClose={() => setConfirmReset(false)}
        onConfirm={() => { setConfirmReset(false); onResetData(); }}
        title="Alle Daten löschen?"
        body="Routinen, Verlauf und Bestleistungen werden entfernt. Das lässt sich nicht rückgängig machen."
        confirmLabel="Löschen" danger />
    </div>
  );
}
