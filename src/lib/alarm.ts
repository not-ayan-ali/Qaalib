import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import {
  canUseFullScreen,
  isXiaomi,
  openFullScreenSettings,
  openXiaomiPermissions,
  XIAOMI_LOCK_SCREEN,
  XIAOMI_POPUP,
  xiaomiAllowed,
} from "../../modules/lock-screen";

export type AlarmStep = {
  id: "fullScreen" | "lock" | "popup";
  /** null when the phone won't say: the user is shown the switch and confirms it themselves. */
  allowed: boolean | null;
  open: () => void;
};

/** What this phone needs before the Adhan can open full screen over the lock screen and other apps. */
export function alarmSteps(): AlarmStep[] {
  if (Platform.OS !== "android") return [];
  const steps: AlarmStep[] = [];
  // Before Android 14 full-screen alarms are always allowed.
  if (Number(Platform.Version) >= 34)
    steps.push({ id: "fullScreen", allowed: canUseFullScreen(), open: openFullScreenSettings });
  if (isXiaomi()) {
    steps.push({
      id: "lock",
      allowed: xiaomiAllowed(XIAOMI_LOCK_SCREEN),
      open: openXiaomiPermissions,
    });
    steps.push({ id: "popup", allowed: xiaomiAllowed(XIAOMI_POPUP), open: openXiaomiPermissions });
  }
  return steps;
}

export const alarmReady = (steps = alarmSteps()) => steps.every((s) => s.allowed === true);

/** alarmSteps(), read again whenever the user comes back from the phone's settings. */
export function useAlarmSteps() {
  const [steps, setSteps] = useState(alarmSteps);
  useFocusEffect(useCallback(() => setSteps(alarmSteps()), []));
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setSteps(alarmSteps());
    });
    return () => sub.remove();
  }, []);
  return steps;
}
