"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

export type IndicatorBox = { x: number; y: number; w: number; h: number };

export type SlidingIndicator = IndicatorBox & {
  /** First measured non-zero width: the indicator's fixed base size, so only `scale` ever changes it. */
  base: number;
  /** False until the first non-zero measurement is painted; transitions stay off until then. */
  ready: boolean;
};

const EMPTY: SlidingIndicator = { x: 0, y: 0, w: 0, h: 0, base: 0, ready: false };

/**
 * Measures the pressed item of a toggle group (the `[data-pressed]` child) so a single indicator can be
 * moved to it with `translate` and `scale`. Re-measures when `value` changes and whenever the group
 * resizes (rotation, font load, label change, wrapping).
 */
export function useSlidingIndicator(ref: RefObject<HTMLElement | null>, value: string | undefined): SlidingIndicator {
  const [state, setState] = useState<SlidingIndicator>(EMPTY);

  useLayoutEffect(() => {
    const group = ref.current;
    if (!group) return;
    let frame = 0;
    const measure = () => {
      const pressed = group.querySelector<HTMLElement>("[data-pressed]");
      if (!pressed || pressed.offsetWidth === 0) return;
      const box = { x: pressed.offsetLeft, y: pressed.offsetTop, w: pressed.offsetWidth, h: pressed.offsetHeight };
      setState((prev) => {
        const base = prev.base || box.w;
        if (prev.x === box.x && prev.y === box.y && prev.w === box.w && prev.h === box.h && prev.base === base) return prev;
        return { ...box, base, ready: prev.ready };
      });
      // Turn transitions on one frame after the first placement so the first display never slides.
      if (!frame) frame = requestAnimationFrame(() => setState((prev) => (prev.ready ? prev : { ...prev, ready: true })));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return () => cancelAnimationFrame(frame);
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [ref, value]);

  return state;
}
