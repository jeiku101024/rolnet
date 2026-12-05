import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MinimalSkeleton } from "@/components/ui/skeleton";
import { PagedListPageSkeleton, TablePageSkeleton } from "@/components/skeletons/list-skeletons";
import { DailyBoardSkeleton } from "@/components/skeletons/board-skeletons";
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton";
import { SinkingFundSkeleton } from "@/components/skeletons/sinking-fund-skeletons";
import { DocumentsSkeleton } from "@/components/skeletons/documents-skeleton";
import { DriverDetailSkeleton, ForbiddenSkeleton, ParticipantDetailSkeleton, RemittanceDetailSkeleton, UnitDetailSkeleton } from "@/components/skeletons/detail-skeletons";
import LoginLoading from "@/app/(auth)/login/loading";
import RegisterLoading from "@/app/(auth)/register/loading";
import { pageContext } from "@/lib/navigation/page-context";

const skeletons: Record<string, ReactElement> = {
  "table list": <TablePageSkeleton eyebrow="Fleet register" title="Units" withAction />,
  "paged list": <PagedListPageSkeleton eyebrow="Accountability" title="Audit history" />,
  "daily board": <DailyBoardSkeleton eyebrow="Daily income" title="Remittances" />,
  dashboard: <DashboardSkeleton />,
  "sinking fund": <SinkingFundSkeleton />,
  documents: <DocumentsSkeleton />,
  "unit detail": <UnitDetailSkeleton />,
  "driver detail": <DriverDetailSkeleton />,
  "remittance detail": <RemittanceDetailSkeleton />,
  "participant detail": <ParticipantDetailSkeleton />,
  forbidden: <ForbiddenSkeleton />,
  minimal: <MinimalSkeleton />,
};

describe("page skeletons (feature 025)", () => {
  for (const [name, element] of Object.entries(skeletons)) {
    it(`${name}: one busy root, one status, no interactive elements, no 'Loading…' text`, () => {
      const { container } = render(element);
      const root = container.querySelector("section.workspace");
      expect(root).toHaveAttribute("aria-busy", "true");
      expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
      expect(container.querySelector("a, button, input, select, textarea, [tabindex]")).toBeNull();
      expect(container.textContent).not.toContain("Loading…");
      for (const block of container.querySelectorAll("[data-skeleton]")) {
        expect(block).toHaveAttribute("aria-hidden", "true");
        expect(block.className).toContain("motion-reduce:animate-none");
      }
    });
  }

  it("shows the real eyebrow and title that page-context defines", () => {
    const { container } = render(<DashboardSkeleton />);
    expect(container.querySelector("h1")?.textContent).toBe(pageContext.dashboard.title);
    expect(container.querySelector("header p")?.textContent).toBe(pageContext.dashboard.eyebrow);
  });

  it("login and register render nothing (the auth layout already shows the card)", () => {
    expect(LoginLoading()).toBeNull();
    expect(RegisterLoading()).toBeNull();
  });
});

// Feature 027 (FR-018): the card skeleton uses the same grid class as the loaded card pages, so landscape columns match and nothing jumps.
describe("card skeleton grid", () => {
  it("uses the shared board-grid class", () => {
    const { container } = render(<DailyBoardSkeleton eyebrow="Operations" title="Remittances" />);
    expect(container.querySelector(".board-grid")).not.toBeNull();
  });
});
