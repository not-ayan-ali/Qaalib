import * as Notifications from "expo-notifications";
import { AndroidImportance, AndroidNotificationVisibility } from "expo-notifications";
import { t } from "i18next";

import { addDays } from "./days";
import { PRAYERS, prayerTimes } from "./prayer";
import { useStore } from "./store";

const DAYS_AHEAD = 7;
// shortcut: default system sound; when Adhan audio is bundled, add one channel per voice (channel sounds are fixed once created).
const PRAYER_CHANNEL = "prayer-default";
const HABIT_CHANNEL = "habits";
let queue: Promise<void> = Promise.resolve();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Asks for notification permission (and exact alarms, which Android 14+ denies by default). Returns whether reminders can show. */
export async function enableNotifications() {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (granted && !(await Notifications.getExactAlarmPermissionsAsync()).granted) {
    // Without exact alarms the Adhan can arrive minutes late; the user can still decline.
    await Notifications.requestExactAlarmPermissionsAsync().catch(() => {});
  }
  useStore.getState().set({ notifications: granted });
  return granted;
}

/**
 * Replaces all scheduled reminders with the next week of prayer and habit alarms.
 * Called on every launch and whenever a setting they depend on changes, so the week keeps refilling.
 * Android restores them itself after a reboot.
 */
export function scheduleReminders() {
  // One run at a time: overlapping runs could each schedule the week and ring twice.
  queue = queue.then(reschedule, reschedule);
  return queue;
}
async function reschedule() {
  const { notifications, coords, method, madhab, mutedPrayers, habits } = useStore.getState();
  // Keep snoozes: they are one-off and would be lost if the app opened within the 10 minutes.
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => !n.content.data?.snooze)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (!notifications) return;

  await Notifications.setNotificationChannelAsync(PRAYER_CHANNEL, {
    name: t("reminders.prayerChannel"),
    importance: AndroidImportance.MAX,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
  });
  await Notifications.setNotificationChannelAsync(HABIT_CHANNEL, {
    name: t("reminders.habitChannel"),
    importance: AndroidImportance.DEFAULT,
  });

  const now = new Date();
  const jobs: Promise<string>[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = addDays(now, i);
    if (coords) {
      const times = prayerTimes(day, coords, method, madhab);
      for (const prayer of PRAYERS) {
        if (mutedPrayers.includes(prayer) || times[prayer] <= now) continue;
        jobs.push(schedulePrayer(prayer, times[prayer]));
      }
    }
    for (const habit of habits) {
      if (!habit.remind || !habit.days.includes(day.getDay())) continue;
      const [h, m] = habit.time.split(":").map(Number);
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
      if (at <= now) continue;
      jobs.push(
        Notifications.scheduleNotificationAsync({
          content: {
            title: habit.name || t(`practices.items.${habit.id}.name`),
            body: t("reminders.habitBody"),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: HABIT_CHANNEL,
          },
        }),
      );
    }
  }
  await Promise.all(jobs);
}

/**
 * A prayer alarm; tapping it opens the Adhan screen. With `delayMs` it rings that long from now
 * instead (the 10-minute snooze and the menu's test), and survives rescheduling.
 */
export function schedulePrayer(prayer: string, time: Date, delayMs?: number) {
  const snooze = delayMs !== undefined;
  const at = snooze ? new Date(Date.now() + delayMs) : time;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: t("reminders.prayerTitle", { prayer: t(`prayers.${prayer}`) }),
      body: t("adhan.translation"),
      data: { prayer, time: time.getTime(), snooze },
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: PRAYER_CHANNEL,
      delivery: "alarmClock",
    },
  });
}
