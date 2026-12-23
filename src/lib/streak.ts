import type { Task } from "./store";

/** One day of finished study sessions. */
export type StudyDay = { date: string; minutes: number; sessions: number };

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Shift a yyyy-MM-dd date by whole days without going through local time. */
export function shiftDay(date: string, delta: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/**
 * Finished study sessions grouped by day, oldest first. Only tasks of type "study"
 * that are marked done count; a session without a duration still counts as a day
 * studied, it just adds no minutes.
 */
export function studyDays(tasks: Task[]): StudyDay[] {
  const byDate = new Map<string, StudyDay>();
  for (const task of tasks) {
    if (task.type !== "study" || !task.done || !isDate(task.date)) continue;
    const day = byDate.get(task.date) ?? { date: task.date, minutes: 0, sessions: 0 };
    day.minutes += Math.max(0, Math.round(task.durationMin ?? 0));
    day.sessions += 1;
    byDate.set(task.date, day);
  }
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * Consecutive studied days ending today. A day with nothing studied yet does not
 * break the run until it is over, so the streak is also counted from yesterday.
 */
export function currentStreak(days: StudyDay[], today: string): number {
  const studied = new Set(days.map((d) => d.date));
  let cursor = studied.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (studied.has(cursor)) {
    count += 1;
    cursor = shiftDay(cursor, -1);
  }
  return count;
}

/** The longest run of consecutive studied days in the whole history. */
export function longestStreak(days: StudyDay[]): number {
  const sorted = [...new Set(days.map((d) => d.date))].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const date of sorted) {
    run = prev && shiftDay(prev, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    prev = date;
  }
  return best;
}

/** The last `count` days, oldest first, with empty days filled in as zeros. */
export function recentDays(days: StudyDay[], today: string, count: number): StudyDay[] {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const out: StudyDay[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const date = shiftDay(today, -i);
    out.push(byDate.get(date) ?? { date, minutes: 0, sessions: 0 });
  }
  return out;
}

/** Minutes studied across the last `count` days, today included. */
export function minutesInLastDays(days: StudyDay[], today: string, count: number): number {
  return recentDays(days, today, count).reduce((sum, d) => sum + d.minutes, 0);
}

/** The busiest day in the history, or null when nothing was studied yet. */
export function bestDay(days: StudyDay[]): StudyDay | null {
  let best: StudyDay | null = null;
  for (const day of days) if (!best || day.minutes > best.minutes) best = day;
  return best;
}

/** Minutes as a short label: 45m, 1h, 1h 30m. Negative input counts as zero. */
export function formatMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}
