import * as Notifications from "expo-notifications";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OutlineButton, PrimaryButton, TextButton } from "@/components/ui";
import { dayKey } from "@/lib/days";
import { formatTime } from "@/lib/prayer";
import { schedulePrayer } from "@/lib/reminders";
import { useStore } from "@/lib/store";
import { showOverLockScreen } from "../../modules/lock-screen";

const SNOOZE_MS = 10 * 60 * 1000;
const CALL = "حَيَّ عَلَى الصَّلَاةِ"; // "Come to prayer", from the Adhan itself, so never translated

/**
 * The Adhan alert. A prayer alarm opens it full screen (over the lock screen and other apps when Android
 * allows full-screen alarms), or by tapping the notification.
 */
export default function Adhan() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ prayer: string; time: string; test?: string }>();
  const time = new Date(Number(params.time));
  const prayer = params.prayer ?? "fajr";

  useEffect(() => {
    showOverLockScreen(true);
    return () => showOverLockScreen(false);
  }, []);

  // Dismissing the notification also stops its sound.
  const done = () => Notifications.dismissAllNotificationsAsync().finally(() => router.back());

  const prayed = () => {
    const { days, toggleDone } = useStore.getState();
    const key = dayKey(time);
    if (!days[key]?.done.includes(prayer)) toggleDone(key, prayer);
    done();
  };

  const snooze = () => {
    schedulePrayer(prayer, time, SNOOZE_MS);
    done();
  };

  return (
    <View
      className="bg-surface flex-1 justify-between px-6"
      style={{ paddingTop: insets.top + 64, paddingBottom: insets.bottom + 40 }}
    >
      <View className="items-center gap-2 pt-4">
        <Text className="font-label text-label-caps text-on-surface-variant uppercase">
          {t("adhan.itIsTime")}
        </Text>
        <Text
          accessibilityRole="header"
          className="font-display text-on-surface text-[64px] leading-[72px]"
        >
          {t(`prayers.${prayer}`)}
        </Text>
        <Text className="font-headline text-primary-container text-[28px] leading-9 tabular-nums">
          {formatTime(time)}
        </Text>
      </View>

      <View className="items-center gap-2 py-8">
        <Text className="font-arabic text-on-surface text-[28px] leading-[44px]">{CALL}</Text>
        <Text className="font-body text-body-md text-on-surface-variant">
          {t("adhan.translation")}
        </Text>
      </View>

      <View className="items-center gap-3">
        {/* A test alarm only stops: "Prayed" would tick a prayer that hasn't happened. */}
        {params.test ? null : <PrimaryButton square label={t("adhan.prayed")} onPress={prayed} />}
        <OutlineButton label={t("adhan.stop")} onPress={done} />
        {params.test ? null : <TextButton label={t("adhan.snooze")} onPress={snooze} />}
      </View>
    </View>
  );
}
