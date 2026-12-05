import { expect, test, type Page } from "@playwright/test";

// Feature 027: landscape phones. Runs in the `landscape-*` projects (740x360, 844x390, 915x412, 956x440) and
// the `desktop` project (1280x800, regression guard). Demo mode, like the other e2e specs.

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

const sideways = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth);
const isCompact = (page: Page) => page.viewportSize()!.height <= 500;
const rail = (page: Page) => page.locator('nav[data-slot="navigation-rail"]');
const desktopSidebar = (page: Page) => page.locator('aside[data-slot="sidebar"]');
const header = (page: Page) => page.locator('header[data-slot="app-header"]');
// The shell is server-rendered first; wait until React has attached its handlers before interacting.
const hydrated = (page: Page) => page.locator('[data-sidebar-hydrated="true"]').waitFor();

test.describe("compact height shell (US1)", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!isCompact(page), "landscape projects only");
    await signIn(page);
    await page.goto("/units?view=daily", { waitUntil: "domcontentloaded" });
    await expect(rail(page)).toBeVisible();
    await hydrated(page);
  });

  test("shows the icon rail instead of the wide sidebar and a thin header", async ({ page }) => {
    await expect(desktopSidebar(page)).toBeHidden();
    const railBox = (await rail(page).boundingBox())!;
    expect(railBox.width).toBeLessThanOrEqual(80);
    const headerBox = (await header(page).boundingBox())!;
    expect(headerBox.height / page.viewportSize()!.height).toBeLessThanOrEqual(0.13);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await expect(rail(page).getByRole("link", { name: "Units" })).toHaveAttribute("aria-current", "page");
  });

  test("the header hides on scroll down and returns on scroll up", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(header(page)).toHaveAttribute("data-hidden", "false");
    await page.evaluate(() => { document.body.style.minHeight = "3000px"; window.scrollTo(0, 400); });
    await expect(header(page)).toHaveAttribute("data-hidden", "true");
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect(header(page)).toHaveAttribute("data-hidden", "false");
  });

  test("the expand button opens the full menu with name, role and Logout", async ({ page }) => {
    await rail(page).getByRole("button", { name: "Open navigation" }).click();
    const menu = page.getByRole("dialog");
    await expect(menu.getByRole("link", { name: "Dashboard" })).toBeVisible();
    await expect(menu.getByRole("button", { name: "Logout" })).toBeVisible();
    await expect(menu.getByText(/^owner$/i)).toBeVisible();
  });

  test("labels: rail links show their label on hover and the menu returns focus to the expand button", async ({ page }) => {
    // Hover shows the label in every browser (Safari does not Tab to links, so focus is checked in the unit test and in Chromium by hand).
    await rail(page).getByRole("link", { name: "Drivers" }).hover();
    await expect(page.locator('[data-slot="tooltip-content"]')).toContainText("Drivers");
    const expand = rail(page).getByRole("button", { name: "Open navigation" });
    await expand.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(expand).toBeFocused();
  });

  test("dark theme keeps the rail and header readable", async ({ page }) => {
    await page.evaluate(() => { document.documentElement.classList.add("dark"); });
    const railColor = await rail(page).evaluate((node) => getComputedStyle(node).backgroundColor);
    const lightColor = "rgb(255, 255, 255)";
    expect(railColor).not.toBe(lightColor);
    await expect(rail(page).getByRole("link", { name: "Units" })).toBeVisible();
  });

  test("rotating keeps the page and typed text", async ({ page }) => {
    await page.goto("/units", { waitUntil: "domcontentloaded" });
    await hydrated(page);
    const search = page.getByRole("searchbox");
    await search.fill("rolnet");
    const { width, height } = page.viewportSize()!;
    await page.setViewportSize({ width: height, height: width });
    await expect(search).toHaveValue("rolnet");
    await page.setViewportSize({ width, height });
    await expect(search).toHaveValue("rolnet");
    expect(new URL(page.url()).pathname).toBe("/units");
  });
});

test.describe("regression outside compact height (FR-019, SC-006)", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(isCompact(page), "desktop project only");
    await signIn(page);
  });

  test("desktop keeps the full sidebar and no rail", async ({ page }) => {
    await page.goto("/units?view=daily", { waitUntil: "domcontentloaded" });
    await expect(desktopSidebar(page)).toBeVisible();
    await expect(rail(page)).toBeHidden();
    expect((await desktopSidebar(page).boundingBox())!.width).toBeGreaterThan(200);
  });

  test("a 360 px portrait phone keeps the menu button and slide-over", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/units?view=daily", { waitUntil: "domcontentloaded" });
    await expect(rail(page)).toBeHidden();
    await expect(desktopSidebar(page)).toBeHidden();
    const trigger = page.getByRole("button", { name: "Open navigation" });
    await expect(trigger).toBeEnabled();
    await trigger.click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Dashboard" })).toBeVisible();
  });
});

// US2: dialogs and forms (compact height only).
const dialogCases = [
  { path: "/expenses", open: "Add expense", name: "Add expense" },
  { path: "/drivers", open: "Add a driver", name: "Add driver" },
  { path: "/sinking-fund", open: "Add transaction", name: "Add transaction" },
];

