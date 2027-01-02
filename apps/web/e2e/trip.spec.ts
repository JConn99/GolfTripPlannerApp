import { expect, test } from "@playwright/test";
import { createTrip, signUp, uniqueEmail } from "./helpers";

test("an organizer sets up a trip and a guest joins by picking their roster spot", async ({ page, browser }) => {
  const trip = `E2E Invitational ${Date.now()}`;
  await signUp(page, "Olive Organizer", uniqueEmail("organizer"));
  const code = await createTrip(page, trip);

  // Details
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByLabel("Location").fill("Myrtle Beach, SC");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Myrtle Beach, SC")).toBeVisible();

  // Roster: add two players before they join
  await page.getByRole("button", { name: "Add a player" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Rory Roster");
  await page.getByLabel("Handicap").fill("12.4");
  await page.getByRole("button", { name: "Add player" }).click();
  await expect(page.getByText("Rory Roster")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Sam Spot");
  await page.getByRole("button", { name: "Add player" }).click();
  await expect(page.getByText("Sam Spot")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();

  // Teams: add one, then make Rory its captain
  await page.getByRole("button", { name: "Add a team" }).click();
  await page.getByLabel("Team name").fill("The Hackers");
  await page.getByRole("button", { name: "Add team" }).click();
  await expect(page.getByText("The Hackers").first()).toBeVisible();

  await page.getByRole("button", { name: "Edit Rory Roster" }).click();
  // The label's name includes the selected option ("Team No team"); it's the only dropdown on screen.
  await page.getByRole("combobox").selectOption({ label: "The Hackers" });
  await page.getByLabel("Team captain").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  // Team card: Rory is listed on the mini scorecard with the circled C
  const hackers = page.locator(".team-card").filter({ hasText: "The Hackers" });
  await expect(hackers.locator(".scorecard-row").filter({ hasText: "Rory Roster" }).getByRole("img", { name: "captain" })).toBeVisible();
  // Roster row: team, captain mark and handicap column
  const roryRow = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Edit Rory Roster" }) });
  await expect(roryRow).toContainText("The Hackers");
  await expect(roryRow.getByRole("img", { name: "captain" })).toBeVisible();
  await expect(roryRow.locator(".hcp")).toContainText("12.4");

  // A guest joins with the code and claims the "Sam Spot" roster spot
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto("/app/join");
  await guest.getByLabel("Join code").fill(code.toLowerCase());
  await guest.getByRole("button", { name: "Continue" }).click();
  await expect(guest.getByRole("heading", { name: `Join ${trip}?` })).toBeVisible();
  await expect(guest.getByRole("heading", { name: "Are you on the roster?" })).toBeVisible();
  await guest.getByRole("button", { name: "Sam Spot" }).click();
  await expect(guest).toHaveURL(/\/app$/);
  await expect(guest.getByText("Signed in as a guest")).toBeVisible();
  await expect(guest.getByText(trip)).toBeVisible();
  await guestContext.close();

  // The organizer sees Sam has joined (no more "Hasn't joined yet" on that row)
  await page.reload();
  const samRow = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Edit Sam Spot" }) });
  await expect(samRow).toBeVisible();
  await expect(samRow).not.toContainText("Hasn't joined yet");

  // Deleting a team goes through the styled confirm dialog
  await page.getByRole("button", { name: "Edit The Hackers" }).click();
  await page.getByRole("button", { name: "Delete team" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Delete The Hackers?" })).toBeVisible();
  await dialog.getByRole("button", { name: "Delete team" }).click();
  await expect(page.locator(".team-card")).toHaveCount(0);
});

test("a guest cannot create a trip and is offered an account instead", async ({ page, browser }) => {
  // An organizer makes a trip for the guest to join
  await signUp(page, "Host Harper", uniqueEmail("host"));
  const code = await createTrip(page, `Guest Check ${Date.now()}`);

  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto("/app/join");
  await guest.getByLabel("Join code").fill(code);
  await guest.getByRole("button", { name: "Continue" }).click();
  await guest.getByLabel("Your name").fill("Gus Guest");
  await guest.getByRole("button", { name: "Join trip" }).click();
  await expect(guest).toHaveURL(/\/app$/);
  await expect(guest.getByText("Keep your trips")).toBeVisible();
  await expect(guest.getByRole("link", { name: "Create a trip" })).toHaveCount(0);

  await guest.goto("/app/tournaments/new");
  await expect(guest.getByText("Guests can join trips but can't create them.")).toBeVisible();
  await guestContext.close();
});
