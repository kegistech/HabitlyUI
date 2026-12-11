# Widget testing

This is the manual test plan for the Habitly widgets on real devices and simulators:
- the data bridge
- the iOS Home Screen and Lock Screen widgets
- the Android home screen widgets
- the Settings → Add widget screen
- the Day 2 promo

Setup steps are in `WIDGET_IOS_SETUP.md` and `WIDGET_ANDROID_SETUP.md`. Tick each row on **one iPhone** and **one Android phone** at least. The "Older OS" section adds older devices.

**Legend:** ✅ pass · ❌ fail (write what you saw) · — not applicable.

---

## 0. Before you start

**Builds:**
- **Android:** `npm run android` for debug, plus one release build (`cd android && ./gradlew assembleRelease`).
- **iOS:** the HabitlyUI scheme in Xcode, after the steps in `WIDGET_IOS_SETUP.md`. Run once in Debug and archive once.

**Accounts:**

| Name | What it is |
|---|---|
| **Free** | Signed in, no active `Habitly Pro` entitlement |
| **Pro** | Sandbox (iOS) or license tester (Android) with an active subscription. Sandbox renewals are fast: a month lasts about 5 minutes on iOS. |
| **Expired** | A sandbox subscription that you let lapse or cancelled |
| **Restore** | The same store account on a second install, or after reinstalling |

**Test data:** for the Pro user, have at least 7 habits today with a mix of done, partly done and open. Make one name 60+ characters long.

**Widgets to place:**
- **iOS:** Small, Medium and Large on the Home Screen. On iOS 16+, also Circular, Rectangular and Inline on the Lock Screen.
- **Android:** Small, Medium and Large on the home screen.

**Useful tools:**
- **Day 2 promo:** in a debug build, open the Dev Menu (shake, Cmd+D or Ctrl+M) and choose **Widget promo: simulate Day 2**. **Widget promo: reset to Day 1** starts over.
- **Deep links:**
  - Android: `adb shell am start -a android.intent.action.VIEW -d "habitly://today"` (or `habitly://subscription`).
  - iOS simulator: `xcrun simctl openurl booted habitly://today`.
- **Android widget errors:** `adb logcat -s HabitlyWidget`.
- **App logs:** in debug builds, Metro shows `[widgets]` and `[widgetPromo]` warnings.

---

## 1. User types

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 1.1 | Sign in as **Free**, go to the home screen | Every widget shows "Pro required" + "Tap to upgrade" and **no habit names or counts**. Lock Screen: 🔒 Pro / "Pro required" | | |
| 1.2 | Tap a Free widget | The app opens the **paywall**. With the app closed, it passes Splash first. | | |
| 1.3 | Sign in as **Pro** | Within a few seconds the widgets show ring, "x/y done", streak and habits | | |
| 1.4 | Tap a Pro widget | The app opens **Today** | | |
| 1.5 | As **Free**, buy Pro from the paywall | The widgets unlock within a few seconds, without restarting the app. You land on Profile (existing paywall behaviour). | | |
| 1.6 | **Restore** purchases on a fresh install | The widgets unlock after the restore finishes | | |
| 1.7 | **Expired**: let the sandbox subscription lapse, then open the app | The widgets switch to "Pro required" and show **no habit data**. Settings → Add widget shows the Pro gate. | | |
| 1.8 | **Expired, app closed**: the subscription lapses while the app is closed | The widget may keep its Pro look until the app is opened or midnight passes (then "Open Habitly to update"). Opening the app locks it. *Expected limit: the phone can't know about the expiry offline.* | | |
| 1.9 | **Sign out** | Every widget shows "Open Habitly to get started" with no data | | |
| 1.10 | Sign in as a **different** user | The widgets show the new user's data only, never the previous user's | | |
| 1.11 | Sign in as **user ID 1 or 5** without Pro | Widgets show full habit data like Pro. Settings → Add widget shows the instructions (no Pro gate). The Day 2 sheet has no Pro badge. |