test.describe("dialogs and forms (US2)", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!isCompact(page), "landscape projects only");
    await signIn(page);
  });

  for (const item of dialogCases) {
    test(`${item.name} fits the screen, scrolls inside and keeps its fields usable`, async ({ page }) => {
      await page.goto(item.path, { waitUntil: "domcontentloaded" });
      await hydrated(page);
      await page.getByRole("button", { name: item.open }).first().click();
      const dialog = page.getByRole("dialog", { name: item.name });
      await expect(dialog).toBeVisible();
      const box = (await dialog.boundingBox())!;
      const viewportHeight = page.viewportSize()!.height;
      expect(box.y).toBeGreaterThanOrEqual(-1);
      expect(box.y + box.height).toBeLessThanOrEqual(viewportHeight + 1);
      // The title stays reachable and the last control can be scrolled into view and clicked.
      await expect(dialog.getByRole("heading", { name: item.name })).toBeVisible();
      const lastControl = dialog.locator("button, input, select, textarea").last();
      await lastControl.scrollIntoViewIfNeeded();
      await expect(lastControl).toBeVisible();
      // Tap targets keep their size.
      for (const control of await dialog.locator("input:not([type=hidden]), select, button[type=submit]").all()) {
        if (!(await control.isVisible())) continue;
        expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(40);
      }
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });
  }

  test("two short fields sit side by side in the Add transaction dialog", async ({ page }) => {
    await page.goto("/sinking-fund", { waitUntil: "domcontentloaded" });
    await hydrated(page);
    await page.getByRole("button", { name: "Add transaction" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Add transaction" });
    const date = (await dialog.getByLabel("Date").boundingBox())!;
    const amount = (await dialog.getByLabel(/^Amount/).boundingBox())!;
    expect(Math.abs(date.y - amount.y)).toBeLessThan(8);
    expect(amount.x).toBeGreaterThan(date.x + date.width - 1);
  });

  test("with the keyboard open (very short viewport) the last field stays reachable", async ({ page }) => {
    await page.goto("/drivers", { waitUntil: "domcontentloaded" });
    await hydrated(page);
    await page.getByRole("button", { name: "Add a driver" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Add driver" });
    await expect(dialog).toBeVisible();
    // Playwright cannot open a real on-screen keyboard, so shrink the viewport the way the keyboard does.
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 180 });
    const field = dialog.locator("input:not([type=hidden]), textarea").last();
    await field.focus();
    await field.scrollIntoViewIfNeeded();
    const box = (await field.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height).toBeLessThanOrEqual(181);
    const submit = dialog.getByRole("button", { name: "Save driver" });
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeVisible();
  });
});

// US3: cards, dashboard and every main page (FR-012 to FR-014, FR-021).
const mainRoutes = ["/dashboard", "/units", "/units?view=daily", "/drivers", "/remittances", "/expenses", "/sinking-fund", "/documents", "/audit", "/settings/staff", "/maintenance"];
const columnsOf = async (page: Page) => new Set(await page.getByRole("article").evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().left)))).size;
const expectedColumns = (width: number) => (width >= 1200 ? 4 : width >= 900 ? 3 : width >= 740 ? 2 : 1);

test.describe("lists, cards and pages (US3)", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!isCompact(page), "landscape projects only");
    await signIn(page);
  });

  for (const path of ["/units?view=daily", "/remittances"]) {
    test(`${path} shows 2 card columns from 740 px and 3 from 900 px`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("article").first()).toBeVisible();
      expect(await columnsOf(page)).toBe(expectedColumns(page.viewportSize()!.width));
    });
  }

  for (const path of mainRoutes) {
    test(`${path} does not scroll sideways`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await hydrated(page);
      await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });
  }
});

test("desktop keeps 4 card columns", async ({ page }) => {
  test.skip(isCompact(page), "desktop project only");
  await signIn(page);
  await page.goto("/units?view=daily", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("article").first()).toBeVisible();
  expect(await columnsOf(page)).toBe(4);
});

// US4: sign-in and other standalone pages (compact height only).
test.describe("standalone pages (US4)", () => {
  test.beforeEach(() => { /* each test starts signed out */ });

  for (const path of ["/login", "/register"]) {
    test(`${path} has a small logo, no sideways scroll and a reachable submit button`, async ({ page }) => {
      test.skip(!isCompact(page), "landscape projects only");
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const logo = page.locator("img.logo-full-auth").first();
      expect((await logo.boundingBox())!.height).toBeLessThanOrEqual(56);
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      const submit = page.getByRole("button", { name: /^(Sign in|Create|Register|Continue|Open)/ }).first();
      await submit.scrollIntoViewIfNeeded();
      await expect(submit).toBeVisible();
    });
  }

  test("/login: the focused field stays inside the visible screen when the viewport shrinks for the keyboard", async ({ page }) => {
    test.skip(!isCompact(page), "landscape projects only");
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    const field = page.getByLabel("Email");
    if (!(await field.isVisible().catch(() => false))) test.skip(true, "demo mode shows a one-click sign-in instead of the form");
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 200 });
    await field.focus();
    await field.scrollIntoViewIfNeeded();
    const box = (await field.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height).toBeLessThanOrEqual(201);
  });
});
