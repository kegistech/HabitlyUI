# Widget plan (draft for approval)

**Goal:** add widgets as a Pro feature:
- a widget promo on Day 2 of use
- iOS Home Screen widgets
- iOS Lock Screen widgets (iOS 16+)
- Android home screen widgets

**Status:** phase 2 (the data bridge), the `habitly://` deep links the iOS Home Screen widget (small, medium, large) and the iOS 16+ Lock Screen widgets (circular, rectangular, inline) are built; see section 3.3 and `WIDGET_IOS_SETUP.md`. The Android home screen widgets (small, medium, large, built with Jetpack Glance) are built too; see `WIDGET_ANDROID_SETUP.md`. Settings → **Add widget** (`AddWidgetScreen`) is built: free users see the Pro gate and the existing paywall; Pro users get the Android pin dialog or manual steps, and iOS Home Screen and Lock Screen steps. Everything else is still waiting for approval. Nothing below gets built until you approve it, including every library, native change and open decision in section 7.

**Ground rules:**
- **Today screen and recent UI changes:** these files are not touched — `Dashboard/*`, `components/ui/*`, `theme.ts`, `haptics.ts`, `AppLayout.tsx` and the `dashboard.*` / `appLayout.*` keys.
- **Existing behaviour:** existing logic, API calls, storage keys and purchase code stay as they are.
- **Shared files:** they get *new exports only*, never changes to existing ones.
- **Libraries:** no new library is added without your OK.

---

## 1. What the app does today (findings)

### 1.1 Habits, completions, streaks and dates

**Habits and completions live only on the backend.** The app keeps no local copy.

| What | Where it comes from | Details |
|---|---|---|
| Habits for a day | `GET Habit/list-by-date?date=<ISO>` (Today screen) | Each habit: `id`, `name`, `colorCode`, `targetValue`, `completedValue`, `pendingValue`, `valueTypeName`, `goalTypeName`, `isCompleted`. |
| Completing / undoing | `POST Habit/track` with `{ habitId, trackDate, value, isIncrement }` | Today updates the card immediately, then saves. If saving fails, it reloads the list. `isCompleted = completedValue >= targetValue`. |
| Streaks and stats | `GET Habit/stats?month=&year=` (overall) and `…&habitId=` (one habit) | `currentStreak`, `longestStreak`, completion rate, perfect days and others. **Calculated by the server.** The app only shows them. |
| Upcoming habits | `GET Habit/upcoming` (All Habits) | Used by All Habits. |
| Create / edit / archive | `POST/PUT Habit`, `Habit/archive` | From the create, edit and detail screens. |

**Dates:**
- **What is sent:** every date goes to the server as `date.toISOString()`. That is a UTC instant, for example `2026-12-04T09:15:00.000Z`.
- **How the server reads it:** the server decides which local day that instant falls on. Sign-up sends the phone's time zone.
- **The Today week strip** is built on the phone (Sunday to Saturday, local time).

**For widgets, this means:**
- A widget can't work out today's habits or streak by itself. It must use the server's data.
- Any native widget code that calls the API must send dates in exactly the same ISO format.

**Storage (AsyncStorage):**
- **`Token`:** the login token, read by the API layer.
- **`id`, `userData`, `userDetail`:** user details.
- **No habit data is stored on the phone.**
- **The widget's own storage:** it can't read AsyncStorage, so it needs its own shared storage (section 3).

### 1.2 Pro status and paywall: already in place

There is **no need to build a Pro system.**

- **RevenueCat** is configured in `App.tsx`. The entitlement is **`'Habitly Pro'`** (`src/constants/revenuecat.ts`).
- **`SubscriptionContext`:**
  - loads `Users/profile-summary`
  - asks RevenueCat for the active entitlement, and sets `userData.isProUser`
  - offers `isUserTrialDaysExpired()` (10 days from `createdOn`) and `isProEligible()`
- **Paywall:** the `Subscription` screen, with yearly and monthly plans, restore, and reports to `UserSubscription/manage-subscription`. It is opened from "TRY PRO", the Profile Pro row, the habit-limit alert, and an automatic daily prompt on Today (50% chance, at most once a day, free users only).
- **Free-plan rule (on the Today screen):** a non-Pro user is blocked from adding habits if they have 2 or more habits or their 10-day trial has expired. User IDs 1 and 5 are exempt.

