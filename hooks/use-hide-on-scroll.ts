"use client";

import { useEffect, useState } from "react";

const TRAVEL_PX = 8;
const TOP_PX = 40;

/**
 * True after the user scrolls down away from the top of the page; false when they scroll up, are near
 * the top, or `enabled` is false. Movements under 8 px are ignored so the bar does not jitter.
 */
export function useHideOnScroll(enabled: boolean) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= TOP_PX) {
        setHidden(false);
        last = y;
        return;
      }
      if (Math.abs(y - last) < TRAVEL_PX) return;
      setHidden(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      setHidden(false);
    };
  }, [enabled]);

  return enabled && hidden;
}
