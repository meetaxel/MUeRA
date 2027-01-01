import { describe, expect, it } from "vitest";
import { attendancePct, classesCanMiss, classesNeeded, simulate } from "./attendance";

describe("attendancePct", () => {
  it("reports null until a class has been conducted", () => {
    expect(attendancePct(0, 0)).toBeNull();
    expect(attendancePct(5, 0)).toBeNull();
  });
  it("counts a conducted class with no attendance as zero percent", () =>
    expect(attendancePct(0, 5)).toBe(0));
});

describe("classesNeeded", () => {
  it("rounds up so the target is actually reached", () =>
    expect(classesNeeded(20, 31, 0.75)).toBe(13));
  it("asks for nothing before the first class", () => expect(classesNeeded(0, 0, 0.75)).toBe(0));
  it("treats a zero target as already met", () => expect(classesNeeded(0, 10, 0)).toBe(0));
});

describe("classesCanMiss", () => {
  it("counts the slack above the target", () => expect(classesCanMiss(31, 40, 0.75)).toBe(1));
  it("is zero while the target is not met", () => expect(classesCanMiss(20, 40, 0.75)).toBe(0));
  it("is unlimited for a zero target", () => expect(classesCanMiss(0, 10, 0)).toBe(Infinity));
});

describe("simulate", () => {
  it("adds attended classes to both sides of the fraction", () =>
    expect(simulate(30, 40, 4, 0)).toEqual({ attended: 34, conducted: 44, pct: (34 / 44) * 100 }));
  it("adds missed classes to the conducted side only", () =>
    expect(simulate(30, 40, 0, 4)).toEqual({ attended: 30, conducted: 44, pct: (30 / 44) * 100 }));
  it("keeps the current percentage when nothing is simulated", () =>
    expect(simulate(30, 40, 0, 0).pct).toBe(75));
  it("has no percentage before any class is conducted", () =>
    expect(simulate(0, 0, 0, 0).pct).toBeNull());
  it("reaches 100% when every simulated class is attended from zero", () =>
    expect(simulate(0, 0, 2, 0)).toEqual({ attended: 2, conducted: 2, pct: 100 }));
});
