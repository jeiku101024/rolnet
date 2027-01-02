"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** Feature 037: the in-form look. Fills its column, equal options split by a divider, the height and outline of a text field. */
const fillGroup = "flex w-full min-h-11 overflow-hidden rounded-lg p-0";
/** `fill="grid"`: three or four long options wrap into two columns, split by a cross of dividers (the last odd option spans both). */
const gridGroup = "grid w-full grid-cols-2 overflow-hidden rounded-lg p-0";
const gridItem = "min-h-10! rounded-none px-2 [&:nth-of-type(odd)]:border-r [&:nth-of-type(odd)]:border-control-border [&:nth-of-type(n+3)]:border-t [&:nth-of-type(n+3)]:border-control-border [&:last-of-type:nth-of-type(odd)]:col-span-2 [&:last-of-type:nth-of-type(odd)]:border-r-0";
const fillItem = "min-h-10! flex-1 rounded-none px-2 not-first-of-type:border-l not-first-of-type:border-control-border";

/** A two-or-more option segmented control: exactly one option is pressed, and pressing another calls onChange. `fill` is for form rows (feature 037). */
export function SegmentedToggle<T extends string>({ label, value, options, onChange, itemClassName, fill = false }: { label: string; value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (value: T) => void; itemClassName?: string; fill?: boolean | "grid" }) {
  return <ToggleGroup aria-label={label} className={fill === "grid" ? gridGroup : fill ? fillGroup : undefined} value={[value]} onValueChange={(next) => { const picked = next.find((item) => item !== value) as T | undefined; if (picked) onChange(picked); }}>
    {options.map((option) => <ToggleGroupItem key={option.value} value={option.value} disabled={option.disabled} className={fill === "grid" ? `${gridItem} ${itemClassName ?? ""}` : fill ? `${fillItem} ${itemClassName ?? ""}` : itemClassName}>{option.label}</ToggleGroupItem>)}
  </ToggleGroup>;
}
