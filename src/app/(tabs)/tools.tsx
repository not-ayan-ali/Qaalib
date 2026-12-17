import { type Href, router } from "expo-router";
import {
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  History,
  type LucideIcon,
  NotebookPen,
} from "@/components/icons";
import { useTranslation } from "react-i18next";
import { I18nManager, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/components/ui";

const TOOLS: { label: string; href: Href; Icon: LucideIcon }[] = [
  { label: "menu.prayerTimes", href: "/prayer-times", Icon: Clock },
  { label: "menu.qibla", href: "/qibla", Icon: Compass },
  { label: "menu.qada", href: "/qada", Icon: History },
  { label: "menu.progress", href: "/progress", Icon: ChartColumn },
  { label: "menu.journal", href: "/journal", Icon: NotebookPen },
];

/** The Tools tab: one tap to each prayer tool. */
export default function Tools() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const Chevron = I18nManager.isRTL ? ChevronLeft : ChevronRight;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      className="bg-surface flex-1"
      contentContainerClassName="gap-6 px-6"
      contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 112 }}
    >
      <Text
        accessibilityRole="header"
        className="font-display text-display-lg-mobile text-on-surface"
      >
        {t("tabs.tools")}
      </Text>
      <View>
        {TOOLS.map(({ label, href, Icon }, i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            onPress={() => router.push(href)}
            className={`active:bg-surface-container min-h-16 flex-row items-center gap-4 px-2 ${
              i < TOOLS.length - 1 ? "border-rule border-b" : ""
            }`}
          >
            <Icon size={20} strokeWidth={1.5} color={colors.primaryContainer} />
            <Text className="font-body text-body-lg text-on-surface flex-1">{t(label)}</Text>
            <Chevron size={18} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
