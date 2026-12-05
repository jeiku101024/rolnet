"use client";

import { useSyncExternalStore } from "react";

/** Screens this tall or shorter (phones turned sideways) get the compact layout. Keep equal to the `short` variant in app/globals.css. */
export const COMPACT_HEIGHT_PX = 500;
const QUERY = `(max-height: ${COMPACT_HEIGHT_PX}px)`;

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const snapshot = () => window.matchMedia(QUERY).matches;
const serverSnapshot = () => false;

/** True while the viewport is 500 px tall or less. False on the server and during hydration. */
export function useCompactHeight() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
