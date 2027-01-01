import { describe, expect, it } from "vitest";
import {
  averageHandicap,
  formatHandicap,
  isUuid,
  parseHandicap,
  roleLabel,
  TEAM_COLORS,
  tournamentDetailsToRow,
  validateTournamentDetails,
} from "./tournament";

const details = { name: "The 2027 Invitational", location: "", startDate: "", endDate: "", description: "" };

describe("validateTournamentDetails", () => {
  it("needs a name", () => {
    expect(validateTournamentDetails({ ...details, name: "  " })).toBe("Give the trip a name.");
    expect(validateTournamentDetails(details)).toBeNull();
  });
  it("needs a start date before an end date, in order", () => {
    expect(validateTournamentDetails({ ...details, endDate: "2027-04-13" })).toBe("Add a start date too.");
    expect(validateTournamentDetails({ ...details, startDate: "2027-04-13", endDate: "2027-04-10" })).toBe(
      "The end date is before the start date.",
    );
    expect(validateTournamentDetails({ ...details, startDate: "2027-04-10", endDate: "2027-04-13" })).toBeNull();
  });
});

describe("tournamentDetailsToRow", () => {
  it("trims and turns empty fields into null", () => {
    expect(tournamentDetailsToRow({ ...details, name: "  Trip  ", location: "  " })).toEqual({
      name: "Trip",
      location: null,
      start_date: null,
      end_date: null,
      description: null,
    });
  });
});

describe("parseHandicap / formatHandicap", () => {
  it("reads golfer notation; + means a plus handicap (stored negative)", () => {
    expect(parseHandicap("12")).toEqual({ value: 12 });
    expect(parseHandicap("8.4")).toEqual({ value: 8.4 });
    expect(parseHandicap("+2.1")).toEqual({ value: -2.1 });
    expect(parseHandicap("")).toEqual({ value: null });
  });
  it("rejects bad input and out-of-range values", () => {
    expect(parseHandicap("abc")).toHaveProperty("error");
    expect(parseHandicap("12.34")).toHaveProperty("error");
    expect(parseHandicap("60")).toHaveProperty("error");
    expect(parseHandicap("+11")).toHaveProperty("error");
  });
  it("round-trips for display", () => {
    expect(formatHandicap(-2.1)).toBe("+2.1");
    expect(formatHandicap(12)).toBe("12");
    expect(formatHandicap(null)).toBeNull();
  });
});

describe("averageHandicap", () => {
  it("averages known handicaps to one decimal, ignoring blanks", () => {
    expect(averageHandicap([10, 12.5, null])).toBe(11.3);
    expect(averageHandicap([null, null])).toBeNull();
  });
});

describe("misc", () => {
  it("labels roles", () => {
    expect(roleLabel("organizer")).toBe("Organizer");
    expect(roleLabel("participant")).toBe("Participant");
  });
  it("recognizes database ids", () => {
    expect(isUuid("8d478ef4-404a-4d5f-877c-8ccfa97edb69")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
  });
  it("offers five distinct team colors, navy first then burgundy", () => {
    expect(new Set(TEAM_COLORS.map((c) => c.hex)).size).toBe(5);
    expect(TEAM_COLORS[0]?.hex).toBe("#263448");
    expect(TEAM_COLORS[1]?.hex).toBe("#812F35");
  });
});
