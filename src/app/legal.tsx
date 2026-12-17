import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { I18nManager, Pressable, Text, View } from "react-native";

import { colors, Screen } from "@/components/ui";
import { LEGAL } from "@/lib/legal";

// shortcut: English only, rendered from the docs/ markdown with a tiny line parser. Swap for a hosted
// page once the policy has a public URL (needed for Google Play anyway).
/** Privacy policy or terms of use, from the Welcome screen's links. */
export default function Legal() {
  const { t } = useTranslation();
  const { doc } = useLocalSearchParams<{ doc: "privacy" | "terms" }>();
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;
  const lines = LEGAL[doc === "terms" ? "terms" : "privacy"].split("\n");

  return (
    <Screen>
      <View className="gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("journal.back")}
          onPress={() => router.back()}
          className="-ml-2.5 h-11 w-11 items-center justify-center rounded"
        >
          <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
        </Pressable>
        {lines.map((line, i) => {
          const text = line.replace(/\*\*|_/g, "").trim();
          if (!text || /^\|[\s|:-]+\|$/.test(text)) return null; // blank or a table divider
          if (line.startsWith("# "))
            return (
              <Text
                key={i}
                accessibilityRole="header"
                className="font-headline text-headline-md text-on-surface"
              >
                {text.slice(2)}
              </Text>
            );
          if (line.startsWith("## "))
            return (
              <Text
                key={i}
                accessibilityRole="header"
                className="font-label text-body-lg text-on-surface pt-4"
              >
                {text.slice(3)}
              </Text>
            );
          // Table rows become bullets: "Data · Why · Shared with".
          const body = text.startsWith("|")
            ? `• ${text
                .split("|")
                .map((c) => c.trim())
                .filter(Boolean)
                .join(" · ")}`
            : text.replace(/^- /, "• ").replace(/^> /, "");
          return (
            <Text
              key={i}
              className={`font-body text-body-md ${line.startsWith(">") ? "text-tertiary" : "text-on-surface-variant"}`}
            >
              {body}
            </Text>
          );
        })}
      </View>
    </Screen>
  );
}
