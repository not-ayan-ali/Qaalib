import { router } from "expo-router";
import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { I18nManager, Pressable, Text, TextInput, View } from "react-native";

import { Checkbox, colors, Screen, SectionLabel } from "@/components/ui";
import { dayKey } from "@/lib/days";
import { PRAYERS } from "@/lib/prayer";
import { useStore } from "@/lib/store";

/** Today's prayers and practices as a notebook table: habit, a short note, done. */
export default function Journal() {
  const { t, i18n } = useTranslation();
  const { days, habits, toggleDone, updateDay } = useStore();
  const today = new Date();
  const key = dayKey(today);
  const record = days[key];
  const locale = i18n.language === "en" ? "en-GB" : i18n.language;
  const Back = I18nManager.isRTL ? ArrowRight : ArrowLeft;

  const rows = [
    ...PRAYERS.map((p) => ({ id: p as string, name: t(`prayers.${p}`) })),
    ...habits
      .filter((h) => h.days.includes(today.getDay()))
      .map((h) => ({ id: h.id, name: h.name || t(`practices.items.${h.id}.name`) })),
  ];

  return (
    <Screen
      footer={
        <Text className="font-label text-label-caps text-on-surface-variant text-center uppercase">
          {t("journal.saved")}
        </Text>
      }
    >
      <View className="gap-8">
        <View className="gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("journal.back")}
            onPress={() => router.back()}
            className="-ml-2.5 h-11 w-11 items-center justify-center rounded"
          >
            <Back size={20} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          </Pressable>
          <View className="gap-1">
            <Text
              accessibilityRole="header"
              className="font-headline text-on-surface text-[28px] leading-9"
            >
              {t("journal.title")}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {today.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
            </Text>
          </View>
        </View>

        <View>
          <View className="border-rule h-8 flex-row border-b">
            <View className="border-r-outline-variant w-20 justify-center border-r pr-3">
              <SectionLabel>{t("journal.habit")}</SectionLabel>
            </View>
            <View className="border-r-outline-variant flex-1 justify-center border-r px-3">
              <SectionLabel>{t("journal.note")}</SectionLabel>
            </View>
            <View className="w-14 items-center justify-center pl-3">
              <SectionLabel>{t("journal.done")}</SectionLabel>
            </View>
          </View>
          {rows.map((row) => {
            const checked = !!record?.done.includes(row.id);
            return (
              <View key={row.id} className="border-rule min-h-16 flex-row border-b">
                <View className="border-r-outline-variant w-20 justify-center border-r py-2 pr-3">
                  <Text className="font-body text-body-md text-on-surface">{row.name}</Text>
                </View>
                <View className="border-r-outline-variant flex-1 justify-center border-r px-3">
                  <TextInput
                    value={record?.notes?.[row.id] ?? ""}
                    onChangeText={(note) =>
                      updateDay(key, {
                        notes: { ...useStore.getState().days[key]?.notes, [row.id]: note },
                      })
                    }
                    placeholder={t("journal.addNote")}
                    placeholderTextColor="rgba(234, 225, 219, 0.4)"
                    accessibilityLabel={t("journal.noteFor", { item: row.name })}
                    cursorColor={colors.primaryContainer}
                    selectionColor={colors.primaryContainer}
                    maxLength={200}
                    className="font-note text-note-sm text-on-surface min-h-11 p-0 leading-6"
                  />
                </View>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={t("journal.markDone", { item: row.name })}
                  accessibilityState={{ checked }}
                  onPress={() => toggleDone(key, row.id)}
                  className="w-14 items-center justify-center pl-3"
                >
                  <Checkbox checked={checked} />
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
