import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight, Send, Trash2 } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  I18nManager,
  KeyboardAvoidingView,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, PostBody, useAge } from "@/components/post";
import { colors, SectionLabel } from "@/components/ui";
import { ummah } from "@/lib/ummah";

/** One post with its comments and a reply bar. */
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const post = ummah.usePost(id);
  const comments = ummah.useComments(id);
  const ago = useAge();
  const me = ummah.me();
  const [reply, setReply] = useState("");
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;

  const send = () => {
    const text = reply.trim();
    if (!text) return;
    ummah.addComment(id, text);
    setReply("");
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="bg-surface flex-1">
      <FlatList
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="px-6 pb-6"
        contentContainerStyle={{ paddingTop: insets.top + 24 }}
        data={comments}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={
          <View className="gap-6 pb-2">
            <View className="flex-row items-center gap-3">
              <Pressable
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={t("ummah.back")}
                onPress={() => router.back()}
                className="-ml-2.5 h-10 w-10 items-center justify-center rounded"
              >
                <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
              </Pressable>
              <Text
                accessibilityRole="header"
                className="font-headline text-headline-md text-on-surface"
              >
                {t("ummah.post")}
              </Text>
            </View>
            {post ? (
              <View className="border-rule gap-5 border-b pb-5">
                <PostBody post={post} onDeleted={() => router.back()} />
              </View>
            ) : (
              <Text className="font-body text-body-md text-on-surface-variant">
                {t("ummah.missing")}
              </Text>
            )}
            {post ? (
              <SectionLabel>{t("ummah.comments", { count: comments.length })}</SectionLabel>
            ) : null}
          </View>
        }
        ItemSeparatorComponent={() => <View className="border-rule ml-4 border-b" />}
        renderItem={({ item }) => {
          const mine = item.authorId === me;
          const name = mine ? t("ummah.you") : item.authorName || t("menu.guest");
          return (
            <View className="gap-1.5 py-4 pl-4">
              <View className="flex-row items-center justify-between gap-2">
                <View className="shrink flex-row items-center gap-2.5">
                  <Avatar name={item.authorName || t("menu.guest")} size={24} mine={mine} />
                  <Text className="font-label text-on-surface shrink text-[14px] leading-5">
                    {name}
                  </Text>
                  <Text className="font-label text-label-caps text-on-surface-variant">
                    {ago(item.createdAt)}
                  </Text>
                </View>
                {mine ? (
                  <Pressable
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t("ummah.deleteComment")}
                    onPress={() => ummah.deleteComment(id, item.id)}
                    className="-mr-1.5 h-8 w-8 items-center justify-center rounded"
                  >
                    <Trash2 size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
                  </Pressable>
                ) : null}
              </View>
              <Text className="font-body text-body-md text-on-surface pl-8">{item.text}</Text>
            </View>
          );
        }}
      />
      {post ? (
        <View
          className="bg-surface-container-low border-t-outline-variant flex-row items-center gap-3 border-t px-6 pt-3"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <TextInput
            value={reply}
            onChangeText={setReply}
            onSubmitEditing={send}
            maxLength={500}
            placeholder={t("ummah.replyPlaceholder")}
            placeholderTextColor={colors.onSurfaceVariant}
            accessibilityLabel={t("ummah.replyPlaceholder")}
            cursorColor={colors.primaryContainer}
            selectionColor={colors.primaryContainer}
            className="border-outline-variant font-body text-body-md text-on-surface min-h-11 flex-1 border-b py-2"
          />
          <Pressable
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t("ummah.send")}
            disabled={!reply.trim()}
            onPress={send}
            className={`-mr-2 h-10 w-10 items-center justify-center rounded ${reply.trim() ? "" : "opacity-40"}`}
          >
            <Send size={20} strokeWidth={1.5} color={colors.primaryContainer} />
          </Pressable>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
