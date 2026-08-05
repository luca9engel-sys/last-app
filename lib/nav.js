"use client";
import { useState, useCallback, useRef } from "react";

/*
  Echter Navigations-Stack statt Zustands-Umschalten.

  Der Unterschied ist nicht kosmetisch: jeder Drill-down ist ein
  eigener Eintrag mit eigenem Scroll-Zustand. Zurück poppt vom
  Stapel, statt "zeig wieder was anderes". Das ist die Grundlage
  dafür, dass sich Tiefe wie Tiefe anfühlt.

  Übergänge laufen über die native View Transitions API. Kein
  Zusatzpaket, kein Bundle-Gewicht. Wo der Browser sie nicht
  kennt, springt der Screen einfach um — kein Fehler, kein
  kaputtes Layout.
*/

const canTransition = () =>
  typeof document !== "undefined" && typeof document.startViewTransition === "function";

export function useNavStack(initial) {
  const [stack, setStack] = useState([initial]);
  const scrollMemory = useRef(new Map());

  const run = useCallback((direction, mutate) => {
    // Scrollposition der aktuellen Ebene merken
    const key = JSON.stringify(stack[stack.length - 1]);
    scrollMemory.current.set(key, window.scrollY);

    const apply = () => {
      document.documentElement.dataset.nav = direction;
      mutate();
    };

    if (canTransition()) {
      document.startViewTransition(() => {
        apply();
      });
    } else {
      apply();
    }
  }, [stack]);

  const push = useCallback((screen) => {
    run("forward", () => {
      setStack((s) => [...s, screen]);
      requestAnimationFrame(() => window.scrollTo(0, 0));
    });
  }, [run]);

  const pop = useCallback(() => {
    run("back", () => {
      setStack((s) => {
        const next = s.length > 1 ? s.slice(0, -1) : s;
        const key = JSON.stringify(next[next.length - 1]);
        const y = scrollMemory.current.get(key) ?? 0;
        requestAnimationFrame(() => window.scrollTo(0, y));
        return next;
      });
    });
  }, [run]);

  const reset = useCallback((screen) => {
    run("back", () => {
      setStack([screen]);
      requestAnimationFrame(() => window.scrollTo(0, 0));
    });
  }, [run]);

  const replace = useCallback((screen) => {
    run("forward", () => {
      setStack((s) => [...s.slice(0, -1), screen]);
      requestAnimationFrame(() => window.scrollTo(0, 0));
    });
  }, [run]);

  return {
    current: stack[stack.length - 1],
    depth: stack.length,
    canGoBack: stack.length > 1,
    push, pop, reset, replace,
  };
}

/* Shared-Element: dasselbe Bild in Liste und Detail bekommt
   denselben Namen — der Browser morpht dazwischen. */
export const shared = (name) =>
  canTransition() ? { style: { viewTransitionName: name } } : {};
