import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, PrimaryButton, SectionLabel, Toggle } from "@/components/ui";
import { formatTime } from "@/lib/prayer";
import { type Category, useStore } from "@/lib/store";

const CATEGORIES: Category[] = ["salah", "quran", "dhikr", "custom"];
const DAY_NAMES = [0, 1, 2, 3, 4, 5, 6].map((d) => new Date(2024, 0, 7 + d)); // 7 Jan 2024 was a Sunday

export default function NewHabit() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const addHabit = useStore((s) => s.addHabit);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("quran");
  const [remind, setRemind] = useState(true);
  const [time, setTime] = useState("21:30");
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const letters = t("newHabit.dayLetters", { returnObjects: true }) as string[];

  const pickTime = () => {
    const [h, m] = time.split(":").map(Number);
    DateTimePickerAndroid.open({
      value: new Date(2024, 0, 1, h, m),
      mode: "time",
      is24Hour: true,
      onChange: (event, date) => {
        if (event.type === "set" && date) setTime(formatTime(date));
      },
    });
  };

  const save = () => {
    addHabit({ id: `habit-${Date.now()}`, name: name.trim(), category, remind, time, days });
    router.back();
  };

  return (
    <View className="gap-6 px-6 pt-6" style={{ paddingBottom: insets.bottom + 28 }}>
      <Text accessibilityRole="header" className="font-headline text-headline-md text-on-surface">
        {t("newHabit.title")}
      </Text>

      <View className="gap-1.5">
        <SectionLabel>{t("newHabit.name")}</SectionLabel>
        <TextInput
          autoFocus
          value={name}
          onChangeText={setName}
          maxLength={60}
          accessibilityLabel={t("newHabit.name")}
          cursorColor={colors.primaryContainer}
          selectionColor={colors.primaryContainer}
          className="border-primary-container font-body text-body-md text-on-surface min-h-11 border-b-2 py-2"
        />
      </View>

      <View className="gap-2.5">
        <SectionLabel>{t("newHabit.category")}</SectionLabel>
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = c === category;
            return (
              <Pressable
                hitSlop={6}
                key={c}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => setCategory(c)}
                className={`min-h-9 justify-center rounded border px-3.5 py-1.5 ${
                  on
                    ? "border-on-tertiary-fixed-variant bg-on-tertiary-fixed-variant"
                    : "border-outline-variant"
                }`}
              >
                <Text
                  className={`font-label text-body-md ${on ? "text-tertiary" : "text-on-surface-variant"}`}
                >
                  {t(`categories.${c}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between gap-4">
          <Text className="font-body text-body-lg text-on-surface">{t("newHabit.remind")}</Text>
          <Toggle value={remind} onChange={setRemind} label={t("newHabit.remind")} />
        </View>
        <View className={`items-start ${remind ? "" : "opacity-40"}`}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("newHabit.time", { time })}
            disabled={!remind}
            onPress={pickTime}
            className="border-outline-variant border-b pb-1"
          >
            <Text className="font-headline text-on-surface text-[32px] leading-10 tabular-nums">
              {time}
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="gap-2.5">
        <SectionLabel>{t("newHabit.repeat")}</SectionLabel>
        <View className="flex-row justify-between gap-2">
          {DAY_NAMES.map((d, i) => {
            const on = days.includes(i);
            return (
              <Pressable
                hitSlop={6}
                key={i}
                accessibilityRole="checkbox"
                accessibilityLabel={d.toLocaleDateString(i18n.language, { weekday: "long" })}
                accessibilityState={{ checked: on }}
                onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])}
                className={`h-9 w-9 items-center justify-center rounded-full border ${
                  on ? "border-primary-container" : "border-outline-variant"
                }`}
              >
                <Text
                  className={`font-label text-label-caps ${on ? "text-primary-container" : "text-on-surface-variant"}`}
                >
                  {letters[i]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="pt-2">
        <PrimaryButton
          label={t("newHabit.save")}
          onPress={save}
          disabled={!name.trim() || days.length === 0}
        />
      </View>
    </View>
  );
}
