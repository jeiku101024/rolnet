import { expect, test, type Page } from "@playwright/test";

// Feature 030: Approve / Reject / Deactivate buttons on Staff accounts. Runs in the `mobile` (360 px) project.
// Demo mode has no staff rows, so row assertions run only when a pending row exists.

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

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function checkButtons(page: Page) {
  const approve = page.getByRole("button", { name: "Approve" }).first();
  if (!(await approve.isVisible().catch(() => false))) return;
  const reject = page.getByRole("button", { name: "Reject" }).first();
  const a = (await approve.boundingBox())!;
  const r = (await reject.boundingBox())!;
  const width = page.viewportSize()!.width;
  for (const box of [a, r]) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  const overlap = a.x < r.x + r.width && r.x < a.x + a.width && a.y < r.y + r.height && r.y < a.y + a.height;
  expect(overlap).toBe(false);
}

test("staff buttons fit a phone screen", async ({ page }) => {
  await signIn(page);
  await page.goto("/settings/staff", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Staff accounts" })).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await checkButtons(page);
});

test("staff buttons keep fitting with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signIn(page);
  await page.goto("/settings/staff", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Staff accounts" })).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await checkButtons(page);
});
