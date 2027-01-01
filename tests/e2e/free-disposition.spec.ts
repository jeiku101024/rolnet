import { test, expect, type Page } from "@playwright/test";

// Feature 031, in demo mode (360 px phone). Demo mode refuses saves, so this covers what the card and the List
// view show; saving and reversing a Free day are covered by supabase/tests/constraints/470_free_disposition.sql
// and the quickstart walkthrough. ROLNET-4 is an unrecorded card; the demo data holds one Free record.

const card = (page: Page, name: string) => page.getByRole("article", { name, exact: true });
const overflow = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth);

test.describe("free disposition", () => {
  test("shows the green Free tag, blocks the payment and zeroes allowance and deposit", async ({ page }) => {
    await page.goto("/remittances");
    const unrecorded = card(page, "ROLNET-4");
    const payment = unrecorded.getByLabel(/^Payment received/);
    await payment.fill("50");
    await unrecorded.getByLabel(/^Disposition/).selectOption("free");
    await expect(unrecorded.locator("span.status-badge", { hasText: "Free" })).toBeVisible();
    await expect(unrecorded).not.toContainText("₱180.00");
    await expect(payment).toBeDisabled();
    await expect(payment).toHaveValue("");
    await expect(unrecorded).toContainText("Nothing to remit on a free day.");
    await expect(unrecorded.locator("dd").first()).toContainText("₱0.00");
    await expect(unrecorded.locator("dd").nth(1)).toContainText("₱0.00");
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  test("restores the rental and the payment field when another disposition is chosen", async ({ page }) => {
    await page.goto("/remittances");
    const unrecorded = card(page, "ROLNET-4");
    await unrecorded.getByLabel(/^Disposition/).selectOption("free");
    await unrecorded.getByLabel(/^Disposition/).selectOption("returned");
    await expect(unrecorded).toContainText("₱180.00");
    await expect(unrecorded.getByLabel(/^Payment received/)).toBeEnabled();
    await expect(unrecorded.locator("dd").first()).toContainText("₱40.00");
  });

  test("keeps the Free tag readable in dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/remittances");
    const unrecorded = card(page, "ROLNET-4");
    await unrecorded.getByLabel(/^Disposition/).selectOption("free");
    await expect(unrecorded.locator("span.status-badge", { hasText: "Free" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  test("lists a Free record as Free with nothing owed", async ({ page }) => {
    await page.goto("/remittances?view=list");
    const row = page.getByRole("row").filter({ hasText: "Overnight / overtime" }).first();
    await expect(row).toBeVisible();
    await page.getByRole("searchbox").fill("Free");
    const free = page.getByRole("row").filter({ has: page.locator("span.status-badge", { hasText: "Free" }) });
    await expect(free.first()).toContainText("₱0.00");
    await expect(free.first()).not.toContainText("Owes");
  });
});
