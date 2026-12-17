# Google Play Data safety notes (draft)

Answers for the Data safety form, based on the code at the time of writing. Re-check them after wiring Firebase
and before adding any SDK (crash reporting and analytics change the answers).

**Does the app collect or share user data?** Yes. **Is data encrypted in transit?** Yes (Firebase uses HTTPS).
**Can users request deletion?** Yes, by email (see the privacy policy). **Privacy policy URL:** host `docs/privacy-policy.md`.

| Play category | Data type                                    | Collected | Shared | Optional             | Purpose                                                 |
| ------------- | -------------------------------------------- | --------- | ------ | -------------------- | ------------------------------------------------------- |
| Personal info | Name                                         | Yes       | No     | Yes (Google sign-in) | App functionality, account management                   |
| Personal info | Email address                                | Yes       | No     | Yes (Google sign-in) | Account management                                      |
| Personal info | User IDs                                     | Yes       | No     | No                   | App functionality, account management, fraud prevention |
| Messages      | Other in-app messages (posts, comments)      | Yes       | No     | Yes                  | App functionality                                       |
| App activity  | Other user-generated content (Ask questions) | Yes       | No     | Yes                  | App functionality                                       |
| App activity  | App interactions (likes, challenge progress) | Yes       | No     | Yes                  | App functionality                                       |

Not collected:

- **Location.** It is used only on the device for prayer times and Qibla. Play counts on-device-only data as not collected.
- **Journal, habits, prayer log, Qada.** These are kept only on the device.

"Shared" means sent to a third party for its own use. Google acting as our service provider (Firebase, Gemini API)
counts as a service provider, not sharing, under Play's definitions.

## Permissions (Android)

| Permission                                          | Why                                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION        | Prayer times and Qibla                                                                                  |
| SCHEDULE_EXACT_ALARM                                | Adhan at the exact prayer time (Play asks for a declaration; prayer alarms are a user-facing alarm use) |
| POST_NOTIFICATIONS, VIBRATE, RECEIVE_BOOT_COMPLETED | Prayer and Qada reminders, re-scheduled after reboot                                                    |
| INTERNET                                            | Ummah and Ask                                                                                           |

Removed with `blockedPermissions` in app.json: READ_EXTERNAL_STORAGE, WRITE_EXTERNAL_STORAGE, SYSTEM_ALERT_WINDOW.
