import { router, useFocusEffect } from "expo-router";
import { Bell, BellOff, Menu, X } from "@/components/icons";
import { useCallback, useEffect, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { Tour, tourTarget } from "@/components/tour";
import { Checkbox, colors, SectionLabel, tactile, TextButton, useNow } from "@/components/ui";
import { dayKey, streak } from "@/lib/days";
import { toHijri } from "@/lib/hijri";
import { locate } from "@/lib/location";
import { formatTime, nextPrayer, PRAYERS, prayerTimes } from "@/lib/prayer";
import { useStore } from "@/lib/store";

export default function Today() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { coords, method, madhab, habits, days, mutedPrayers, hijriOffset, toggleDone, set } =
    useStore();
  const tourDone = useStore((s) => s.tourDone);
  // The tour waits while anything covers Today (the intention note opens first on day one).
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  // Always the device's today: no browsing to other days, so past days can't be ticked off.
  const date = now;
  const key = dayKey(date);
  const todayKey = key;
  const record = days[key];
  const isDone = (id: string) => !!record?.done.includes(id);
  const locale = i18n.language === "en" ? "en-GB" : i18n.language;

  // Ask for today's niyyah once a day, the first time Today opens.
  const todayRecord = days[todayKey];
  useEffect(() => {
    if (!todayRecord?.intention && !todayRecord?.intentionSkipped) router.push("/intention");
  }, [todayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const times = coords ? prayerTimes(date, coords, method, madhab) : null;
  const next = coords ? nextPrayer(now, coords, method, madhab) : null;
  const practices = habits.filter((h) => h.days.includes(date.getDay()));
  const total = PRAYERS.length + practices.length;
  const done = [...PRAYERS, ...practices.map((h) => h.id)].filter(isDone).length;

  const hijri = toHijri(date, hijriOffset);
  const months = t("hijriMonths", { returnObjects: true }) as string[];
  const removeHabit = (id: string, name: string) =>
    Alert.alert(t("today.removeHabitTitle"), `${name}\n${t("today.removeHabitBody")}`, [
      { text: t("settings.cancel"), style: "cancel" },
      {
        text: t("today.removeHabit"),
        style: "destructive",
        onPress: () => set({ habits: habits.filter((h) => h.id !== id) }),
      },
    ]);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      className="bg-surface flex-1"
      contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 112 }}
    >
      {!tourDone && focused ? <Tour /> : null}
      <View className="gap-1 px-6 pb-6">
        <View className="flex-row items-center justify-between gap-4">
          <Text className="font-note text-note-sm text-primary-container">
            {date.toLocaleDateString(locale, { weekday: "long" })}
          </Text>
          <Pressable
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t("today.openMenu")}
            onPress={() => router.push("/menu")}
            ref={tourTarget("menu")}
            className="h-10 w-10 items-center justify-center rounded"
          >
            <Menu size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="font-display text-display-lg-mobile text-on-surface"
        >
          {date.toLocaleDateString(locale, { day: "numeric", month: "long" })}
        </Text>
        <Text className="font-label text-label-caps text-on-surface-variant pt-1 uppercase">
          {t("today.hijri", { day: hijri.day, month: months[hijri.month - 1], year: hijri.year })}
        </Text>
      </View>

      <View className="gap-8 px-6">
        <View
          className="bg-surface-container flex-row items-center justify-between gap-4 rounded-lg p-6"
          style={tactile}
        >
          {next ? (
            <View className="flex-1 gap-1">
              <SectionLabel>{t("today.nextPrayer")}</SectionLabel>
              <Text className="font-headline text-headline-md text-on-surface">
                {t(`prayers.${next.name}`)}
              </Text>
              <View className="flex-row flex-wrap items-baseline gap-3 pt-1">
                <Text className="font-headline text-display-lg-mobile text-primary-container tabular-nums">
                  {formatTime(next.time)}
                </Text>
                <Text className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {t("today.in", { time: countdown(next.time.getTime() - now.getTime(), t) })}
                </Text>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                const found = await locate().catch(() => null);
                if (found) set(found);
              }}
              className="flex-1"
            >
              <Text className="font-body text-body-lg text-tertiary">{t("today.noLocation")}</Text>
            </Pressable>
          )}
          <ProgressRing done={done} total={total} label={t("today.progress", { done, total })} />
        </View>

        <View ref={tourTarget("shortcuts")} className="flex-row gap-3">
          {(["progress", "qada", "journal"] as const).map((page) => (
            <Pressable
              key={page}
              accessibilityRole="button"
              onPress={() => router.push(`/${page}`)}
              className="bg-surface-container active:bg-surface-container-high min-h-11 flex-1 items-center justify-center rounded-lg px-2 py-3"
              style={tactile}
            >
              <Text numberOfLines={1} className="font-label text-body-md text-on-surface">
                {t(`menu.${page}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="gap-2">
          <SectionLabel>{t("today.salah")}</SectionLabel>
          {PRAYERS.map((p, i) => {
            const checked = isDone(p);
            const active = key === todayKey && next?.name === p && !checked;
            const muted = mutedPrayers.includes(p);
            const count = streak((k) => !!days[k]?.done.includes(p), date);
            return (
              <View
                key={p}
                ref={i === 0 ? tourTarget("prayers") : undefined}
                className={`min-h-16 flex-row items-center justify-between gap-3 pr-2 ${active ? "border-l-primary-container border-l-[3px] pl-3" : "pl-2"} ${
                  i < PRAYERS.length - 1 ? "border-rule border-b" : ""
                }`}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleDone(key, p)}
                  className="min-h-11 flex-1 flex-row items-center gap-3"
                >
                  <Checkbox checked={checked} highlight={active} />
                  <Text
                    className={`font-body text-body-lg ${checked ? "text-on-surface-variant line-through" : "text-on-surface"}`}
                  >
                    {t(`prayers.${p}`)}
                  </Text>
                  {checked && count > 1 ? (
                    <Text className="bg-secondary-container font-label text-label-caps text-secondary rounded-full px-2 py-0.5 uppercase">
                      {t("today.streak", { count })}
                    </Text>
                  ) : null}
                </Pressable>
                <View className="flex-row items-center gap-2">
                  <Text
                    className={`font-body text-body-md tabular-nums ${active ? "text-primary-container" : "text-on-surface-variant"}`}
                  >
                    {times ? formatTime(times[p]) : "--:--"}
                  </Text>
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityLabel={t(muted ? "today.bellOff" : "today.bellOn", {
                      prayer: t(`prayers.${p}`),
                    })}
                    accessibilityState={{ checked: !muted }}
                    hitSlop={12}
                    onPress={() =>
                      set({
                        mutedPrayers: muted
                          ? mutedPrayers.filter((m) => m !== p)
                          : [...mutedPrayers, p],
                      })
                    }
                  >
                    {muted ? (
                      <BellOff size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
                    ) : (
                      <Bell
                        size={16}
                        strokeWidth={1.5}
                        color={active ? colors.primaryContainer : colors.onSurfaceVariant}
                      />
                    )}
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        <View className="gap-2">
          <SectionLabel>{t("today.practice")}</SectionLabel>
          {practices.map((h, i) => {
            const checked = isDone(h.id);
            const name = h.name || t(`practices.items.${h.id}.name`);
            return (
              <View
                key={h.id}
                className={`min-h-16 flex-row items-center justify-between gap-3 px-2 ${
                  i < practices.length - 1 ? "border-rule border-b" : ""
                }`}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleDone(key, h.id)}
                  className="min-h-11 flex-1 flex-row items-center gap-3"
                >
                  <Checkbox checked={checked} />
                  <Text
                    className={`font-body text-body-lg flex-1 ${checked ? "text-on-surface-variant line-through" : "text-on-surface"}`}
                  >
                    {name}
                  </Text>
                </Pressable>
                <Text className="bg-on-tertiary-fixed-variant font-label text-label-caps text-tertiary rounded px-2.5 py-0.5 uppercase">
                  {t(`categoryTags.${h.category}`)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t("today.removeHabit")}: ${name}`}
                  hitSlop={12}
                  onPress={() => removeHabit(h.id, name)}
                >
                  <X size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>
            );
          })}
          <View className="items-start pt-2">
            <TextButton label={t("today.addHabit")} onPress={() => router.push("/new-habit")} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function countdown(ms: number, t: TFunction) {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(minutes / 60);
  return h ? t("today.hoursMinutes", { h, m: minutes % 60 }) : t("today.minutes", { m: minutes });
}

function ProgressRing({ done, total, label }: { done: number; total: number; label: string }) {
  const circumference = 2 * Math.PI * 28;
  return (
    <View accessibilityLabel={label} className="h-16 w-16 items-center justify-center">
      <Svg
        width={64}
        height={64}
        viewBox="0 0 64 64"
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle cx={32} cy={32} r={28} stroke="#393430" strokeWidth={2} fill="none" />
        <Circle
          cx={32}
          cy={32}
          r={28}
          stroke={colors.primaryContainer}
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - (total ? done / total : 0))}
        />
      </Svg>
      <Text className="font-headline text-body-lg text-on-surface tabular-nums">
        {done}/{total}
      </Text>
    </View>
  );
}
