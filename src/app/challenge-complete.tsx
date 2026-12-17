import { router, useLocalSearchParams } from "expo-router";
import { BadgeCheck } from "lucide-react-native";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { challengeTitle } from "@/components/challenges";
import { colors, PrimaryButton, TextButton } from "@/components/ui";
import { bestStreak } from "@/lib/days";
import { ummah } from "@/lib/ummah";

/** Shown when the last day of a challenge is marked done. */
export default function ChallengeComplete() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const challenge = ummah.useChallenge(id);
  const member = ummah.useMembership(id);
  if (!challenge || !member) return null;

  const title = challengeTitle(challenge, t);
  const stats = [
    { value: challenge.days, label: t("challenges.statDays") },
    { value: bestStreak(member.done), label: t("challenges.statBest") },
    ...(challenge.joined === null
      ? []
      : [{ value: challenge.joined, label: t("challenges.statOthers") }]),
  ];
  const backToFeed = () => router.dismissTo("/ummah");
  const share = async () => {
    await ummah.createPost(t("challenges.completeShare", { title, days: challenge.days }));
    backToFeed();
  };

  return (
    <View
      className="bg-surface flex-1 justify-between px-6"
      style={{ paddingTop: insets.top + 64, paddingBottom: insets.bottom + 32 }}
    >
      <View className="items-center gap-8">
        <BadgeCheck size={64} strokeWidth={1} color={colors.primaryContainer} />
        <View className="items-center gap-2">
          <Text
            accessibilityRole="header"
            className="font-display text-display-lg-mobile text-on-surface text-center"
          >
            {t("challenges.completeTitle")}
          </Text>
          <Text className="font-note text-primary-container text-center text-[22px] leading-7">
            {t("challenges.completeDays", { count: challenge.days })}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant max-w-xs text-center">
            {t("challenges.completeBody", { title })}
          </Text>
        </View>
        <View className="flex-row items-center">
          {stats.map((s, i) => (
            <Fragment key={s.label}>
              {i > 0 ? <View className="bg-outline-variant h-10 w-px" /> : null}
              <View className="items-center gap-1 px-5">
                <Text className="font-headline text-on-surface text-[28px] leading-9">
                  {s.value}
                </Text>
                <Text className="font-label text-label-caps text-on-surface-variant uppercase">
                  {s.label}
                </Text>
              </View>
            </Fragment>
          ))}
        </View>
      </View>
      <View className="items-center gap-3">
        <PrimaryButton square label={t("challenges.shareComplete")} onPress={share} />
        <TextButton label={t("challenges.findAnother")} onPress={backToFeed} />
      </View>
    </View>
  );
}
