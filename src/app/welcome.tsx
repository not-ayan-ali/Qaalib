import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { colors, TextButton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function Welcome() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const set = useStore((s) => s.set);
  const [googleNote, setGoogleNote] = useState(false);

  const continueAsGuest = () => {
    set({ onboardingStep: 1 });
    router.push("/language");
  };

  return (
    <View
      className="bg-surface flex-1 justify-between"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      {/* Ruled-notebook lines over the top 60% */}
      <View pointerEvents="none" className="absolute inset-x-0 top-0 h-3/5 overflow-hidden">
        {Array.from({ length: 24 }, (_, i) => (
          <View key={i} className="border-rule h-8 border-b" />
        ))}
      </View>

      <View className="gap-5 px-6 pt-24 pb-8">
        <Text className="font-label text-label-caps text-on-surface-variant uppercase">
          {t("welcome.salaam")}
        </Text>
        <Text
          accessibilityRole="header"
          className="font-display text-display-lg-mobile text-on-surface"
        >
          {t("welcome.title")}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant max-w-xs">
          {t("welcome.body")}
        </Text>
      </View>

      <View className="items-center gap-4 px-6 pt-6 pb-8">
        <Pressable
          accessibilityRole="button"
          onPress={() => setGoogleNote(true)}
          className="bg-primary-container active:bg-primary-fixed-dim min-h-11 w-full max-w-xs flex-row items-center justify-center gap-2.5 rounded-full px-5 py-2.5"
        >
          <GoogleMark />
          <Text className="font-label text-body-md text-on-primary">{t("welcome.google")}</Text>
        </Pressable>
        {googleNote ? (
          <Text
            accessibilityLiveRegion="polite"
            className="font-body text-body-md text-on-surface-variant max-w-xs text-center"
          >
            {t("welcome.googleSoon")}
          </Text>
        ) : null}
        <TextButton label={t("welcome.guest")} onPress={continueAsGuest} />
        <Text className="font-label text-label-caps text-on-surface-variant pt-2 text-center">
          {t("welcome.terms")}
        </Text>
        <View className="flex-row gap-6">
          {(["terms", "privacy"] as const).map((doc) => (
            <Pressable
              key={doc}
              hitSlop={12}
              accessibilityRole="link"
              onPress={() => router.push(`/legal?doc=${doc}`)}
            >
              <Text className="font-label text-label-caps text-tertiary underline">
                {t(`welcome.${doc}Link`)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

function GoogleMark() {
  return (
    <Svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colors.onPrimary}
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <Path d="M20.5 12.2c0-.7-.1-1.4-.2-2H12v4h4.8c-.2 1.1-.8 2-1.8 2.6v2.2h2.9c1.7-1.6 2.6-3.9 2.6-6.8z" />
      <Path d="M12 21c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H3.9v2.3C5.4 19 8.5 21 12 21z" />
      <Path d="M6.9 13.7c-.2-.5-.3-1.1-.3-1.7s.1-1.2.3-1.7V8H3.9C3.3 9.2 3 10.6 3 12s.3 2.8.9 4l3-2.3z" />
      <Path d="M12 6.5c1.3 0 2.5.5 3.4 1.3l2.6-2.6C16.5 3.8 14.4 3 12 3 8.5 3 5.4 5 3.9 8l3 2.3c.7-2.2 2.7-3.8 5.1-3.8z" />
    </Svg>
  );
}
