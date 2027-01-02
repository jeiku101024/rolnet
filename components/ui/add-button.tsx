import type { ComponentProps } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Feature 036: the "Add …" action of a list. On phones it is a 44 px plus icon so the search box can
 * use the row; from `sm` up (or with `labelled`) it shows its text. The full name is always available
 * to assistive tech and as a tooltip. Use it as a `render` target of a dialog trigger.
 */
export function AddButton({ label, labelled = false, className, ...props }: ComponentProps<typeof Button> & { label: string; labelled?: boolean }) {
  return <Button type="button" title={label} className={cn(!labelled && "max-sm:size-11 max-sm:px-0", className)} {...props}>
    <Plus aria-hidden="true" size={16} /><span className={labelled ? undefined : "max-sm:sr-only"}>{label}</span>
  </Button>;
}
