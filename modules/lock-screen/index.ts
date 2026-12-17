import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

type LockScreen = {
  showOverLockScreen(on: boolean): void;
  canUseFullScreen(): boolean;
  openFullScreenSettings(): void;
};

// Optional so an older dev build without this module keeps running (it just can't go full screen).
const native =
  Platform.OS === "android" ? requireOptionalNativeModule<LockScreen>("LockScreen") : null;

export const showOverLockScreen = (on: boolean) => native?.showOverLockScreen(on);
export const canUseFullScreen = () => native?.canUseFullScreen() ?? true;
export const openFullScreenSettings = () => native?.openFullScreenSettings();
