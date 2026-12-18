import { router } from "expo-router";
import { ArrowLeft, ArrowRight, ChevronDown } from "@/components/icons";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, I18nManager, Pressable, Text, TextInput, View } from "react-native";

import { colors, Screen, SectionLabel, TextButton, Toggle } from "@/components/ui";
import { LANGUAGES } from "@/i18n";
import { signOut } from "@/lib/account";
import { alarmReady, useAlarmSteps } from "@/lib/alarm";
import { locate } from "@/lib/location";
import { METHODS, type Method } from "@/lib/prayer";
import { ADHAN_VOICES, enableNotifications } from "@/lib/reminders";
import { useStore } from "@/lib/store";

const HIJRI_OFFSETS = [-2, -1, 0, 1, 2];

/** You / Settings, opened from the menu. Every change saves at once. */
export default function Settings() {
  const { t } = useTranslation();
  const s = useStore();
  const alarmSteps = useAlarmSteps();
  const [open, setOpen] = useState<"method" | "hijri" | null>(null);
  const [editing, setEditing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;
  const name = s.name || t("menu.guest");
  const days = (n: number) => t("settings.days", { count: n, value: n > 0 ? `+${n}` : n });

  const sync = async () => {
    setSyncing(true);
    const found = await locate().catch(() => null);
    if (found) s.set(found);
    setSyncing(false);
  };

  const confirmSignOut = () =>
    Alert.alert(t("settings.signOutTitle"), t("settings.signOutBody"), [
      { text: t("settings.cancel"), style: "cancel" },
      {
        text: t("settings.signOut"),
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.dismissAll();
          router.replace("/");
        },
      },
    ]);

  return (
    <Screen>
      <View className="gap-8">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("journal.back")}
          onPress={() => router.back()}
          className="-ml-2.5 h-11 w-11 items-center justify-center rounded"
        >
          <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
        </Pressable>

        <View className="flex-row items-center gap-4">
          <View className="bg-surface-container-high border-outline-variant h-[72px] w-[72px] items-center justify-center rounded-full border">
            <Text className="font-headline text-on-surface text-[28px] leading-[34px]">
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            {editing ? (
              <TextInput
                autoFocus
                defaultValue={s.name}
                placeholder={t("settings.namePlaceholder")}
                placeholderTextColor={colors.onSurfaceVariant}
                maxLength={40}
                accessibilityLabel={t("settings.namePlaceholder")}
                cursorColor={colors.primaryContainer}
                selectionColor={colors.primaryContainer}
                onEndEditing={(e) => {
                  s.set({ name: e.nativeEvent.text.trim() });
                  setEditing(false);
                }}
                className="border-primary-container font-headline text-on-surface min-h-11 border-b-2 py-1 text-[24px]"
              />
            ) : (
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                className="font-headline text-on-surface text-[28px] leading-[34px]"
              >
                {name}
              </Text>
            )}
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("settings.guestNote")}
            </Text>
          </View>
        </View>

        <Section label={t("settings.prayer")}>
          <Row
            label={t("settings.adhanSound")}
            value={ADHAN_VOICES.find((v) => v.id === s.adhanVoice)?.name ?? t("adhanVoice.default")}
            onPress={() => router.push("/adhan-voice")}
          />
          <Row
            label={t("keepTime.method")}
            value={t(`keepTime.methods.${s.method}`)}
            expanded={open === "method"}
            onPress={() => setOpen(open === "method" ? null : "method")}
          />
          {open === "method" ? (
            <Choices
              options={(Object.keys(METHODS) as Method[]).map((m) => ({
                key: m,
                label: t(`keepTime.methods.${m}`),
              }))}
              selected={s.method}
              onPick={(m) => {
                s.set({ method: m as Method });
                setOpen(null);
              }}
            />
          ) : null}
          {open === "method" ? (
            <Text className="font-body text-on-surface-variant px-1 text-[13px] leading-5">
              {t("keepTime.methodHint")}
            </Text>
          ) : null}
          <Row label={t("settings.location")}>
            <View className="min-w-0 shrink flex-row items-center gap-1">
              <Text
                numberOfLines={1}
                className="font-body text-body-md text-on-surface-variant shrink"
              >
                {s.coords
                  ? (s.place ?? `${s.coords.latitude.toFixed(2)}, ${s.coords.longitude.toFixed(2)}`)
                  : t("settings.notSet")}
              </Text>
              {syncing ? null : <TextButton label={t("prayerTimes.sync")} onPress={sync} />}
            </View>
          </Row>
        </Section>

        <Section label={t("settings.reminders")}>
          <Row label={t("settings.prayerNotifications")}>
            <Toggle
              value={s.notifications}
              onChange={(v) => (v ? enableNotifications() : s.set({ notifications: false }))}
              label={t("settings.prayerNotifications")}
            />
          </Row>
          {s.notifications && alarmSteps.length > 0 ? (
            <Row
              label={t("settings.fullScreen")}
              value={alarmReady(alarmSteps) ? t("alarm.on") : t("settings.allow")}
              onPress={() => router.push("/alarm-setup?from=settings")}
            />
          ) : null}
          <Row label={t("settings.qadaReminder")}>
            <Toggle
              value={s.qadaReminder && s.notifications}
              onChange={async (v) => {
                // Needs notifications; turning it on asks for them if they are off.
                if (v && !s.notifications && !(await enableNotifications())) return;
                s.set({ qadaReminder: v });
              }}
              label={t("settings.qadaReminder")}
            />
          </Row>
        </Section>

        <Section label={t("settings.app")}>
          <Row
            label={t("settings.language")}
            value={LANGUAGES.find((l) => l.code === s.language)?.native}
            onPress={() => router.push("/language")}
          />
          <Row
            label={t("settings.hijri")}
            value={days(s.hijriOffset)}
            expanded={open === "hijri"}
            onPress={() => setOpen(open === "hijri" ? null : "hijri")}
          />
          {open === "hijri" ? (
            <Choices
              options={HIJRI_OFFSETS.map((n) => ({ key: String(n), label: days(n) }))}
              selected={String(s.hijriOffset)}
              onPick={(n) => {
                s.set({ hijriOffset: Number(n), hijriAuto: false });
                setOpen(null);
              }}
            />
          ) : null}
        </Section>

        <Section label={t("settings.account")}>
          <Row label={t("settings.editProfile")} onPress={() => setEditing(true)} value="" />
          <Pressable
            accessibilityRole="button"
            onPress={confirmSignOut}
            className="border-rule min-h-14 justify-center border-b py-2"
          >
            <Text className="font-body text-body-md text-error">{t("settings.signOut")}</Text>
          </Pressable>
        </Section>

        <View className="items-center gap-2 pt-4">
          <SectionLabel>{t("settings.version")}</SectionLabel>
          <Text className="font-note text-on-surface-variant text-center text-[18px] leading-6">
            {t("settings.quote")}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <SectionLabel>{label}</SectionLabel>
      <View className="border-rule border-t">{children}</View>
    </View>
  );
}

