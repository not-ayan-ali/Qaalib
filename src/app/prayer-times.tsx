import { router } from "expo-router";
import { Compass } from "@/components/icons";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { colors, OutlineButton, Screen, tactile, TextButton } from "@/components/ui";
import { toHijri } from "@/lib/hijri";
import { locate } from "@/lib/location";
import { formatTime, prayerTimes } from "@/lib/prayer";
import { useStore } from "@/lib/store";

const ROWS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;

export default function PrayerTimes() {
  const { t } = useTranslation();
  const { coords, place, method, madhab, hijriOffset, set } = useStore();
  const [syncing, setSyncing] = useState(false);
  const now = new Date();
  const hijri = toHijri(now, hijriOffset);
  const months = t("hijriMonths", { returnObjects: true }) as string[];
  const times = coords ? prayerTimes(now, coords, method, madhab) : null;
  const nextIndex = times ? ROWS.findIndex((r) => times[r] > now) : -1;

  const sync = async () => {
    setSyncing(true);
    const found = await locate().catch(() => null);
    if (found) set(found);
    setSyncing(false);
  };

  return (
    <Screen
      footer={
        <OutlineButton
          label={t("prayerTimes.findQibla")}
          onPress={() => router.push("/qibla")}
          icon={<Compass size={18} strokeWidth={1.5} color={colors.onSurface} />}
        />
      }
    >
      <View className="gap-6">
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="font-display text-display-lg-mobile text-on-surface"
          >
            {t("prayerTimes.title")}
          </Text>
          <View className="flex-row items-center justify-between gap-3">
            <Text className="font-body text-body-md text-on-surface-variant shrink tabular-nums">
              {coords
                ? [place, `${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)}`]
                    .filter(Boolean)
                    .join(" · ")
                : t("today.noLocation")}
            </Text>
            {syncing ? null : <TextButton label={t("prayerTimes.sync")} onPress={sync} />}
          </View>
        </View>

        <View className="bg-surface-container gap-1.5 rounded-lg p-5" style={tactile}>
          <Text className="font-label text-label-caps text-on-surface-variant uppercase">
            {t("prayerTimes.year", { year: hijri.year })}
          </Text>
          <Text className="font-headline text-on-surface text-[28px] leading-9">
            {hijri.day} {months[hijri.month - 1]}
          </Text>
          <Text className="font-label text-label-caps text-on-surface-variant pt-1">
            {t("prayerTimes.hijriNote")}
          </Text>
        </View>

        {times ? (
          <View>
            {/* The timeline's vertical rule, behind the dots */}
            <View
              pointerEvents="none"
              className="bg-outline-variant absolute top-7 bottom-7 left-4 w-px"
            />
            {ROWS.map((row, i) => {
              const past = i < nextIndex || nextIndex === -1;
              const next = i === nextIndex;
              return (
                <Fragment key={row}>
                  {next ? (
                    <View className="flex-row items-center gap-2 py-1.5 pl-4">
                      <View className="bg-primary-container h-px w-6" />
                      <Text className="font-label text-label-caps text-primary-container uppercase">
                        {t("prayerTimes.now")}
                      </Text>
                    </View>
                  ) : null}
                  <View
                    className={`min-h-14 flex-row items-center justify-between gap-4 px-2 ${
                      i < ROWS.length - 1 ? "border-rule border-b" : ""
                    } ${next ? "border-l-primary-container border-l-[3px]" : ""}`}
                  >
                    <View className="flex-row items-center gap-4">
                      <View className="h-4 w-4 items-center justify-center">
                        <View
                          className={
                            next
                              ? "bg-primary-container h-2.5 w-2.5 rounded-full"
                              : past
                                ? "bg-outline h-2 w-2 rounded-full"
                                : "border-outline bg-surface h-2 w-2 rounded-full border"
                          }
                        />
                      </View>
                      <Text
                        className={`font-body text-body-lg ${past ? "text-on-surface-variant" : "text-on-surface"}`}
                      >
                        {t(`prayers.${row}`)}
                      </Text>
                    </View>
                    <Text
                      className={`font-body text-body-md tabular-nums ${
                        next
                          ? "text-primary-container"
                          : past
                            ? "text-on-surface-variant"
                            : "text-on-surface"
                      }`}
                    >
                      {formatTime(times[row])}
                    </Text>
                  </View>
                </Fragment>
              );
            })}
          </View>
        ) : null}

        {times ? (
          <View className="flex-row gap-4">
            {[
              { label: "prayerTimes.suhoor", time: times.fajr },
              { label: "prayerTimes.iftar", time: times.maghrib },
            ].map((card) => (
              <View
                key={card.label}
                className="bg-surface-container flex-1 gap-1 rounded-lg p-4"
                style={tactile}
              >
                <Text className="font-label text-label-caps text-on-surface-variant uppercase">
                  {t(card.label)}
                </Text>
                <Text className="font-headline text-on-surface text-[28px] leading-9 tabular-nums">
                  {formatTime(card.time)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View className="gap-1">
          <Text className="font-body text-on-surface-variant text-[13px] leading-5">
            {t(`keepTime.methods.${method}`)} · {t("keepTime.methodHint")}
          </Text>
          <View className="items-start">
            <TextButton
              label={t("prayerTimes.changeMethod")}
              onPress={() => router.push("/settings")}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}
