"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftOpenIcon } from "lucide-react";
import { BrandLogo } from "@/components/navigation/brand-logo";
import { LogoutButton } from "@/components/navigation/logout-button";
import type { NavigationGroup } from "@/lib/navigation/items";
import { isDestinationActive } from "@/lib/navigation/items";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const railButton = "touch-target inline-flex w-full items-center justify-center rounded-md border-l-4 border-transparent text-muted outline-none transition-colors hover:bg-brand-soft hover:text-ink focus-visible:ring-2 focus-visible:ring-focus";

/**
 * The compact-height (landscape phone) navigation: one icon per destination, always visible.
 * The top button opens the full labelled menu, which also holds the user's name, role and Logout.
 */
export function NavigationRail({ groups, homeHref, onExpand }: { groups: NavigationGroup[]; homeHref: string; onExpand: () => void }) {
  const pathname = usePathname();

  return (
    <TooltipProvider>
      <nav
        aria-label="Primary navigation"
        className="flex h-dvh w-(--rail-width) shrink-0 flex-col items-center gap-1 overflow-y-auto overflow-x-hidden border-r border-rule bg-surface py-1 text-ink rail-safe"
        data-slot="navigation-rail"
      >
        <Link aria-label="ROLNET home" className="touch-target inline-flex w-full shrink-0 items-center justify-center" href={homeHref}>
          <BrandLogo variant="mark" className="h-6 w-auto" />
        </Link>
        <button aria-label="Open navigation" className={cn(railButton, "shrink-0")} onClick={(event) => { event.currentTarget.focus(); onExpand(); }} type="button">
          <PanelLeftOpenIcon aria-hidden="true" className="size-5" />
        </button>
        <ul className="grid w-full gap-1 border-t border-rule pt-1">
          {groups.flatMap((group) => group.destinations).map((destination) => {
            const active = isDestinationActive(pathname, destination);
            const Icon = destination.icon;
            return (
              <li key={destination.id}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Link
                        aria-current={active ? "page" : undefined}
                        aria-label={destination.label}
                        className={cn(railButton, active && "border-brand bg-brand-soft text-brand-dark")}
                        data-active={active ? "true" : "false"}
                        href={destination.href}
                      />
                    }
                  >
                    <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
                  </TooltipTrigger>
                  <TooltipContent>{destination.label}</TooltipContent>
                </Tooltip>
              </li>
            );
          })}
        </ul>
        <div className="mt-auto w-full shrink-0 border-t border-rule px-1 pt-1">
          <LogoutButton iconOnly />
        </div>
      </nav>
    </TooltipProvider>
  );
}
