export type HijriDate = { day: number; month: number; year: number };

const formatter = (() => {
  try {
    return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
  } catch {
    return null;
  }
})();

/** Umm al-Qura date for a local day, shifted by the user's day adjustment. */
export function toHijri(date: Date, offsetDays = 0): HijriDate {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsetDays, 12);
  const parts = formatter?.formatToParts(d);
  const get = (type: string) => Number(parts?.find((p) => p.type === type)?.value);
  const result = { day: get("day"), month: get("month"), year: get("year") };
  // Some Intl builds ignore the calendar and answer in Gregorian; fall back to the tabular calendar.
  if (result.year > 1300 && result.year < 1700) return result;
  return tabularHijri(d);
}

/** Arithmetic (civil) Islamic calendar: can differ from Umm al-Qura by a day, which the user's adjustment covers. */
export function tabularHijri(date: Date): HijriDate {
  const jdn =
    Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) + 2440588;
  let l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  return { day: l - Math.floor((709 * month) / 24), month, year: 30 * n + j - 30 };
}
