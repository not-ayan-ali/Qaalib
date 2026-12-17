import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { I18nManager, Pressable, Text, View } from "react-native";

import { challengeTitle } from "@/components/challenges";
import { colors, PrimaryButton, Screen, tactile, TextButton, useNow } from "@/components/ui";
import { addDays, dayKey, fromKey, streak } from "@/lib/days";
import { ummah } from "@/lib/ummah";

/** A challenge's day grid, today's content, and mark done / restore (the 40 Days 40 Hadith design). */
export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const now = useNow();
  const challenge = ummah.useChallenge(id);
  const member = ummah.useMembership(id);
  const [shared, setShared] = useState(false);
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;
  if (!challenge) return null;

  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  const title = challengeTitle(challenge, t);
  const start = member ? fromKey(member.start) : now;
  const days = Array.from({ length: challenge.days }, (_, i) => dayKey(addDays(start, i)));
  const inWindow = days.includes(today);
  const done = member?.done ?? [];
  const doneToday = done.includes(today);
  const complete = done.length >= challenge.days;
  const canRestore =
    !!member && !member.restoreUsed && days.includes(yesterday) && !done.includes(yesterday);

  const toggleToday = async () => {
    await ummah.toggleDay(id, today);
    if (!doneToday && done.length + 1 >= challenge.days)
      router.push({ pathname: "/challenge-complete", params: { id } });
  };

  const share = async () => {
    await ummah.createPost(
      t("challenges.shareText", { title, done: done.length, days: challenge.days }),
    );
    setShared(true);
  };

  return (
    <Screen
      footer={
        <View className="items-center gap-3">
          {!member ? (
            <PrimaryButton
              square
              label={t("challenges.join")}
              onPress={() => ummah.join(id, today)}
            />
          ) : complete ? (
            <PrimaryButton
              square
              label={t("challenges.seeSummary")}
              onPress={() => router.push({ pathname: "/challenge-complete", params: { id } })}
            />
          ) : inWindow ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ checked: doneToday }}
              onPress={toggleToday}
              className={`min-h-12 w-full items-center justify-center rounded px-5 py-3 ${
                doneToday ? "bg-secondary" : "bg-primary-container active:bg-primary-fixed-dim"
              }`}
            >
              <Text
                className={`font-label text-body-md ${doneToday ? "text-on-secondary" : "text-on-primary"}`}
              >
                {t(doneToday ? "challenges.doneToday" : "challenges.markDone")}
              </Text>
            </Pressable>
          ) : (
            <Text className="font-body text-body-md text-on-surface-variant text-center">
              {t("challenges.ended")}
            </Text>
          )}
          {member && !complete && inWindow ? (
            <View className="items-center">
              <TextButton
                label={t("challenges.restore")}
                onPress={() => canRestore && ummah.restoreDay(id, yesterday)}
              />
              <Text className="font-label text-label-caps text-on-surface-variant uppercase">
                {t(
                  member.restoreUsed
                    ? "challenges.restoreUsed"
                    : canRestore
                      ? "challenges.restoreOnce"
                      : "challenges.restoreNone",
                )}
              </Text>
            </View>
          ) : null}
        </View>
      }
    >
      <View className="gap-8">
        <View className="gap-3">
          <Pressable
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t("ummah.back")}
            onPress={() => router.back()}
            className="-ml-2.5 h-10 w-10 items-center justify-center rounded"
          >
            <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
          <View className="gap-1.5">
            <Text className="font-label text-label-caps text-tertiary uppercase">
              {t("challenges.kind", { type: t(`challenges.types.${challenge.type}`) })}
            </Text>
            <Text
              accessibilityRole="header"
              className="font-display text-display-lg-mobile text-on-surface"
            >
              {title}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {challenge.title
                ? challenge.description
                : t(`challenges.items.${challenge.id}.description`)}
            </Text>
          </View>
        </View>

        <View className="gap-3">
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={t("challenges.progress", {
              done: done.length,
              days: challenge.days,
            })}
            className="flex-row flex-wrap gap-2"
          >
            {days.map((key) => {
              const isDone = done.includes(key);
              const style = isDone
                ? "bg-secondary"
                : member && key === today
                  ? "border-primary-container border-2"
                  : member && key < today
                    ? "bg-error/50"
                    : "border-outline-variant border";
              return <View key={key} className={`aspect-square w-[10%] rounded ${style}`} />;
            })}
          </View>
          <View className="flex-row justify-between gap-3">
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("challenges.progress", { done: done.length, days: challenge.days })}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {t("challenges.streak", { count: streak((k) => done.includes(k), now) })}
            </Text>
          </View>
        </View>

        {challenge.type === "hadith" ? (
          // shortcut: no openly licensed English translation of the forty hadith found yet; add the texts when one is chosen.
          <View className="bg-surface-container gap-3 rounded-lg p-6" style={tactile}>
            <Text className="font-note text-primary-container text-[20px] leading-6">
              {t("challenges.hadithSoon")}
            </Text>
          </View>
        ) : null}

        {member && done.length > 0 && !complete ? (
          <View className="items-start">
            <TextButton
              label={t(shared ? "challenges.shared" : "challenges.share")}
              onPress={() => !shared && share()}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
