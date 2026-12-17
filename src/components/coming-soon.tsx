import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

/** Placeholder for tabs built in later sprints. */
export function ComingSoon({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <View className="bg-surface flex-1 items-center justify-center gap-2 px-6">
      <Text accessibilityRole="header" className="font-headline text-headline-md text-on-surface">
        {t(title)}
      </Text>
      <Text className="font-note text-note-sm text-primary-container">
        {t("common.comingSoon")}
      </Text>
    </View>
  );
}
