import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Check } from "@/components/icons";
import {
  colors,
  OutlineButton,
  PrimaryButton,
  Screen,
  StepDots,
  tactile,
  TextButton,
} from "@/components/ui";
import { alarmReady, type AlarmStep, useAlarmSteps } from "@/lib/alarm";
import { nextPrayer } from "@/lib/prayer";
import { schedulePrayer } from "@/lib/reminders";
import { useStore } from "@/lib/store";

const TEST_DELAY_MS = 10_000;

/**
 * Walks the user through the switches a full-screen Adhan needs: Android 14's full-screen alarms, and
 * on Xiaomi phones "Show on Lock screen" and background pop-ups. Shown in onboarding after reminders
 * are turned on, and from Settings.
 */
export default function AlarmSetup() {
  const { t } = useTranslation();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const steps = useAlarmSteps();
  const [testing, setTesting] = useState(false);
  const ready = alarmReady(steps);

  const next = () => {
    if (from === "settings") return router.back();
    useStore.getState().set({ onboardingStep: 3 });
    router.push("/practices");
  };

  const test = () => {
    const { coords, method, madhab } = useStore.getState();
    const name = coords ? nextPrayer(new Date(), coords, method, madhab).name : "fajr";
    schedulePrayer(name, new Date(), TEST_DELAY_MS);
    setTesting(true);
  };

  return (
    <Screen
      footer={
        <View className="items-center gap-3">
          <PrimaryButton label={t("common.continue")} onPress={next} />
          {ready || from === "settings" ? null : (
            <TextButton label={t("common.notNow")} onPress={next} />
          )}
        </View>
      }
    >
      <View className="gap-7">
        <View className="gap-5">
          {from === "settings" ? null : <StepDots step={2} />}
          <View className="gap-1.5">
            <Text
              accessibilityRole="header"
              className="font-headline text-on-surface text-[28px] leading-9"
            >
              {t("alarm.title")}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("alarm.body")}
            </Text>
          </View>
        </View>

        <View className="gap-4">
          {steps.map((step, i) => (
            <StepCard key={step.id} n={i + 1} step={step} />
          ))}
        </View>

        <View className="gap-2">
          <OutlineButton label={t("alarm.test")} onPress={test} />
          <Text
            accessibilityLiveRegion="polite"
            className="font-body text-on-surface-variant text-center text-[13px] leading-5"
          >
            {testing ? t("alarm.testing") : t("alarm.testHint")}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

function StepCard({ n, step }: { n: number; step: AlarmStep }) {
  const { t } = useTranslation();
  const done = step.allowed === true;
  return (
    <View className="bg-surface-container flex-row gap-4 rounded-lg p-5" style={tactile}>
      <View
        className={`h-7 w-7 items-center justify-center rounded-full ${done ? "bg-secondary" : "border-primary-container border"}`}
      >
        {done ? (
          <Check size={16} strokeWidth={2} color={colors.onSecondary} />
        ) : (
          <Text className="font-label text-primary-container text-[14px] leading-5">{n}</Text>
        )}
      </View>
      <View className="min-w-0 flex-1 gap-2">
        <Text className="font-label text-on-surface text-[18px] leading-6">
          {t(`alarm.${step.id}Title`)}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant">
          {t(`alarm.${step.id}Body`)}
        </Text>
        {done ? (
          <Text className="font-label text-body-md text-secondary">{t("alarm.allowed")}</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={step.open}
            className="bg-primary-container active:bg-primary-fixed-dim min-h-11 items-center justify-center self-start rounded-full px-5 py-2"
          >
            <Text className="font-label text-body-md text-on-primary">
              {step.allowed === null ? t("alarm.openSettings") : t("settings.allow")}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
