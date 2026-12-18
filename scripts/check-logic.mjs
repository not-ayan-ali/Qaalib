// Self-check for the date logic. Run: npm run check:logic (Node 23+ runs the .ts files directly).
import assert from "node:assert/strict";

import {
  addDays,
  age,
  bestStreak,
  categoryTotals,
  countedAsMissed,
  dayKey,
  dayShare,
  missedPrayers,
  streak,
} from "../src/lib/days.ts";
import { HADITH40, hadithFor } from "../src/lib/hadith40.ts";
import { hijriOffsetFor, tabularHijri, toHijri } from "../src/lib/hijri.ts";

const d = new Date(2026, 11, 16, 12);
assert.equal(dayKey(d), "2026-12-16");
assert.equal(dayKey(addDays(d, 16)), "2027-01-01");

// Umm al-Qura: 16 Dec 2026 is 7 Rajab 1448; 1 Ramadan 1447 fell on 18 Feb 2026.
assert.deepEqual(toHijri(d), { day: 7, month: 7, year: 1448 });
assert.deepEqual(toHijri(new Date(2026, 1, 18)), { day: 1, month: 9, year: 1447 });
assert.deepEqual(toHijri(d, 1), { day: 8, month: 7, year: 1448 });
// The arithmetic fallback stays within a couple of days of Umm al-Qura.
for (let i = 0; i < 400; i += 7) {
  const day = addDays(d, i);
  const a = toHijri(day);
  const b = tabularHijri(day);
  assert.ok(a.year === b.year || Math.abs(a.month - b.month) === 11, `year ${dayKey(day)}`);
  assert.ok(Math.abs(a.day - b.day) <= 2 || a.month !== b.month, `day ${dayKey(day)}`);
}

// Streaks: today unticked does not break it; a missed day does; unscheduled days are skipped.
const done = new Set(["2026-12-13", "2026-12-14", "2026-12-15"]);
assert.equal(
  streak((k) => done.has(k), d),
  3,
);
done.add("2026-12-16");
assert.equal(
  streak((k) => done.has(k), d),
  4,
);
assert.equal(
  streak((k) => done.has(k), addDays(d, 2)),
  0,
);
const fridays = new Set(["2026-12-04", "2026-12-11"]);
assert.equal(
  streak((k) => fridays.has(k), d, [5]),
  2,
);

// Qada: a prayer counts once its time has ended unticked, and only if it ended after the last check.
// Test ends: fajr at 06:00, isha at midnight. `d` is 16 Dec 12:00.
const endOf = (day, p) =>
  p === "fajr"
    ? new Date(new Date(day).setHours(6, 0, 0, 0))
    : new Date(addDays(day, 1).setHours(0, 0, 0, 0));
const ticked = new Set(["2026-12-15:fajr", "2026-12-15:isha"]);
const since = new Date(2026, 11, 14, 0).getTime();
const missed = missedPrayers(since, d, ["fajr", "isha"], endOf, (k, p) => ticked.has(`${k}:${p}`));
// 14th missed both, 15th prayed both, 16th: Fajr is over (missed), Isha hasn't ended yet.
assert.deepEqual(missed, { fajr: 2, isha: 1 });
// Nothing ended between 07:00 and noon.
assert.deepEqual(
  missedPrayers(new Date(2026, 11, 16, 7).getTime(), d, ["fajr", "isha"], endOf, () => false),
  { fajr: 0, isha: 0 },
);

// Ticking late takes a prayer out of Qada only if it was already counted.
const fajrEnd = new Date(2026, 11, 16, 6).getTime();
assert.equal(countedAsMissed(fajrEnd, new Date(2026, 11, 16, 7).getTime()), true);
assert.equal(countedAsMissed(fajrEnd, new Date(2026, 11, 16, 5).getTime()), false);
assert.equal(countedAsMissed(fajrEnd, null), false);
assert.equal(countedAsMissed(fajrEnd, "2026-12-15"), false); // older installs: counted through the 15th
assert.equal(countedAsMissed(fajrEnd, "2026-12-16"), true);

// Progress: share of the day's due items, and lifetime ticks by category.
const habits = [
  { id: "quran", category: "quran", days: [0, 1, 2, 3, 4, 5, 6] },
  { id: "kahf", category: "quran", days: [5] }, // Fridays only; 16 Dec 2026 is a Wednesday
];
assert.equal(dayShare(["fajr", "quran"], d, ["fajr", "isha"], habits), 2 / 3);
assert.equal(dayShare(undefined, d, ["fajr"], habits), 0);
assert.deepEqual(
  categoryTotals(
    { a: { done: ["fajr", "quran", "gone"] }, b: { done: ["fajr", "kahf"] } },
    ["fajr"],
    habits,
  ),
  { salah: 2, quran: 2, dhikr: 0, custom: 0 },
);

// Post ages: under a minute is "just now", then minutes, hours, days.
const t0 = Date.UTC(2026, 11, 17, 12);
assert.equal(age(t0, t0 + 30e3).key, "ummah.justNow");
assert.deepEqual(age(t0, t0 + 59 * 60e3), { key: "ummah.minutes", count: 59 });
assert.deepEqual(age(t0, t0 + 60 * 60e3), { key: "ummah.hours", count: 1 });
assert.deepEqual(age(t0, t0 + 50 * 3600e3), { key: "ummah.days", count: 2 });
assert.equal(age(t0 + 60e3, t0).key, "ummah.justNow"); // clock skew: a future time reads as now

// Best streak: longest run, order and duplicates ignored, across month ends.
assert.equal(bestStreak([]), 0);
assert.equal(bestStreak(["2026-12-03", "2026-12-01", "2026-12-02", "2026-12-02", "2026-12-05"]), 3);
assert.equal(bestStreak(["2026-11-30", "2026-12-01", "2026-12-03"]), 2);

// The forty hadith: all 40 present, in order, with Arabic, English and Urdu; days outside 0..39 clamp.
assert.deepEqual(
  HADITH40.map((h) => h.n),
  Array.from({ length: 40 }, (_, i) => i + 1),
);
for (const h of HADITH40) assert.ok(h.ar && h.text.en && h.text.ur && h.grade.ar, `hadith ${h.n}`);
assert.equal(new Set(HADITH40.map((h) => h.id)).size, 40);
assert.equal(hadithFor(-1).n, 1);
assert.equal(hadithFor(45).n, 40);

// The in-app Legal screen must match docs/ (regenerate with node scripts/build-legal.mjs).
{
  const { readFileSync } = await import("node:fs");
  const { LEGAL } = await import("../src/lib/legal.ts");
  const doc = (f) =>
    readFileSync(new URL(`../docs/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(LEGAL.privacy, doc("privacy-policy.md"), "run node scripts/build-legal.mjs");
  assert.equal(LEGAL.terms, doc("terms-of-use.md"), "run node scripts/build-legal.mjs");
}
// Reflect's Arabic is the ayah alone: no Basmala added by the API, no ۞ hizb mark.
{
  const { AYAT } = await import("../src/lib/ayat.ts");
  for (const a of AYAT) assert.ok(!/^بِسْمِ|۞/.test(a.ar), `ayah ${a.ref}`);
}

// Hijri: South Asia defaults a day behind Umm al-Qura; unknown or other countries keep it.
assert.equal(hijriOffsetFor("pk"), -1);
assert.equal(hijriOffsetFor("SA"), 0);
assert.equal(hijriOffsetFor(null), 0);

console.log("logic checks passed");
