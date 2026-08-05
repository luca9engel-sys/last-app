"use client";

/*
  Anbindung an die freie ExerciseDB-API (oss.exercisedb.dev).

  Warum client-seitig statt vorab eingebettet: der Bilder-CDN dieser
  API blockiert serverseitige/Skript-Abrufe (Bot-Schutz), lässt aber
  echte Browser-Requests durch — das ist bei solchen CDNs üblich.
  Das lässt sich nur im echten Browser verifizieren, nicht aus einer
  Server-Sandbox heraus. Deshalb läuft der Abgleich hier beim
  Nutzer, nicht beim Bauen.

  Strategie:
  - Katalog einmal laden (paginiert), im Browser cachen (24h).
  - Für jede unserer Übungen per Namensabgleich das beste Match
    suchen und die exerciseId merken.
  - Kein Match -> Fallback auf die vorhandenen Fotos. Nichts bricht,
    wenn der Abgleich für eine Übung mal daneben liegt.
*/

const API = "https://oss.exercisedb.dev/api/v1/exercises";
const CACHE_KEY = "last:edb-cache-v1";
const CACHE_TTL = 24 * 60 * 60 * 1000;

const STOP = new Set(["the", "a", "an", "with", "on", "of", "to", "and", "in", "for"]);
const tokens = (s) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w));

function score(aTokens, bTokens) {
  const bSet = new Set(bTokens);
  let hits = 0;
  for (const t of aTokens) if (bSet.has(t)) hits++;
  return hits / Math.max(aTokens.length, bTokens.length);
}

async function fetchAllExercises(onProgress) {
  const items = [];
  let cursor = null;
  let guard = 0;
  while (guard++ < 20) {
    const url = cursor ? `${API}?limit=100&cursor=${cursor}` : `${API}?limit=100`;
    const res = await fetch(url);
    if (!res.ok) break;
    const json = await res.json();
    items.push(...(json.data || []));
    onProgress?.(items.length, json.meta?.total);
    if (!json.meta?.hasNextPage) break;
    cursor = json.meta?.nextCursor;
    if (!cursor) break;
  }
  return items;
}

let memoryCache = null;

export async function loadEdbCatalog() {
  if (memoryCache) return memoryCache;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.at < CACHE_TTL && Array.isArray(parsed.items) && parsed.items.length > 100) {
        memoryCache = parsed.items;
        return memoryCache;
      }
    }
  } catch { /* Cache unlesbar -> neu laden */ }

  const items = await fetchAllExercises();
  memoryCache = items;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items }));
  } catch { /* Speicher voll -> läuft trotzdem, nur ohne Cache */ }
  return items;
}

/* Bestes Match für einen Übungsnamen finden. Gibt null zurück,
   wenn nichts gut genug passt — dann bleibt der bisherige
   Foto-Fallback aktiv. */
export function bestMatch(catalog, name) {
  const want = tokens(name);
  if (!want.length) return null;
  let best = null, bestScore = 0;
  for (const item of catalog) {
    const s = score(want, tokens(item.name));
    if (s > bestScore) { bestScore = s; best = item; }
  }
  return bestScore >= 0.55 ? best : null;
}
