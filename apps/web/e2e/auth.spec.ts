import { expect, test } from "@playwright/test";
import { PASSWORD, signUp, uniqueEmail } from "./helpers";

test("create an account, log out, and log back in", async ({ page }) => {
  const email = uniqueEmail("auth");
  await signUp(page, "Avery Auth", email);

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/app\/sign-in$/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Log in" }).click();
  // (Next.js adds its own hidden role="alert" route announcer, so look for the message itself.)
  await expect(page.getByText("Wrong email or password.")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Avery Auth" })).toBeVisible();
});

test("sign-up checks the password length before sending", async ({ page }) => {
  await page.goto("/app/sign-up");
  await page.getByLabel("Your name").fill("Shorty");
  await page.getByLabel("Email").fill(uniqueEmail("short"));
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  await expect(page).toHaveURL(/\/app\/sign-up$/);
});
