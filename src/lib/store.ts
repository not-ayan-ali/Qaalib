import Storage from "expo-sqlite/kv-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { deviceLanguage } from "../i18n";
import { countedAsMissed, fromKey, missedPrayers } from "./days";
import { type Coords, type Madhab, type Method, type Prayer, prayerEnd, PRAYERS } from "./prayer";

export type Category = "salah" | "quran" | "dhikr" | "custom";
export type Habit = {
  id: string;
  /** Empty for the built-in practices, whose name comes from translations. */
  name: string;
  category: Category;
  remind: boolean;
  time: string; // "HH:mm"
  days: number[]; // 0 = Sunday
};
export type DayRecord = {
  done: string[];
  intention?: string;
  intentionSkipped?: boolean;
  /** The user closed the intention note on Reflect for this day. */
  intentionHidden?: boolean;
  /** Journal notes, by prayer or habit id. */
  notes?: Record<string, string>;
};

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const PRESET_PRACTICES: Habit[] = [
  { id: "quran", name: "", category: "quran", remind: false, time: "08:00", days: EVERY_DAY },
  { id: "dhikr", name: "", category: "dhikr", remind: false, time: "07:00", days: EVERY_DAY },
  { id: "kahf", name: "", category: "quran", remind: false, time: "10:00", days: [5] },
  { id: "tahajjud", name: "", category: "salah", remind: false, time: "03:30", days: EVERY_DAY },
  { id: "fasts", name: "", category: "custom", remind: false, time: "04:00", days: [1, 4] },
];

type State = {
  /** 0 welcome, 1 language, 2 keep time, 3 practices, 4 done. Lets onboarding resume after a reload. */
  onboardingStep: number;
  /** Display name from Edit profile; empty shows "Guest". */
  name: string;
  language: string;
  coords: Coords | null;
  /** City name for the Prayer times header, when the phone could look it up. */
  place: string | null;
  notifications: boolean;
  /** Prayers whose reminder the user turned off with the bell on Today. */
  mutedPrayers: string[];
  /** An id from ADHAN_VOICES, or "default" for the phone's notification sound. */
  adhanVoice: string;
  /** Daily 10:00 nudge while the Qada ledger is not empty. */
  qadaReminder: boolean;
  /** Days added to the Umm al-Qura date to match local moon sighting (-2 to 2). */
  hijriOffset: number;
  /** True until the user picks the Hijri adjustment; then location no longer changes it. */
  hijriAuto: boolean;
  /** The user ticked "Don't show this again" on the Ummah adab rules. */
  adabSeen: boolean;
  /** The first-run app tour was finished or skipped. */
  tourDone: boolean;
  method: Method;
  madhab: Madhab;
  habits: Habit[];
  days: Record<string, DayRecord>;
  qada: Record<string, number>;
  /** Last day already counted into the Qada ledger. */
  /** When missed prayers were last counted (ms). Older installs stored a day key: counted through that day. */
  qadaCheckedThrough: number | string | null;
  set: (patch: Partial<State>) => void;
  toggleDone: (day: string, id: string) => void;
  updateDay: (day: string, patch: Partial<DayRecord>) => void;
  addHabit: (habit: Habit) => void;
  /** Adds the prayers left unticked on each finished day since the last check. */
  catchUpQada: (now: Date) => void;
};

// Synchronous storage, so the store is ready on the first render with no loading state.
export const syncStorage = {
  getItem: (key: string) => Storage.getItemSync(key),
  setItem: (key: string, value: string) => Storage.setItemSync(key, value),
  removeItem: (key: string) => {
    Storage.removeItemSync(key);
  },
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      onboardingStep: 0,
      name: "",
      language: deviceLanguage(),
      coords: null,
      place: null,
      notifications: false,
      mutedPrayers: [],
      adhanVoice: "default",
      qadaReminder: false,
      hijriOffset: 0,
      hijriAuto: true,
      adabSeen: false,
      tourDone: false,
      method: "mwl",
      madhab: "shafi",
      habits: PRESET_PRACTICES.slice(0, 2),
      days: {},
      qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      qadaCheckedThrough: null,
      set: (patch) => set(patch),
      toggleDone: (day, id) =>
        set((s) => {
          const record = s.days[day] ?? { done: [] };
          const ticking = !record.done.includes(id);
          const done = ticking ? [...record.done, id] : record.done.filter((d) => d !== id);
          const patch = { days: { ...s.days, [day]: { ...record, done } } };
          if (!PRAYERS.includes(id as Prayer)) return patch;
          // Ticked after its time ended: it was already counted into Qada, so take it back out
          // (and put it back if unticked).
          // shortcut: on the install day, prayers that ended before the first launch were never counted,
          // so ticking one late can take one off a Qada count the user entered. Clamped at 0.
          const end = prayerEnd(fromKey(day), id as Prayer, s.coords, s.method, s.madhab).getTime();
          if (!countedAsMissed(end, s.qadaCheckedThrough)) return patch;
          const count = Math.max(0, (s.qada[id] ?? 0) + (ticking ? -1 : 1));
          return { ...patch, qada: { ...s.qada, [id]: count } };
        }),
      updateDay: (day, patch) =>
        set((s) => ({
          days: { ...s.days, [day]: { ...(s.days[day] ?? { done: [] }), ...patch } },
        })),
      addHabit: (habit) => set((s) => ({ habits: [...s.habits, habit] })),
      catchUpQada: (now) =>
        set((s) => {
          if (s.onboardingStep < 4) return {}; // the ledger starts once the user has set up the app
          // First run: start counting from now, never backfill time before the app was used.
          if (!s.qadaCheckedThrough) return { qadaCheckedThrough: now.getTime() };
          const since =
            typeof s.qadaCheckedThrough === "string"
              ? fromKey(s.qadaCheckedThrough).setHours(24, 0, 0, 0)
              : s.qadaCheckedThrough;
          if (now.getTime() <= since) return {}; // already counted (or the clock moved back)
          const missed = missedPrayers(
            since,
            now,
            PRAYERS,
            (day, p) => prayerEnd(day, p, s.coords, s.method, s.madhab),
            (k, p) => !!s.days[k]?.done.includes(p),
          );
          const qada = { ...s.qada };
          for (const p of PRAYERS) qada[p] = (qada[p] ?? 0) + missed[p];
          return { qada, qadaCheckedThrough: now.getTime() };
        }),
    }),
    { name: "qaalib", storage: createJSONStorage(() => syncStorage) },
  ),
);
