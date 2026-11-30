import { act, cleanup, render, screen } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { format } from "date-fns";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toastMock = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("sonner", () => ({ toast: Object.assign(toastMock.toast, { error: vi.fn() }) }));

const supa = vi.hoisted(() => ({
  configured: true,
  client: {
    auth: {
      getSession: async () => ({
        data: { session: { user: { id: "u1", email: "a@b.c" } } },
      }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithOAuth: async () => ({ error: null }),
      signOut: async () => ({}),
    },
  },
}));
vi.mock("@/lib/supabase", () => ({
  get supabaseConfigured() {
    return supa.configured;
  },
  get supabase() {
    return supa.client;
  },
}));

import { AppShell, PageHeader } from "./app-shell";
import { setState } from "@/lib/store";

const PATHS = ["/", "/calendar", "/scan", "/planner", "/learn", "/attendance", "/assistant", "/settings"];

const resetStore = () =>
  setState(() => ({
    tasks: [],
    subjects: [],
    timetable: [],
    docs: [],
    chat: [],
    planNote: "",
    aiCalls: 0,
    attendanceRecords: [],
  }));

const renderShell = (path = "/") => {
  const root = createRootRoute({
    component: () => (
      <AppShell>
        <div>page body</div>
      </AppShell>
    ),
  });
  const router = createRouter({
    routeTree: root.addChildren(
      PATHS.map((p) => createRoute({ getParentRoute: () => root, path: p, component: () => null })),
    ),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return render(<RouterProvider router={router} />);
};

beforeEach(() => {
  resetStore();
  toastMock.toast.mockClear();
});
afterEach(cleanup);

describe("AppShell", () => {
  it("renders the nav, the signed-in shell and its children", async () => {
    renderShell();
    expect(await screen.findByText("page body")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Calendar/ })).toHaveLength(2);
    expect(screen.getByText(/Plan smarter\. Learn easier\./)).toBeInTheDocument();
  });

  it("marks the current route active in both navs", async () => {
    renderShell("/calendar");
    const links = await screen.findAllByRole("link", { name: /Calendar/ });
    expect(links[0].className).toContain("bg-sidebar-primary");
    expect(links[1].className).toContain("text-primary");
    const home = screen.getAllByRole("link", { name: /Home/ });
    expect(home[0].className).not.toContain("bg-sidebar-primary");
  });

  it("shows the demo banner only while demo data is present", async () => {
    renderShell();
    await screen.findByText("page body");
    expect(screen.queryByText(/viewing sample demo data/)).not.toBeInTheDocument();
    act(() =>
      setState((s) => ({
        tasks: [
          ...s.tasks,
          { id: "d1", title: "Sample", subject: "Demo", type: "assignment", date: "2026-12-01", done: false, demo: true },
        ],
      })),
    );
    expect(await screen.findByText(/viewing sample demo data/)).toBeInTheDocument();
  });

  it("shows the device AI request count from the store", async () => {
    renderShell();
    await screen.findByText("page body");
    act(() => setState(() => ({ aiCalls: 7 })));
    expect(await screen.findByText("AI requests this device: 7")).toBeInTheDocument();
  });

  it("fires one reminder toast for a due task, not one per tick", async () => {
    vi.useFakeTimers();
    try {
      const now = new Date();
      setState((s) => ({
        tasks: [
          ...s.tasks,
          {
            id: "r1",
            title: "Revise notes",
            subject: "Maths",
            type: "study",
            date: format(now, "yyyy-MM-dd"),
            time: format(now, "HH:mm"),
            reminderMin: 0,
            done: false,
          },
        ],
      }));
      renderShell();
      await act(async () => {});
      expect(toastMock.toast).toHaveBeenCalledTimes(1);
      expect(toastMock.toast.mock.calls[0][0]).toBe("Reminder: Revise notes");
      await act(async () => {
        vi.advanceTimersByTime(40000);
      });
      expect(toastMock.toast).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("PageHeader", () => {
  it("renders title, subtitle and actions", () => {
    render(
      <PageHeader title="Planner" sub="Week of Nov 30">
        <button>New task</button>
      </PageHeader>,
    );
    expect(screen.getByRole("heading", { name: "Planner" })).toBeInTheDocument();
    expect(screen.getByText("Week of Nov 30")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New task" })).toBeInTheDocument();
  });
});
