/** Local calendar day as "yyyy-mm-dd" (the key used for daily records). */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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
