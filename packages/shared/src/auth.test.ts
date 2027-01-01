import { describe, expect, it } from "vitest";
import {
  errorMessage,
  formatDateRange,
  normalizeJoinCode,
  safeRedirectPath,
  validatePassword,
  validateSignUp,
} from "./auth";

describe("normalizeJoinCode", () => {
  it("uppercases, strips anything but letters/digits, caps at 6", () => {
    expect(normalizeJoinCode("rzy 6-t7x9")).toBe("RZY6T7");
    expect(normalizeJoinCode("  abc234 ")).toBe("ABC234");
  });
});

describe("validatePassword", () => {
  it("needs at least 8 characters", () => {
    expect(validatePassword("1234567")).toBe("Use at least 8 characters.");
    expect(validatePassword("12345678")).toBeNull();
  });
  it("caps at 72 (bcrypt ignores the rest)", () => {
    expect(validatePassword("x".repeat(72))).toBeNull();
    expect(validatePassword("x".repeat(73))).toBe("Use 72 characters or fewer.");
  });
});

describe("validateSignUp", () => {
  it("checks name (when given), email, then password", () => {
    expect(validateSignUp({ name: " ", email: "a@b.co", password: "longenough" })).toBe("Add your name.");
    expect(validateSignUp({ name: "Joe", email: "not-an-email", password: "longenough" })).toBe(
      "Enter a valid email address.",
    );
    expect(validateSignUp({ name: "Joe", email: "a@b.co", password: "short" })).toBe("Use at least 8 characters.");
    expect(validateSignUp({ name: "Joe", email: " a@b.co ", password: "longenough" })).toBeNull();
  });
  it("skips the name for guest upgrades", () => {
    expect(validateSignUp({ email: "a@b.co", password: "longenough" })).toBeNull();
  });
});

describe("safeRedirectPath", () => {
  const here = "https://theannual.test/auth/confirm?token_hash=x&type=recovery";
  const fallback = "/app/reset-password";

  it("keeps same-site paths and their query", () => {
    expect(safeRedirectPath("/app/reset-password", here, fallback)).toBe("/app/reset-password");
    expect(safeRedirectPath("/app/tournaments/abc?x=1", here, fallback)).toBe("/app/tournaments/abc?x=1");
  });

  it("the result never starts with two slashes", () => {
    for (const next of ["/.//a", "/x/..//a", "/%2F/a", "/./\\a", "/app/.//evil.com"]) {
      expect(safeRedirectPath(next, here, fallback)).not.toMatch(/^\/[\/\\]/);
    }
  });

  it("falls back when there's no next", () => {
    expect(safeRedirectPath(null, here, fallback)).toBe(fallback);
    expect(safeRedirectPath("", here, fallback)).toBe(fallback);
  });

  it.each([
    ["//evil.com"],
    ["/\\evil.com"],
    ["/\t/evil.com"], // searchParams decodes %09 to a tab; the URL parser then drops it
    ["/\n/evil.com"],
    ["https://evil.com/app"],
    ["javascript:alert(1)"],
    ["/.//evil.com"], // resolves to the same-origin path //evil.com, which a redirect treats as another site
    ["/..//evil.com"],
    ["/app/..//evil.com"],
  ])("blocks off-site redirect %j", (next) => {
    expect(safeRedirectPath(next, here, fallback)).toBe(fallback);
  });
});

describe("errorMessage", () => {
  it("maps known Supabase errors to friendly copy", () => {
    expect(errorMessage({ message: "Invalid login credentials" })).toBe("Wrong email or password.");
    expect(errorMessage({ message: "User already registered" })).toBe(
      "There's already an account with that email. Log in instead.",
    );
    expect(errorMessage({ message: "Invalid join code" })).toBe("No trip found with that code.");
    expect(errorMessage({ message: "Failed to fetch" })).toBe("Couldn't connect. Check your connection and try again.");
  });
  it("hides raw database errors (SQLSTATE codes) behind a generic message", () => {
    expect(errorMessage({ message: 'relation "secret_table" does not exist', code: "42P01" })).toBe(
      "Something went wrong. Please try again.",
    );
  });
  it("handles non-errors", () => {
    expect(errorMessage(undefined)).toBe("Something went wrong. Please try again.");
    expect(errorMessage("boom")).toBe("Something went wrong. Please try again.");
  });
});

describe("formatDateRange", () => {
  it("returns null without a start date", () => {
    expect(formatDateRange(null, "2027-04-13")).toBeNull();
  });
  it("shows one date when start and end match or end is missing", () => {
    expect(formatDateRange("2027-04-10", null)).toMatch(/2027/);
    expect(formatDateRange("2027-04-10", "2027-04-10")).not.toContain("–");
  });
  it("shows a range otherwise", () => {
    expect(formatDateRange("2027-04-10", "2027-04-13")).toContain("–");
  });
});
