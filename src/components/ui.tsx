import { Check } from "@/components/icons";
import { type ReactNode, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** "Stacked paper" lift. Plain elevation instead of the dual CSS shadow, which is cheaper on low-end Android (PLAN.md). */
export const tactile = { elevation: 8, shadowColor: "#000" };

export const colors = {
  primaryContainer: "#d4a373",
  onPrimary: "#482904",
  onSurface: "#eae1db",
  onSurfaceVariant: "#d4c4b7",
  onSecondary: "#273422",
  tertiary: "#b0ccdb",
};

/** Full-height scrolling page with safe-area padding and the design's 24px side margins. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="bg-surface flex-1"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="px-6 pt-8 pb-6 grow"
      >
        {children}
      </ScrollView>
      {footer ? <View className="px-6 pt-2 pb-8">{footer}</View> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  square,
  disabled,
}: {
  label: string;
  onPress: () => void;
  /** 4px corners (Choose practices, Intention) instead of the pill. */
  square?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`bg-primary-container active:bg-primary-fixed-dim min-h-12 w-full items-center justify-center self-center px-5 py-3 ${
        square ? "rounded" : "max-w-xs rounded-full"
      } ${disabled ? "opacity-40" : ""}`}
    >
      <Text className="font-label text-body-md text-on-primary">{label}</Text>
    </Pressable>
  );
}

export function OutlineButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="border-outline active:bg-surface-container min-h-12 w-full flex-row items-center justify-center gap-2.5 rounded border px-5 py-3"
    >
      {icon}
      <Text className="font-label text-body-md text-on-surface">{label}</Text>
    </Pressable>
  );
}

export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      hitSlop={4}
      accessibilityRole="button"
      onPress={onPress}
      className="active:bg-surface-container min-h-10 items-center justify-center self-center rounded-full px-4 py-1.5"
    >
      <Text className="font-label text-body-md text-tertiary">{label}</Text>
    </Pressable>
  );
}

export function StepDots({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View
      className="flex-row gap-2"
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: 3, now: step }}
    >
      {[1, 2, 3].map((n) => (
        <View
          key={n}
          className={`h-0.5 w-6 ${
            // The designs fill earlier steps on step 3 but not on step 2; we follow step 3 (filled so far).
            n <= step ? "bg-primary-container" : "bg-outline-variant"
          }`}
        />
      ))}
    </View>
  );
}

/** Square tick box: sage when done, outlined otherwise. */
export function Checkbox({ checked, highlight }: { checked: boolean; highlight?: boolean }) {
  return checked ? (
    <View className="bg-secondary h-5 w-5 items-center justify-center rounded-sm">
      <Check size={14} strokeWidth={2} color={colors.onSecondary} />
    </View>
  ) : (
    <View
      className={`h-5 w-5 rounded-sm border ${highlight ? "border-primary-container" : "border-outline"}`}
    />
  );
}

export function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      hitSlop={10}
      // Knob sits at the start or end edge (flips in RTL); a fixed translateX overflowed when rem != 16.
      className={`h-6 w-11 justify-center rounded-full p-0.5 ${value ? "bg-primary-container items-end" : "bg-surface-container-highest items-start"}`}
    >
      <View
        className={`h-5 w-5 rounded-full ${value ? "bg-on-primary" : "bg-on-surface-variant"}`}
      />
    </Pressable>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="font-label text-label-caps text-on-surface-variant uppercase">{children}</Text>
  );
}

/** The current time, refreshed every 30 seconds so clocks, countdowns and ages roll over on their own. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
