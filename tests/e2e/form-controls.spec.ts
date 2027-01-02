import { test, expect } from "@playwright/test";

// Feature 037: the Role selector fills its column like a text field, and form dropdown arrows sit clear of the edge. Demo mode, 360 px phone.

test.describe("form controls", () => {
  test("Add driver: Role matches the text fields and Status arrow has room", async ({ page }) => {
    await page.goto("/drivers");
    await page.getByRole("button", { name: "Add a driver" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(600); // the dialog scales in; measure once it settles
    const name = (await dialog.getByRole("textbox").first().boundingBox())!;
    const group = dialog.getByRole("group", { name: "Role" });
    const box = (await group.boundingBox())!;
    expect(Math.abs(box.width - name.width)).toBeLessThan(2);
    expect(Math.abs(box.height - name.height)).toBeLessThan(2);

    const primary = (await group.getByRole("button", { name: "Primary" }).boundingBox())!;
    const backup = (await group.getByRole("button", { name: "Backup" }).boundingBox())!;
    expect(Math.abs(primary.width - backup.width)).toBeLessThan(2);
    await expect(group.getByRole("button", { name: "Primary" })).toHaveAttribute("aria-pressed", "true");
    await group.getByRole("button", { name: "Backup" }).click();
    await expect(group.getByRole("button", { name: "Backup" })).toHaveAttribute("aria-pressed", "true");
    await expect(group.getByRole("button", { name: "Primary" })).toHaveAttribute("aria-pressed", "false");

    // The indicator sits on the pressed option only, never across both.
    await page.waitForTimeout(400);
    const settled = (await group.locator('[data-slot="toggle-group-indicator"]').boundingBox())!;
    const pressed = (await group.getByRole("button", { name: "Backup" }).boundingBox())!;
    expect(settled.width).toBeLessThanOrEqual(pressed.width + 1);

    const select = dialog.locator("select[name=status]");
    const wrap = (await select.locator("xpath=..").boundingBox())!;
    const arrow = (await select.locator("xpath=following-sibling::*[1]").boundingBox())!;
    expect(wrap.x + wrap.width - (arrow.x + arrow.width)).toBeGreaterThanOrEqual(8);
    await page.screenshot({ path: "test-results/form-controls-add-driver.png" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("Sinking fund Add transaction: Type wraps into two equal columns inside the field", async ({ page }) => {
    await page.goto("/sinking-fund");
    await page.getByRole("button", { name: "Add transaction" }).click();
    const dialog = page.getByRole("dialog", { name: "Add transaction" });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(600);
    const group = dialog.getByRole("group", { name: "Type" });
    const box = (await group.boundingBox())!;
    const field = (await dialog.getByRole("textbox").first().boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(field.x - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(field.x + field.width + 1);
    const deposit = (await group.getByRole("button", { name: "Deposit" }).boundingBox())!;
    const loan = (await group.getByRole("button", { name: "Loan" }).boundingBox())!;
    expect(Math.abs(deposit.width - loan.width)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.screenshot({ path: "test-results/form-controls-sf.png" });
  });
});
