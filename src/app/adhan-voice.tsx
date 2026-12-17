import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { colors, Screen, SectionLabel } from "@/components/ui";
import { ADHAN_VOICES } from "@/lib/reminders";
import { useStore } from "@/lib/store";

/** Picks the Adhan that prayer alarms play. Opened from the menu's Adhan row. */
export default function AdhanVoice() {
  const { t } = useTranslation();
  const adhanVoice = useStore((s) => s.adhanVoice);
  const set = useStore((s) => s.set);
  const options = [{ id: "default", name: t("adhanVoice.default") }, ...ADHAN_VOICES];

  return (
    <Screen>
      <View className="gap-8">
        <View className="gap-1.5">
          <Text
            accessibilityRole="header"
            className="font-headline text-on-surface text-[28px] leading-9"
          >
            {t("adhanVoice.title")}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t("adhanVoice.subtitle")}
          </Text>
        </View>

        <View accessibilityRole="radiogroup">
          {options.map((v, i) => {
            const selected = v.id === adhanVoice;
            return (
              <Pressable
                key={v.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => set({ adhanVoice: v.id })}
                className={`min-h-16 flex-row items-center justify-between gap-4 py-2 pr-2 pl-4 ${
                  i < options.length - 1 ? "border-rule border-b" : ""
                } ${selected ? "border-l-primary-container border-l-[3px]" : ""}`}
              >
                <Text className="font-body text-body-lg text-on-surface flex-1">{v.name}</Text>
                {selected ? (
                  <Check size={20} strokeWidth={1.5} color={colors.primaryContainer} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <View className="gap-2">
          <SectionLabel>{t("adhanVoice.credits")}</SectionLabel>
          {ADHAN_VOICES.map((v) => (
            <Text key={v.id} className="font-body text-on-surface-variant text-[13px] leading-5">
              {v.credit}
            </Text>
          ))}
        </View>
      </View>
    </Screen>
  );
}
