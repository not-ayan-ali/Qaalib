# Qaalib mobile app: build plan

_Draft 2 · 16 December 2026 · for Ayyan_

This plan turns the 30 Stitch screens in `ScreenDesigns/` and the Scholarly Tactile design system (`DESIGN.md`) into an Android app that feels smooth even on low-end phones. It uses the old PRD only as background. Work is agile: short sprints with no fixed length, each one ending with something you can install and use, ordered so a usable app exists as early as possible.

---

## 1. What the designs tell us

**Navigation.** A floating, rounded bottom bar with four tabs: **Today, Reflect, Ummah, Ask**. A side **Menu** (header with Hijri date and next prayer) reaches Prayer times, Qibla, Qada, Stats, Journal, Settings ("You"), Moderation (admins only), Send feedback, and an Adhan test.

**Screens, grouped by area (30 designs):**

| Area                    | Screens                                                                                                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start-up and onboarding | Splash, Welcome (Google or guest), Choose language (8 languages), Let Qaalib keep time (location, notifications, calculation method), Choose practices (with Asr Standard/Hanafi)                    |
| Today                   | Today (date, Hijri, next prayer, 5 salah with streaks, daily practices), New habit (bottom sheet), Today's intention (niyyah sheet)                                                                  |
| Prayer                  | Prayer times (with suhoor/iftar), Qibla compass, Adhan alert (full screen: "I've prayed", stop, snooze 10 min), Qada ledger                                                                          |
| Reflect                 | Reflect (intention, ayah of the day, reflection, Ummah today counters), Journal (habit grid with notes), Your progress (streak, totals, by category)                                                 |
| Ummah                   | Ummah feed (challenges strip, pinned hadith, posts), Post with comments, Before you post (adab rules), Suggest a challenge, 40 Days 40 Hadith (with streak restore), Challenge complete, Empty Ummah |
| Ask                     | Ask (suggested questions, cited sources), Answer view (steps, Arabic, references), Conversations history                                                                                             |
| Account and admin       | You / Settings, Menu, Moderation (reports and challenge suggestions)                                                                                                                                 |
| System states           | Offline, Error                                                                                                                                                                                       |

**Design tokens** are already defined (colours, Literata / Source Sans 3 / Caveat, Amiri for Arabic, 4px buttons, 8px cards, 32px ruled-notebook lines, dual "stacked paper" shadow, no gradients). These become the app's Tailwind theme in Sprint 0, so every screen pulls from one source.

---

## 2. Tech stack (decided: React Native with Expo)

Goal from Ayyan: **smooth, and able to run on low-end phones.** That points to a truly native app rather than a web page inside a wrapper, because a WebView (Capacitor) is what stutters most on cheap Android phones.

| Layer               | Choice                                                                                                                            | Why                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| App framework       | **React Native with Expo** (TypeScript, Hermes engine, new architecture)                                                          | Real native screens, smooth on low-end Android, fast setup and builds (EAS). Expo also runs on the web, so a desktop version stays possible later. |
| Styling             | **NativeWind** (Tailwind for React Native) with the Scholarly Tactile tokens                                                      | Lets us reuse most Tailwind classes from the Stitch exports, so porting stays quick.                                                               |
| Navigation          | Expo Router: floating bottom tabs + side drawer                                                                                   | Matches the designs.                                                                                                                               |
| Animation and lists | Reanimated for motion, FlashList for long feeds                                                                                   | Keeps scrolling and animations at full frame rate on weak phones.                                                                                  |
| State and data      | TanStack Query for server data, Zustand for small local state, MMKV for fast local storage                                        | Instant start-up and offline use.                                                                                                                  |
| Backend             | **Firebase** via React Native Firebase: Auth (Google + anonymous guest), Firestore with offline cache, Cloud Functions, App Check | Familiar from the old app; Functions fix the key and counter problems below.                                                                       |
| Prayer times        | **adhan-js** computed on the device                                                                                               | Works offline and lets us schedule a week of alarms ahead.                                                                                         |
| Hijri date          | Umm al-Qura calendar + manual day adjustment                                                                                      | Matches the "Hijri date adjustment" setting.                                                                                                       |
| Notifications       | expo-notifications for scheduled reminders, plus a small native Android module for the full-screen Adhan alert                    | Reminders fire even when the app is closed.                                                                                                        |
| Translations        | i18next, 8 languages (en, ar, ur, fr, es, id, tr, bn), native right-to-left for ar/ur                                             | Language picker in onboarding and Settings.                                                                                                        |
| AI (Ask)            | Gemini called **only from a Cloud Function**                                                                                      | Fixes the exposed key.                                                                                                                             |

