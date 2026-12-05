"use client";

import { useSyncExternalStore } from "react";
import { fleetTimeZone } from "@/lib/dates/fleet-date";

// One shared ticker: snapshots are whole seconds so React only re-renders when the display changes.
function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}
const currentSecond = () => Math.floor(Date.now() / 1000);
const serverSnapshot = () => 0;

const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: fleetTimeZone(), weekday: "short", month: "short", day: "numeric", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-PH", { timeZone: fleetTimeZone(), hour: "numeric", minute: "2-digit", second: "2-digit" });

export function HeaderClock({ className }: { className?: string }) {
  const second = useSyncExternalStore(subscribe, currentSecond, serverSnapshot);
  // Render nothing on the server and first paint so the clock never causes a hydration mismatch.
  if (second === 0) return null;
  const now = new Date(second * 1000);
  return (
    <time className={className} dateTime={now.toISOString()} aria-label={`${dateFormat.format(now)}, ${timeFormat.format(now)}`}>
      <span>{dateFormat.format(now)}</span>
      <span aria-hidden="true" > · </span>
      <span className="tabular-nums text-ink">{timeFormat.format(now)}</span>
    </time>
  );
}