### 1.3 Deep linking: none yet

- **Schemes:** the only URL scheme is Facebook's (`fb2585198061983137`). There is no `habitly://` scheme on iOS or Android.
- **React Navigation:** no `linking` setup. `navigationRef` is exported from `App.tsx`, but nothing uses it to open screens from outside, not even notifications.
- **iOS:** `AppDelegate.swift` does not forward opened URLs to React Native.
- **Android:** `MainActivity` is `singleTask` (good for links), but it has no link filter.
- **Risk to note:** using React Navigation's automatic `linking` would let a link open, say, Today **without going through Splash's login check**. I recommend handling widget links by hand instead: wait until Splash has finished and a token exists, then navigate (section 4.4).

### 1.4 Analytics

| Tool | Status |
|---|---|
| Backend screen tracking | `trackUserActivity(screenName)` → `POST UserScreenTracking`. Called on Auth, Login, SignUp and Dashboard. |
| Meta (Facebook) SDK | Initialised. Advertiser tracking is on. Automatic app events only. |
| Firebase Analytics | **Installed** (npm and pod) but **never called** from the app's code. Only Firebase's automatic events. |

### 1.5 Minimum OS versions and build setup

| | Current | What widgets need |
|---|---|---|
| iOS deployment target | **15.1** (Podfile and project) | Home Screen widgets: iOS 14+ ✅. Lock Screen widgets: iOS 16+ (gated in code with `#available`). Tap-to-complete buttons: iOS 17+. The app's minimum stays at 15.1. |
| iOS project | Swift `AppDelegate`, `use_frameworks! :linkage => :static`, Team `6G9482229X`, bundle `com.kegistech.habitly`, entitlements file **only for Release** (`aps-environment`) | Needs a widget extension target, an App Group, and entitlements for both Debug and Release. |
| Android | minSdk **24**, target/compile **36**, Kotlin 2.1.20, New Architecture **on**, Hermes, R8 **minify on** for release | Home screen widgets work from API 24. Android 12+ adds rounded corners and live previews (with fallbacks). Android phones have no lock screen widgets. |
| React Native | 0.86, New Architecture | A small native module of our own works through the New Architecture's interop layer. |

---

## 2. What we would build

### 2.1 Widgets

| Platform | Widget | Content |
|---|---|---|
| iOS Home | **Small** | Today's progress ring ("3 / 5"), current streak 🔥, accent colours from the Today design. |
| iOS Home | **Medium** | Up to 4 of today's habits, each with a colour dot, its name, "x / y" and a check mark, plus the streak. |
| iOS Home | Large (optional) | Up to 8 habits plus the streak card. |
| iOS Lock (16+) | **Circular** | A progress ring with "3/5" inside. |
| iOS Lock (16+) | **Rectangular** | "3 of 5 done", the streak and the next open habit. |
| iOS Lock (16+) | **Inline** (above the clock) | "3/5 habits · 🔥 7". |
| Android Home | **Small (2×2)** | Progress and streak, like the iOS small widget. |
| Android Home | **Medium (4×2)**, resizable | The habit list, like the iOS medium widget. |

**Other states every widget shows:**
- **Not Pro:** a locked look ("Widgets are a Pro feature – Tap to unlock") → opens the paywall.
- **Signed out:** "Sign in to Habitly" → opens the app.
- **Out of date** (data from an earlier day): "Open Habitly to update" → opens Today.

**Tapping a widget** opens the app on **Today**, or the **paywall** when locked. In version 1, widgets are **read-only**. Tap-to-complete is a separate, optional phase (section 6, phase 7), because it would complete habits outside the Today screen.

**Look:** the same tokens as Today:
- navy `#0F172A` background
- card gradient `#1E293B → #172033`
- success green `#4ADE80`
- brand gradient `#00C9A7 → #00D26A`
- each habit's own colour

The widgets are drawn natively (SwiftUI and Android layouts), because widgets cannot run React Native.

### 2.2 Day 2 widget promo

