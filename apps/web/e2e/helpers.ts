import { expect, type Page } from "@playwright/test";

export const PASSWORD = "e2e-password-1";

/** A fresh email per test run, so tests never collide with earlier runs. */
export function uniqueEmail(label: string) {
  return `e2e.${label}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export async function signUp(page: Page, name: string, email: string) {
  await page.goto("/app/sign-up");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: `Hi, ${name}` })).toBeVisible();
}

/** Creates a trip from the app home and returns its join code. */
export async function createTrip(page: Page, name: string) {
  await page.getByRole("link", { name: "Create a trip" }).click();
  await page.getByLabel("Trip name").fill(name);
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  const code = (await page.locator(".code-value").textContent())?.trim() ?? "";
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  return code;
}
