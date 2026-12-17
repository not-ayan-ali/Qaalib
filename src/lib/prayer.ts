import { CalculationMethod, Coordinates, PrayerTimes, Qibla } from "adhan";

import { addDays } from "./days";

export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
export type Prayer = (typeof PRAYERS)[number];

export const METHODS = {
  mwl: CalculationMethod.MuslimWorldLeague,
  isna: CalculationMethod.NorthAmerica,
  makkah: CalculationMethod.UmmAlQura,
  egypt: CalculationMethod.Egyptian,
  karachi: CalculationMethod.Karachi,
};
export type Method = keyof typeof METHODS;
export type Madhab = "shafi" | "hanafi";
export type Coords = { latitude: number; longitude: number };

export function prayerTimes(date: Date, coords: Coords, method: Method, madhab: Madhab) {
  const params = METHODS[method]();
  params.madhab = madhab;
  return new PrayerTimes(new Coordinates(coords.latitude, coords.longitude), date, params);
}

/** The next of the five prayers after `now`, rolling over to tomorrow's Fajr after Isha. */
export function nextPrayer(now: Date, coords: Coords, method: Method, madhab: Madhab) {
  const today = prayerTimes(now, coords, method, madhab);
  const name = PRAYERS.find((p) => today[p] > now);
  if (name) return { name, time: today[name] };
  return { name: "fajr" as const, time: prayerTimes(addDays(now, 1), coords, method, madhab).fajr };
}

export function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Bearing to the Kaaba in degrees from true north. */
export const qiblaBearing = (c: Coords) => Qibla(new Coordinates(c.latitude, c.longitude));
