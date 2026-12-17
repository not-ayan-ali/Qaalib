import { getLocales } from "expo-localization";
import * as Updates from "expo-updates";
import i18n, { changeLanguage } from "i18next";
import { initReactI18next } from "react-i18next";
import { I18nManager } from "react-native";

import ar from "./ar.json";
import bn from "./bn.json";
import en from "./en.json";
import es from "./es.json";
import fr from "./fr.json";
import id from "./id.json";
import tr from "./tr.json";
import ur from "./ur.json";

/** Order and names as in the Choose language design. */
export const LANGUAGES = [
  { code: "en", native: "English", english: "English" },
  { code: "ar", native: "العربية", english: "Arabic" },
  { code: "ur", native: "اردو", english: "Urdu" },
  { code: "fr", native: "Français", english: "French" },
  { code: "es", native: "Español", english: "Spanish" },
  { code: "id", native: "Bahasa Indonesia", english: "Indonesian" },
  { code: "tr", native: "Türkçe", english: "Turkish" },
  { code: "bn", native: "বাংলা", english: "Bengali" },
] as const;

const RTL = ["ar", "ur"];

export function deviceLanguage(): string {
  const code = getLocales()[0]?.languageCode;
  return LANGUAGES.some((l) => l.code === code) ? code! : "en";
}

// eslint-disable-next-line import/no-named-as-default-member -- i18next documents the default instance this way
i18n.use(initReactI18next).init({
  // shortcut: machine translations, to be reviewed by native speakers in Sprint 6.
  resources: Object.fromEntries(
    Object.entries({ en, ar, ur, fr, es, id, tr, bn }).map(([code, translation]) => [
      code,
      { translation },
    ]),
  ),
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

/** Switches the text language, and reloads the app when the layout direction must flip (React Native needs a restart for that). */
export function applyLanguage(code: string) {
  if (i18n.language !== code) changeLanguage(code);
  const rtl = RTL.includes(code);
  if (rtl !== I18nManager.isRTL) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
    Updates.reloadAsync().catch(() => {}); // Expo Go cannot reload this way; the direction applies on next launch.
  }
}

export default i18n;