**Low-end performance rules:** test on a cheap Android phone (2 to 3 GB RAM) every sprint, keep images small, load the Ummah and Ask parts only when opened, avoid heavy blur and shadow effects (the design's shadows are drawn with simple elevation), and track start-up time and frame drops.

_Alternative considered:_ React + Capacitor would reuse the Stitch HTML almost directly, but runs inside a WebView and is noticeably less smooth on low-end phones.

---

## 3. Fixing the old app's known gaps

| Old gap                                                     | Fix in the rebuild                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gemini API key shipped inside the app                       | All Ask requests go through a Cloud Function that holds the key, protected by App Check and a per-user daily limit.                                                                                                                                                      |
| Reminders stop when the app is in the background on Android | Use native **scheduled local notifications** (exact alarms), refilled for the next 7 days each time the app opens and after a phone reboot. No JavaScript timers. The Adhan plays as the notification's sound (bundled audio, one notification channel per Adhan voice). |
| Loose Firestore rules (any user could write global stats)   | Users can only read and write their own data. Shared counters ("1,284 prayed Fajr", "312 joined") are only changed by Cloud Functions. Rules get automated tests with the Firebase emulator.                                                                             |
| Admin decided by a hard-coded email                         | Admins are marked with a Firebase custom claim; Moderation screen and rules check that claim.                                                                                                                                                                            |
| No language switcher                                        | Choose language in onboarding and in Settings, saved to the profile.                                                                                                                                                                                                     |
| Adhan only from remote URLs                                 | Adhan audio bundled inside the app, so it works offline.                                                                                                                                                                                                                 |
| Guest mode turned off                                       | Guest mode via anonymous sign-in, with a one-tap upgrade to Google that keeps the data.                                                                                                                                                                                  |

---

## 4. Data model (first draft)

```
users/{uid}                     profile, language, calc method, asr school, hijri offset, location, roles
users/{uid}/habits/{habitId}    name, category, reminder time, repeat days, order
users/{uid}/days/{yyyy-mm-dd}   checks per habit/prayer, notes, intention (niyyah)
users/{uid}/qada/summary        remaining per prayer
users/{uid}/conversations/{id}  Ask chats (+ messages subcollection)
challenges/{id}                 title, type, duration, joinedCount (function-only)
challenges/{id}/members/{uid}   progress, streak, restore used
posts/{id}                      author, text, likes/comments counts (function-only)
posts/{id}/comments/{id}
reports/{id}, suggestions/{id}  moderation queues (admin read only)
stats/daily/{date}              "Ummah today" counters (function-only)
```

Firestore offline persistence stays on, so checks made offline sync later (the Offline screen promises this).

---

## 5. Sprints (fastest path, no fixed length)

Each sprint ends with a working build on your phone and a short review. Sprints 1 and 2 together are the smallest app worth using daily; everything after builds on it. Order can shift after any review.

### Sprint 0: Foundation

- Expo project (TypeScript, Expo Router, NativeWind with the design tokens), fonts (Literata, Source Sans 3, Caveat, Amiri), icon set, lint and formatting.
- Android dev build, app id `com.qaalib.app`, splash screen, app icon.
- Firebase project (dev and prod), emulators, GitHub Actions that check every pull request, EAS builds.
- Shared components from the design: button, card, chip, input, list with notebook lines, bottom sheet, floating tab bar, side menu.
- **Demo:** installable app with the tab bar, menu and empty screens in the real style, running on a low-end phone.

### Sprint 1: Onboarding and Today (first usable app)

- Splash, Welcome (Google + guest), Choose language (with right-to-left), Keep time (location, notification permission, calculation method), Choose practices.
- Prayer time engine, Hijri date, next-prayer countdown.
- Today screen: tick prayers and practices, streaks, New habit sheet, Today's intention sheet.
- **Demo:** sign up, set up, and track a real day.

### Sprint 2: Prayer tools and reliable reminders

- Prayer times screen (suhoor/iftar), Qibla compass with calibration hint, Qada ledger (missed prayers added each night).
- Scheduled notifications for each prayer and habit, rescheduled after reboot and timezone change; bundled Adhan sounds; full-screen Adhan alert with "I've prayed", stop, and 10-minute snooze.
- **Demo:** close the app, lock the phone, and the Adhan still plays on time. Tested on at least two Android brands.
- **Release point:** this is a good moment for a first Google Play internal test.

### Sprint 3: Reflect, Journal, Progress, Settings

- Reflect (intention, ayah of the day, reflection), Journal grid with notes, Your progress charts.
- You/Settings: Adhan voice, calculation method, location sync, reminders, language, Hijri adjustment, edit profile, sign out.
- Offline and Error screens wired to real states.
- **Demo:** a full personal app, usable without the community parts.

### Sprint 4: Ummah community

- Feed, post, comments, likes, Before you post (adab rules shown once), Empty state.
- Challenges: join, daily mark done, streak restore once, 40 Days 40 Hadith content, Challenge complete, Suggest a challenge, Share progress to Ummah.
- Cloud Functions for counters, Firestore rules with tests, report a post.
- **Demo:** two test accounts posting, commenting and doing a challenge together.

### Sprint 5: Ask and Moderation

- Ask: Cloud Function proxy to Gemini with App Check and rate limit, answers that show sources, conversation history.
- Moderation for admins: reports (dismiss / delete), challenge suggestions (approve / reject).
- **Demo:** ask questions safely; an admin clears a report.

### Sprint 6: Polish and release

- Translations reviewed for all 8 languages, right-to-left check on every screen, accessibility (contrast, touch size, TalkBack labels), final low-end performance pass.
- Crash reporting, privacy policy and terms pages, Play Store listing, Data Safety form.
- Closed testing with a few friends, then production.
- **Demo:** the app on Google Play.

Desktop web layouts (from your Part 2 desktop prompts) can follow later, since Expo can also build for the web.

---

## 6. Risks to watch

- **Full-screen Adhan alert on Android 14+:** Google Play limits full-screen notifications to alarm and calling apps. A prayer alarm should qualify, but if Play refuses, the fallback is a high-priority notification with the Adhan sound and the alert screen opening on tap.
- **Exact alarms:** Android needs the "Alarms & reminders" permission; we ask for it in the Keep time step and explain why.
- **Battery savers** on some brands (Xiaomi, Oppo, Samsung) can still delay alarms; Settings will link to the right battery page.
- **Ask accuracy:** religious answers must be careful. The design promises Sunnah.com and IslamQA citations; we should only show links the model actually grounded on, add a clear "consult a scholar" note, and decide what topics it declines.
- **Hadith and ayah content:** needs a trusted, licensed source and translations for 8 languages.
- **Content moderation:** community posts need reporting from day one of Ummah, plus admin tools before a public launch.

---

## 7. Working agreement

- Agile: short sprints with no fixed length, a backlog of user stories per screen, a review and short planning at the end of each sprint.
- GitHub: `main` always builds; each feature on its own branch with a pull request; GitHub Issues or Projects as the board.
- Definition of done for a screen: matches the Stitch design, works offline where it should, translated, RTL checked, rules tested.

## 8. Questions for you

1. Which Adhan voices do you want bundled?
2. Do you have a Google Play developer account (needed by the release step)?

_Decided: first release is Android only. Ayyan is creating the Firebase account._
