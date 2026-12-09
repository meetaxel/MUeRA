import { describe, expect, it } from "vitest";
import {
  classifySubject,
  normalizeSubject,
  slotIdentity,
  validDate,
  validEntry,
} from "./timetable";

// Guards for the timetable import path: the helpers that decide a subject's kind,
// compare subject names, reject impossible dates and drop unusable draft rows.

const entry = (over: Partial<Parameters<typeof validEntry>[0]> = {}) => ({
  subject: "DSCO",
  day: 0,
  start: "09:00",
  end: "10:00",
  ...over,
});

describe("classifySubject", () => {
  it.each(["DSCO Lab", "Physics Laboratory", "FCWT LAB"])("treats %s as a lab", (name) => {
    expect(classifySubject(name)).toBe("lab");
  });

  it.each([
    "Communicative English",
    "Problem Solving and Computational Thinking",
    "PSCT Practical",
  ])("treats %s as a practical", (name) => {
    expect(classifySubject(name)).toBe("practical");
  });

  it.each(["Lunch Break", "Library", "Sports", "Mentor Hour", "Cultural Activity"])(
    "treats %s as an activity",
    (name) => {
      expect(classifySubject(name)).toBe("activity");
    },
  );

  it.each(["Environmental Management", "Digital System & Computer Organization", "DSCO"])(
    "falls back to theory for %s",
    (name) => {
      expect(classifySubject(name)).toBe("theory");
    },
  );

  it("prefers lab over practical when a name carries both words", () => {
    expect(classifySubject("PSCT Practical Lab")).toBe("lab");
  });
});

describe("normalizeSubject", () => {
  it("ignores case, spacing and punctuation", () => {
    expect(normalizeSubject("  DSCO  ")).toBe("dsco");
    expect(normalizeSubject("Problem-Solving")).toBe(normalizeSubject("Problem Solving"));
  });

  it("treats a written 'and' the same as an ampersand", () => {
    expect(normalizeSubject("Foundations of AI and Emerging Technologies")).toBe(
      normalizeSubject("Foundations of AI & Emerging Technologies"),
    );
  });

  it("keeps different subjects apart", () => {
    expect(normalizeSubject("DSCO")).not.toBe(normalizeSubject("FCWT"));
  });
});

describe("validDate", () => {
  it("accepts a real calendar date", () => {
    expect(validDate("2026-09-14")).toBe(true);
    expect(validDate("2028-02-29")).toBe(true);
  });

  it.each(["2026-02-30", "2027-02-29", "2026-13-01", "2026-00-10"])(
    "rejects the impossible date %s",
    (value) => {
      expect(validDate(value)).toBe(false);
    },
  );

  it.each(["14-09-2026", "2026-9-14", "2026/09/14", "", "today"])(
    "rejects the non-ISO value %s",
    (value) => {
      expect(validDate(value)).toBe(false);
    },
  );
});

describe("validEntry", () => {
  it("accepts a filled slot", () => {
    expect(validEntry(entry())).toBe(true);
  });

  it("rejects an empty or blank subject", () => {
    expect(validEntry(entry({ subject: "" }))).toBe(false);
    expect(validEntry(entry({ subject: "   " }))).toBe(false);
  });

  it("rejects a day outside Sunday to Saturday", () => {
    expect(validEntry(entry({ day: -1 }))).toBe(false);
    expect(validEntry(entry({ day: 7 }))).toBe(false);
    expect(validEntry(entry({ day: undefined }))).toBe(false);
  });

  it.each(["9:00", "24:00", "09:60", "0900", ""])("rejects the start time %s", (start) => {
    expect(validEntry(entry({ start }))).toBe(false);
  });

  it("rejects a slot that does not move forward in time", () => {
    expect(validEntry(entry({ end: "09:00" }))).toBe(false);
    expect(validEntry(entry({ end: "08:00" }))).toBe(false);
  });
});

describe("slotIdentity", () => {
  const slot = {
    day: 2,
    subject: "Digital System and Computer Organization",
    start: "09:00",
    end: "10:00",
  };

  it("matches the same slot written with different punctuation", () => {
    expect(slotIdentity(slot)).toBe(
      slotIdentity({ ...slot, subject: "digital system & computer organization" }),
    );
  });

  it("separates slots on a different day or time", () => {
    expect(slotIdentity(slot)).not.toBe(slotIdentity({ ...slot, day: 3 }));
    expect(slotIdentity(slot)).not.toBe(slotIdentity({ ...slot, start: "10:00", end: "11:00" }));
  });
});
