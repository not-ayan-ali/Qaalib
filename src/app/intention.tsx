import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Pressable, Text, TextInput, View } from "react-native";

import { colors, PrimaryButton, SectionLabel, tactile, TextButton } from "@/components/ui";
import { dayKey } from "@/lib/days";
import { useStore } from "@/lib/store";

const MAX = 150;

export default function Intention() {
  const { t, i18n } = useTranslation();
  const updateDay = useStore((s) => s.updateDay);
  const today = new Date();
  const [text, setText] = useState(useStore.getState().days[dayKey(today)]?.intention ?? "");
  const suggestions = t("intention.suggestions", { returnObjects: true }) as string[];

  const close = (patch: { intention?: string; intentionSkipped?: boolean }) => {
    updateDay(dayKey(today), patch);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="flex-1 items-center justify-center bg-black/60 px-5 py-8"
    >
      <View className="bg-surface-container-high w-full gap-5 rounded-lg p-6" style={tactile}>
        <View className="gap-1.5">
          <SectionLabel>
            {t("intention.label", {
              day: today.toLocaleDateString(i18n.language, { weekday: "long" }),
            })}
          </SectionLabel>
          <Text
            accessibilityRole="header"
            className="font-headline text-headline-md text-on-surface"
          >
            {t("intention.title")}
          </Text>
        </View>

        <View>
          <View className="h-40">
            <View pointerEvents="none" className="absolute inset-0">
              {[0, 1, 2, 3, 4].map((i) => (
                <View key={i} className="border-rule h-8 border-b" />
              ))}
            </View>
            <TextInput
              multiline
              autoFocus
              value={text}
              onChangeText={setText}
              maxLength={MAX}
              accessibilityLabel={t("intention.input")}
              cursorColor={colors.primaryContainer}
              selectionColor={colors.primaryContainer}
              textAlignVertical="top"
              className="font-note text-on-surface h-40 p-0 text-[22px] leading-8"
            />
          </View>
          <Text className="font-label text-label-caps text-on-surface-variant self-end pt-1 tabular-nums">
            {text.length} / {MAX}
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          {suggestions.map((s) => (
            <Pressable
              hitSlop={8}
              key={s}
              accessibilityRole="button"
              onPress={() => setText((text.trim() ? `${text.trim()} · ${s}` : s).slice(0, MAX))}
              className="border-tertiary min-h-8 justify-center rounded border px-3 py-1"
            >
              <Text className="font-label text-body-md text-tertiary">{s}</Text>
            </Pressable>
          ))}
        </View>

        <View className="items-center gap-2 pt-1">
          <PrimaryButton
            square
            label={t("intention.set")}
            disabled={!text.trim()}
            onPress={() => close({ intention: text.trim() })}
          />
          <TextButton
            label={t("intention.skip")}
            onPress={() => close({ intentionSkipped: true })}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
