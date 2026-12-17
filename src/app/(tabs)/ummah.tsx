import { router } from "expo-router";
import { Feather, ListFilter } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChallengeStrip } from "@/components/challenges";
import { PostBody } from "@/components/post";
import { OnlineOnly } from "@/components/system-state";
import { colors, SectionLabel } from "@/components/ui";
import { ummah } from "@/lib/ummah";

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
  const all = ummah.useFeed();
  const [onlyMine, setOnlyMine] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const posts = onlyMine ? all.filter((p) => p.authorId === ummah.me()) : all;
  const write = () => router.push("/new-post");

  // The Empty Ummah design, below the header and challenges so those stay reachable.
  const empty = (
    <View className="items-center px-2 py-16">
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

  // shortcut: FlatList, since the feed is local and short; switch to FlashList when it pages from Firestore.
  return (
    <FlatList
      showsVerticalScrollIndicator={false}
      className="bg-surface flex-1"
      contentContainerClassName="px-6"
      contentContainerStyle={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 112 }}
      data={posts}
      keyExtractor={(p) => p.id}
      ListEmptyComponent={empty}
      ListHeaderComponent={
        <View className="gap-7 pb-1">
          <View className="flex-row items-center justify-between gap-4">
            <Text
              accessibilityRole="header"
              className="font-display text-display-lg-mobile text-on-surface"
            >
              {t("tabs.ummah")}
            </Text>
            <View className="flex-row items-center gap-1">
              <Pressable
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={t("ummah.write")}
                onPress={write}
                className="h-10 w-10 items-center justify-center rounded"
              >
                <Feather size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
              </Pressable>
              <Pressable
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={t("ummah.filter")}
                accessibilityState={{ expanded: filterOpen }}
                onPress={() => setFilterOpen(!filterOpen)}
                className="h-10 w-10 items-center justify-center rounded"
              >
                <ListFilter
                  size={20}
                  strokeWidth={1.5}
                  color={onlyMine ? colors.primaryContainer : colors.onSurfaceVariant}
                />
              </Pressable>
            </View>
          </View>
          {filterOpen ? (
            <View accessibilityRole="radiogroup" className="-mt-3 flex-row gap-2">
              {[false, true].map((mine) => (
                <Pressable
                  hitSlop={6}
                  key={String(mine)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: mine === onlyMine }}
                  onPress={() => setOnlyMine(mine)}
                  className={`min-h-9 justify-center rounded border px-3.5 py-1.5 ${
                    mine === onlyMine
                      ? "border-tertiary-container bg-tertiary-container"
                      : "border-outline-variant"
                  }`}
                >
                  <Text
                    className={`font-label text-body-md ${mine === onlyMine ? "text-on-tertiary-container" : "text-on-surface-variant"}`}
                  >
                    {t(mine ? "ummah.filterMine" : "ummah.filterAll")}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <ChallengeStrip />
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
