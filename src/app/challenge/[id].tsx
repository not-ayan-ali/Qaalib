import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { I18nManager, Linking, Pressable, Text, View } from "react-native";

import { challengeTitle } from "@/components/challenges";
import { colors, PrimaryButton, Screen, tactile, TextButton, useNow } from "@/components/ui";
import { addDays, dayKey, fromKey, streak } from "@/lib/days";
import { hadithFor } from "@/lib/hadith40";
import { ummah } from "@/lib/ummah";

/** A challenge's day grid, today's content, and mark done / restore (the 40 Days 40 Hadith design). */
export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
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
  // Day 1 shows hadith 1, day 40 hadith 40; after the window, the last one reached.
  const hadith =
    challenge.type === "hadith" ? hadithFor(inWindow ? days.indexOf(today) : done.length) : null;
  // Fall back to English where HadeethEnc has no translation in the app's language.
  const lang = hadith?.text[i18n.language] || i18n.language === "ar" ? i18n.language : "en";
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
            <View className="w-full items-center gap-3">
              <Text className="font-body text-body-md text-on-surface-variant text-center">
                {t("challenges.ended")}
              </Text>
              <PrimaryButton
                square
                label={t("challenges.restart")}
                onPress={() => ummah.join(id, today)}
              />
            </View>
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

        {hadith ? (
          <View className="bg-surface-container gap-4 rounded-lg p-6" style={tactile}>
            <Text className="font-label text-label-caps text-tertiary uppercase">
              {t("challenges.hadithNumber", { n: hadith.n })}
            </Text>
            <Text
              className="font-arabic text-on-surface text-right text-[22px] leading-[40px]"
              style={{ writingDirection: "rtl" }}
            >
              {hadith.ar}
            </Text>
            {lang !== "ar" && hadith.text[lang] ? (
              <Text className="font-body text-body-md text-on-surface">{hadith.text[lang]}</Text>
            ) : null}
            <Text className="font-body text-body-md text-on-surface-variant">
              {[hadith.grade[lang] ?? hadith.grade.ar, hadith.source[lang] ?? hadith.source.ar]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            <Pressable
              hitSlop={8}
              accessibilityRole="link"
              onPress={() =>
                Linking.openURL(`https://hadeethenc.com/${lang}/browse/hadith/${hadith.id}`)
              }
              className="self-start"
            >
              <Text className="font-label text-body-md text-primary-container underline">
                {t("challenges.hadithSource")}
              </Text>
            </Pressable>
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
