import "../global.css";

import { LocaleProvider, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { changeLanguage } from "i18next";
import { useEffect } from "react";
import { I18nManager } from "react-native";

import { applyLanguage } from "@/i18n";
import { useStore } from "@/lib/store";

const BACKGROUND = "#17130f";

// Set the saved language before the first frame, so nothing flashes in English.
changeLanguage(useStore.getState().language);

export default function RootLayout() {
  const language = useStore((s) => s.language);
  useEffect(() => applyLanguage(language), [language]);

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
          name="intention"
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