> **Built (bottom sheet instead of a full screen):** `src/components/widgetPromo/WidgetPromoHost.tsx`, mounted in `App.tsx`; rules in `src/services/widgets/widgetPromo.ts` (keys `widget_first_open_day`, `widget_promo_shown`). Existing users: Day 1 = first open of this version (proposal, awaiting your OK). Analytics: backend `trackUserActivity` with `WidgetPromoShown` / `WidgetPromoAccepted` / `WidgetPromoDismissed`. Dev test: Dev Menu → "Widget promo: simulate Day 2".

- **What it is:** a one-time, full-screen promo (new `WidgetPromo` screen). It shows an animated preview of the widgets, with "How to add a widget" steps for iOS and Android.
  - **Pro users:** see the steps and a "Got it" button.
  - **Free users:** see "Unlock widgets with Pro" → opens the existing `Subscription` screen, plus "Maybe later".
- **When it shows (proposed):** the **second separate local calendar day the app is opened on this phone**. It shows only once, and only to logged-in users.
  - It needs two **new** AsyncStorage keys: `widget_first_open_day` and `widget_promo_shown`. No existing key is touched.
  - This also works for existing users after the update. They see it on their second day using the new version.
  - Alternative: Day 2 after **account creation** (`createdOn`). See decision **D3**.
- **Where it opens:** the Today screen can't change, so the promo is opened **from `App.tsx`**. Once the app is ready and the current screen is Today, it opens as a modal screen on top. When closed, the user is back on the unchanged Today screen.
- **Clash to avoid:** Today may already open the paywall automatically (50% daily, free users). The promo will **not** show in the same session as that paywall, or while the rating modal is visible. It waits for the next app open.

---

## 3. How data reaches the widgets

```
App (JS)                              Native shared storage                 Widget
────────                              ─────────────────────                 ──────
widgetSync service ──writes JSON──▶   iOS: App Group UserDefaults      ──▶  iOS WidgetKit timeline
(new file)                            Android: SharedPreferences       ──▶  Android AppWidgetProvider
      │                                                                       │
      └── asks the widgets to redraw (WidgetCenter / AppWidgetManager) ◀──────┘
```

### 3.1 The snapshot (built in phase 2)

The app builds a small JSON "snapshot" **in JavaScript** (`src/services/widgets/widgetSnapshot.ts`). It uses **the same API calls and date format** as the existing screens, so no date, progress or streak logic is copied. As you asked, it shares **only** the following:
- Pro status
- the date
- the completed and total counts
- the current streak
- today's habits (id, name, icon, colour, status)
- weekly progress
- the theme

It also has three technical fields (`version`, `updatedAt`, `utcOffsetMinutes`) that let the widgets reject old or wrong-day data.

```json
{
  "version": 1,
  "updatedAt": "2026-12-04T09:15:00.000Z",
  "date": "2026-12-04",
  "utcOffsetMinutes": 330,
  "isPro": true,
  "completedCount": 1,
  "totalCount": 3,
  "currentStreak": 7,
  "habits": [{ "id": 12, "name": "Drink water", "icon": "check", "color": "#00C9A7", "status": "done" }],
  "weeklyProgress": [{ "date": "2026-11-29", "completed": 2, "total": 3, "status": 1 }],
  "theme": { "mode": "dark", "background": "#0F172A", "card": "#1E293B", "cardEnd": "#172033",
             "textPrimary": "#F8FAFC", "textSecondary": "#94A3B8", "success": "#4ADE80",
             "accent": "#38BDF8", "brandStart": "#00C9A7", "brandEnd": "#00D26A" }
}
```

| Field | Taken from (no new maths) |
|---|---|
| `habits`, `completedCount`, `totalCount` | `Habit/list-by-date?date=${new Date().toISOString()}`, the same call as the Today screen. Counted with the server's `isCompleted`, the same check Today uses for "Perfect day". |
| `status` | `done` = server `isCompleted`. `partial` = some progress logged (`completedValue > 0`). Otherwise `pending`. |
| `icon` | The same rule as the Today card: `activity`, or `check` when completed. The server has no per-habit icon. |
| `color` | `accentOf(colorCode)` from `theme.ts`, the same helper the Today card uses. |
| `currentStreak` | `Habit/stats?month=&year=` for the current month, the same call as the Stats screen. `null` if it fails. |
| `weeklyProgress` | The Sunday-to-Saturday week (the same week as the Today strip), from the `calendarDays` of `Habit/stats` (one call per month the week touches). Empty if any month fails, so the widget never shows a half week. |
| `theme` | The colours from `theme.ts` (read only). |
| `isPro` | RevenueCat `getCustomerInfo()`, read only, with the same `'Habitly Pro'` check as `SubscriptionContext`. |

