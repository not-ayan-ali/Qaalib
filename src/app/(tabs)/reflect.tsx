import { router } from "expo-router";
import { X } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, SectionLabel, tactile } from "@/components/ui";
import { AYAT } from "@/lib/ayat";
import { dayKey } from "@/lib/days";
import { useStore } from "@/lib/store";

// shortcut: "The Ummah today" counters from the design need the shared backend (stats/ in Firestore), not built yet.
export default function Reflect() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const today = new Date();
  const key = dayKey(today);
  const record = useStore((s) => s.days[key]);
  const updateDay = useStore((s) => s.updateDay);

  // Same ayah all day, the next one tomorrow.
  const ayah =
    AYAT[
      Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 864e5) %
        AYAT.length
    ];
  const theme = t(`reflect.themes.${ayah.theme}.name`);
  const meaning = ayah[i18n.language] ?? ayah.en;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      className="bg-surface flex-1"
      contentContainerClassName="gap-8 px-6"
      contentContainerStyle={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 112 }}
    >
      <Text
        accessibilityRole="header"
        className="font-display text-display-lg-mobile text-on-surface"
      >
        {t("reflect.title")}
      </Text>

      {record?.intention && !record.intentionHidden ? (
        <View
          className="bg-surface-container border-t-primary-container gap-2 rounded-xl border-t-[3px] p-5"
          style={[tactile, { transform: [{ rotate: "-1.5deg" }] }]}
        >
          <View className="flex-row items-center justify-between gap-2">
            <SectionLabel>{t("reflect.intention")}</SectionLabel>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("reflect.hideIntention")}
              hitSlop={10}
              onPress={() => updateDay(key, { intentionHidden: true })}
              className="-mr-1.5 h-7 w-7 items-center justify-center rounded"
            >
              <X size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>
          <Text className="font-note text-on-surface text-[22px] leading-7">
            {record.intention}
          </Text>
        </View>
      ) : !record?.intention ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/intention")}
          className="border-outline-variant min-h-12 justify-center rounded-xl border border-dashed p-5"
        >
          <Text className="font-note text-note-sm text-primary-container">
            {t("reflect.setIntention")}
          </Text>
        </Pressable>
      ) : null}

      <View className="bg-surface-container gap-5 rounded-lg p-8" style={tactile}>
        <Text className="font-label text-label-caps text-tertiary uppercase">
          {t("reflect.ayah", { theme })}
        </Text>
        <Text
          className="font-arabic text-on-surface text-right text-[26px] leading-[44px]"
          style={{ writingDirection: "rtl" }}
        >
          {ayah.ar}
        </Text>
        {i18n.language !== "ar" ? (
          <Text className="font-headline-italic text-on-surface text-[20px] leading-7">
            “{meaning}”
          </Text>
        ) : null}
        <SectionLabel>{`${ayah.surah} ${ayah.ref}`}</SectionLabel>
        <View className="border-t-outline-variant gap-1.5 border-t pt-5">
          <SectionLabel>{t("reflect.reflection")}</SectionLabel>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t(`reflect.themes.${ayah.theme}.reflection`)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
