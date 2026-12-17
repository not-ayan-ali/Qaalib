import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { colors, PrimaryButton, Screen, StepDots } from "@/components/ui";
import { LANGUAGES } from "@/i18n";
import { useStore } from "@/lib/store";

export default function Language() {
  const { t } = useTranslation();
  const language = useStore((s) => s.language);
  const set = useStore((s) => s.set);
  // Also opened from Settings once onboarding is done: then it just goes back.
  const fromSettings = useStore((s) => s.onboardingStep >= 4);

  const next = () => {
    if (fromSettings) return router.back();
    set({ onboardingStep: 2 });
    router.push("/keep-time");
  };

  return (
    <Screen
      footer={
        <PrimaryButton label={t(fromSettings ? "common.done" : "common.continue")} onPress={next} />
      }
    >
      <View className="gap-8">
        <View className="gap-5">
          {fromSettings ? null : <StepDots step={1} />}
          <View className="gap-1.5">
            <Text
              accessibilityRole="header"
              className="font-headline text-on-surface text-[28px] leading-9"
            >
              {t("language.title")}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("language.subtitle")}
            </Text>
          </View>
        </View>

        <View accessibilityRole="radiogroup">
          {LANGUAGES.map((l, i) => {
            const selected = l.code === language;
            return (
              <Pressable
                key={l.code}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                // Saving switches the language at once; Arabic and Urdu also restart the app to flip the layout.
                onPress={() => set({ language: l.code })}
                className={`min-h-16 flex-row items-center justify-between gap-4 py-2 pr-2 pl-4 ${
                  i < LANGUAGES.length - 1 ? "border-rule border-b" : ""
                } ${selected ? "border-l-primary-container border-l-[3px]" : ""}`}
              >
                <View className="gap-0.5">
                  <Text className="font-body text-body-lg text-on-surface">{l.native}</Text>
                  <Text className="font-label text-label-caps text-on-surface-variant uppercase">
                    {l.english}
                  </Text>
                </View>
                {selected ? (
                  <Check size={20} strokeWidth={1.5} color={colors.primaryContainer} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