**Changes from the earlier draft, because of the "share only" list:**
- **No `proExpiresAt`:** the widget locks when the app learns Pro has ended (on the next open, or through the RevenueCat listener). It doesn't lock by itself at the exact expiry time. Decision D2 now needs a yes if you want the expiry date added.
- **No translated labels:** widget text will come from native string files (iOS String Catalog, Android `strings.xml`) in phases 3 and 4.
- **Free users get no habit data:** for them the snapshot has `isPro: false` and empty lists, because their widget is locked anyway.

**Where it's saved (new stores; no AsyncStorage key changes):**
- iOS: `UserDefaults(suiteName: "group.com.kegistech.habitly")`, key `widget_snapshot`.
- Android: `SharedPreferences("habitly_widget")`, key `snapshot`.

### 3.2 When the snapshot is refreshed (built in phase 2, Today screen untouched)

| Trigger | How |
|---|---|
| App opens / returns to the foreground | `startWidgetSync()` from `App.tsx`, plus its own app-state listener. Repeated foreground events within 15 s are ignored, unless the day or time zone changed. |
| Habit added, edited, deleted (archived), completed or undone | The new `addApiResponseListener` export in `commonAPIs.js` (existing functions unchanged) catches successful POST/PUT calls to `Habit`, `Habit/track` and `Habit/archive/{id}`. The refresh runs 0.8 s later, so quick taps cause one refresh. |
| Pro bought, restored or ended | The RevenueCat `addCustomerInfoUpdateListener` (read only), plus every refresh. |
| Sign-in | A screen change from Auth, Login, SignUp or ForgotPassword to another screen triggers a refresh. |
| Sign-out | A screen change to Auth, Login, SignUp or ForgotPassword **clears** the snapshot and cancels any refresh still running. The Profile sign-out code is not changed. |
| Midnight (app open) | A timer just after local midnight triggers a refresh. If midnight passes while data is loading, the result is thrown away and loaded again. |
| Midnight (app closed) | **Android:** an alarm at the next local midnight asks the widgets to redraw. **iOS** (phase 3): a timeline entry at the next midnight. In both cases the widget sees the snapshot is for another day and shows "out of date". |
| Time zone or clock change | **Android:** the system's time-zone and time-set broadcasts redraw the widgets. **App:** checks for a day or offset change on every return to the foreground. **Widgets:** any snapshot whose `date` isn't today's local date, or whose `utcOffsetMinutes` differs from the current offset, is treated as out of date. |

**Safety rules:**
- **Bad data is rejected:** native code checks every snapshot before saving it (`version`, `date` format, counts, a week of 0 or 7 days). The readers return nothing for missing, broken or unknown-version data.
- **Failed refreshes keep the old snapshot:** only a Pro change is carried over, so a lock or unlock is never missed.
- **Signed out means no data:** if there is no `Token`, the snapshot is cleared.
- **Until the native module is installed** (the Xcode steps below), the sync does nothing and makes no extra API calls.

### 3.3 Phase 2 status

| Part | Status |
|---|---|
| `src/services/widgets/` (snapshot, bridge wrapper, sync) | Done. Type-check passes. 6 unit tests pass (`__tests__/widgetSnapshot.test.ts`). |
| `commonAPIs.js` | One new export, `addApiResponseListener`. Nothing else changed. |
| `App.tsx` | 3 small additions: `startWidgetSync()` after RevenueCat setup, and `notifyWidgetRouteChange()` in the existing screen-change and `onReady` handlers. |
| Android (`widget/` package, `MainApplication.kt`, manifest receiver) | Done. **Compiles** (`:app:compileDebugKotlin`). No new libraries. |
| Android widgets (`HabitlyGlanceWidget.kt`, three receivers, res, manifest) | Done. Jetpack Glance 1.1.1 (D5: Glance chosen, approved with the Android widget request). Compiles. See `WIDGET_ANDROID_SETUP.md`. |
| iOS (`ios/HabitlyUI/WidgetBridge/*`, `ios/Shared/WidgetSnapshot.swift`) | Written, but **not compiled yet** (it needs a Mac). It needs the manual Xcode steps below. |

