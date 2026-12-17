import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { BookOpen, MessageSquare, Sun, Users, type LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { colors, tactile } from "@/components/ui";

const ICONS: Record<string, LucideIcon> = {
  index: Sun,
  reflect: BookOpen,
  ummah: Users,
  ask: MessageSquare,
};
const LABELS: Record<string, string> = {
  index: "tabs.today",
  reflect: "tabs.reflect",
  ummah: "tabs.ummah",
  ask: "tabs.ask",
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "#17130f" } }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="reflect" />
      <Tabs.Screen name="ummah" />
      <Tabs.Screen name="ask" />
    </Tabs>
  );
}

/** The design's floating, rounded bottom bar. */
function FloatingTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="tablist"
      className="bg-surface-container-high absolute inset-x-4 flex-row gap-1 rounded-xl px-2 py-1.5"
      style={[tactile, { bottom: insets.bottom + 16 }]}
    >
      {state.routes.map((route, i) => {
        const active = state.index === i;
        const Icon = ICONS[route.name];
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => navigateToTab(route.key)}
            className={`min-h-13 flex-1 items-center justify-center gap-1 rounded-xl ${active ? "bg-surface-container-highest" : ""}`}
          >
            <Icon
              size={20}
              strokeWidth={1.5}
              color={active ? colors.primaryContainer : colors.onSurfaceVariant}
            />
            <Text
              className={`font-label text-label-caps ${active ? "text-primary-container" : "text-on-surface-variant"}`}
            >
              {t(LABELS[route.name])}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
