# Release checklist: what needs Ayyan

Everything below needs an account, a secret or a decision, so it was left out of the code work.

## Firebase (Ummah and Ask stay offline until this is done)

1. Create a Firebase project (Blaze plan, because Cloud Functions need it) and add an Android app with package
   `com.qaalib.app`. Download `google-services.json` to the project root.
2. Install React Native Firebase (`@react-native-firebase/app`, `auth`, `firestore`, `functions`, `app-check`) with
   `npx expo install`, add the config plugins and `"googleServicesFile": "./google-services.json"` to app.json, and
   swap the local repositories in `src/lib/ummah.ts` and the `answer()` stub in `src/lib/ask.ts` for Firebase calls.
3. Turn on Auth providers: Google and Anonymous. Add the SHA-1 of the EAS signing key to the Firebase Android app.
4. Turn on App Check with Play Integrity.
5. Set the Gemini key: `npx firebase-tools functions:secrets:set GEMINI_API_KEY`. Check the model name in
   `firebase/functions/src/gemini.ts` is still current.
6. Deploy rules and functions from `firebase/`: `npx firebase use <project-id>` then `npx firebase deploy --only firestore:rules,functions`.
7. Give your account the admin claim (one-off Admin SDK script) so Moderation shows, then replace the `__DEV__`
   shortcut in `useIsAdmin`.
8. Firebase CLI 16 needs Java 25; this machine has Java 21, so the repo pins firebase-tools 15.

## Google Play

1. Create a Play Console developer account (one-time fee, identity check).
2. Signing: run `bunx eas-cli login` then `npx eas-cli@latest build -p android --profile production` and let EAS
   create and keep the upload keystore. Turn on Play App Signing.
3. Host `docs/privacy-policy.md` at a public URL (fill in the email and date first).
4. Fill the Data safety form from `docs/play-data-safety.md`, and the exact alarm declaration.
5. Store listing: screenshots, feature graphic (1024×500), short and full description in the 8 languages.
6. Closed testing track with friends (Play needs 12 testers for 14 days on new personal accounts), then production.

## Content and assets

- **40 Hadith:** no openly licensed English translation was found, so the challenge shows placeholder text. Get a
  licensed translation (and the other 7 languages) and add the texts where `challenges.hadithSoon` is shown in `src/app/challenge/[id].tsx`.
- **App icon:** the current icon is a generated "Q" on the dark background. Swap in a designed one if you want.
- **Crash reporting:** not added (it needs an account). Firebase Crashlytics fits once Firebase exists; update the
  Data safety form when it goes in.

## Test on a real phone before release

- A low-end Android phone: startup time, scrolling the Ummah feed, Adhan alarm firing on time with battery saver on.
- Arabic and Urdu (right to left) on every screen.
- TalkBack on the main flows.
