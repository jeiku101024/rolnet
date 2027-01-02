import { test, expect, type Page } from "@playwright/test";

// Feature 036: the compact list toolbar on a phone (the suite's 360 px device), in demo mode.

const noSideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe("compact phone controls", () => {
  for (const [path, add] of [["/units", "Add a unit"], ["/drivers", "Add a driver"], ["/expenses", "Add expense"]] as const) {
    test(`${path}: icon-only Add beside a wide search, one toolbar row`, async ({ page }) => {
      await page.goto(path);
      const addButton = page.getByRole("button", { name: add });
      await expect(addButton).toBeVisible();
      const box = (await addButton.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeLessThanOrEqual(48);
      const search = (await page.getByRole("searchbox").boundingBox())!;
      // Search and Add share one row and the search is the wide one.
      expect(Math.abs(search.y + search.height / 2 - (box.y + box.height / 2))).toBeLessThan(8);
      // Filters now shares this row, yet the search is no narrower than before (SC-003).
      expect(search.width).toBeGreaterThanOrEqual(path === "/units" ? 190 : 135);
      expect(await noSideways(page)).toBe(true);
    });
  }

  test("fits one row at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/expenses");
    const search = (await page.getByRole("searchbox").boundingBox())!;
    const add = (await page.getByRole("button", { name: "Add expense" }).boundingBox())!;
    expect(Math.abs(search.y - add.y)).toBeLessThan(12);
    expect(search.width).toBeGreaterThanOrEqual(100);
    expect(await noSideways(page)).toBe(true);
  });

  test("filters open in a bottom sheet: apply, chips, reset, and close without applying", async ({ page }) => {
    await page.goto("/expenses");
    await page.getByRole("button", { name: /^Filters/ }).click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await expect(sheet).toBeVisible();
    const box = (await sheet.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(359);
    await sheet.getByRole("combobox", { name: "Category", exact: true }).selectOption({ label: "Battery" });
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(page).not.toHaveURL(/category=/);

    await page.getByRole("button", { name: /^Filters/ }).click();
    await sheet.getByRole("combobox", { name: "Category", exact: true }).selectOption({ label: "Battery" });
    await sheet.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page).toHaveURL(/category=battery/);
    await expect(page.getByRole("button", { name: "Remove filter Category: Battery" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Filters (1 on)" })).toBeVisible();

    await page.getByRole("button", { name: /^Filters/ }).click();
    await sheet.getByRole("button", { name: "Reset" }).click();
    await expect(page).not.toHaveURL(/category=/);
  });

  test("the Back button closes the filter sheet", async ({ page }) => {
    await page.goto("/expenses");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: /^Filters/ }).click();
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeHidden();
    await expect(page).toHaveURL(/\/expenses$/);
  });

  test("Show archived lives in the Units filter sheet", async ({ page }) => {
    await page.goto("/units");
    await expect(page.getByRole("checkbox", { name: /Show archived/ })).toHaveCount(0);
    await page.getByRole("button", { name: /^Filters/ }).click();
    await page.getByRole("checkbox", { name: /Show archived/ }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page).toHaveURL(/archived=1/);
    await expect(page.getByRole("button", { name: "Remove filter Archived: shown" })).toBeVisible();
  });

  test("the report download sits in a more menu on Expenses", async ({ page }) => {
    await page.goto("/expenses");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Download report" })).toBeHidden();
    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: "Download report" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("count and sort share one line and the first record is in view on Units", async ({ page }) => {
    await page.goto("/units");
    const count = (await page.getByText(/\d+ records?/).first().boundingBox())!;
    const sort = (await page.getByRole("combobox", { name: "Sort" }).boundingBox())!;
    expect(Math.abs(count.y - sort.y)).toBeLessThan(30);
    const firstRow = (await page.locator("tbody tr").first().boundingBox())!;
    expect(firstRow.y + firstRow.height).toBeLessThan(800);
  });

  test("a tablet keeps the labelled Add button", async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 900 });
    await page.goto("/units");
    await expect(page.getByRole("button", { name: "Add a unit" })).toContainText("Add a unit");
  });
});