**Manual Xcode steps for phase 2:**
1. Open `ios/HabitlyUI.xcworkspace`.
2. Drag the `ios/HabitlyUI/WidgetBridge` folder and the `ios/Shared` folder into the project navigator. Choose "Create groups" and tick target **HabitlyUI**.
3. If Xcode offers to create a bridging header, choose **Don't Create**. It isn't needed.
4. **Signing & Capabilities → + Capability → App Groups**, then add `group.com.kegistech.habitly`, for both Debug and Release. This also needs the App Group in the Apple Developer portal (section 4.4, step 1).
5. Build and run. In a debug build, the Metro log shows `[widgets] …` warnings only if something fails. Until step 4 is done, saving fails with `E_NO_APP_GROUP`, and the app keeps working normally.

**Version 1 limitation:** the widgets do not go online by themselves. If someone doesn't open the app on a given day, the widget asks them to. Phase 6 (optional) lets the widgets fetch fresh data themselves.

---

## 4. Native work

### 4.1 New native code (written by me, after approval)

**Own small bridge module, "WidgetBridge"** (Swift and Kotlin):
- `setSnapshot(json)`
- `clearSnapshot()`
- `reloadWidgets()`
- `getInstalledWidgets()` (for analytics)

It replaces third-party packages and works with the New Architecture.

**iOS widget extension (`HabitlyWidget`, SwiftUI and WidgetKit):**
- a timeline provider that reads the snapshot
- views for small, medium, (large), and the three lock screen sizes
- a locked view
- `containerBackground` on iOS 17+ (required, or iOS shows an empty placeholder)

**Android:**
- `HabitlyWidgetSmallProvider` and `HabitlyWidgetMediumProvider` (`AppWidgetProvider`)
- the medium list uses `RemoteViewsService`, or a fixed list of 4 rows
- XML layouts, drawables, `res/xml/*_widget_info.xml` and `<receiver>` entries

**Deep links:**
- a `habitly://` scheme, with links `habitly://today` and `habitly://subscription`
- handled by hand in a new file (`src/services/deepLinks.ts`) using `Linking.getInitialURL()` and `Linking.addEventListener`
- it navigates through the existing `navigationRef` **only after Splash has finished and a token exists**, so the login check is never skipped

### 4.2 Files that change (small, additive)

| File | Change |
|---|---|
| `src/App.tsx` | Call `widgetSync` at the existing start, foreground and screen-change points. Start deep-link handling. Open the Day 2 promo. *(Not protected, but it is app-wide, so it is listed here for your OK.)* |
| `src/navigation/RootNavigator.tsx`, `navigation.ts` | **Add** a `WidgetPromo` screen and its type (modal presentation). The existing screens stay as they are. |
| `src/services/commonAPIs.js` | **Add** one export for listening to API responses (D6). Existing functions unchanged. |
| `ios/HabitlyUI/AppDelegate.swift` | Add the `application(_:open:options:)` method that forwards links to React Native. |
| `ios/HabitlyUI/Info.plist` | Add the `habitly` URL scheme. |
| `ios/HabitlyUI/*.entitlements` | Add the App Group, and a Debug entitlements file. |
| `ios/Podfile` | Possibly nothing. The widget target needs no pods. If Xcode puts it inside the app target block, I'll move it out. |
| `android/app/src/main/AndroidManifest.xml` | Add the widget `<receiver>`s and a `habitly://` link filter on `MainActivity`. |
| `android/app/src/main/java/.../MainApplication.kt` | Register `WidgetBridgePackage`. |
| `android/app/proguard-rules.pro` | Keep rules if R8 strips anything (checked with a release build). |
| Translation JSONs (20) | New `widgets.*` keys only (promo, labels, locked text). |

### 4.3 Libraries

**Recommended: no new npm packages and no new native dependencies.**
- **iOS:** system frameworks only (WidgetKit, SwiftUI, and AppIntents for phase 6).
- **Android:** classic `AppWidgetProvider` and `RemoteViews`, which are part of Android itself.

**Options you can approve instead (D5):**

