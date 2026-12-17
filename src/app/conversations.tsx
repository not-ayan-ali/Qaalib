import { router, useLocalSearchParams } from "expo-router";
import { Check, Pencil, Trash2 } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAge } from "@/components/post";
import { colors, SectionLabel } from "@/components/ui";
import { addDays, dayKey } from "@/lib/days";
import { askHistory, type Conversation } from "@/lib/ask";

/** Left drawer listing past Ask conversations by day, with rename and delete. */
export default function Conversations() {
  const { current } = useLocalSearchParams<{ current?: string }>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const conversations = askHistory.useConversations();
  const ago = useAge();
  const [editing, setEditing] = useState<string | null>(null);

  const today = dayKey(new Date());
  const yesterday = dayKey(addDays(new Date(), -1));
  const groupOf = (c: Conversation) => {
    const key = dayKey(new Date(c.updatedAt));
    return key === today ? "today" : key === yesterday ? "yesterday" : "earlier";
  };
  const when = (c: Conversation) => {
    const group = groupOf(c);
    if (group === "today") return ago(c.updatedAt);
    if (group === "yesterday") return t("ask.yesterday");
    return new Date(c.updatedAt).toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "short",
    });
  };
  const open = (id: string) => {
    router.back();
    if (id !== current) router.push({ pathname: "/conversation/[id]", params: { id } });
  };
  const startNew = () => {
    router.back();
    if (current) router.back(); // leave the conversation for Ask's empty screen
  };

  return (
    <View className="flex-1 flex-row">
      <View
        accessibilityViewIsModal
        className="bg-surface-container-low w-[85%] gap-6 px-6"
        style={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24, elevation: 16 }}
      >
        <View className="flex-row items-center justify-between gap-3">
          <Text
            accessibilityRole="header"
            className="font-headline text-headline-md text-on-surface"
          >
            {t("ask.conversations")}
          </Text>
          <Pressable
            hitSlop={6}
            accessibilityRole="button"
            onPress={startNew}
            className="border-outline min-h-9 justify-center rounded border px-3 py-1"
          >
            <Text className="font-label text-body-md text-on-surface">{t("ask.new")}</Text>
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="gap-6">
          {conversations.length === 0 ? (
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("ask.noHistory")}
            </Text>
          ) : null}
          {(["today", "yesterday", "earlier"] as const).map((group) => {
            const items = conversations.filter((c) => groupOf(c) === group);
            if (!items.length) return null;
            return (
              <View key={group} className="gap-1">
                <SectionLabel>{t(`ask.groups.${group}`)}</SectionLabel>
                {items.map((c) => (
                  <View
                    key={c.id}
                    className={`border-rule min-h-14 flex-row items-center gap-2 border-b py-2 ${
                      c.id === current ? "border-l-primary-container border-l-[3px] pl-3" : ""
                    }`}
                  >
                    {editing === c.id ? (
                      <TextInput
                        autoFocus
                        defaultValue={c.title}
                        maxLength={80}
                        accessibilityLabel={t("ask.rename")}
                        cursorColor={colors.primaryContainer}
                        selectionColor={colors.primaryContainer}
                        onEndEditing={(e) => {
                          const title = e.nativeEvent.text.trim();
                          if (title) askHistory.rename(c.id, title);
                          setEditing(null);
                        }}
                        className="border-primary-container font-body text-body-md text-on-surface min-h-10 flex-1 border-b py-1"
                      />
                    ) : (
                      <Pressable
                        accessibilityRole="link"
                        onPress={() => open(c.id)}
                        className="flex-1 gap-0.5"
                      >
                        <Text numberOfLines={1} className="font-body text-body-md text-on-surface">
                          {c.title}
                        </Text>
                        <Text className="font-label text-label-caps text-on-surface-variant">
                          {when(c)}
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t(editing === c.id ? "ask.saveTitle" : "ask.rename")}
                      onPress={() => setEditing(editing === c.id ? null : c.id)}
                      className="h-9 w-9 items-center justify-center rounded"
                    >
                      {editing === c.id ? (
                        <Check size={16} strokeWidth={1.5} color={colors.primaryContainer} />
                      ) : (
                        <Pencil size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
                      )}
                    </Pressable>
                    <Pressable
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t("ask.delete")}
                      onPress={() =>
                        Alert.alert(t("ask.deleteTitle"), c.title, [
                          { text: t("settings.cancel"), style: "cancel" },
                          {
                            text: t("ask.delete"),
                            style: "destructive",
                            onPress: () => {
                              askHistory.remove(c.id);
                              if (c.id === current) startNew();
                            },
                          },
                        ])
                      }
                      className="h-9 w-9 items-center justify-center rounded"
                    >
                      <Trash2 size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
                    </Pressable>
                  </View>
                ))}
              </View>
            );
          })}
        </ScrollView>
      </View>
      <Pressable
        accessibilityLabel={t("menu.close")}
        onPress={() => router.back()}
        className="flex-1 bg-black/60"
      />
    </View>
  );
}
