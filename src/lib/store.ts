import Storage from "expo-sqlite/kv-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { deviceLanguage } from "../i18n";
import type { Coords, Madhab, Method } from "./prayer";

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
export type DayRecord = { done: string[]; intention?: string; intentionSkipped?: boolean };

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
  language: string;
  coords: Coords | null;
  notifications: boolean;
  method: Method;
  madhab: Madhab;
  habits: Habit[];
  days: Record<string, DayRecord>;
  set: (patch: Partial<State>) => void;
  toggleDone: (day: string, id: string) => void;
  updateDay: (day: string, patch: Partial<DayRecord>) => void;
  addHabit: (habit: Habit) => void;
};

// Synchronous storage, so the store is ready on the first render with no loading state.
const syncStorage = {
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
      language: deviceLanguage(),
      coords: null,
      notifications: false,
      method: "mwl",
      madhab: "shafi",
      habits: PRESET_PRACTICES.slice(0, 2),
      days: {},
      set: (patch) => set(patch),
      toggleDone: (day, id) =>
        set((s) => {
          const record = s.days[day] ?? { done: [] };
          const done = record.done.includes(id)
            ? record.done.filter((d) => d !== id)
            : [...record.done, id];
          return { days: { ...s.days, [day]: { ...record, done } } };
        }),
      updateDay: (day, patch) =>
        set((s) => ({
          days: { ...s.days, [day]: { ...(s.days[day] ?? { done: [] }), ...patch } },
        })),
      addHabit: (habit) => set((s) => ({ habits: [...s.habits, habit] })),
    }),
    { name: "qaalib", storage: createJSONStorage(() => syncStorage) },
  ),
);