| Option | Pros | Cons |
|---|---|---|
| `androidx.glance:glance-appwidget` (Jetpack Glance, Gradle) | Modern Kotlin UI for widgets, easier layouts | New dependency and the Compose compiler plugin. Larger app. |
| `androidx.work:work-runtime-ktx` (WorkManager, Gradle) | Lets Android widgets refresh in the background (phase 5) | New dependency. Only needed if phase 5 is approved. |
| `react-native-android-widget` (npm) | Android widgets written in JSX | Third-party native package. Its New Architecture support needs checking. Android only. |
| `react-native-shared-group-preferences` (npm) | Ready-made storage bridge | Old and not maintained for the New Architecture. **Not recommended.** |

### 4.4 Manual steps for you in Xcode and the Apple Developer portal

Adding an extension target is safest in Xcode. Editing `project.pbxproj` by hand is risky. I'll prepare all the source files and a step-by-step guide.

1. **Apple Developer portal (Team 6G9482229X):**
   - Create the App Group `group.com.kegistech.habitly`.
   - Create the App ID `com.kegistech.habitly.HabitlyWidget`.
   - Turn on **App Groups** for both App IDs.
   - Create or refresh the provisioning profiles (development and distribution) for both.
2. **Xcode → File → New → Target → Widget Extension**:
   - Name: `HabitlyWidget`.
   - Untick "Include Live Activity", "Include Control" and "Include Configuration App Intent".
   - Click **Activate** when asked about the scheme.
3. **Deployment target** of the extension: **15.1**, the same as the app. Lock screen code is gated with `#available(iOSApplicationExtension 16.0, *)`.
4. **Signing & Capabilities:**
   - Add **App Groups** (`group.com.kegistech.habitly`) to **both** targets, for Debug and Release.
   - Check that the app target's Debug configuration now also has an entitlements file (today only Release has one).
5. Replace the generated Swift files with the ones I provide. Add `PrivacyInfo.xcprivacy` to the widget target (UserDefaults reason code `1C8F.1` for the App Group).
6. **Info → URL Types:** add `habitly` to the app target (or I edit `Info.plist`).
7. Add a **Localizable String Catalog** to the widget target for the widget gallery name and description in 20 languages. I provide the strings.
8. `cd ios && bundle exec pod install`.
9. **Build phases:** if Xcode reports "Cycle inside HabitlyUI", move **"Embed Foundation Extensions"** above the `[CP]` script phases.
10. Build on a real iPhone. Add the widgets from the Home Screen and the Lock Screen (iOS 16+).
11. **App Store:** the App Review notes should say widgets are Pro, and that free users see a locked widget leading to the paywall.

### 4.5 Manual steps for you in Android Studio

Most of this I can write directly. You only need to build and check.

1. Sync Gradle (only needed if Glance or WorkManager is approved).
2. Check the widget preview images in the widget picker (Android 12+ uses live previews; older versions use a picture).
3. Test on an **API 24–30** emulator (no rounded corners) and an **API 33+** device.
4. Run a **release build** (`./gradlew assembleRelease`), because R8 is on, and check that the widgets still update.
5. Play Store: no new permissions are needed.

---

## 5. Translations

- **New `widgets.*` keys** in all 20 files: the promo text, the widget labels written into the snapshot, and the locked and out-of-date messages.
- **The widget gallery name and description** shown in the iOS and Android pickers are read by the operating system, not by the app. They go into native string files: an iOS String Catalog, and Android `values-xx/strings.xml`.
- **Optional:** a 4th paywall bullet, "Home & Lock Screen widgets", in `subscription.features`. This changes the paywall text, so it needs your OK (**D8**).

---

## 6. Proposed batches (one at a time, each tested and approved)

| Phase | What | Touches |
|---|---|---|
| **1** | Deep links (`habitly://today`, `habitly://subscription`), handled after the Splash check | App.tsx, a new `deepLinks.ts`, AppDelegate, Info.plist, the Android manifest |
| **2** | WidgetBridge native module and the `widgetSync` snapshot service (no visible widget yet; check the snapshot in logs) | New files, App.tsx, MainApplication.kt, a new export in commonAPIs (D6) |
| **3** | iOS widgets (Home small and medium, Lock circular, rectangular and inline), Pro lock, midnight handling, plus your Xcode steps | `ios/HabitlyWidget/*`, entitlements |
| **4** | Android widgets (2×2 and 4×2), Pro lock, midnight handling | `android/.../widget/*`, res, manifest |
| **5** | Day 2 promo screen, its storage keys, and analytics | New `WidgetPromo` screen, navigation (new screen only), App.tsx, translations |
| 6 (optional) | Widgets fetch fresh data themselves (iOS timeline network fetch; Android WorkManager), which needs the token shared with the widget | Keychain access group (iOS), D5 libraries (Android) |
| 7 (optional) | Tap-to-complete in widgets (iOS 17+ AppIntent, Android `PendingIntent`), sending the same `Habit/track` call as Today | Sensitive: completes habits outside the Today screen |

