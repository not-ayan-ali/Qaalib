import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

type LockScreen = {
  showOverLockScreen(on: boolean): void;
  canUseFullScreen(): boolean;
  openFullScreenSettings(): void;
  isXiaomi?(): boolean;
  xiaomiAllowed?(op: number): boolean | null;
  openXiaomiPermissions?(): void;
};

// Optional so an older dev build without this module keeps running (it just can't go full screen).
const native =
  Platform.OS === "android" ? requireOptionalNativeModule<LockScreen>("LockScreen") : null;

export const showOverLockScreen = (on: boolean) => native?.showOverLockScreen(on);
export const canUseFullScreen = () => native?.canUseFullScreen() ?? true;
export const openFullScreenSettings = () => native?.openFullScreenSettings();

/** Xiaomi app-op codes for its own lock-screen and pop-up switches. */
export const XIAOMI_LOCK_SCREEN = 10020;
export const XIAOMI_POPUP = 10021;
export const isXiaomi = () => native?.isXiaomi?.() ?? false;
/** null when it can't be read: the user confirms it by hand instead. */
export const xiaomiAllowed = (op: number) => native?.xiaomiAllowed?.(op) ?? null;
export const openXiaomiPermissions = () => native?.openXiaomiPermissions?.();
