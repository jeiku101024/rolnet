import { expect, test, type Page } from "@playwright/test";

// Feature 035: the super admin signs in with the reserved credential and adds owner and staff accounts.
// Runs in the `mobile` (360 px) project. It needs a real backend: start the app with SUPERADMIN_USERNAME,
// SUPERADMIN_PASSWORD_HASH and SUPERADMIN_SESSION_SECRET set, and pass the plain credential as
// E2E_SUPERADMIN_USERNAME / E2E_SUPERADMIN_PASSWORD. Owner checks also use E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD.

const username = process.env.E2E_SUPERADMIN_USERNAME;
const password = process.env.E2E_SUPERADMIN_PASSWORD;
const ownerEmail = process.env.E2E_OWNER_EMAIL;
const ownerPassword = process.env.E2E_OWNER_PASSWORD;

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function signInAs(page: Page, identifier: string, secret: string) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email or username").fill(identifier);
  await page.getByLabel("Password").fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Logout" }).first().click();
  await page.waitForURL(/\/login/);
}

test.describe("super admin", () => {
  test.skip(!username || !password, "Set E2E_SUPERADMIN_USERNAME and E2E_SUPERADMIN_PASSWORD (and configure the app) to run");

  test("a wrong password gets the same message as any failed login", async ({ page }) => {
    await signInAs(page, username!, "definitely-wrong");
    await expect(page.getByRole("alert")).toContainText("Email or password is incorrect");
    await signInAs(page, "somebody-else", "definitely-wrong");
    await expect(page.getByRole("alert")).toContainText("Email or password is incorrect");
  });

  test("signs in to Staff accounts, is kept out of fleet pages, and signs out", async ({ page }) => {
    await signInAs(page, username!, password!);
    await page.waitForURL(/\/settings\/staff/);
    await expect(page.getByRole("heading", { name: "Staff accounts" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Add account" })).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
    for (const path of ["/dashboard", "/units", "/audit"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await page.waitForURL(/\/settings\/staff/);
    }
    await signOut(page);
    await page.goto("/settings/staff", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/login/);
  });

  test("adds an owner and a staff account, and refuses a duplicate email or a short password", async ({ page }) => {
    const stamp = Date.now();
    const accounts = [
      { name: `E2E Owner ${stamp}`, email: `e2e-owner-${stamp}@rolnet.test`, role: "owner", landing: /\/dashboard/ },
      { name: `E2E Staff ${stamp}`, email: `e2e-staff-${stamp}@rolnet.test`, role: "staff", landing: /\/remittances/ },
    ];
    await signInAs(page, username!, password!);
    await page.waitForURL(/\/settings\/staff/);
    for (const account of accounts) {
      await page.getByLabel("Full name").fill(account.name);
      await page.getByLabel("Email").fill(account.email);
      await page.getByLabel("Initial password").fill("e2e-password-1");
      await page.getByLabel("Role").selectOption(account.role);
      await page.getByRole("button", { name: "Add account" }).click();
      await expect(page.getByText("Account created")).toBeVisible();
      await expect(page.getByRole("cell", { name: account.name })).toBeVisible();
    }

    // Same email again: nothing new, message beside the field.
    await page.getByLabel("Full name").fill("Duplicate");
    await page.getByLabel("Email").fill(accounts[0].email);
    await page.getByLabel("Initial password").fill("e2e-password-1");
    await page.getByRole("button", { name: "Add account" }).click();
    await expect(page.getByText("This email is already in use.")).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveValue("Duplicate");

    // Too-short password keeps the other entries.
    await page.getByLabel("Email").fill(`e2e-short-${stamp}@rolnet.test`);
    await page.getByLabel("Initial password").fill("1234567");
    await page.getByRole("button", { name: "Add account" }).click();
    await expect(page.getByLabel("Email")).toHaveValue(`e2e-short-${stamp}@rolnet.test`);
    await signOut(page);

    // The new people can sign in straight away with their own access.
    for (const account of accounts) {
      await signInAs(page, account.email, "e2e-password-1");
      await page.waitForURL(account.landing);
      if (account.role === "staff") {
        await page.goto("/settings/staff", { waitUntil: "domcontentloaded" });
        await expect(page.getByRole("heading", { name: "Add account" })).toHaveCount(0);
      }
      await signOut(page);
    }
  });
});

test.describe("owners keep the approval page", () => {
  test.skip(!ownerEmail || !ownerPassword, "Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD to run");

  test("an owner sees no Add account form", async ({ page }) => {
    await signInAs(page, ownerEmail!, ownerPassword!);
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
    await page.goto("/settings/staff", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Staff accounts" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Add account" })).toHaveCount(0);
  });

  test("the audit history names the super admin for accounts it created", async ({ page }) => {
    test.skip(!username, "Needs the super admin to have created an account first");
    await signInAs(page, ownerEmail!, ownerPassword!);
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
    await page.goto("/audit", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("by Super admin").first()).toBeVisible();
    await expect(page.getByText(/password/i)).toHaveCount(0);
  });
});
