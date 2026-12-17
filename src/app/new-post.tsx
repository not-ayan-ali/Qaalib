import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Checkbox, colors, PrimaryButton } from "@/components/ui";
import { useStore } from "@/lib/store";
import { ummah } from "@/lib/ummah";

const RULES = ["respect", "modesty", "constructive", "harassment"];

/** Write a post. Shows the "Before you post" adab rules first until the user opts out. */
export default function NewPost() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const adabSeen = useStore((s) => s.adabSeen);
  const set = useStore((s) => s.set);
  const [showRules, setShowRules] = useState(!adabSeen);
  const [dontShow, setDontShow] = useState(true);
  const [text, setText] = useState("");

  const understood = () => {
    if (dontShow) set({ adabSeen: true });
    setShowRules(false);
  };

  const post = () => {
    ummah.createPost(text.trim());
    router.back();
  };

  if (showRules) {
    return (
      <View className="gap-6 px-6 pt-6" style={{ paddingBottom: insets.bottom + 32 }}>
        <View className="gap-1">
          <Text
            accessibilityRole="header"
            className="font-headline text-headline-md text-on-surface"
          >
            {t("adab.title")}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t("adab.subtitle")}
          </Text>
        </View>
        <View>
          {RULES.map((rule, i) => (
            <View
              key={rule}
              className={`flex-row items-start gap-5 py-3.5 ${i < RULES.length - 1 ? "border-rule border-b" : ""}`}
            >
              <Text className="font-headline text-primary-container w-6 pt-0.5 text-[28px] leading-8">
                {i + 1}
              </Text>
              <View className="flex-1 gap-0.5">
                <Text className="font-label text-on-surface text-[17px] leading-6">
                  {t(`adab.rules.${rule}.title`)}
                </Text>
                <Text className="font-body text-body-md text-on-surface-variant">
                  {t(`adab.rules.${rule}.body`)}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <View className="gap-4 pt-1">
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: dontShow }}
            onPress={() => setDontShow(!dontShow)}
            className="min-h-11 flex-row items-center gap-3"
          >
            <Checkbox checked={dontShow} />
            <Text className="font-body text-body-md text-on-surface">{t("adab.dontShow")}</Text>
          </Pressable>
          <PrimaryButton square label={t("adab.understand")} onPress={understood} />
        </View>
      </View>
    );
  }

  return (
    <View className="gap-6 px-6 pt-6" style={{ paddingBottom: insets.bottom + 28 }}>
      <Text accessibilityRole="header" className="font-headline text-headline-md text-on-surface">
        {t("ummah.write")}
      </Text>
      <TextInput
        autoFocus
        multiline
        value={text}
        onChangeText={setText}
        maxLength={1000}
        placeholder={t("ummah.postPlaceholder")}
        placeholderTextColor={colors.onSurfaceVariant}
        accessibilityLabel={t("ummah.postPlaceholder")}
        cursorColor={colors.primaryContainer}
        selectionColor={colors.primaryContainer}
        textAlignVertical="top"
        className="border-primary-container font-body text-body-lg text-on-surface min-h-32 border-b-2 py-2"
      />
      <PrimaryButton square label={t("ummah.share")} disabled={!text.trim()} onPress={post} />
    </View>
  );
}
