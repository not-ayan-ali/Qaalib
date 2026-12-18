/** Local calendar day as "yyyy-mm-dd" (the key used for daily records). */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon on the local day of a day key (the inverse of dayKey). */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

/**
 * Consecutive scheduled days the item was done, counting back from `today`.
 * An unticked today does not break the streak (the day is not over yet).
 */
export function streak(
  doneOn: (key: string) => boolean,
  today: Date,
  scheduledDays: number[] = [0, 1, 2, 3, 4, 5, 6],
): number {
  let count = 0;
  for (let i = 0; i < 400; i++) {
    const day = addDays(today, -i);
    if (!scheduledDays.includes(day.getDay())) continue;
    if (doneOn(dayKey(day))) count++;
    else if (i > 0) break;
  }
  return count;
}

/**
 * Counts, per prayer, the times that ended after `since` (ms) and by `now` without being ticked.
 * `endOf` gives when a prayer's time ends on a day, so a prayer becomes qada only once its time is over.
 */
export function missedPrayers<P extends string>(
  since: number,
  now: Date,
  prayers: readonly P[],
  endOf: (day: Date, prayer: P) => Date,
  doneOn: (key: string, prayer: P) => boolean,
): Record<P, number> {
  const counts = Object.fromEntries(prayers.map((p) => [p, 0])) as Record<P, number>;
  for (let i = 0; i <= 3660; i++) {
    const day = addDays(now, -i);
    if (addDays(day, 1).setHours(0, 0, 0, 0) <= since) break; // every prayer of this day ended before `since`
    for (const p of prayers) {
      const end = endOf(day, p).getTime();
      if (end > since && end <= now.getTime() && !doneOn(dayKey(day), p)) counts[p]++;
    }
  }
  return counts;
}

/**
 * Whether a prayer that ended at `end` (ms) was already counted into the Qada ledger, given when
 * missed prayers were last counted (ms, or a day key from older installs: counted through that day).
 */
export function countedAsMissed(end: number, checkedThrough: number | string | null): boolean {
  if (!checkedThrough) return false;
  const through =
    typeof checkedThrough === "string"
      ? fromKey(checkedThrough).setHours(24, 0, 0, 0)
      : checkedThrough;
  return end <= through;
}

type Scheduled = { id: string; category: string; days: number[] };

/** Share (0 to 1) of a day's items, the prayers plus practices due that weekday, that were ticked. */
export function dayShare(
  done: string[] = [],
  date: Date,
  prayers: readonly string[],
  habits: Scheduled[],
): number {
  const due = [
    ...prayers,
    ...habits.filter((h) => h.days.includes(date.getDay())).map((h) => h.id),
  ];
  return due.filter((id) => done.includes(id)).length / due.length;
}

/** Lifetime ticks per category; prayers count as salah. */
export function categoryTotals(
  days: Record<string, { done: string[] }>,
  prayers: readonly string[],
  habits: Scheduled[],
): Record<string, number> {
  const totals: Record<string, number> = { salah: 0, quran: 0, dhikr: 0, custom: 0 };
  const category = new Map(habits.map((h) => [h.id, h.category]));
  for (const { done } of Object.values(days))
    for (const id of done) {
      const c = prayers.includes(id) ? "salah" : category.get(id);
      if (c) totals[c]++;
    }
  return totals;
}

/** Short age of a post or comment as a translation key and count: just now, minutes, hours or days. */
export function age(createdAt: number, now: number) {
  const minutes = Math.floor((now - createdAt) / 60000);
  if (minutes < 1) return { key: "ummah.justNow", count: 0 };
  if (minutes < 60) return { key: "ummah.minutes", count: minutes };
  if (minutes < 1440) return { key: "ummah.hours", count: Math.floor(minutes / 60) };
  return { key: "ummah.days", count: Math.floor(minutes / 1440) };
}

/** Longest run of consecutive days among day keys (in any order). */
export function bestStreak(keys: string[]): number {
  const sorted = [...new Set(keys)].sort();
  let best = 0;
  let run = 0;
  sorted.forEach((key, i) => {
    run = i > 0 && dayKey(addDays(fromKey(sorted[i - 1]), 1)) === key ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
