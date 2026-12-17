import { router } from "expo-router";
import type { TFunction } from "i18next";
import { Plus } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";

import { colors, SectionLabel, tactile } from "@/components/ui";
import { dayKey } from "@/lib/days";
import { type Challenge, ummah } from "@/lib/ummah";

export const challengeTitle = (c: Challenge, t: TFunction) =>
  c.title || t(`challenges.items.${c.id}.title`);

/** The feed's sideways row of challenge cards, ending with "Suggest a challenge". */
export function ChallengeStrip() {
  const { t } = useTranslation();
  const challenges = ummah.useChallenges();
  return (
    <View className="gap-3">
      <SectionLabel>{t("challenges.title")}</SectionLabel>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-6"
        contentContainerClassName="gap-4 px-6 pb-2"
      >
        {challenges.map((c) => (
          <Card key={c.id} challenge={c} />
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/suggest-challenge")}
          className="border-outline-variant w-40 items-center justify-center gap-2 rounded-lg border border-dashed p-5"
        >
          <Plus size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          <Text className="font-label text-body-md text-on-surface-variant text-center">
            {t("challenges.suggest")}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Card({ challenge: c }: { challenge: Challenge }) {
  const { t } = useTranslation();
  const joined = !!ummah.useMembership(c.id);
  const open = () => router.push({ pathname: "/challenge/[id]", params: { id: c.id } });
  const join = async () => {
    await ummah.join(c.id, dayKey(new Date()));
    open();
  };
  return (
    <Pressable
      accessibilityRole="link"
      onPress={open}
      className="bg-surface-container w-60 justify-between gap-4 rounded-lg p-5"
      style={tactile}
    >
      <View className="gap-1.5">
        <Text className="font-label text-label-caps text-tertiary uppercase">
          {t(`challenges.types.${c.type}`)}
        </Text>
        <Text className="font-headline text-on-surface text-[20px] leading-[26px]">
          {challengeTitle(c, t)}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant">
          {c.joined === null
            ? t("challenges.days", { count: c.days })
            : t("challenges.daysJoined", { count: c.days, joined: c.joined })}
        </Text>
      </View>
      <View className="items-start">
        <Pressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ checked: joined }}
          onPress={joined ? open : join}
          className={`min-h-8 justify-center rounded px-3.5 py-1 ${
            joined ? "bg-secondary-container" : "border-outline border"
          }`}
        >
          <Text
            className={`font-label text-body-md ${joined ? "text-secondary" : "text-on-surface"}`}
          >
            {t(joined ? "challenges.joined" : "challenges.join")}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}
