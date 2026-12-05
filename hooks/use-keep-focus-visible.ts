"use client";

import { useCallback, type FocusEvent } from "react";
import { useCompactHeight } from "@/hooks/use-compact-height";

const FIELDS = new Set(["INPUT", "SELECT", "TEXTAREA"]);

/**
 * On a short screen the on-screen keyboard covers about half the height. Browsers that resize the layout
 * for the keyboard (Android Chrome) need nothing; Safari on iOS does not, so scroll the field being edited
 * to the middle of its scroll area. Spread the returned handler onto a dialog or sheet panel.
 */
export function useKeepFocusVisible() {
  const compact = useCompactHeight();
  return useCallback((event: FocusEvent<HTMLElement>) => {
    if (!compact) return;
    const target = event.target;
    if (!FIELDS.has(target.tagName)) return;
    window.requestAnimationFrame(() => target.scrollIntoView({ block: "center", behavior: "auto" }));
  }, [compact]);
}
