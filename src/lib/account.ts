import * as Notifications from "expo-notifications";

import { askHistory } from "./ask";
import { useStore } from "./store";
import { clearLocalUmmah } from "./ummah";

/**
 * Signs out. Guests have no account, so this erases everything on this phone (including their Ummah posts and Ask history) and restarts onboarding.
 * shortcut: guest only; once Firebase Auth exists, sign out of it here and keep data synced to the account.
 */
export async function signOut() {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  useStore.setState(useStore.getInitialState(), true);
  clearLocalUmmah();
  askHistory.clear();
}
