import { type Href, router } from "expo-router";
import { X } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, Toggle } from "@/components/ui";
import { nextPrayer } from "@/lib/prayer";
import { ADHAN_VOICES, enableNotifications, schedulePrayer } from "@/lib/reminders";
import { useStore } from "@/lib/store";
import { ummah } from "@/lib/ummah";

// shortcut: Send feedback joins this list in its sprint.
const ITEMS: { label: string; href: Href }[] = [
  { label: "menu.today", href: "/" },
  { label: "menu.prayerTimes", href: "/prayer-times" },
  { label: "menu.qibla", href: "/qibla" },
  { label: "menu.qada", href: "/qada" },
  { label: "menu.progress", href: "/progress" },
  { label: "menu.journal", href: "/journal" },
  { label: "tabs.reflect", href: "/reflect" },
  { label: "tabs.ummah", href: "/ummah" },
  { label: "tabs.ask", href: "/ask" },
  { label: "menu.settings", href: "/settings" },
];

/** Right-side drawer from the Menu design, opened from Today's header. */
export default function Menu() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { notifications, coords, method, madhab, adhanVoice, name, set } = useStore();
  const displayName = name || t("menu.guest");
  const isAdmin = ummah.useIsAdmin();
  const items: typeof ITEMS = isAdmin
    ? [...ITEMS, { label: "menu.moderation", href: "/moderation" }]
    : ITEMS;
  const voice = ADHAN_VOICES.find((v) => v.id === adhanVoice)?.name ?? t("adhanVoice.default");

  const go = (href: Href) => {
    router.back();
    if (href !== "/") router.push(href);
  };

  // Plays the next prayer's alarm in 5 seconds, to check sound and the Adhan screen.
  const test = () => {
    const name = coords ? nextPrayer(new Date(), coords, method, madhab).name : "fajr";
    schedulePrayer(name, new Date(), 5000);
  };

  return (
    <View className="flex-1 flex-row">
      <Pressable
        accessibilityLabel={t("menu.close")}
        onPress={() => router.back()}
        className="flex-1 bg-black/60"
      />
      <View
        accessibilityViewIsModal
        className="bg-surface-container-low w-[85%] gap-6 px-6 pb-6"
        style={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24, elevation: 16 }}
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-3">
            <View className="bg-surface-container-high border-outline-variant h-9 w-9 items-center justify-center rounded-full border">
              <Text className="font-headline text-body-lg text-on-surface">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text className="font-label text-on-surface text-[15px] leading-5">{displayName}</Text>
          </View>
          <Pressable
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t("menu.close")}
            onPress={() => router.back()}
            className="-mr-2 h-10 w-10 items-center justify-center rounded"
          >
            <X size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>

        <View>
          {items.map((item, i) => (
            <Pressable
              key={item.label}
              accessibilityRole="link"
              onPress={() => go(item.href)}
              className={`min-h-14 justify-center ${i < items.length - 1 ? "border-rule border-b" : ""} ${
                i === 0 ? "border-l-primary-container border-l-[3px] pl-3.5" : ""
              }`}
            >
              <Text
                className={`font-headline text-[22px] leading-7 ${i === 0 ? "text-primary-container" : "text-on-surface"}`}
              >
                {t(item.label)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="border-t-outline-variant mt-auto flex-row items-center justify-between gap-3 border-t pt-4">
          <Pressable
            accessibilityRole="link"
            onPress={() => go("/adhan-voice")}
            className="min-h-11 flex-1 justify-center"
          >
            <Text className="font-body text-body-md text-on-surface">{t("menu.adhan")}</Text>
            <Text
              numberOfLines={1}
              className="font-label text-on-surface-variant text-[13px] leading-4"
            >
              {voice}
            </Text>
          </Pressable>
          <View className="flex-row items-center gap-3">
            <Toggle
              value={notifications}
              onChange={(v) => (v ? enableNotifications() : set({ notifications: false }))}
              label={t("menu.adhan")}
            />
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              disabled={!notifications}
              onPress={test}
              className={`border-outline min-h-8 justify-center rounded border px-3 py-1 ${notifications ? "" : "opacity-40"}`}
            >
              <Text className="font-label text-body-md text-on-surface">{t("menu.test")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
