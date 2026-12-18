import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { BookOpen, MessageSquare, Sun, Users, Wrench, type LucideIcon } from "@/components/icons";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { I18nManager, PanResponder, Pressable, Text, View } from "react-native";

import { tourTarget } from "@/components/tour";
import { colors, tactile } from "@/components/ui";

type TabTarget = "reflect" | "ummah" | "ask" | "tools";

const ICONS: Record<string, LucideIcon> = {
  index: Sun,
  reflect: BookOpen,
  ummah: Users,
  ask: MessageSquare,
  tools: Wrench,
};
const LABELS: Record<string, string> = {
  index: "tabs.today",
  reflect: "tabs.reflect",
  ummah: "tabs.ummah",
  ask: "tabs.ask",
  tools: "tabs.tools",
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "#17130f" } }}
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenLayout={({ navigation, children }) => (
        <Swipeable
          go={(step) => {
            const { routes, index } = navigation.getState();
            const next = routes[index + step];
            if (next) navigation.navigate(next.name);
          }}
        >
          {children}
        </Swipeable>
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="reflect" />
      <Tabs.Screen name="ummah" />
      <Tabs.Screen name="ask" />
      <Tabs.Screen name="tools" />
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
            ref={route.name === "index" ? undefined : tourTarget(route.name as TabTarget)}
            className={`min-h-13 flex-1 items-center justify-center gap-1 rounded-xl ${active ? "bg-surface-container-highest" : ""}`}
          >
            <Icon
              size={20}
              strokeWidth={1.5}
              color={active ? colors.primaryContainer : colors.onSurfaceVariant}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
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

/** Horizontal swipe on a tab moves to the next or previous tab (mirrored in RTL). Vertical scrolling and
 * horizontal lists inside keep their own gestures: this only claims clearly sideways moves. */
function Swipeable({ go, children }: { go: (step: 1 | -1) => void; children: ReactNode }) {
  // useState keeps one responder per screen; go() reads the navigation state when called.
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 60) return;
        const forward = g.dx < 0 !== I18nManager.isRTL;
        go(forward ? 1 : -1);
      },
    }),
  );
  return (
    <View className="flex-1" {...responder.panHandlers}>
      {children}
    </View>
  );
}
