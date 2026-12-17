import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Checkbox, PrimaryButton, Screen, SectionLabel, StepDots, tactile } from "@/components/ui";
import type { Madhab } from "@/lib/prayer";
import { PRESET_PRACTICES, useStore } from "@/lib/store";

export default function Practices() {
  const { t } = useTranslation();
  const { habits, madhab, set } = useStore();

  const toggle = (id: string) => {
    const has = habits.some((h) => h.id === id);
    set({
      habits: has
        ? habits.filter((h) => h.id !== id)
        : [...habits, PRESET_PRACTICES.find((p) => p.id === id)!],
    });
  };

  const start = () => {
    set({ onboardingStep: 4 });
    // Clear onboarding from history so Back on Today leaves the app.
    if (router.canDismiss()) router.dismissAll();
    router.replace("/(tabs)");
  };

  return (
    <Screen footer={<PrimaryButton square label={t("practices.start")} onPress={start} />}>
      <View className="gap-7">
        <View className="gap-5">
          <StepDots step={3} />
          <View className="gap-1.5">
            <Text
              accessibilityRole="header"
              className="font-headline text-on-surface text-[28px] leading-9"
            >
              {t("practices.title")}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("practices.subtitle")}
            </Text>
          </View>
        </View>

        <View className="gap-2">
          <SectionLabel>{t("practices.salah")}</SectionLabel>
          <View className="border-outline-variant min-h-16 flex-row items-center justify-between gap-3 border-b p-2">
            <View className="flex-1 flex-row items-start gap-3">
              <View className="mt-0.5">
                <Checkbox checked />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="font-body text-body-lg text-on-surface">
                  {t("practices.fivePrayers")}
                </Text>
                <Text className="font-body text-body-md text-on-surface-variant">
                  {t("practices.fivePrayersHint")}
                </Text>
              </View>
            </View>
            <Text className="font-label text-label-caps text-secondary uppercase">
              {t("practices.alwaysOn")}
            </Text>
          </View>
        </View>

        <View className="gap-2">
          <SectionLabel>{t("practices.daily")}</SectionLabel>
          {PRESET_PRACTICES.map((p, i) => {
            const on = habits.some((h) => h.id === p.id);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(p.id)}
                className={`min-h-16 flex-row items-center gap-3 py-2.5 pr-2 pl-4 ${
                  i < PRESET_PRACTICES.length - 1 ? "border-rule border-b" : ""
                } ${on ? "border-l-primary-container border-l-[3px]" : ""}`}
              >
                <Checkbox checked={on} />
                <View className="flex-1 gap-0.5">
                  <Text className="font-body text-body-lg text-on-surface">
                    {t(`practices.items.${p.id}.name`)}
                  </Text>
                  <Text className="font-body text-body-md text-on-surface-variant">
                    {t(`practices.items.${p.id}.hint`)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View className="gap-2">
          <SectionLabel>{t("practices.asr")}</SectionLabel>
          <View
            accessibilityRole="radiogroup"
            className="border-outline-variant flex-row gap-8 border-b"
          >
            {(["shafi", "hanafi"] as Madhab[]).map((m) => (
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityState={{ checked: madhab === m }}
                onPress={() => set({ madhab: m })}
                className={`-mb-px min-h-11 justify-end border-b-2 pb-2 ${
                  madhab === m ? "border-primary-container" : "border-transparent"
                }`}
              >
                <Text
                  className={`font-body text-body-md ${madhab === m ? "text-on-surface" : "text-on-surface-variant"}`}
                >
                  {t(m === "shafi" ? "practices.standard" : "practices.hanafi")}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View
          className="border-t-primary-container bg-surface-container -rotate-2 rounded-xl border-t-[3px] p-4"
          style={tactile}
        >
          <Text className="font-note text-note-sm text-on-surface">{t("practices.quote")}</Text>
        </View>
      </View>
    </Screen>
  );
}
