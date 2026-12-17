import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Checkbox, colors, PrimaryButton } from "@/components/ui";
import { MUJAHIRIN } from "@/lib/hadith-mujahirin";
import { useStore } from "@/lib/store";
import { ummah } from "@/lib/ummah";

const RULES = ["respect", "modesty", "constructive", "harassment"];

/** Write a post. Shows the "Before you post" adab rules first until the user opts out. */
export default function NewPost() {
  const { t, i18n } = useTranslation();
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
        <HadithNote lang={i18n.language} sourceLabel={t("challenges.hadithSource")} />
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

/** The hadith on not exposing one's own sins, in the app language (Arabic, or English if HadeethEnc lacks it). */
function HadithNote({ lang, sourceLabel }: { lang: string; sourceLabel: string }) {
  const h = MUJAHIRIN;
  const l = lang === "ar" || lang in h.text ? lang : "en";
  const text = l === "ar" ? h.ar : h.text[l as keyof typeof h.text];
  const meta = (r: Record<string, string>) => r[l] ?? r.en;
  return (
    <View className="bg-surface-container-high gap-1.5 rounded p-4">
      <Text
        className={
          l === "ar"
            ? "font-arabic text-on-surface text-[18px] leading-8"
            : "font-body text-on-surface text-[14px] leading-5"
        }
      >
        {text}
      </Text>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="font-label text-label-caps text-on-surface-variant">
          {meta(h.grade)} · {meta(h.source)}
        </Text>
        <Pressable
          hitSlop={10}
          accessibilityRole="link"
          onPress={() => Linking.openURL(`https://hadeethenc.com/${l}/browse/hadith/${h.id}`)}
        >
          <Text className="font-label text-label-caps text-tertiary underline">{sourceLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}
