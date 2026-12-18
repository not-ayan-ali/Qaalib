import "../global.css";

import * as Notifications from "expo-notifications";
import { LocaleProvider, router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { changeLanguage } from "i18next";
import { useEffect } from "react";
import { AppState, I18nManager } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { applyLanguage } from "@/i18n";
import { scheduleReminders, syncNotificationPermission } from "@/lib/reminders";
import { useStore } from "@/lib/store";

// Any crash while rendering a screen shows the Error design instead of a blank app.
export { ErrorScreen as ErrorBoundary } from "@/components/system-state";

const BACKGROUND = "#17130f";

// Set the saved language before the first frame, so nothing flashes in English.
changeLanguage(useStore.getState().language);

export default function RootLayout() {
  const language = useStore((s) => s.language);
  useEffect(() => applyLanguage(language), [language]);

  // Refill the week of reminders whenever anything they depend on changes.
  const reminderInputs = useStore(
    useShallow((s) => [
      s.notifications,
      s.coords,
      s.method,
      s.madhab,
      s.mutedPrayers,
      s.habits,
      s.adhanVoice,
      s.qadaReminder,
      s.qada,
    ]),
  );
  useEffect(() => {
    scheduleReminders().catch(() => {});
  }, [language, ...reminderInputs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Each time the app comes to the front (and each minute while open): count prayers whose time
  // ended unticked, check notifications are still allowed, and refill reminders.
  useEffect(() => {
    useStore.getState().catchUpQada(new Date());
    const tick = setInterval(() => useStore.getState().catchUpQada(new Date()), 60_000);
    syncNotificationPermission().catch(() => {});
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      useStore.getState().catchUpQada(new Date());
      syncNotificationPermission().catch(() => {});
      scheduleReminders().catch(() => {});
    });
    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, []);

  // Tapping a prayer alarm opens the Adhan screen (also when the tap launched the app).
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const data = response?.notification.request.content.data;
    if (typeof data?.prayer !== "string") return;
    Notifications.clearLastNotificationResponse();
    router.push({
      pathname: "/adhan",
      params: { prayer: data.prayer, time: String(data.time), test: data.test ? "1" : "" },
    });
  }, [response]);

  return (
    <LocaleProvider direction={I18nManager.isRTL ? "rtl" : "ltr"}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BACKGROUND } }}>
        <Stack.Screen
          name="new-habit"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: "fitToContents",
            sheetCornerRadius: 8,
            sheetGrabberVisible: true,
            contentStyle: { backgroundColor: "#2e2925" },
          }}
        />
        <Stack.Screen
          name="new-post"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: "fitToContents",
            sheetCornerRadius: 8,
            sheetGrabberVisible: true,
            contentStyle: { backgroundColor: "#2e2925" },
          }}
        />
        <Stack.Screen
          name="suggest-challenge"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: "fitToContents",
            sheetCornerRadius: 8,
            sheetGrabberVisible: true,
            contentStyle: { backgroundColor: "#2e2925" },
          }}
        />
        <Stack.Screen
          name="intention"
          options={{
            presentation: "transparentModal",
            animation: "fade",
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
        <Stack.Screen
          name="conversations"
          options={{
            presentation: "transparentModal",
            animation: "fade",
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
        <Stack.Screen
          name="menu"
          options={{
            presentation: "transparentModal",
            animation: "fade",
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
      </Stack>
    </LocaleProvider>
  );
}
