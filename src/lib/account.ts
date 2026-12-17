import * as Notifications from "expo-notifications";

import { useStore } from "./store";

/**
 * Signs out. Guests have no account, so this erases everything on this phone and restarts onboarding.
 * shortcut: guest only; once Firebase Auth exists, sign out of it here and keep data synced to the account.
 */
export async function signOut() {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  useStore.setState(useStore.getInitialState(), true);
}
