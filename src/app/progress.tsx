import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { Screen, SectionLabel, tactile } from "@/components/ui";
import { addDays, categoryTotals, dayKey, dayShare, streak } from "@/lib/days";
import { PRAYERS } from "@/lib/prayer";
import { useStore } from "@/lib/store";

const CATEGORIES = ["salah", "quran", "dhikr", "custom"];

// shortcut: no "Share to Ummah" button from the design yet; the challenge screen shares progress instead.
export default function Progress() {
  const { t, i18n } = useTranslation();
  const { days, habits } = useStore();
  const today = new Date();
  const locale = i18n.language === "en" ? "en-GB" : i18n.language;

  const totals = categoryTotals(days, PRAYERS, habits);
  const total = Object.values(totals).reduce((a, b) => a + b, 0);
  const most = Math.max(1, ...Object.values(totals));
  const dayStreak = streak((k) => !!days[k]?.done.length, today);
  const week = [6, 5, 4, 3, 2, 1, 0].map((ago) => {
    const date = addDays(today, -ago);
    return { date, share: dayShare(days[dayKey(date)]?.done, date, PRAYERS, habits) };
  });

  return (
    <Screen>
      <View className="gap-8">
        <View className="gap-1">
          <Text
            accessibilityRole="header"
            className="font-display text-display-lg-mobile text-on-surface"
          >
            {t("progress.title")}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t("progress.lastWeek")}
          </Text>
        </View>

        <View className="flex-row items-center gap-6 py-1">
          <View className="flex-1 gap-1">
            <Text className="font-display text-primary-container text-[56px] leading-[64px] tabular-nums">
              {dayStreak}
            </Text>
            <SectionLabel>{t("progress.streak")}</SectionLabel>
          </View>
          <View className="bg-outline-variant h-16 w-px" />
          <View className="flex-1 gap-1 pl-2">
            <Text className="font-display text-on-surface text-[56px] leading-[64px] tabular-nums">
              {total}
            </Text>
            <SectionLabel>{t("progress.total")}</SectionLabel>
          </View>
        </View>

        <View className="bg-surface-container gap-4 rounded-lg p-6" style={tactile}>
          <View className="h-32 flex-row items-end justify-between gap-2 pt-2">
            <View pointerEvents="none" className="absolute inset-0 justify-between">
              {[0, 1, 2, 3].map((i) => (
                <View key={i} className="border-rule h-8 border-b" />
              ))}
            </View>
            {week.map(({ date, share }, i) => (
              <View
                key={i}
                accessible
                accessibilityLabel={t("progress.bar", {
                  day: date.toLocaleDateString(locale, { weekday: "long" }),
                  percent: Math.round(share * 100),
                })}
                className="h-full flex-1 items-center justify-end"
              >
                <View
                  className={`w-3 rounded-sm ${i === 6 ? "bg-primary-container" : "bg-secondary"}`}
                  style={{ height: `${share * 100}%` }}
                />
              </View>
            ))}
          </View>
          <View className="flex-row justify-between gap-2 pt-1">
            {week.map(({ date }, i) => (
              <Text
                key={i}
                className={`font-label text-label-caps flex-1 text-center uppercase ${i === 6 ? "text-primary-container" : "text-on-surface-variant"}`}
              >
                {date.toLocaleDateString(locale, { weekday: "narrow" })}
              </Text>
            ))}
          </View>
        </View>

        <View className="gap-2">
          <SectionLabel>{t("progress.byCategory")}</SectionLabel>
          {CATEGORIES.map((c, i) => (
            <View
              key={c}
              className={`min-h-14 flex-row items-center gap-4 py-2 ${i < CATEGORIES.length - 1 ? "border-rule border-b" : ""}`}
            >
              <Text className="font-body text-body-md text-on-surface w-20">
                {t(`categories.${c}`)}
              </Text>
              <View className="bg-surface-container-highest h-1 flex-1 overflow-hidden rounded-sm">
                <View
                  className="bg-secondary h-1 rounded-sm"
                  style={{ width: `${(totals[c] / most) * 100}%` }}
                />
              </View>
              <Text className="font-body text-body-md text-on-surface-variant w-11 text-right tabular-nums">
                {totals[c]}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}
