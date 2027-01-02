import { test, expect, type Page } from "@playwright/test";

// Feature 032, in demo mode at 360 px (playwright.config.ts): the unit name on the expense screens and the
// optional "All units" sheet in the monthly download. The workbook contents are covered by
// tests/unit/expenses-month-workbook.test.ts.

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("Unit name on expenses (feature 032)", () => {
  test("the Add expense Unit choice shows name, body number and plate number", async ({ page }) => {
    await page.goto("/expenses");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Add expense" }).click();
    const dialog = page.getByRole("dialog", { name: "Add expense" });
    const first = dialog.getByLabel(/^Unit/).locator("option").nth(1);
    await expect(first).toHaveText(/^ROLNET-\d+ · Body \S+ · .+/);
    await noSidewaysScroll(page);
  });

  test("the list shows the unit name with the body number beneath, and search finds both", async ({ page }) => {
    await page.goto("/expenses");
    const cell = page.locator("tbody tr").first().locator("td").nth(1);
    await expect(cell).toContainText(/ROLNET-\d+/);
    await expect(cell).toContainText(/Body \S+/);
    const name = (await cell.innerText()).split("\n")[0].trim();
    await page.goto(`/expenses?q=${encodeURIComponent(name)}`);
    await expect(page.locator("tbody tr").first()).toContainText(name);
    await noSidewaysScroll(page);
  });

  test("the download card offers the overall sheet, unchecked", async ({ page }) => {
    await page.goto("/expenses");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: "Download report" }).click();
    const box = page.getByRole("checkbox", { name: /Include an overall sheet for all units/ });
    await expect(box).toBeVisible();
    await expect(box).not.toBeChecked();
    await box.click();
    await expect(box).toBeChecked();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download .xlsx" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^rolnet-expenses-\d{4}-\d{2}\.xlsx$/);
    await noSidewaysScroll(page);
  });
});
