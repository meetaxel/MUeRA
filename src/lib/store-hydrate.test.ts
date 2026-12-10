import { beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "muera-v1";

// hydrate() runs once per module instance, so each case loads a fresh copy of the
// store after writing the saved payload it should read.

async function loadStore() {
  vi.resetModules();
  return await import("./store");
}

beforeEach(() => {
  localStorage.clear();
});

describe("hydrate", () => {
  it("starts empty when nothing was saved", async () => {
    const store = await loadStore();
    store.hydrate();
    expect(store.getState().tasks).toEqual([]);
    expect(store.getState().subjects).toEqual([]);
    expect(store.getState().settings).toEqual(store.defaultSettings);
  });

  it("restores saved tasks and fills missing settings from the defaults", async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        tasks: [
          {
            id: "t1",
            title: "Lab report",
            subject: "DSCO",
            type: "assignment",
            date: "2026-12-11",
            done: false,
          },
        ],
        settings: { threshold: 80 },
      }),
    );

    const store = await loadStore();
    store.hydrate();

    expect(store.getState().tasks.map((t) => t.id)).toEqual(["t1"]);
    expect(store.getState().settings).toEqual({ ...store.defaultSettings, threshold: 80 });
  });

  it("coerces attendance counters that were saved as junk", async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        subjects: [
          { id: "s1", name: "DSCO", difficulty: 3, attended: "12", conducted: "abc" },
          { id: "s2", name: "EM", difficulty: 2, attended: -4, conducted: null },
        ],
      }),
    );

    const store = await loadStore();
    store.hydrate();

    expect(store.getState().subjects.map((s) => [s.attended, s.conducted])).toEqual([
      [12, 0],
      [0, 0],
    ]);
  });

  it("falls back to an empty state when the saved copy is not valid JSON", async () => {
    localStorage.setItem(KEY, "{not json");

    const store = await loadStore();
    expect(() => store.hydrate()).not.toThrow();
    expect(store.getState().tasks).toEqual([]);
    expect(store.getState().settings).toEqual(store.defaultSettings);
  });

  it("reads the saved copy only on the first call", async () => {
    const store = await loadStore();
    store.hydrate();
    localStorage.setItem(KEY, JSON.stringify({ tasks: [{ id: "late" }] }));
    store.hydrate();
    expect(store.getState().tasks).toEqual([]);
  });
});
