import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, PrimaryButton, SectionLabel } from "@/components/ui";
import { type ChallengeType, ummah } from "@/lib/ummah";

const TYPES: ChallengeType[] = ["hadith", "quran", "custom"];
// shortcut: preset lengths instead of the design's slider, which would need a new native dependency.
const LENGTHS = [7, 14, 21, 30, 40, 60, 90];

/** Sheet to propose a challenge; it goes to moderation before anyone sees it. */
export default function SuggestChallenge() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ChallengeType>("quran");
  const [days, setDays] = useState(30);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    await ummah.suggestChallenge({
      title: title.trim(),
      description: description.trim(),
      type,
      days,
    });
    setSent(true);
  };

  if (sent) {
    return (
      <View className="gap-6 px-6 pt-6" style={{ paddingBottom: insets.bottom + 28 }}>
        <Text accessibilityRole="header" className="font-headline text-headline-md text-on-surface">
          {t("suggest.thanks")}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant">
          {t("suggest.review")}
        </Text>
        <PrimaryButton square label={t("common.done")} onPress={() => router.back()} />
      </View>
    );
  }

  const chip = (on: boolean) =>
    `min-h-9 justify-center rounded border px-3.5 py-1.5 ${
      on ? "border-tertiary-container bg-tertiary-container" : "border-outline-variant"
    }`;
  const chipText = (on: boolean) =>
    `font-label text-body-md ${on ? "text-on-tertiary-container" : "text-on-surface-variant"}`;

  return (
    <View className="gap-6 px-6 pt-6" style={{ paddingBottom: insets.bottom + 28 }}>
      <Text accessibilityRole="header" className="font-headline text-headline-md text-on-surface">
        {t("challenges.suggest")}
      </Text>

      <View className="gap-1.5">
        <SectionLabel>{t("suggest.title")}</SectionLabel>
        <TextInput
          autoFocus
          value={title}
          onChangeText={setTitle}
          maxLength={60}
          placeholder={t("suggest.titlePlaceholder")}
          placeholderTextColor={colors.onSurfaceVariant}
          accessibilityLabel={t("suggest.title")}
          cursorColor={colors.primaryContainer}
          selectionColor={colors.primaryContainer}
          className="border-outline-variant font-body text-body-md text-on-surface min-h-11 border-b py-2"
        />
      </View>

      <View className="gap-1.5">
        <SectionLabel>{t("suggest.description")}</SectionLabel>
        <TextInput
          multiline
          value={description}
          onChangeText={setDescription}
          maxLength={400}
          placeholder={t("suggest.descriptionPlaceholder")}
          placeholderTextColor={colors.onSurfaceVariant}
          accessibilityLabel={t("suggest.description")}
          cursorColor={colors.primaryContainer}
          selectionColor={colors.primaryContainer}
          textAlignVertical="top"
          className="border-outline-variant font-body text-body-md text-on-surface min-h-20 border-b py-2"
        />
      </View>

      <View className="gap-2.5">
        <SectionLabel>{t("suggest.type")}</SectionLabel>
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
          {TYPES.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityState={{ checked: c === type }}
              onPress={() => setType(c)}
              className={chip(c === type)}
            >
              <Text className={chipText(c === type)}>{t(`challenges.types.${c}`)}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="gap-2.5">
        <SectionLabel>{t("suggest.duration")}</SectionLabel>
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
          {LENGTHS.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ checked: n === days }}
              onPress={() => setDays(n)}
              className={chip(n === days)}
            >
              <Text className={chipText(n === days)}>{t("challenges.days", { count: n })}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="gap-3">
        <Text className="font-body text-body-md text-on-surface-variant">
          {t("suggest.review")}
        </Text>
        <PrimaryButton
          square
          label={t("suggest.submit")}
          disabled={!title.trim()}
          onPress={submit}
        />
      </View>
    </View>
  );
}
