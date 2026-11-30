import { expect, test, type Page } from "@playwright/test";

// Feature 025: every screen shows a page-shaped skeleton (not the words "Loading…") while a
// navigation is in flight. Navigation data requests are delayed so the skeleton can be observed.

const ownerEmail = process.env.E2E_OWNER_EMAIL ?? process.env.DEMO_MASTER_EMAIL ?? "owner@demo.local";
const ownerPassword = process.env.E2E_OWNER_PASSWORD ?? process.env.DEMO_MASTER_PASSWORD ?? "demo1234";

/** Signs in as the owner (demo mode or E2E_OWNER_* credentials); skips the test when that is not possible. */
async function signIn(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  if (await page.getByText("Demo mode:", { exact: false }).isVisible().catch(() => false)) {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    return;
  }
  await page.getByLabel("Email").fill(ownerEmail);
  await page.getByLabel("Password").fill(ownerPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  const signedIn = await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 8000 }).then(() => true, () => false);
  test.skip(!signedIn, "No demo mode and no valid E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD for this server");
}

/** Delay the client-navigation (RSC) requests so the route's loading.tsx stays on screen. */
async function delayNavigation(page: Page, ms = 2500) {
  await page.route(/[?&]_rsc=/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    await route.continue();
  });
}

async function navigate(page: Page, path: string) {
  await page.evaluate((target) => {
    const router = (window as unknown as { next?: { router?: { push: (href: string) => void } } }).next?.router;
    if (router) router.push(target);
    else window.location.assign(target);
  }, path);
}

const pages: { path: string; title: string }[] = [
  { path: "/dashboard", title: "Dashboard" },
  { path: "/units", title: "Units" },
  { path: "/drivers", title: "Drivers" },
  { path: "/documents", title: "Documents" },
  { path: "/audit", title: "Audit history" },
  { path: "/settings/staff", title: "Staff accounts" },
  { path: "/remittances", title: "Remittances" },
  { path: "/expenses", title: "Expenses" },
  { path: "/sinking-fund", title: "Sinking fund" },
];

test.describe("page skeleton loading (feature 025)", () => {
  for (const { path, title } of pages) {
    test(`${path} shows a skeleton while loading, then the page`, async ({ page }) => {
      await signIn(page);
      const start = path === "/units" ? "/expenses" : "/units";
      await page.goto(start, { waitUntil: "networkidle" });
      await delayNavigation(page);
      await navigate(page, path);
      const busy = page.locator("section[aria-busy='true']");
      await expect(busy.first()).toBeVisible({ timeout: 1500 });
      await expect(page.getByText("Loading…", { exact: true })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.locator("section[aria-busy='true']")).toHaveCount(0, { timeout: 15000 });
    });
  }

  test("sign-in and register show only the auth card, no 'Loading…' text", async ({ page }) => {
    for (const path of ["/login", "/register"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByText("Loading…", { exact: true })).toHaveCount(0);
    }
  });

  test("a filter change on a list page keeps today's behaviour (no skeleton)", async ({ page }) => {
    await signIn(page);
    await page.goto("/expenses", { waitUntil: "networkidle" });
    await page.getByRole("searchbox").first().fill("zzz");
    await expect(page.locator("section[aria-busy='true']")).toHaveCount(0);
  });

  test("reduced motion stops the pulse", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await signIn(page);
    await page.goto("/expenses", { waitUntil: "networkidle" });
    await delayNavigation(page);
    await navigate(page, "/units");
    const block = page.locator("[data-skeleton]").first();
    await expect(block).toBeVisible({ timeout: 1500 });
    expect(await block.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});
