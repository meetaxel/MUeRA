import { beforeEach, describe, expect, it } from "vitest";
import { actions, getState, setState, type Task } from "./store";
import { validEntry } from "./timetable";

// The demo button fills a real account with sample records. These guards keep the
// sample timetable importable, the attendance numbers believable, and clearing the
// demo from taking the user's own work with it.

const ownTask: Task = {
  id: "own-1",
  title: "Read chapter 4",
  subject: "Maths",
  type: "assignment",
  date: "2026-12-20",
  done: false,
};

beforeEach(() => {
  actions.wipeAll();
});

describe("demo data", () => {
  it("loads a timetable that passes the same guards as an imported one", () => {
    actions.loadDemo();
    const { timetable } = getState();
    expect(timetable.length).toBeGreaterThan(0);
    for (const slot of timetable) expect(validEntry(slot)).toBe(true);
  });

  it("keeps the sample attendance numbers consistent", () => {
    actions.loadDemo();
    const { subjects } = getState();
    expect(subjects.length).toBeGreaterThan(0);
    for (const s of subjects) {
      expect(s.conducted).toBeGreaterThan(0);
      expect(s.attended).toBeLessThanOrEqual(s.conducted);
      expect(s.difficulty).toBeGreaterThanOrEqual(1);
      expect(s.difficulty).toBeLessThanOrEqual(5);
    }
  });

  it("marks every loaded record as demo so it can be removed again", () => {
    actions.loadDemo();
    const s = getState();
    const all = [...s.tasks, ...s.subjects, ...s.timetable, ...s.docs];
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((x) => x.demo)).toBe(true);
  });

  it("replaces the previous demo instead of stacking a second copy", () => {
    actions.loadDemo();
    const first = getState();
    actions.loadDemo();
    const second = getState();
    expect(second.tasks.length).toBe(first.tasks.length);
    expect(second.subjects.length).toBe(first.subjects.length);
    expect(second.timetable.length).toBe(first.timetable.length);
  });

  it("clears only the demo and keeps the user's own work", () => {
    setState((s) => ({ tasks: [...s.tasks, ownTask] }));
    actions.loadDemo();
    expect(getState().tasks.length).toBeGreaterThan(1);

    actions.clearDemo();

    expect(getState().tasks).toEqual([ownTask]);
    expect(getState().subjects).toEqual([]);
    expect(getState().timetable).toEqual([]);
    expect(getState().docs).toEqual([]);
  });
});
