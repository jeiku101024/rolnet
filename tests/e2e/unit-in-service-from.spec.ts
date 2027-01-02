import { test, expect, type Page } from "@playwright/test";

// Spec 038, in demo mode at 360 px (playwright.config.ts): the In service from date on the Add unit form,
// the unit page and the owner's "Set all start dates" dialog. The database rules are covered by pgTAP
// (supabase/tests/constraints/490_unit_in_service_from.sql); the board rules by tests/unit/*-board.test.ts.

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("Unit In service from (spec 038)", () => {
  test("the Add unit form shows the date, pre-filled with today, without sideways scroll", async ({ page }) => {
    await page.goto("/units");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Add a unit" }).click();
    const dialog = page.getByRole("dialog", { name: "Add a unit" });
    const field = dialog.getByLabel(/^In service from/);
    await expect(field).toBeVisible();
    const [value, max] = await Promise.all([field.inputValue(), field.getAttribute("max")]);
    expect(value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(max).toBe(value);
    await noSidewaysScroll(page);
  });

  test("the Set all start dates dialog opens and fits the phone", async ({ page }) => {
    await page.goto("/units");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Set all start dates" }).click();
    const dialog = page.getByRole("dialog", { name: "Set all start dates" });
    await expect(dialog.getByLabel(/^In service from/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Preview" })).toBeVisible();
    await noSidewaysScroll(page);
  });

  test("the units list and a unit page show the start date", async ({ page }) => {
    await page.goto("/units");
    await expect(page.getByRole("columnheader", { name: "In service from" })).toBeVisible();
    await page.locator("tbody tr").first().getByRole("link").first().click();
    await expect(page.getByText("In service from").first()).toBeVisible();
    await noSidewaysScroll(page);
  });
});