/** A ruled settings row: a label, then either a tappable value with a chevron or custom content. */
function Row(props: {
  label: string;
  value?: string;
  onPress?: () => void;
  expanded?: boolean;
  children?: ReactNode;
}) {
  const content = (
    <>
      <Text className="font-body text-body-md text-on-surface shrink">{props.label}</Text>
      {props.children ?? (
        <View className="min-w-0 shrink flex-row items-center gap-1.5">
          <Text numberOfLines={1} className="font-body text-body-md text-on-surface-variant shrink">
            {props.value}
          </Text>
          {props.expanded === undefined ? (
            <Text className="text-on-surface-variant">{I18nManager.isRTL ? "‹" : "›"}</Text>
          ) : (
            <ChevronDown size={18} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          )}
        </View>
      )}
    </>
  );
  const className =
    "border-rule min-h-14 flex-row items-center justify-between gap-4 border-b py-2";
  return props.onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityState={props.expanded === undefined ? undefined : { expanded: props.expanded }}
      onPress={props.onPress}
      className={className}
    >
      {content}
    </Pressable>
  ) : (
    <View className={className}>{content}</View>
  );
}

function Choices(props: {
  options: { key: string; label: string }[];
  selected: string;
  onPick: (key: string) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" className="bg-surface-container my-1 rounded">
      {props.options.map((o) => (
        <Pressable
          key={o.key}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.key === props.selected }}
          onPress={() => props.onPick(o.key)}
          className="active:bg-surface-container-high min-h-11 justify-center px-3 py-2"
        >
          <Text
            className={`font-body text-body-md ${o.key === props.selected ? "text-primary-container" : "text-on-surface"}`}
          >
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