## 2. Habit states

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 2.1 | Pro user with **no habits** today | "Add your first habit". Lock Screen: ＋ / "Add a habit". Tap → Today. | | |
| 2.2 | Complete every habit | "All habits done today", with a green check and a full ring or bar | | |
| 2.3 | Undo one completion | It goes back to "x/y done" | | |
| 2.4 | Partly complete a counted habit (stepper) | The habit shows the half-filled "in progress" icon. Counts follow the server. | | |
| 2.5 | Add, edit and delete (archive) a habit | The widgets update each time within a few seconds | | |
| 2.6 | 7+ habits | Medium: 3 open habits + "+N more". Large: up to 6 + "+N more" | | |
| 2.7 | 60+ character habit name | Cut to one line with "…". Nothing overlaps. | | |
| 2.8 | Compare with Today | The widget counts and streak equal Today and Stats exactly | | |

## 3. Midnight and time zone

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 3.1 | Set the clock to 23:58 (automatic time off), **app closed**, wait past midnight | "Open Habitly to update". **Never** yesterday's ticks as today's. On Android the redraw happens when the phone next wakes (inexact alarm). | | |
| 3.2 | Then open the app | The widgets show the new day | | |
| 3.3 | **App open** on Today across midnight | The widgets refresh to the new day by themselves | | |
| 3.4 | Change the **time zone** with the app closed | "Open Habitly to update" | | |
| 3.5 | Change the time zone, then open the app | Correct data for the new local day | | |
| 3.6 | Daylight-saving change (if testable: set a date just before the change) | No yesterday data after the change. Refreshes on app open. | | |

## 4. App closed and restart

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 4.1 | Swipe the app away (force close) | The widgets keep the last data for today | | |
| 4.2 | **Restart the device** | The widgets still show the last data. After midnight: "Open Habitly to update". | | |
| 4.3 | Restart, then tap a widget | The app starts normally and opens the right screen | | |
| 4.4 | Airplane mode, complete a habit | The widget keeps the last good data (no crash, no empty widget). It catches up when back online. | | |
| 4.5 | Reinstall the app | The widgets show "Open Habitly to get started" until you sign in | | |

