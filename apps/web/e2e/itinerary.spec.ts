import { expect, test } from "@playwright/test";
import { createTrip, signUp, uniqueEmail } from "./helpers";

test("an organizer builds the itinerary and a guest can read it", async ({ page, browser }) => {
  const trip = `Itinerary Trip ${Date.now()}`;
  await signUp(page, "Iris Itinerary", uniqueEmail("itin"));
  const code = await createTrip(page, trip);

  await page.getByRole("navigation", { name: "Trip sections" }).getByRole("link", { name: "Itinerary" }).click();
  await expect(page).toHaveURL(/\/itinerary$/);
  await expect(page.getByText("Nothing on the schedule yet.")).toBeVisible();

  // A tee time with one group (groups are optional)
  await page.getByRole("button", { name: "Add to the itinerary" }).click();
  await page.getByLabel("Tee time", { exact: true }).check();
  await page.getByLabel("Course", { exact: true }).fill("Course No. 2");
  await page.getByLabel("Day").fill("2027-04-10");
  await page.getByLabel("Starts").fill("08:30");
  await page.getByRole("button", { name: "Add a group" }).click();
  await page.getByLabel("Add a player to group 1").selectOption({ label: "Iris Itinerary" });
  await page.locator("form.itinerary-form").getByRole("button", { name: "Add to the itinerary" }).click();
  await expect(page.getByText("Course No. 2")).toBeVisible();
  await expect(page.getByText("8:30 AM")).toBeVisible();
  await expect(page.locator(".tee-group")).toContainText("Iris Itinerary");

  // A dinner the same evening, with no groups section
  await page.getByRole("button", { name: "Add to the itinerary" }).click();
  await page.getByLabel("Dinner", { exact: true }).check();
  await expect(page.getByRole("group", { name: "Groups" })).toHaveCount(0);
  await page.getByLabel("Restaurant", { exact: true }).fill("The Steakhouse");
  await page.getByLabel("Day").fill("2027-04-10");
  await page.getByLabel("Starts").fill("19:00");
  await page.locator("form.itinerary-form").getByRole("button", { name: "Add to the itinerary" }).click();
  await expect(page.getByText("The Steakhouse")).toBeVisible();

  // Both sit under one day heading, in time order
  const rows = page.locator(".itinerary-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("Course No. 2");
  await expect(rows.nth(1)).toContainText("The Steakhouse");

  // A guest who joins sees the schedule but cannot edit it
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto("/app/join");
  await guest.getByLabel("Join code").fill(code);
  await guest.getByRole("button", { name: "Continue" }).click();
  await guest.getByLabel("Your name").fill("Gwen Guest");
  await guest.getByRole("button", { name: "Join trip" }).click();
  await expect(guest).toHaveURL(/\/app$/);
  await guest.getByText(trip).click();
  await guest.getByRole("navigation", { name: "Trip sections" }).getByRole("link", { name: "Itinerary" }).click();
  await expect(guest.getByText("Course No. 2")).toBeVisible();
  await expect(guest.getByRole("button", { name: "Add to the itinerary" })).toHaveCount(0);
  await expect(guest.getByRole("button", { name: /^Edit / })).toHaveCount(0);
  await guestContext.close();
});
