"use client";
import { useState, useEffect } from "react";
import { loadEdbCatalog, bestMatch } from "../lib/edb";

/*
  Übungsdarstellung.

  Bevorzugt ein GIF von ExerciseDB (sauberer, moderner Stil), fällt
  bei fehlendem Match oder blockiertem CDN automatisch auf die
  vorhandenen Fotos aus dem Katalog zurück — inklusive der
  Zwei-Phasen-Überblendung und Duotone-Behandlung von vorher.

  Der EDB-Abgleich läuft einmalig, gecacht, im Hintergrund. Bis er
  fertig ist (oder falls er fehlschlägt), sieht man sofort das
  bestehende Foto — kein Warten, kein Layout-Sprung.
*/
export default function ExerciseImage({
  images = [],
  name = "",
  alt = "",
  className = "",
  rounded = "rounded-lg",
  still = false,
  variant = "thumb",
  preferEdb = true,
  ...rest
}) {
  const [failed, setFailed] = useState(false);
  const [gif, setGif] = useState(null);
  const [gifFailed, setGifFailed] = useState(false);

  useEffect(() => {
    if (!preferEdb || !name) return;
    let alive = true;
    (async () => {
      try {
        const catalog = await loadEdbCatalog();
        if (!alive) return;
        const match = bestMatch(catalog, name);
        if (alive && match?.gifUrl) setGif(match.gifUrl);
      } catch {
        /* Netzwerk oder CDN blockiert -> stiller Fallback aufs Foto */
      }
    })();
    return () => { alive = false; };
  }, [name, preferEdb]);

  const useGif = gif && !gifFailed;
  const has = !useGif && images.length > 0 && !failed;
  const animate = images.length > 1 && !still;

  const filter =
    variant === "hero" ? "ph-hero" :
    variant === "thumb" ? "ph-thumb" :
    "";
  const wrap = variant === "hero" && !useGif ? "tone" : "";

  return (
    <div className={`relative overflow-hidden recess ${rounded} ${wrap} ${className}`} {...rest}>
      {useGif ? (
        <img src={gif} alt={alt} loading="lazy" decoding="async"
          onError={() => setGifFailed(true)}
          className="absolute inset-0 w-full h-full object-cover" />
      ) : has ? (
        <>
          <img src={images[0]} alt={alt} loading="lazy" decoding="async"
            onError={() => setFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover ${filter}`} />
          {animate && (
            <img src={images[1]} alt="" aria-hidden="true" loading="lazy" decoding="async"
              className={`phase-b absolute inset-0 w-full h-full object-cover ${filter}`} />
          )}
        </>
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 24 24" className="w-1/3 h-1/3 text-ink4" fill="none"
            stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10" />
          </svg>
        </div>
      )}
    </div>
  );
}
