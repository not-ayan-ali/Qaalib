import { router } from "expo-router";
import { Bell, ChevronDown, ChevronRight, MapPin } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import {
  colors,
  PrimaryButton,
  Screen,
  SectionLabel,
  StepDots,
  tactile,
  TextButton,
  Toggle,
} from "@/components/ui";
import { alarmReady } from "@/lib/alarm";
import { locate } from "@/lib/location";
import { METHODS, type Method } from "@/lib/prayer";
import { ADHAN_VOICES, enableNotifications } from "@/lib/reminders";
import { useStore } from "@/lib/store";

export default function KeepTime() {
  const { t } = useTranslation();
  const { coords, notifications, method, adhanVoice, set } = useStore();
  const [denied, setDenied] = useState(false);
  const [methodsOpen, setMethodsOpen] = useState(false);

  const toggleLocation = async (on: boolean) => {
    if (!on) return set({ coords: null, place: null });
    const found = await locate().catch(() => null);
    setDenied(!found);
    if (found) set(found);
  };

  const toggleNotifications = (on: boolean) =>
    on ? enableNotifications() : set({ notifications: false });

  const next = () => {
    // With reminders on, walk through the switches the full-screen Adhan needs (if any are off).
    if (notifications && !alarmReady()) return router.push("/alarm-setup");
    set({ onboardingStep: 3 });
    router.push("/practices");
  };

  return (
    <Screen
      footer={
        <View className="items-center gap-3">
          <PrimaryButton label={t("common.continue")} onPress={next} />
          <TextButton label={t("common.notNow")} onPress={next} />
        </View>
      }
    >
      <View className="gap-7">
        <View className="gap-5">
          <StepDots step={2} />
          <Text
            accessibilityRole="header"
            className="font-headline text-on-surface text-[28px] leading-9"
          >
            {t("keepTime.title")}
          </Text>
        </View>

        <View className="gap-4">
          <Card
            icon={<MapPin size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />}
            title={t("keepTime.locationTitle")}
            body={denied ? t("keepTime.locationDenied") : t("keepTime.locationBody")}
            value={!!coords}
            onChange={toggleLocation}
          />
          <Card
            icon={<Bell size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />}
            title={t("keepTime.remindersTitle")}
            body={t("keepTime.remindersBody")}
            value={notifications}
            onChange={toggleNotifications}
          />
          {notifications ? (
            // Ask for the Adhan right after reminders are turned on.
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/adhan-voice")}
              className="active:bg-surface-container min-h-11 flex-row items-center justify-between gap-3 rounded px-1 py-2"
            >
              <View className="min-w-0 flex-1 gap-0.5">
                <SectionLabel>{t("settings.adhanSound")}</SectionLabel>
                <Text numberOfLines={1} className="font-body text-body-md text-on-surface">
                  {ADHAN_VOICES.find((v) => v.id === adhanVoice)?.name ?? t("adhanVoice.default")}
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.5} color={colors.onSurfaceVariant} />
            </Pressable>
          ) : null}
        </View>

        <View className="gap-1.5 pt-1">
          <SectionLabel>{t("keepTime.method")}</SectionLabel>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: methodsOpen }}
            onPress={() => setMethodsOpen(!methodsOpen)}
            className={`min-h-11 flex-row items-center justify-between border-b-2 py-2 ${
              methodsOpen ? "border-primary-container" : "border-outline-variant"
            }`}
          >
            <Text className="font-body text-body-md text-on-surface">
              {t(`keepTime.methods.${method}`)}
            </Text>
            <ChevronDown size={18} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
          {methodsOpen ? (
            <View accessibilityRole="radiogroup" className="bg-surface-container rounded">
              {(Object.keys(METHODS) as Method[]).map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: m === method }}
                  onPress={() => {
                    set({ method: m });
                    setMethodsOpen(false);
                  }}
                  className="active:bg-surface-container-high min-h-11 justify-center px-3 py-2"
                >
                  <Text
                    className={`font-body text-body-md ${m === method ? "text-primary-container" : "text-on-surface"}`}
                  >
                    {t(`keepTime.methods.${m}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <Text className="font-body text-on-surface-variant pt-1 text-[13px] leading-5">
            {t("keepTime.methodHint")}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

function Card(props: {
  icon: React.ReactNode;
  title: string;
  body: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View
      className="bg-surface-container flex-row items-start justify-between gap-4 rounded-lg p-5"
      style={tactile}
    >
      <View className="min-w-0 flex-1 gap-2.5">
        {props.icon}
        <View className="gap-1">
          <Text className="font-label text-on-surface text-[18px] leading-6">{props.title}</Text>
          <Text className="font-body text-body-md text-on-surface-variant">{props.body}</Text>
        </View>
      </View>
      <Toggle value={props.value} onChange={props.onChange} label={props.title} />
    </View>
  );
}
