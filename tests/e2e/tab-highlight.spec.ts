import { expect, test, type Page } from "@playwright/test";

// Feature 028: the yellow highlight of segmented controls glides to the selected option. Runs in the `mobile`
// (360 px) project and the `landscape-*` projects. Demo mode, like the other e2e specs.

const ownerEmail = process.env.E2E_OWNER_EMAIL ?? process.env.DEMO_MASTER_EMAIL ?? "owner@demo.local";
const ownerPassword = process.env.E2E_OWNER_PASSWORD ?? process.env.DEMO_MASTER_PASSWORD ?? "demo1234";

async function signIn(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  if (await page.getByText("Demo mode:", { exact: false }).isVisible().catch(() => false)) {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    return;
  }
  await page.getByLabel("Email").fill(ownerEmail);
  await page.getByLabel("Password").fill(ownerPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

const group = (page: Page, label: string) => page.locator(`[data-slot="toggle-group"][aria-label="${label}"]`);
const indicator = (page: Page, label: string) => group(page, label).locator('[data-slot="toggle-group-indicator"]');
const settled = (page: Page, label: string) => expect(indicator(page, label)).toHaveAttribute("data-ready", "true");

/** The indicator's box against the pressed button's box, in viewport pixels. */
async function gap(page: Page, label: string) {
  return group(page, label).evaluate((root) => {
    const bar = root.querySelector('[data-slot="toggle-group-indicator"]')!.getBoundingClientRect();
    const pressed = root.querySelector("[data-pressed]")!.getBoundingClientRect();
    return Math.max(Math.abs(bar.left - pressed.left), Math.abs(bar.right - pressed.right), Math.abs(bar.top - pressed.top), Math.abs(bar.bottom - pressed.bottom));
  });
}

test.describe("sliding tab highlight", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("glides to the pressed option and rests within 1 px of it (US1)", async ({ page }) => {
    await page.goto("/units?view=list", { waitUntil: "domcontentloaded" });
    await settled(page, "Units view");
    expect(await gap(page, "Units view")).toBeLessThanOrEqual(1);

    // Sample the indicator's computed translate every frame while it moves.
    await group(page, "Units view").evaluate((root) => {
      const bar = root.querySelector('[data-slot="toggle-group-indicator"]')!;
      const seen = new Set<string>();
      (window as unknown as { __seen: Set<string> }).__seen = seen;
      const tick = () => { seen.add(getComputedStyle(bar).translate); requestAnimationFrame(tick); };
      tick();
    });
    await page.getByRole("button", { name: "Daily assignment view" }).click();
    await page.waitForFunction(() => (window as unknown as { __seen: Set<string> }).__seen.size >= 3);
    await page.waitForTimeout(500);
    expect(await gap(page, "Units view")).toBeLessThanOrEqual(1);
  });

  test("is already in place after a reload, with no slide from the start (FR-004)", async ({ page }) => {
    await page.goto("/units?view=daily", { waitUntil: "domcontentloaded" });
    await settled(page, "Units view");
    expect(await gap(page, "Units view")).toBeLessThanOrEqual(1);
    const transition = await indicator(page, "Units view").evaluate((el) => getComputedStyle(el).transitionProperty);
    expect(transition).not.toBe("none");
  });

  test("slides across the middle option on the three-option Sinking fund toggle (US2)", async ({ page }) => {
    await page.goto("/sinking-fund", { waitUntil: "domcontentloaded" });
    await settled(page, "Sinking fund views");
    await page.getByRole("button", { name: "Participants", exact: true }).click();
    await page.waitForTimeout(500);
    expect(await gap(page, "Sinking fund views")).toBeLessThanOrEqual(1);
    await page.getByRole("button", { name: "Transactions" }).click();
    await page.waitForTimeout(500);
    expect(await gap(page, "Sinking fund views")).toBeLessThanOrEqual(1);
  });

  test("keeps the focus ring visible while the keyboard changes the selection (FR-011)", async ({ page }) => {
    await page.goto("/units?view=list", { waitUntil: "domcontentloaded" });
    await settled(page, "Units view");
    const daily = page.getByRole("button", { name: "Daily assignment view" });
    await daily.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    const ring = await daily.evaluate((el) => ({ focusVisible: el.matches(":focus-visible"), outline: getComputedStyle(el).outlineStyle, shadow: getComputedStyle(el).boxShadow }));
    expect(ring.focusVisible).toBe(true);
    expect(ring.outline !== "none" || ring.shadow !== "none").toBe(true);
  });
});

test.describe("reduced motion (US3)", () => {
  test.use({ reducedMotion: "reduce" });

  test("does not travel: the indicator has no translate transition and lands on the new option at once", async ({ page }) => {
    await signIn(page);
    await page.goto("/units?view=list", { waitUntil: "domcontentloaded" });
    await settled(page, "Units view");
    await page.getByRole("button", { name: "Daily assignment view" }).click();
    await expect(page.getByRole("button", { name: "Daily assignment view" })).toHaveAttribute("data-pressed", "");
    const style = await indicator(page, "Units view").evaluate((el) => getComputedStyle(el).transitionProperty);
    expect(style).toBe("none");
    expect(await gap(page, "Units view")).toBeLessThanOrEqual(1);
  });
});
