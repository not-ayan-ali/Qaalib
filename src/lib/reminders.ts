import * as Notifications from "expo-notifications";
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
} from "expo-notifications";
import { t } from "i18next";

import { addDays } from "./days";
import { nextPrayer, PRAYERS, prayerTimes } from "./prayer";
import { useStore } from "./store";

const DAYS_AHEAD = 7;
const HABIT_CHANNEL = "habits";

/**
 * Adhan voices bundled as notification sounds (files in assets/sounds, listed in app.json).
 * Names are proper names, so never translated. `credit` is the attribution CC BY requires.
 */
export const ADHAN_VOICES = [
  {
    id: "makkah",
    name: "Masjid al-Haram, Makkah",
    credit: '"Adhan, Masjid al-Haram (2013)" by Seyfula Islam, CC BY 3.0, via Wikimedia Commons',
  },
  {
    id: "makkah_maghrib",
    name: "Masjid al-Haram, Maghrib",
    credit:
      '"Maghrib Adhan at the Masjid al-Haram (2012)" by 3omar Faruq, CC BY 3.0, via Wikimedia Commons',
  },
  {
    id: "malmo_fajr",
    name: "Besim Azemi, Malmö (Fajr)",
    credit:
      '"Eid al-Fitr Fajr azan, Malmö Mosque" by Islamic Center Malmö (muezzin Besim Azemi), CC BY 3.0, via Wikimedia Commons',
  },
  {
    id: "aaqib_azeez",
    name: "Aaqib Azeez",
    credit: '"The Adhan - Muslim Call to Prayer" by Aaqib Azeez, CC0, via Wikimedia Commons',
  },
  {
    id: "beautiful",
    name: "Adam-synagda",
    credit: '"Beautiful adhan" by Adam-synagda, CC0, via Wikimedia Commons',
  },
];

/** "default" is the phone's notification sound; its channel id predates the voices, so it stays. */
const prayerChannel = (voice: string) => `prayer-${voice}`;
const soundFile = (voice: string) => `adhan_${voice}.mp3`;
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

/** Turns reminders off in the app when notifications were blocked in the phone's settings, so the toggle tells the truth. */
export async function syncNotificationPermission() {
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted && useStore.getState().notifications)
    useStore.getState().set({ notifications: false });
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
  const {
    notifications,
    coords,
    method,
    madhab,
    mutedPrayers,
    habits,
    adhanVoice,
    qadaReminder,
    qada,
  } = useStore.getState();
  // Keep snoozes: they are one-off and would be lost if the app opened within the 10 minutes.
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => !n.content.data?.snooze)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (!notifications) return;

  // A channel's sound is fixed once created, so each voice has its own channel.
  const voice = ADHAN_VOICES.find((v) => v.id === adhanVoice);
  await Notifications.setNotificationChannelAsync(prayerChannel(voice ? voice.id : "default"), {
    name: voice ? `${t("reminders.prayerChannel")} · ${voice.name}` : t("reminders.prayerChannel"),
    importance: AndroidImportance.MAX,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
    // Alarm usage: the Adhan plays at alarm volume, and in full, unlike notification sounds, which some phones cut short.
    ...(voice && {
      sound: soundFile(voice.id),
      audioAttributes: {
        usage: AndroidAudioUsage.ALARM,
        contentType: AndroidAudioContentType.SONIFICATION,
      },
    }),
  });
  await Notifications.setNotificationChannelAsync(HABIT_CHANNEL, {
    name: t("reminders.habitChannel"),
    importance: AndroidImportance.DEFAULT,
  });

  const now = new Date();
  const jobs: Promise<string>[] = [];
  const qadaLeft = Object.values(qada).reduce((a, b) => a + b, 0);
  const remind = (title: string, body: string, at: Date) =>
    jobs.push(
      Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: at,
          channelId: HABIT_CHANNEL,
        },
      }),
    );
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = addDays(now, i);
    const qadaAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 10);
    // The count is today's; the ledger changes reschedule this, and each launch refreshes it.
    if (qadaReminder && qadaLeft > 0 && qadaAt > now)
      remind(t("qada.title"), t("reminders.qadaBody", { count: qadaLeft }), qadaAt);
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
      remind(habit.name || t(`practices.items.${habit.id}.name`), t("reminders.habitBody"), at);
    }
  }
  await Promise.all(jobs);
}

/** Rings the next prayer's alarm in `delayMs`, to check the sound and the full-screen Adhan. */
export function testAlarm(delayMs: number) {
  const { coords, method, madhab } = useStore.getState();
  const name = coords ? nextPrayer(new Date(), coords, method, madhab).name : "fajr";
  return schedulePrayer(name, new Date(), delayMs, true);
}

/**
 * A prayer alarm; tapping it opens the Adhan screen. With `delayMs` it rings that long from now
 * instead (the 10-minute snooze and the tests), and survives rescheduling. A `test` alarm's screen
 * can't tick the prayer.
 */
export function schedulePrayer(prayer: string, time: Date, delayMs?: number, test = false) {
  const voice = ADHAN_VOICES.find((v) => v.id === useStore.getState().adhanVoice);
  const snooze = delayMs !== undefined;
  const at = snooze ? new Date(Date.now() + delayMs) : time;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: t("reminders.prayerTitle", { prayer: t(`prayers.${prayer}`) }),
      body: t("adhan.translation"),
      // fullScreen: our expo-notifications patch opens the Adhan screen over the lock screen.
      data: { prayer, time: time.getTime(), snooze, test, fullScreen: true },
      autoDismiss: false, // opening the Adhan screen must not stop the sound; its buttons dismiss it
      priority: Notifications.AndroidNotificationPriority.MAX,
      sound: voice ? soundFile(voice.id) : true, // Android 8+ uses the channel's sound instead
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: prayerChannel(voice ? voice.id : "default"),
      delivery: "alarmClock",
    },
  });
}
