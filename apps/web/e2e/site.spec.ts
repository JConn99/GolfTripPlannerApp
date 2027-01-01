import { expect, test } from "@playwright/test";

test("the landing page shows the pitch and the way in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Your golf trip, organized." })).toBeVisible();
  await expect(page.getByText("Preview", { exact: true })).toBeVisible(); // the example scoreboard is labelled, not passed off as live
  await page.getByRole("banner").getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/app\/sign-up$/);
});

test("the app requires logging in", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app\/sign-in$/);
  await page.goto("/app/tournaments/new");
  await expect(page).toHaveURL(/\/app\/sign-in$/);
});

test("old addresses redirect to their /app versions", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/app\/sign-in$/);
});
