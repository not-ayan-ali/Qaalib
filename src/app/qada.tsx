import { Minus, Plus } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { colors, Screen, tactile } from "@/components/ui";
import { PRAYERS } from "@/lib/prayer";
import { useStore } from "@/lib/store";

export default function Qada() {
  const { t } = useTranslation();
  const qada = useStore((s) => s.qada);
  const set = useStore((s) => s.set);
  const counts = PRAYERS.map((p) => qada[p] ?? 0);
  const total = counts.reduce((a, b) => a + b, 0);
  const change = (prayer: string, by: number) =>
    set({ qada: { ...qada, [prayer]: Math.max(0, (qada[prayer] ?? 0) + by) } });

  return (
    <Screen
      footer={
        <Text className="font-label text-label-caps text-on-surface-variant text-center uppercase">
          {t("qada.footer")}
        </Text>
      }
    >
      <View className="gap-7">
        <View className="gap-1">
          <Text
            accessibilityRole="header"
            className="font-display text-display-lg-mobile text-on-surface"
          >
            {t("qada.title")}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t("qada.subtitle")}
          </Text>
        </View>

        <View className="gap-1">
          <Text className="font-display text-primary-container text-[56px] leading-[64px] tabular-nums">
            {total}
          </Text>
          <Text className="font-label text-label-caps text-on-surface-variant uppercase">
            {t("qada.total")}
          </Text>
        </View>

        <View>
          {PRAYERS.map((p, i) => {
            const name = t(`prayers.${p}`);
            return (
              <View
                key={p}
                className={`min-h-20 flex-row items-center gap-3 ${i < PRAYERS.length - 1 ? "border-rule border-b" : ""}`}
              >
                <Text className="font-headline text-on-surface flex-1 text-[22px] leading-7">
                  {name}
                </Text>
                <Text className="font-body text-on-surface w-14 text-right text-[28px] leading-9 tabular-nums">
                  {counts[i]}
                </Text>
                <View className="flex-row gap-2 pl-2">
                  {[
                    { by: -1, Icon: Minus, label: t("qada.decrease", { prayer: name }) },
                    { by: 1, Icon: Plus, label: t("qada.increase", { prayer: name }) },
                  ].map(({ by, Icon, label }) => (
                    <Pressable
                      hitSlop={4}
                      key={by}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      disabled={by < 0 && counts[i] === 0}
                      onPress={() => change(p, by)}
                      className={`border-outline h-10 w-10 items-center justify-center rounded border ${
                        by < 0 && counts[i] === 0 ? "opacity-40" : ""
                      }`}
                    >
                      <Icon size={16} strokeWidth={1.5} color={colors.onSurface} />
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
        </View>

        <View
          className="bg-surface-container border-t-primary-container -rotate-2 rounded-xl border-t-[3px] p-4"
          style={tactile}
        >
          <Text className="font-note text-note-sm text-on-surface">
            {total
              ? // Making up one per prayer time, the longest column decides how many days it takes.
                t("qada.note", { count: Math.max(...counts) })
              : t("qada.clear")}
          </Text>
        </View>
      </View>
    </Screen>
  );
}
