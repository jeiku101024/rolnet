import { test, expect, type Page } from "@playwright/test";

// Feature 033 (add several participants), in demo mode at 360 px (playwright.config.ts). Demo mode refuses writes,
// so saving is checked only for the plain "Demo mode" message; the batch rules are covered by
// tests/unit/participant-batch.test.ts and pgTAP 480_sf_add_participants.sql. A live run against a seeded dev
// database follows specs/033-sf-add-multiple-participants/quickstart.md.

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function openDialog(page: Page) {
  await page.goto("/sinking-fund");
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
  await page.getByRole("button", { name: "Add participant" }).click();
  return page.getByRole("dialog", { name: "Add participant" });
}

test.describe("Add several participants (feature 033)", () => {
  test.describe.configure({ timeout: 90_000 });

  test("has no Notes field and no Clear driver link", async ({ page }) => {
    const dialog = await openDialog(page);
    await expect(dialog.getByLabel(/notes/i)).toHaveCount(0);
    await expect(dialog.getByText(/clear driver/i)).toHaveCount(0);
    await noSidewaysScroll(page);
  });

  test("picking a driver adds a chip, leaves the name box empty, and enables Save", async ({ page }) => {
    const dialog = await openDialog(page);
    await dialog.getByRole("combobox", { name: "Import from drivers" }).click();
    const first = dialog.getByRole("option").first();
    const name = ((await first.textContent()) ?? "").trim();
    await first.click();
    const chips = dialog.getByRole("list", { name: "Drivers to add" });
    await expect(chips.getByRole("listitem")).toHaveCount(1);
    await expect(chips).toContainText(name.split(" ")[0]);
    await expect(dialog.getByLabel("Name 1", { exact: true })).toHaveValue("");
    await expect(dialog.getByRole("button", { name: "Save participant" })).toBeEnabled();
    await dialog.getByRole("button", { name: /^Remove / }).first().click();
    await expect(chips).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Save participant" })).toBeDisabled();
  });

  test("Add all drivers fills the list and Save shows the count", async ({ page }) => {
    const dialog = await openDialog(page);
    await dialog.getByRole("button", { name: "Add all drivers" }).click();
    const count = await dialog.getByRole("list", { name: "Drivers to add" }).getByRole("listitem").count();
    expect(count).toBeGreaterThan(1);
    await expect(dialog.getByRole("button", { name: `Save ${count} participants` })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Add all drivers" })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: `Save ${count} participants` })).toBeInViewport();
    await noSidewaysScroll(page);
  });

  test("typed names: a repeat is flagged and nothing is sent", async ({ page }) => {
    const dialog = await openDialog(page);
    await dialog.getByLabel("Name 1", { exact: true }).fill("Test Person");
    await dialog.getByRole("button", { name: "Add another name" }).click();
    await dialog.getByLabel("Name 2", { exact: true }).fill("test person");
    await dialog.getByRole("button", { name: "Save 2 participants" }).click();
    await expect(dialog.getByText("test person appears more than once in the list.")).toBeVisible();
    await expect(dialog.getByRole("alert").filter({ hasText: "Demo mode" })).toHaveCount(0);
  });
});
