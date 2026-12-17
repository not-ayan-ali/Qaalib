import { router } from "expo-router";
import { Feather } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PostBody } from "@/components/post";
import { OnlineOnly } from "@/components/system-state";
import { colors, SectionLabel } from "@/components/ui";
import { ummah } from "@/lib/ummah";

// shortcut: the challenges strip, feed filter and post menu (report) come with the challenges and moderation tasks.
export default function Ummah() {
  return (
    <OnlineOnly>
      <Feed />
    </OnlineOnly>
  );
}

function Feed() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const posts = ummah.useFeed();
  const write = () => router.push("/new-post");

  if (!posts.length) {
    return (
      <View className="bg-surface flex-1 items-center justify-center px-8 py-16">
        <View className="max-w-xs items-center gap-6">
          <Feather size={44} strokeWidth={1.25} color={colors.onSurfaceVariant} />
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="font-headline text-on-surface text-center text-[22px] leading-7"
            >
              {t("ummah.emptyTitle")}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant text-center">
              {t("ummah.emptyBody")}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={write}
            className="bg-primary-container active:bg-primary-fixed-dim min-h-11 items-center justify-center rounded px-6 py-2.5"
          >
            <Text className="font-label text-body-md text-on-primary">{t("ummah.write")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      className="bg-surface flex-1"
      contentContainerClassName="px-6"
      contentContainerStyle={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 112 }}
      data={posts}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={
        <View className="gap-7 pb-1">
          <View className="flex-row items-center justify-between gap-4">
            <Text
              accessibilityRole="header"
              className="font-display text-display-lg-mobile text-on-surface"
            >
              {t("tabs.ummah")}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("ummah.write")}
              onPress={write}
              className="h-10 w-10 items-center justify-center rounded"
            >
              <Feather size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>
          <View className="border-l-primary-container gap-1 border-l-[3px] py-1 pl-4">
            <Text className="font-note text-on-surface text-[18px] leading-[26px]">
              {t("ummah.hadith")}
            </Text>
            <SectionLabel>{t("ummah.hadithSource")}</SectionLabel>
          </View>
        </View>
      }
      ItemSeparatorComponent={() => <View className="border-rule border-b" />}
      renderItem={({ item }) => {
        const open = () => router.push({ pathname: "/post/[id]", params: { id: item.id } });
        return (
          <Pressable accessibilityRole="link" onPress={open} className="py-6">
            <PostBody post={item} onComments={open} />
          </Pressable>
        );
      }}
    />
  );
}
