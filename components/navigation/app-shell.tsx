"use client";

import type { ReactNode } from "react";
import { BrandLogo } from "@/components/navigation/brand-logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionProfile } from "@/lib/auth/guards";
import { isApproved } from "@/lib/permissions/roles";
import { AppSidebar } from "@/components/navigation/app-sidebar";
import { PublicNav } from "@/components/navigation/public-nav";
import { LogoutButton } from "@/components/navigation/logout-button";
import { HeaderClock } from "@/components/navigation/header-clock";
import { ThemeToggle } from "@/components/navigation/theme-toggle";
import { useCompactHeight } from "@/hooks/use-compact-height";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

const publicAuthPaths = new Set(["/login", "/register"]);

export function AppShell({ children, profile, superAdmin = false }: { children: ReactNode; profile: SessionProfile | null; superAdmin?: boolean }) {
  const pathname = usePathname();
  const compact = useCompactHeight();
  const headerHidden = useHideOnScroll(compact);
  const authenticated = Boolean(profile && isApproved(profile.accountStatus) && !publicAuthPaths.has(pathname));

  if (!authenticated || !profile) {
    return (
      <div className="flex min-h-dvh min-w-0 flex-col bg-canvas">
        <header className="border-b border-rule bg-surface">
          <div className="layout-shell flex min-h-16 min-w-0 items-center justify-between gap-2 py-2 short:min-h-(--shell-header-height-short) short:py-0">
            <Link aria-label="ROLNET home" className="touch-target inline-flex shrink-0 items-center" href="/">
              <BrandLogo variant="mark" className="logo-mark" priority />
            </Link>
            <div className="flex min-w-0 items-center gap-1">{superAdmin ? <div className="shrink-0"><LogoutButton /></div> : <PublicNav />}<ThemeToggle /></div>
          </div>
        </header>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar profile={profile} />
      <SidebarInset className="min-h-dvh bg-canvas">
        <header
          className="sticky top-0 z-20 border-b border-rule bg-surface/95 backdrop-blur-sm transition-transform duration-(--motion-enter) ease-(--motion-ease-out) motion-reduce:transition-none short:data-[hidden=true]:-translate-y-full short:data-[hidden=true]:focus-within:translate-y-0"
          data-hidden={headerHidden ? "true" : "false"}
          data-slot="app-header"
        >
          <div className="layout-shell grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 py-2 md:flex md:h-(--shell-header-height) md:justify-between md:py-0 short:flex short:h-(--shell-header-height-short) short:min-h-0 short:justify-end short:py-0">
            <div className="flex items-center gap-2 short:hidden"><SidebarTrigger /></div>
            <Link aria-label="ROLNET home" className="touch-target inline-flex items-center justify-center md:hidden short:hidden" href="/">
              <BrandLogo variant="horizontal" className="logo-horizontal" priority />
            </Link>
            <div className="flex items-center justify-end gap-3"><HeaderClock className="hidden whitespace-nowrap text-body-sm font-medium text-muted md:block short:block short:text-label" /><ThemeToggle /></div>
          </div>
        </header>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