### Analytics (proposed, decision D7)

**Events:**
- `widget_promo_shown`, `widget_promo_cta` (upgrade / got it), `widget_promo_dismissed`
- `widget_opened_app`, `widget_locked_tap`
- `widget_installed` (which sizes, checked once a day with `getInstalledWidgets()`)

**Where they go:**
- **Option A:** the existing backend `trackUserActivity("WidgetPromo")` and similar. No new tool, but it only records names, not details.
- **Option B:** Firebase Analytics `logEvent`. It is already installed, so no new library, but this would be the first custom Firebase event.

---

## 7. Decisions needed from you

| # | Question | My recommendation |
|---|---|---|
| D1 | Who gets widgets: only active **Pro** (`'Habitly Pro'`), or also free users during the 10-day trial? Are user IDs 1 and 5 (exempt from the habit limit) treated as Pro for widgets? | Pro only. 1 and 5 behave like everyone else, unless you want them to have Pro. |
| D2 | When Pro ends, should the widgets lock straight away (using the stored expiry date) or only when the app is next opened? | Lock straight away. |
| D3 | What counts as "Day 2": the second separate day the app is opened on this phone, or the day after account creation? | Second day of use on the phone (works for existing users too). |
| D4 | Where the promo appears: a modal screen over Today, opened from App.tsx (Today itself unchanged), or only a card on Profile? | A modal screen opened from App.tsx, never in the same session as the auto-paywall or the rating modal. |
| D5 | Libraries: none (RemoteViews, system frameworks), or approve Glance / WorkManager / `react-native-android-widget`? | None for phases 1–5. |
| D6 | May I add one **new** export to `commonAPIs.js` (an API response listener), so widgets refresh right after a habit is checked, without touching Today? | Yes. Without it, widgets only refresh when the app is opened, closed or changes screen. |
| D7 | Analytics: backend `trackUserActivity` or Firebase `logEvent`? | Backend (A) for the promo; Firebase (B) only if you already use its dashboard. |
| D8 | Add a "Home & Lock Screen widgets" bullet to the paywall feature list (20 languages)? | Yes. |
| D9 | Include the optional phases 6 (widgets fetch data themselves, token shared with the widget) and 7 (tap-to-complete)? | Not in version 1. Decide after phases 1–5 are live. |
| D10 | Which widget sizes: is the iOS Large size wanted? | Small + Medium + the 3 Lock Screen sizes. Large later. |

---

## 8. Risks and things to watch

- **Stale data:** in version 1, widgets update only when the app runs. The "Open Habitly to update" message after midnight stops them showing wrong streaks or completions.
- **Dates and time zones:** the snapshot is built in JavaScript using exactly the Today and Stats calls (`toISOString()`), so no date maths is copied. If phases 6 or 7 are approved, the native code must send the same ISO format (`yyyy-MM-dd'T'HH:mm:ss.SSS'Z'`, UTC).
- **Purchases:** we only **read** the entitlement. No change to buying, restoring, the trial or limit rules, or backend reporting.
- **Privacy:**
  - **Snapshot contents:** the snapshot holds habit names and counts, but **no login token** in versions 1–5. It is cleared on sign-out.
  - **Lock Screen:** habits can be seen on the locked phone. iOS hides widget contents on a locked phone if the user turns that on in Settings.
- **iOS build:** extension targets with static CocoaPods sometimes cause build-phase cycles (fix in 4.4, step 9). Signing needs the new App ID and App Group profiles.
- **Android R8:** widget classes referenced from the manifest are kept automatically. The bridge module is checked in a release build.
- **The Today screen's own auto-paywall** may appear on the same day as the promo. Handled by the session rule (D4).
- **Testing:** there are no automated tests yet (see AUDIT.md P5), so each phase comes with a manual checklist.
