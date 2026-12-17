import { router } from "expo-router";
import { History } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AskBar } from "@/components/ask-bar";
import { OnlineOnly } from "@/components/system-state";
import { colors } from "@/components/ui";
import { ask } from "@/lib/ask";

const STARTERS = ["pillars", "wudu", "seerah", "fast"];

// shortcut: no voice input; it needs a speech-recognition native module, add it if people ask for it.
export default function Ask() {
  return (
    <OnlineOnly>
      <Start />
    </OnlineOnly>
  );
}

/** Ask's empty state: a heading and starter questions over the question bar. */
function Start() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [question, setQuestion] = useState("");

  const send = (q: string) =>
    router.push({ pathname: "/conversation/[id]", params: { id: ask(null, q) } });

  return (
    <KeyboardAvoidingView behavior="padding" className="bg-surface flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-10 px-6 grow"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row justify-end">
          <Pressable
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t("ask.history")}
            onPress={() => router.push("/conversations")}
            className="-mr-2 h-10 w-10 items-center justify-center rounded"
          >
            <History size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>
        <View className="gap-3">
          <Text className="font-label text-label-caps text-tertiary uppercase">
            {t("ask.kicker")}
          </Text>
          <Text
            accessibilityRole="header"
            className="font-headline text-on-surface text-[28px] leading-9"
          >
            {t("ask.title")}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t("ask.subtitle")}
          </Text>
        </View>
        <View>
          {STARTERS.map((s, i) => (
            <Pressable
              key={s}
              accessibilityRole="button"
              onPress={() => setQuestion(t(`ask.starters.${s}`))}
              className={`min-h-12 justify-center py-2 ${i < STARTERS.length - 1 ? "border-rule border-b" : ""}`}
            >
              <Text className="font-body text-body-lg text-on-surface">
                {t(`ask.starters.${s}`)}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      {/* Above the floating tab bar. */}
      <AskBar value={question} onChange={setQuestion} onSend={send} bottom={insets.bottom + 96} />
    </KeyboardAvoidingView>
  );
}
