import { router } from "expo-router";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { I18nManager, Pressable, Text, View } from "react-native";

import { useAge } from "@/components/post";
import { colors, Screen } from "@/components/ui";
import { type Report, type SuggestionItem, ummah } from "@/lib/ummah";

/** Admin queues: reported posts and challenge suggestions. Reached from the menu by admins only. */
export default function Moderation() {
  const { t } = useTranslation();
  const isAdmin = ummah.useIsAdmin();
  const reports = ummah.useReports();
  const suggestions = ummah.useSuggestions();
  const [tab, setTab] = useState<"reports" | "suggestions">("reports");
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;
  const pending = {
    reports: reports.filter((r) => r.status === "pending").length,
    suggestions: suggestions.filter((s) => s.status === "pending").length,
  };
  const list = tab === "reports" ? reports : suggestions;

  return (
    <Screen>
      <View className="gap-6">
        <View className="gap-3">
          <Pressable
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t("journal.back")}
            onPress={() => router.back()}
            className="-ml-2.5 h-10 w-10 items-center justify-center rounded"
          >
            <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="font-display text-display-lg-mobile text-on-surface"
          >
            {t("moderation.title")}
          </Text>
        </View>

        {/* The server refuses these queues to non-admins too; this only avoids a broken screen. */}
        {!isAdmin ? (
          <Text className="font-body text-body-md text-on-surface-variant">
            {t("moderation.adminsOnly")}
          </Text>
        ) : (
          <>
            <View accessibilityRole="tablist" className="flex-row gap-6">
              {(["reports", "suggestions"] as const).map((k) => (
                <Pressable
                  key={k}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === k }}
                  onPress={() => setTab(k)}
                  className={`min-h-11 justify-end border-b-2 pb-3 ${tab === k ? "border-primary-container" : "border-transparent"}`}
                >
                  <Text
                    className={`font-label text-body-md ${tab === k ? "text-on-surface" : "text-on-surface-variant"}`}
                  >
                    {t(`moderation.${k}`, { count: pending[k] })}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View>
              {list.length === 0 ? (
                <Text className="font-body text-body-md text-on-surface-variant py-5">
                  {t("moderation.empty")}
                </Text>
              ) : null}
              {tab === "reports"
                ? reports.map((r, i) => (
                    <ReportRow key={r.id} report={r} last={i === reports.length - 1} />
                  ))
                : suggestions.map((s, i) => (
                    <SuggestionRow key={s.id} item={s} last={i === suggestions.length - 1} />
                  ))}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}

const BADGE = {
  pending: "border border-primary-container",
  resolved: "bg-secondary-container",
  approved: "bg-secondary-container",
  dismissed: "border border-outline",
  rejected: "border border-outline",
};
const BADGE_TEXT = {
  pending: "text-primary-container",
  resolved: "text-secondary",
  approved: "text-secondary",
  dismissed: "text-on-surface-variant",
  rejected: "text-on-surface-variant",
};

function Badge({ status, label }: { status: keyof typeof BADGE; label?: string }) {
  const { t } = useTranslation();
  return (
    <View className={`rounded px-2 py-0.5 ${BADGE[status]}`}>
      <Text className={`font-label text-label-caps uppercase ${BADGE_TEXT[status]}`}>
        {label ?? t(`moderation.status.${status}`)}
      </Text>
    </View>
  );
}

function ReportRow({ report: r, last }: { report: Report; last: boolean }) {
  const { t } = useTranslation();
  const ago = useAge();
  return (
    <View className={`gap-3 py-5 ${last ? "" : "border-rule border-b"}`}>
      <View className="flex-row items-center justify-between gap-3">
        <Badge status={r.status} />
        <Text className="font-label text-label-caps text-on-surface-variant shrink">
          {`${r.reporterName || t("menu.guest")} · ${ago(r.createdAt)}`}
        </Text>
      </View>
      <View className="border-l-outline-variant border-l-[3px] py-0.5 pl-3.5">
        <Text className="font-body text-body-md text-on-surface-variant italic">
          {`“${r.postText}”`}
        </Text>
      </View>
      {r.status === "pending" ? (
        <View className="flex-row justify-end gap-3 pt-1">
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => ummah.resolveReport(r.id, "dismiss")}
            className="active:bg-surface-container min-h-8 justify-center rounded px-3 py-1"
          >
            <Text className="font-label text-body-md text-on-surface-variant">
              {t("moderation.dismiss")}
            </Text>
          </Pressable>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => ummah.resolveReport(r.id, "delete")}
            className="border-error min-h-8 justify-center rounded border px-3.5 py-1"
          >
            <Text className="font-label text-body-md text-error">{t("moderation.deletePost")}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function SuggestionRow({ item: s, last }: { item: SuggestionItem; last: boolean }) {
  const { t } = useTranslation();
  const ago = useAge();
  return (
    <View className={`gap-2 py-5 ${last ? "" : "border-rule border-b"}`}>
      <View className="flex-row items-center justify-between gap-3">
        <Badge
          status={s.status === "pending" ? "pending" : s.status}
          label={s.status === "pending" ? t(`challenges.types.${s.type}`) : undefined}
        />
        <Text className="font-label text-label-caps text-on-surface-variant">
          {`${t("challenges.days", { count: s.days })} · ${ago(s.createdAt)}`}
        </Text>
      </View>
      <Text className="font-body text-body-md text-on-surface">{s.title}</Text>
      {s.description ? (
        <Text className="font-body text-body-md text-on-surface-variant">{s.description}</Text>
      ) : null}
      {s.status === "pending" ? (
        <View className="flex-row justify-end gap-3 pt-1">
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => ummah.reviewSuggestion(s.id, false)}
            className="active:bg-surface-container min-h-8 justify-center rounded px-3 py-1"
          >
            <Text className="font-label text-body-md text-on-surface-variant">
              {t("moderation.reject")}
            </Text>
          </Pressable>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => ummah.reviewSuggestion(s.id, true)}
            className="bg-primary-container active:bg-primary-fixed-dim min-h-8 justify-center rounded px-3.5 py-1"
          >
            <Text className="font-label text-body-md text-on-primary">
              {t("moderation.approve")}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
