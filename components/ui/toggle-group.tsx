"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { useSlidingIndicator, type IndicatorBox } from "@/hooks/use-sliding-indicator";
import { cn } from "@/lib/utils";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** The yellow selected-option indicator: one element that glides between options (translate and scale only). */
function ToggleGroup({ className, children, ...props }: ToggleGroupPrimitive.Props) {
  const ref = useRef<HTMLDivElement>(null);
  const valueKey = Array.isArray(props.value) ? props.value.join("|") : undefined;
  const { x, y, w, h, base, ready } = useSlidingIndicator(ref, valueKey);
  const [reduced, setReduced] = useState(false);
  const [ghost, setGhost] = useState<IndicatorBox | null>(null);
  const previous = useRef<IndicatorBox | null>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(REDUCED_MOTION);
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Reduced motion: no travel. Keep the old box as a ghost that fades out while the new indicator fades in.
  useEffect(() => {
    if (w === 0) return;
    const last = previous.current;
    previous.current = { x, y, w, h };
    if (reduced && ready && last && (last.x !== x || last.y !== y || last.w !== w || last.h !== h)) setGhost(last);
  }, [x, y, w, h, ready, reduced]);

  const boxStyle = { "--seg-x": `${x}px`, "--seg-y": `${y}px`, "--seg-w": `${w}px`, "--seg-h": `${h}px`, "--seg-base": `${base || 1}px` } as CSSProperties;
  const ghostStyle = ghost ? ({ "--seg-x": `${ghost.x}px`, "--seg-y": `${ghost.y}px`, "--seg-w": `${ghost.w}px`, "--seg-h": `${ghost.h}px`, "--seg-base": `${base || 1}px` } as CSSProperties) : undefined;

  return <ToggleGroupPrimitive ref={ref} data-slot="toggle-group" className={cn("relative inline-flex rounded-md border border-control-border bg-surface p-0.5", className)} {...props}>
    {w > 0 ? <span key={reduced ? valueKey : "indicator"} aria-hidden="true" data-slot="toggle-group-indicator" data-ready={ready} data-swap={ghost ? "true" : undefined} className="seg-indicator" style={boxStyle} /> : null}
    {ghost ? <span key={`ghost-${ghost.x}-${ghost.y}`} aria-hidden="true" data-slot="toggle-group-ghost" className="seg-ghost" style={ghostStyle} onAnimationEnd={() => setGhost(null)} /> : null}
    {children}
  </ToggleGroupPrimitive>;
}

function ToggleGroupItem({ className, ...props }: TogglePrimitive.Props) {
  return <TogglePrimitive data-slot="toggle-group-item" className={cn("touch-target relative z-10 inline-flex items-center justify-center rounded-sm px-4 text-body-sm font-semibold text-ink hover:bg-brand-soft data-pressed:text-brand-dark", className)} {...props} />;
}

export { ToggleGroup, ToggleGroupItem };
