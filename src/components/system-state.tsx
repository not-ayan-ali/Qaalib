import { getNetworkStateAsync, type NetworkState, useNetworkState } from "expo-network";
import type { ErrorBoundaryProps } from "expo-router";
import { CircleAlert, CloudOff } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/components/ui";

/** The centred icon, title, body and one button shared by the Offline and Error designs. */
function StateScreen(props: {
  icon: ReactNode;
  title: string;
  body: string;
  action: string;
  primary?: boolean;
  onPress: () => void;
}) {
  return (
    <View className="bg-surface flex-1 items-center justify-center px-8 py-16">
      <View className="max-w-xs items-center gap-6">
        {props.icon}
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="font-headline text-on-surface text-center text-[22px] leading-7"
          >
            {props.title}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant text-center">
            {props.body}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={props.onPress}
          className={`min-h-11 items-center justify-center rounded px-6 py-2.5 ${
            props.primary
              ? "bg-primary-container active:bg-primary-fixed-dim"
              : "border-outline active:bg-surface-container border"
          }`}
        >
          <Text
            className={`font-label text-body-md ${props.primary ? "text-on-primary" : "text-on-surface"}`}
          >
            {props.action}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Shows the Offline screen instead of `children` while the phone has no internet. */
export function OnlineOnly({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const live = useNetworkState();
  // "Try again" asks the phone directly; the next live change takes over again.
  const [checked, setChecked] = useState<{ after: NetworkState; state: NetworkState }>();
  const state = checked?.after === live ? checked.state : live;
  // Unknown (still loading) counts as online, so the screen never flashes on start.
  if ((state.isInternetReachable ?? state.isConnected) !== false) return children;

  return (
    <StateScreen
      icon={<CloudOff size={44} strokeWidth={1.25} color={colors.onSurfaceVariant} />}
      title={t("states.offlineTitle")}
      body={t("states.offlineBody")}
      action={t("states.tryAgain")}
      onPress={() =>
        getNetworkStateAsync()
          .then((s) => setChecked({ after: live, state: s }))
          .catch(() => {})
      }
    />
  );
}

/** Error screen for any crash while rendering a screen (exported as the root ErrorBoundary). */
export function ErrorScreen({ retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();
  return (
    <StateScreen
      icon={<CircleAlert size={44} strokeWidth={1.25} color={colors.onSurfaceVariant} />}
      title={t("states.errorTitle")}
      body={t("states.errorBody")}
      action={t("states.reload")}
      primary
      onPress={retry}
    />
  );
}