## 5. Day 2 promo (bottom sheet)

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 5.1 | Fresh install, sign up, use the app on Day 1 | **No** sheet on Day 1, and none during sign-up, language choice or other onboarding | | |
| 5.2 | Dev Menu → simulate Day 2, stay on Today about 3 s | The sheet slides up: "Add Habitly to your home screen", text, "Add Widget" and "Maybe later" | | |
| 5.3 | Free user | The sheet has a gold **Pro** badge. "Add Widget" → the Add Widget screen with the Pro gate → "Upgrade to Pro" opens the paywall. | | |
| 5.4 | Pro user | No badge. "Add Widget" → the add instructions (iOS) or the pin dialog / steps (Android). | | |
| 5.5 | "Maybe later", backdrop tap, or Android back | The sheet closes | | |
| 5.6 | Restart the app on a later day | The sheet does **not** appear again (shown once) | | |
| 5.7 | Missed Day 2: Day 1 = 3 days ago (reset, then simulate) | The sheet appears on the next visit | | |
| 5.8 | A widget is already placed, then simulate Day 2 | **No** sheet, and it never appears later | | |
| 5.9 | The daily auto-paywall opens on Today in this session | No sheet this session. It appears on a later visit. | | |
| 5.10 | Save a new habit (returns to Today, may show the rating popup) | No sheet over the rating popup. Not shown in that session. | | |
| 5.11 | The sheet is showing and another screen opens at once | The sheet closes and is offered again on a later visit | | |
| 5.12 | Analytics | The backend receives `WidgetPromoShown`, then `WidgetPromoAccepted` or `WidgetPromoDismissed` (screen tracking endpoint) | | |
| 5.13 | Existing user updating the app | The first open after the update counts as Day 1; the sheet appears the next calendar day. *(Fallback awaiting the owner's OK.)* | | |

## 6. Settings → Add widget

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 6.1 | Free user opens it | Dimmed previews, Pro badge, the 3 benefits, "Upgrade to Pro" (paywall) and "Not now" (back) | | |
| 6.2 | Pro, Android launcher with pin support (Pixel, Samsung) | Choose a size → "Add to Home Screen" → the launcher dialog → the widget is placed with data | — | |
| 6.3 | Pro, launcher without pin support (some third-party launchers) | Manual steps only, plus the lock screen note | — | |
| 6.4 | Pro, iOS 16+ | Home Screen steps and Lock Screen steps | | — |
| 6.5 | Pro, iOS 15 | Home Screen steps. Lock Screen says "needs iOS 16 or later". | | — |
| 6.6 | Buy Pro while on this screen (via the paywall), then come back | The Pro view appears. If Pro changes while the screen is open, a "Widgets unlocked" banner shows. | | |

## 7. Light and dark mode

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 7.1 | Light mode | White to light-grey background, dark text, everything readable | | |
| 7.2 | Dark mode | Navy card colours like the app, light text | | |
| 7.3 | Switch modes with the widgets visible | iOS and Android 12+: they switch at once. Android 7–11: they switch after the next update (app change or midnight). | | |
| 7.4 | Lock Screen tints and photo wallpapers (iOS 16+) | Everything readable in the single system tint | | — |
| 7.5 | Largest text size (Accessibility) | Nothing cut off in a way that hides the counts. The layout holds. | | |
| 7.6 | Screen reader (VoiceOver or TalkBack) on a widget | Reads "x of y habits done", the streak, and each habit with its status | | |

## 8. Widget sizes

| # | Steps | Expected | iOS | Android |
|---|---|---|---|---|
| 8.1 | Small | Ring with %, streak, "x/y done" and "Today" | | |
| 8.2 | Medium | Date, ring, "x/y done", streak, "Up next" with up to 3 open habits | | |
| 8.3 | Large | "Today" + date, streak, "x/y done" + %, progress bar, up to 6 habits, week strip with today marked | | |
| 8.4 | Android: resize Small → Medium → Large and back | The layout switches with the size. Nothing overlaps. Short widgets show fewer rows. | — | |
| 8.5 | Android: the widget picker | Three entries with name and description. Android 12+ shows a live preview; Android 7–11 shows the app icon. | — | |
| 8.6 | iOS Lock Screen Circular | Ring with "x/y". ✓ when all done. | | — |
| 8.7 | iOS Lock Screen Rectangular | "Up next", the next habit name and a bar. The name is hidden when "Lock Screen data" is off. | | — |
| 8.8 | iOS Lock Screen Inline | 🔥 streak · "N left" / "All done" | | — |
| 8.9 | Android launchers: Pixel, Samsung One UI, one third-party (Nova or Microsoft) | Rounded corners and background show. Resizing and taps work on each. | — | |
| 8.10 | Android lock screen / hub (only on a device that offers it: some Android 15+ tablets or Pixels) | Habit names hidden, counts only. A tap asks to unlock. **Not expected on normal phones.** | — | |

## 9. Older OS versions

| # | Device | Expected | Result |
|---|---|---|---|
| 9.1 | **iOS 15.x** (simulator or device) | Home Screen widgets work and look right (no iOS 17 background API). No Lock Screen widgets listed. Add widget screen shows the iOS 15 note. | |
| 9.2 | **iOS 16.x** | Home Screen and Lock Screen widgets both work | |
| 9.3 | **iOS 17 / 18** | Widgets use the system container background. "Add Widget" in the gallery works. | |
| 9.4 | **Android 7–7.1 (API 24/25)** | The widgets work. No pin dialog: Add widget shows manual steps. Dark colours follow at the next update. | |
| 9.5 | **Android 8–11** | The pin dialog works on supported launchers. The picker shows the app icon as the preview. | |
| 9.6 | **Android 12+** | Live picker previews, launcher-rounded corners, instant dark mode | |
| 9.7 | **Android 14/15** | The midnight alarm works without the exact-alarm permission (it is inexact by design) | |

## 10. Things that must not change

| # | Check | Result |
|---|---|---|
| 10.1 | Today screen: week strip, list, completing and undoing, toasts, suggestions, pull-to-refresh, FAB, rating modal, paywall checks: all behave as before | |
| 10.2 | The habit limit for free users (2 habits / 10-day trial; user IDs 1 and 5 exempt) is unchanged | |
| 10.3 | Settings: sound and vacation toggles, change password, help, privacy, rate and share all work | |
| 10.4 | Notifications and reminders arrive as before | |
| 10.5 | Purchases and restore on the paywall behave exactly as before | |
| 10.6 | Sign-in, sign-up, sign-out and language change work as before | |
