import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { useStore, today } from "@/lib/store";
import {
  bestDay,
  currentStreak,
  formatMinutes,
  longestStreak,
  minutesInLastDays,
  recentDays,
  studyDays,
} from "@/lib/streak";

export const Route = createFileRoute("/streak")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Study streak — MUeRA" },
      {
        name: "description",
        content: "Minutes studied each day and the run of days you are on.",
      },
      { property: "og:title", content: "Study streak — MUeRA" },
      { property: "og:description", content: "Your daily study minutes and current streak." },
    ],
  }),
  component: StreakPage,
});

const label = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    weekday: "narrow",
    timeZone: "UTC",
  });

const shortDate = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

function Stat({ value, name, note }: { value: string; name: string; note: string }) {
  return (
    <div className="card-surface p-4">
      <p className="text-3xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-1 text-sm font-bold">{name}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function StreakPage() {
  const s = useStore();
  const day = today();
  const days = studyDays(s.tasks);
  const streak = currentStreak(days, day);
  const best = longestStreak(days);
  const week = minutesInLastDays(days, day, 7);
  const window = recentDays(days, day, 14);
  const peak = Math.max(...window.map((d) => d.minutes), 1);
  const top = bestDay(days);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study streak"
        sub="Finished study sessions, day by day. Nothing here is estimated: only sessions you marked done count."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          value={streak === 0 ? "0 days" : `${streak} day${streak === 1 ? "" : "s"}`}
          name="Current streak"
          note={
            streak === 0
              ? "Finish a session today to start one."
              : "Counted up to today, or yesterday if today is still open."
          }
        />
        <Stat
          value={`${best} day${best === 1 ? "" : "s"}`}
          name="Best run"
          note="Your longest run so far."
        />
        <Stat
          value={formatMinutes(week)}
          name="Last 7 days"
          note={
            top
              ? `Busiest day: ${shortDate(top.date)} at ${formatMinutes(top.minutes)}.`
              : "No sessions yet."
          }
        />
      </div>

      <section className="card-surface p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Last 14 days</h2>
          <span className="text-xs text-muted-foreground">
            {formatMinutes(minutesInLastDays(days, day, 14))} total
          </span>
        </div>
        {days.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No finished study sessions yet. Plan one in the Study Planner and mark it done; it lands
            here the same day.
          </p>
        ) : (
          <div className="mt-4 flex items-end gap-1.5">
            {window.map((d) => {
              const height = d.minutes ? Math.max(6, Math.round((d.minutes / peak) * 96)) : 2;
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className={`w-full rounded-t ${d.date === day ? "bg-primary" : "bg-muted-foreground/40"}`}
                    style={{ height }}
                    role="img"
                    aria-label={`${shortDate(d.date)}: ${d.minutes ? formatMinutes(d.minutes) : "nothing studied"}`}
                    title={`${shortDate(d.date)}: ${d.minutes ? formatMinutes(d.minutes) : "nothing yet"}`}
                  />
                  <span className="text-[10px] text-muted-foreground" aria-hidden="true">
                    {label(d.date)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card-surface p-4">
        <h2 className="text-sm font-bold">Recent days</h2>
        {days.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Nothing to list yet. Your first finished session shows up here.
          </p>
        ) : (
          <ul className="mt-2 divide-y">
            {recentDays(days, day, 7)
              .slice()
              .reverse()
              .map((d) => (
                <li key={d.date} className="flex items-center justify-between py-2 text-sm">
                  <span>
                    {shortDate(d.date)}
                    {d.date === day ? " · today" : ""}
                  </span>
                  <span className={d.minutes ? "font-semibold" : "text-muted-foreground"}>
                    {d.sessions
                      ? `${formatMinutes(d.minutes)} · ${d.sessions} session${d.sessions === 1 ? "" : "s"}`
                      : "no session"}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}
