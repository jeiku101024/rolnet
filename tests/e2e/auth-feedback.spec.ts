import { test, expect, type Page } from "@playwright/test";

// Server actions POST to the page URL; delay them so the pending state can be observed.
async function delayActions(page: Page, ms = 1200) {
  let posts = 0;
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") {
      posts += 1;
      await new Promise((resolve) => setTimeout(resolve, ms));
    }
    await route.continue();
  });
  return () => posts;
}

const loginPanel = (page: Page) => page.locator("#login-panel");
const registerPanel = (page: Page) => page.locator("#register-panel");

test.describe("Auth form feedback (feature 024)", () => {
  test("failed sign-in keeps the email, clears and focuses the password, URL stays clean", async ({ page }) => {
    await page.goto("/login");
    const panel = loginPanel(page);
    await panel.getByLabel("Email").fill("nobody@example.com");
    await panel.getByLabel("Password").fill("wrong-password");
    await panel.getByRole("button", { name: "Sign in" }).click();
    await expect(panel.getByRole("alert")).toContainText("Email or password is incorrect");
    await expect(panel.getByLabel("Email")).toHaveValue("nobody@example.com");
    await expect(panel.getByLabel("Password")).toHaveValue("");
    await expect(panel.getByLabel("Password")).toBeFocused();
    expect(page.url()).not.toMatch(/email|password|nobody/);
  });

  test("sign-in button shows a spinner and 'Signing in…', blocks repeat taps, then recovers", async ({ page }) => {
    await page.goto("/login");
    const posts = await delayActions(page);
    const panel = loginPanel(page);
    await panel.getByLabel("Email").fill("nobody@example.com");
    await panel.getByLabel("Password").fill("wrong-password");
    const idle = await panel.getByRole("button", { name: "Sign in" }).boundingBox();
    await panel.getByRole("button", { name: "Sign in" }).click();
    const busy = panel.getByRole("button", { name: "Signing in…" });
    await expect(busy).toBeDisabled();
    await expect(busy).toHaveAttribute("aria-busy", "true");
    await expect(busy.locator("svg.animate-spin")).toHaveCount(1);
    const during = await busy.boundingBox();
    expect(Math.abs(during!.width - idle!.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(during!.height - idle!.height)).toBeLessThanOrEqual(1);
    await busy.click({ force: true, timeout: 500 }).catch(() => {});
    await expect(panel.getByRole("alert")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Sign in" })).toBeEnabled();
    await expect(panel.locator("svg.animate-spin")).toHaveCount(0);
    expect(posts()).toBe(1);
  });

  test("URL error codes from route guards still show their message with empty fields", async ({ page }) => {
    await page.goto("/login?error=SESSION_EXPIRED");
    const panel = loginPanel(page);
    await expect(panel.getByRole("alert")).toContainText("Your session ended");
    await expect(panel.getByLabel("Email")).toHaveValue("");
  });

  test("failed registration keeps name and email, clears the password, shows 'Submitting…' while pending", async ({ page }) => {
    await page.goto("/register");
    await delayActions(page);
    const panel = registerPanel(page);
    await panel.getByLabel("Display name").fill("Test Person");
    await panel.getByLabel("Email").fill("test.person@invalid");
    await panel.getByLabel("Password").fill("abcdef");
    await panel.getByRole("button", { name: "Submit registration" }).click();
    await expect(panel.getByRole("button", { name: "Submitting…" })).toBeDisabled();
    await expect(panel.getByRole("alert")).toContainText("We could not create this account");
    await expect(panel.getByLabel("Display name")).toHaveValue("Test Person");
    await expect(panel.getByLabel("Email")).toHaveValue("test.person@invalid");
    await expect(panel.getByLabel("Password")).toHaveValue("");
    await expect(panel.getByRole("button", { name: "Submit registration" })).toBeEnabled();
  });

  test("no horizontal scroll at 360 px on either screen", async ({ page }) => {
    for (const path of ["/login", "/register"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
});
