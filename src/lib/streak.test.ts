import { describe, expect, it } from "vitest";
import {
  bestDay,
  currentStreak,
  formatMinutes,
  longestStreak,
  minutesInLastDays,
  recentDays,
  shiftDay,
  studyDays,
} from "./streak";
import type { Task } from "./store";

const study = (date: string, extra: Partial<Task> = {}): Task => ({
  id: `s-${date}-${Math.random().toString(36).slice(2, 7)}`,
  title: "Study session",
  subject: "Maths",
  type: "study",
  date,
  done: true,
  durationMin: 45,
  ...extra,
});

const day = (date: string, minutes: number) => ({ date, minutes, sessions: 1 });

describe("shiftDay", () => {
  it("moves across month and year boundaries", () => {
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("studyDays", () => {
  it("groups finished study sessions by day, oldest first", () => {
    const days = studyDays([
      study("2026-12-10", { durationMin: 30 }),
      study("2026-12-09", { durationMin: 45 }),
      study("2026-12-10", { durationMin: 15 }),
    ]);
    expect(days).toEqual([
      { date: "2026-12-09", minutes: 45, sessions: 1 },
      { date: "2026-12-10", minutes: 45, sessions: 2 },
    ]);
  });

  it("ignores other task types, unfinished sessions and unusable dates", () => {
    const days = studyDays([
      study("2026-12-10"),
      study("2026-12-10", { type: "assignment" }),
      study("2026-12-11", { done: false }),
      study("10-12-2026"),
    ]);
    expect(days).toEqual([{ date: "2026-12-10", minutes: 45, sessions: 1 }]);
  });

  it("counts a session without a duration as a studied day with no minutes", () => {
    const days = studyDays([study("2026-12-10", { durationMin: undefined })]);
    expect(days).toEqual([{ date: "2026-12-10", minutes: 0, sessions: 1 }]);
  });
});

describe("currentStreak", () => {
  const today = "2026-12-18";

  it("counts the run ending today", () => {
    const days = [day("2026-12-16", 45), day("2026-12-17", 30), day("2026-12-18", 60)];
    expect(currentStreak(days, today)).toBe(3);
  });

  it("keeps the run alive when today has not been studied yet", () => {
    const days = [day("2026-12-16", 45), day("2026-12-17", 30)];
    expect(currentStreak(days, today)).toBe(2);
  });

  it("is zero once a whole day was missed", () => {
    const days = [day("2026-12-15", 45), day("2026-12-16", 30)];
    expect(currentStreak(days, today)).toBe(0);
  });

  it("stops at the first gap", () => {
    const days = [day("2026-12-12", 45), day("2026-12-17", 30), day("2026-12-18", 60)];
    expect(currentStreak(days, today)).toBe(2);
  });

  it("is zero with no study days at all", () => {
    expect(currentStreak([], today)).toBe(0);
  });
});

describe("longestStreak", () => {
  it("finds the best run in unordered history", () => {
    const days = [
      day("2026-12-10", 10),
      day("2026-12-11", 10),
      day("2026-12-12", 10),
      day("2026-12-15", 10),
      day("2026-12-16", 10),
    ];
    expect(longestStreak(days)).toBe(3);
  });

  it("is one for a single day and zero for none", () => {
    expect(longestStreak([day("2026-12-10", 10)])).toBe(1);
    expect(longestStreak([])).toBe(0);
  });
});

describe("recentDays", () => {
  it("returns the window oldest first with empty days filled in", () => {
    const days = [day("2026-12-17", 30), day("2026-12-18", 45)];
    const out = recentDays(days, "2026-12-18", 4);
    expect(out.map((d) => d.date)).toEqual([
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
    ]);
    expect(out.map((d) => d.minutes)).toEqual([0, 0, 30, 45]);
  });

  it("ignores study days outside the window", () => {
    const out = recentDays([day("2026-11-01", 500)], "2026-12-18", 3);
    expect(out.every((d) => d.minutes === 0)).toBe(true);
  });
});

describe("minutesInLastDays", () => {
  it("sums only the requested window, today included", () => {
    const days = [day("2026-12-12", 100), day("2026-12-17", 30), day("2026-12-18", 45)];
    expect(minutesInLastDays(days, "2026-12-18", 2)).toBe(75);
    expect(minutesInLastDays(days, "2026-12-18", 7)).toBe(175);
  });
});

describe("bestDay", () => {
  it("picks the day with the most minutes", () => {
    expect(bestDay([day("2026-12-10", 20), day("2026-12-11", 90), day("2026-12-12", 45)])).toEqual(
      day("2026-12-11", 90),
    );
  });

  it("is null when nothing was studied", () => {
    expect(bestDay([])).toBeNull();
  });
});

describe("formatMinutes", () => {
  it.each([
    [0, "0m"],
    [45, "45m"],
    [59, "59m"],
    [60, "1h"],
    [90, "1h 30m"],
    [125, "2h 5m"],
    [1440, "24h"],
  ])("formats %s minutes as %s", (minutes, label) => {
    expect(formatMinutes(minutes)).toBe(label);
  });

  it("treats a negative or fractional value as a whole number of minutes", () => {
    expect(formatMinutes(-30)).toBe("0m");
    expect(formatMinutes(44.6)).toBe("45m");
  });
});
