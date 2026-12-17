import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight, History, Share2 } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  I18nManager,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  Share,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AskBar } from "@/components/ask-bar";
import { OnlineOnly } from "@/components/system-state";
import { colors, SectionLabel } from "@/components/ui";
import { ask, askHistory, type Message } from "@/lib/ask";

export default function ConversationScreen() {
  return (
    <OnlineOnly>
      <Thread />
    </OnlineOnly>
  );
}

/** One Ask conversation: questions, answers with their references, and the follow-up bar. */
function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const conversation = askHistory.useConversation(id);
  const [question, setQuestion] = useState("");
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;

  return (
    <KeyboardAvoidingView behavior="padding" className="bg-surface flex-1">
      <View
        className="flex-row items-center gap-3 px-6 pb-3"
        style={{ paddingTop: insets.top + 16 }}
      >
        <Pressable
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={t("ask.back")}
          onPress={() => router.back()}
          className="-ml-2.5 h-10 w-10 items-center justify-center rounded"
        >
          <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
        </Pressable>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="font-headline text-on-surface flex-1 text-[18px] leading-6"
        >
          {conversation?.title}
        </Text>
        <Pressable
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={t("ask.history")}
          onPress={() => router.push({ pathname: "/conversations", params: { current: id } })}
          className="-mr-2 h-10 w-10 items-center justify-center rounded"
        >
          <History size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>

      <FlatList
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-8 px-6 pt-4 pb-6"
        data={conversation?.messages ?? []}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => <Bubble message={item} />}
        ListFooterComponent={
          conversation?.thinking ? (
            <View accessibilityRole="progressbar" className="flex-row items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <View key={i} className="bg-primary-container h-1 w-1 rounded-full" />
              ))}
              <Text className="font-body text-body-md text-on-surface-variant ml-1.5">
                {t("ask.thinking")}
              </Text>
            </View>
          ) : undefined
        }
      />

      <AskBar
        value={question}
        onChange={setQuestion}
        onSend={(q) => ask(id, q)}
        disabled={!conversation || conversation.thinking}
        bottom={insets.bottom + 12}
      />
    </KeyboardAvoidingView>
  );
}

function Bubble({ message }: { message: Message }) {
  const { t } = useTranslation();
  if (message.role === "user") {
    return (
      <View className="bg-surface-container-high max-w-[85%] self-end rounded-lg px-4 py-3">
        <Text className="font-body text-body-md text-on-surface">{message.text}</Text>
      </View>
    );
  }
  if (message.failed) {
    return (
      <Text accessibilityLiveRegion="polite" className="font-body text-body-md text-error">
        {t(`ask.errors.${message.text}`, { defaultValue: t("ask.errors.busy") })}
      </Text>
    );
  }
  return (
    <View accessibilityLiveRegion="polite" className="gap-5">
      <Text selectable className="font-body text-body-lg text-on-surface">
        {message.text}
      </Text>
      {message.sources?.length ? (
        <View className="gap-2">
          <SectionLabel>{t("ask.references")}</SectionLabel>
          {message.sources.map((s) => (
            <Pressable
              hitSlop={6}
              key={s.uri}
              accessibilityRole="link"
              onPress={() => Linking.openURL(s.uri)}
              className="min-h-9 justify-center"
            >
              <Text className="font-body text-body-md text-tertiary underline">{s.title}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View className="flex-row items-center justify-between gap-3">
        <Text className="font-body text-on-surface-variant flex-1 text-[13px] leading-5">
          {t("ask.scholarNote")}
        </Text>
        <Pressable
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t("ask.share")}
          onPress={() => Share.share({ message: message.text })}
          className="h-9 w-9 items-center justify-center rounded"
        >
          <Share2 size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>
    </View>
  );
}
