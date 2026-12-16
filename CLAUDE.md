# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Permanent rules (always apply)

1. **Never change** business logic, features, navigation flow, API calls (endpoints, payloads, params, response handling), AsyncStorage keys, data models, or saved data and its format.
2. **Be extra careful** with streaks and stats, dates and timezones (`toISOString()`, week and month math), reminders, push notifications and progress calculations (`completedValue` / `targetValue` / `isCompleted`). Also take care with authentication and purchases (token storage, sign-out, RevenueCat, the `'Habitly Pro'` entitlement, trial and limit checks). In these areas, change only what the task explicitly needs, and say so.
3. **Never remove** any feature, button, field, option or screen, including screens that look unused.
4. **Do not add, remove or upgrade libraries** (npm or native) without the owner's approval.
5. **Work in small batches** (one screen or one concern at a time). Explain each change: what changed, why, and which `FEATURES.md` items to re-check.
6. **Report bugs; do not fix them** until the owner approves. Known bugs are listed in `PLAN.md`.
7. **Respect the protected area** (next section).

## Protected area: Today screen and the recent UI changes (final, do not touch)

The owner's UI changes in commit `d07da79` ("changes for added default habits and UI changes") are **final**. Do not modify, refactor, restyle, reformat or revert these files:

| File | What it is |
|---|---|
| `src/screens/Dashboard/index.tsx` | Today screen (week strip, list, toasts, suggestions, pull-to-refresh, FAB, paywall checks; its old star rating modal was removed at the owner's request, see Store rating) |
| `src/screens/Dashboard/HabitCard.tsx` | Habit card (gradient card, round check button, stepper, glow) |
| `src/screens/Dashboard/WeekPager.tsx` | Swipeable week strip (added at the owner's request, 2026-12-08): opens on the current week, ±52 weeks, same day chips (drawn by `index.tsx`). Header: month label of the visible week (phone's date formatter in the app language) and a "Today" pill (text `dashboard.title`, a11y `weekStrip.goToTodayA11y`) shown when another week or day is in view |
| `src/screens/Dashboard/SuggestedHabits.tsx` | Suggested habits cards (shown when fewer than 3 habits) |
| `src/components/ui/AnimatedCheckButton.tsx` | Animated round check button |
| `src/components/ui/ScalePressable.tsx` | Pressable that shrinks on press |
| `src/components/ui/Toast.tsx` | Floating toast |
| `src/styles/theme.ts` | Colour tokens and the `withAlpha` / `accentOf` helpers |
| `src/utils/haptics.ts` | Light haptic tap (Android vibration) |
| `src/screens/AppLayout.tsx` | Header + bottom tab bar (navy restyle). **Shared** with Stats, Profile and HabitDetail |
| `dashboard.*` keys in `src/localization/translations/*.json` | Today texts, including `dashboard.card.*`, `dashboard.toast.*`, `dashboard.suggested.*` and `dashboard.addHabitA11y` |

**Shared dependencies of the protected area.** They may only change in ways that do **not** affect how Today looks or behaves:
`src/styles/responsive.ts`, `src/components/AppModal.tsx`, `src/context/SubscriptionContext.tsx`, `src/services/commonAPIs.js`, `src/services/apiendpoints.ts`, `src/services/trackingService.ts`, `src/navigation/navigation.ts`, `src/navigation/RootNavigator.tsx`, `src/localization/i18n.ts`, and the `appLayout.*` translation keys.
If another screen needs something different from one of these (or from a protected file), **create a separate variant** (a new component or style file) **or ask first**. Never edit the shared file in a way Today would notice. Adding *new* exports to a shared file is fine. Changing existing ones is not.

## Design reference (taken from the protected area; use it when restyling other screens)

- **Colours** (`src/styles/theme.ts`):
  - Background `#0F172A`. Card `#1E293B` with a gradient to `#172033`. Elevated/pressed `#334155`. Hairline border `rgba(148,163,184,0.12)`.
  - Text: primary `#F8FAFC`, secondary `#94A3B8`, muted `rgba(148,163,184,0.6)`.
  - Status: success `#4ADE80`, warning `#FBBF24`, danger `#F87171`.
  - Brand gradient `#00C9A7` → `#00D26A`. Default accent `#38BDF8`. Gold `#FFD700` (Pro).
  - Bottom bar `#0B1222`. Active tab `#4ADE80` on a `rgba(74,222,128,0.14)` pill. Inactive `#94A3B8`.
  - Per-habit accents: health `#00C9A7`, learning `#6366F1`, mindfulness `#A78BFA`, productivity `#F59E0B`, social `#F472B6`.
  - Tint backgrounds use the accent at 16–20% opacity (`withAlpha`).
- **Typography** (sizes via `moderateScale`):
  - Screen title 22 / weight 900 / letter-spacing −0.3 (AppLayout).
  - Card title 17 / 800 / −0.2.
  - Body 14–15 / 600.
  - Secondary 12 / 600.
  - Section labels 11 / 700 / uppercase / letter-spacing 1.4 / muted colour.
  - Pills 11 / 700 / letter-spacing 0.3.
  - Modal title 20 / 800.
- **Spacing:**
  - Screen horizontal padding 16. Card padding 14 horizontal and vertical. Gap between cards 12. Section header bottom margin 12.
  - Bottom padding about 110 when there is a FAB.
- **Radius:** cards and the week strip 18. Day chips 14. Toast 16. Modal 20. Pills and pill buttons 999. Circles are 44 for icons and check buttons, 58 for the FAB, 30 for steppers.
- **Shadows:**
  - FAB: brand-coloured glow (offset 0/6, opacity 0.45, radius 10, elevation 8).
  - Toast: black shadow (0/8, 0.35, 16, elevation 10).
  - Cards use a 1 px hairline border instead of shadows.
- **Component patterns:**
  - Gradient card (`LinearGradient` with `cardGradient`) and a hairline border, which turns green-tinted when completed.
  - Icon in a round tinted circle.
  - Accent pill badge.
  - Primary actions use the brand gradient with white text.
  - Every tappable element shrinks (`ScalePressable`: 0.96 scale / 0.8 opacity, spring back).
  - Entrance: staggered `FadeInDown` (50 ms per item).
  - Toasts float above the FAB on a dark translucent background.
  - Templates and suggestions are shown dimmed (75% opacity) with a dashed border.
  - Icon-only buttons carry screen-reader labels.
  - Animations use `react-native-reanimated` 4 (in the protected files). Older screens use RN `Animated`.
- To reuse these on other screens, **import** from `theme.ts` / `components/ui/*` without modifying them. New shared pieces (headers, buttons, list rows, extra tokens such as spacing or a type scale) go in **new files**.

## Project

Habitly is a React Native 0.86 (React 19, TypeScript) habit-tracking app for iOS and Android. Bundle ID is `com.kegistech.habitly`, but the registered JS component name is `HabitlyUI` (from `app.json`). This repo holds only the client app. Data comes from a separate REST backend whose base URL is `BASE_URL` in `.env`, read with `react-native-config`. Node >= 22.11 is required.

## Commands

```sh
npm start                 # Metro bundler
npm run android           # build and run on Android
npm run ios               # build and run on iOS (run `bundle install` once, then `cd ios && bundle exec pod install` after native dep changes)
npm run lint              # ESLint (@react-native/eslint-config), Prettier 2.8.8
npm test                  # Jest (@react-native/jest-preset)
npx jest __tests__/App.test.tsx   # one test file
npx jest -t "name"                # tests matching a name
npx tsc --noEmit          # type-check
```

Lint has pre-existing `react-hooks/exhaustive-deps` errors in `Dashboard/index.tsx` (protected; leave them). React Native 0.86 has no `StyleSheet.absoluteFillObject`, so use explicit `position: 'absolute'` with zero insets.

Tests: `__tests__/widgetSnapshot.test.ts`, `widgetPromo.test.ts`, `widgetAccess.test.ts`, `deepLinks.test.ts` (widget logic), `reviewPrompt.test.ts` (rating rules), `weekPager.test.ts` (Today week strip dates), `statsMath.test.ts` (Stats calculations), `statsPaywall.test.ts` (Stats paywall analytics), `statsRepository.test.ts` (API response mapping), `weeklyReport.test.ts` (weekly report setting and push text), `challenges.test.ts` (Challenges validation, tracking rules, request URLs and bodies) and `adminStats.test.ts` (Admin Stats request params and errors, daily activity ping), all pass. The template render test `__tests__/App.test.tsx` fails: native modules (Firebase, RevenueCat, Notifee, AdMob, FBSDK) and the ESM `@react-navigation` packages are not mocked or transformed.

Changes to `.env` or native dependencies need a full native rebuild. Reloading Metro is not enough.

## Architecture

### App startup (`index.js` → `src/App.tsx`)
- `index.js` registers the Firebase background message handler, then the app component.
- `App.tsx`:
  - configures RevenueCat (`Purchases.configure`, using the stored user `id` as `appUserID` when one exists)
  - initialises the Meta SDK
  - asks for notification permission, creates the Notifee channels and attaches the FCM listeners
  - renders `RootNavigator` only after setup finishes (`isReady`)
- `syncUserSessionAndToken()` runs on cold start, when the app returns to the foreground, and on every route change except Login and SignUp. It calls `Purchases.logIn(userId)` and pushes the FCM token to the backend. Keep that in mind before adding more side effects to navigation changes.
- `navigationRef` is exported from `App.tsx` so screens can be navigated to from outside React, for example when a notification is tapped.

### Navigation
- There is one flat native stack in `src/navigation/RootNavigator.tsx` and no tab navigator.
- Route params are typed in `src/navigation/navigation.ts` (`RootStackParamList`, `NavigationProps<T>`). To add a screen, add it to both files.
- The bottom tab bar (Dashboard / Stats / Profile) and the header are drawn by `src/screens/AppLayout.tsx`. Each main screen wraps itself in it with `currentRoute`.
- Flow:
  - Splash checks the `Token` key in AsyncStorage, then goes to `Dashboard` (`replace`) or to `Auth`.
  - From Auth the user reaches Login or SignUp (`replace`). Login also links to ForgotPassword.
  - Login → `Dashboard`. SignUp → `SelectLanguage` → `Dashboard`.
  - `WakeUpTime → ReflectionTime → Dashboard` exists, but **no screen navigates to WakeUpTime** at the moment. Keep it anyway.
  - Saving a habit → `Dashboard` (no params). The save screens call `queueReviewAfterSave()` first, which may show the store rating popup (see Store rating below). The old `{ review: 1 }` param and Dashboard's star modal were removed.
  - Settings → `AddWidget` (widget Pro gate or add instructions). The Day 2 promo sheet also opens `AddWidget`.
  - Deep links `habitly://today` → Dashboard and `habitly://subscription` → Subscription (widget taps), `habitly://stats` → Stats (weekly report push). See Widgets below.
  - Stats → `StatsHabitDetail { habit }`, `YearHeatmap`, `ReportCard`, `ExportData` (Stats Pro screens). See Stats below.

### API layer (`src/services/`)
- Endpoint paths are constants in `apiendpoints.ts`. Add new ones there.
- `commonAPIs.js` is plain JS and wraps axios as `getApi` / `postApi` / `putApi` (and others). They are **callback-based**: `(url, params, onSuccess, onError)`, except `getApi(url, onSuccess, onError, params)`. Each call reads the bearer token from AsyncStorage `Token`. They do not return promises you can await for the result.
- Backend responses look like `{ succeeded, data, message }`. Some screens also accept `isSuccess` / `status`.
- AsyncStorage keys in use (never rename them):
  - `Token`: auth token. Written by Login through `setAuthToken` and by SignUp directly. Read by the API layer and Splash.
  - `id`: user ID. Written by Login and SignUp.
  - `userData`: JSON user object. Written by Login, EditProfile, Settings and Notifications. Read by Profile, Settings, Notifications and EditProfile.
  - `userDetail`: JSON user object. Written by SignUp only. Read by `getUserDetail()`.
  - `userToken`: written by Login, never read.
  - `languageCode`.
  - `fcm_token`: the last token sent to the backend.
  - `last_paywall_prompt_date`: the Dashboard's daily paywall prompt.
  - `widget_first_open_day`, `widget_promo_shown`: the Day 2 widget promo (`services/widgets/widgetPromo.ts`).
  - `review_first_seen_day`, `review_prompt_count`, `review_last_prompt_day`: the store rating prompt (`services/review/reviewPrompt.ts`).
  - `stats_cache_v1:<id>`: offline copy of the Stats API responses, one entry per user (`services/stats/statsCache.ts`).
  - `weekly_report_enabled`: weekly report push toggle, `'false'` = off, missing = on (`services/stats/weeklyReport.ts`).
  - `activity_ping_last`: `<userId>|<yyyy-MM-dd>` of the last successful daily activity ping (`services/activity/activityPing.ts`).
- `trackingService.ts` → `trackUserActivity(screenName)` posts screen visits to the backend. Several screens call it on mount.

### Subscriptions and ads
- RevenueCat API keys and the entitlement `ENTITLEMENT_ID = 'Habitly Pro'` are in `src/constants/revenuecat.ts`.
- `src/context/SubscriptionContext.tsx` (`SubscriptionProvider`, wrapping the whole app) loads `Users/profile-summary`, merges in the RevenueCat entitlement as `userData.isProUser`, and provides helpers for trial expiry, renewal eligibility and paywall timing. Gate Pro features through this context.
- Free-tier rule (Dashboard, protected):
  - A user who isn't Pro, with 2 or more habits or an expired 10-day trial, gets the limit alert when adding a habit (the "+" button or a suggested habit).
  - User IDs 1 and 5 are exempt. **This is intentional, per the owner.**
  - The debug `Alert` with the user ID that came in with `d07da79` has since been removed by the owner (PLAN.md B21).
  - The Dashboard also opens `Subscription` automatically, at most once a day, with a 50% chance.
- The paywall screen is `screens/Subscription`. Purchase state is also reported to the backend through `UserSubscription/manage-subscription`.
- `src/components/SmallBannerAds.tsx` (AdMob banner, hard-coded ad unit IDs; app IDs in `app.json`) is **not rendered anywhere** since `d07da79` removed it from Today. Keep the component.

### Widgets (Pro feature)

Home Screen / Lock Screen widgets on iOS and home screen widgets on Android. Widgets never call the API: the app writes a **snapshot** for them. Docs: `WIDGET_PLAN.md` (design and decisions), `WIDGET_IOS_SETUP.md` (Xcode steps), `WIDGET_ANDROID_SETUP.md`, `WIDGET_TESTING.md` (manual test plan).

**Data flow:**
```
API (list-by-date, stats) + RevenueCat 'Habitly Pro'
  -> src/services/widgets/widgetSync.ts      (when to refresh)
  -> widgetSnapshot.ts buildSnapshot()       (pure; snapshot contract, version 1)
  -> widgetBridge.ts -> native HabitlyWidgetBridge
       iOS: App Group group.com.kegistech.habitly, UserDefaults key widget_snapshot, reload timelines
       Android: SharedPreferences habitly_widget, key snapshot, Glance update
  -> widgets read the snapshot and pick a state
```

**JS (`src/services/widgets/`, `src/services/deepLinks.ts`):**
- `widgetSnapshot.ts`: the snapshot type and `buildSnapshot`. Free users get no habit data. Streak and progress are taken from the server, never recomputed. If you change a field, bump `WIDGET_SNAPSHOT_VERSION` and update both native parsers (`WidgetSnapshotStore.kt`, `ios/Shared/WidgetSnapshot.swift`).
- `widgetSync.ts` refreshes:
  - on start and on foreground
  - on successful habit writes, seen through `addApiResponseListener` in `commonAPIs.js` (a pass-through interceptor)
  - on RevenueCat customer-info changes
  - at local midnight
  - after sign-in, through route changes in `App.tsx`

  It clears the snapshot on the signed-out routes. It does nothing when the native module is missing.
- `widgetPromo.ts`: the Day 2 rules. `deepLinks.ts`: handles `habitly://` links after Splash, only for signed-in users.
- UI:
  - `src/screens/Profile/AddWidgetScreen.tsx` (+ `widgets/WidgetPreview.tsx`).
  - `src/components/widgetPromo/WidgetPromoHost.tsx`: the Day 2 bottom sheet, mounted in `App.tsx`, shown only on Dashboard and never in a session where the paywall opened, or a store rating popup is pending or was asked (`isReviewSessionBusy`). Dev Menu items simulate Day 2.

**States (identical on both platforms; order matters):**
1. No snapshot → "open Habitly".
2. Not Pro → locked: no data, tap → paywall.
3. Snapshot `date` / `utcOffsetMinutes` not today's local day → "open Habitly to update".
4. No habits → "Add your first habit".
5. All done → "All habits done today".
6. Otherwise → progress.

Taps: Pro → `habitly://today`, locked → `habitly://subscription`.

**Android (`android/app/src/main/java/com/com.kegistech.habitly/widget/`, Jetpack Glance 1.1.1):**
- Code:
  - `HabitlyGlanceWidget.kt`: the layouts. One widget class, `SizeMode.Exact`, layout chosen by size. Keyguard host → names hidden.
  - `WidgetDisplay.kt`: the states.
  - `HabitlyWidgetReceivers.kt`: small, medium and large picker entries.
  - `RingRenderer.kt`
  - `WidgetSnapshotStore.kt`
  - `WidgetUpdater.kt`: tick state + Glance update, and the midnight alarm.
  - `WidgetTimeChangeReceiver.kt`
  - `HabitlyWidgetBridgeModule.kt` / `Package.kt`, registered in `MainApplication.kt`. Methods: `setSnapshot`, `clearSnapshot`, `getSnapshot`, `isPinSupported`, `requestPin`, `getInstalledWidgetCount`.
- Resources:
  - `res/xml/habitly_widget_*_info.xml` (`updatePeriodMillis=0`, `home_screen|keyguard`)
  - `res/layout/widget_preview_*.xml`
  - `res/drawable/widget_*`
  - `res/values*/widget_colors.xml`
  - `res/values*/widget_strings.xml` (19 languages, generated from the iOS string table; don't hand-edit one language only)
- Battery rule: no periodic updates and no WorkManager jobs of our own. Redraws only on app writes, time and time zone broadcasts, and one inexact non-waking alarm after midnight.
- Lock screen widgets work only on the few devices that offer them. Never promise them on Android.

**iOS:**
- App side, target HabitlyUI:
  - `ios/HabitlyUI/WidgetBridge/HabitlyWidgetBridge.swift` + `.m`
  - `ios/Shared/WidgetSnapshot.swift`, in both targets
  - the `habitly` URL scheme in `Info.plist`
  - `application(_:open:options:)` in `AppDelegate.swift`
- Widget extension (`ios/HabitlyWidgetSources/`, moved into the `HabitlyWidget` target by the Xcode steps):
  - `HabitlyWidget.swift` (provider: entries now and at the next midnight)
  - `HabitlyWidgetViews.swift`
  - `HabitlyLockScreenWidget.swift` (iOS 16+, `privacySensitive` names)
  - `WidgetPalette.swift` (light/dark)
  - `Localizable.xcstrings`
  - `PrivacyInfo.xcprivacy`
- Deployment target 15.1. Gate newer APIs with `#available`: `containerBackground` needs iOS 17, Lock Screen families need iOS 16.

**Rules for widget work:**
- Widget access = the RevenueCat `'Habitly Pro'` entitlement (read-only), **or** user IDs 1 and 5 (exempt, same as the Today habit limit; `services/widgets/widgetAccess.ts`, using the stored `id`). Never change purchase logic for widgets.
- Never show habit data in the locked state, and never show a snapshot from another local day.
- Widget text lives in native string files, not i18next. In-app widget text lives under the `widgets.*` translation keys.

### Store rating (review prompt)
- The stores' own popup: Google Play In-App Review (`android/.../review/HabitlyReviewModule.kt`, dependency `com.google.android.play:review`) and StoreKit on iOS (`ios/HabitlyUI/Review/HabitlyReview.swift` + `.m`, which must be in the HabitlyUI target). JS wrapper `src/services/review/inAppReview.ts`; it does nothing when the native module is missing.
- Rules in `src/services/review/reviewPrompt.ts` (stored on the phone only, no server call):
  - Triggers, both on Today after a 1.5 s wait:
    - `save`: a habit was saved (create or edit), 30% chance.
    - `allDone`: today's list (at least 2 habits) goes from not-all-done to all-done in this session, 60% chance. Detected in `src/services/review/reviewMoments.ts`, which watches the `Habit/list-by-date` responses read-only through `addApiResponseListener` (Today itself is not touched).
  - The user first reached Today at least 3 days ago. At most 2 times ever, 30 days apart, whatever the trigger. Never in a session where the paywall opened.
  - Each request is reported as `ReviewPromptRequested_save` / `ReviewPromptRequested_allDone` through `trackUserActivity` (approved by the owner).
  - Driven by `notifyReviewRouteChange` and `startReviewMoments()` in `App.tsx`. The Dev Menu item "Review: ask on next save / all done" forces the next moment to ask.
- The stores decide whether the popup appears (Apple: at most 3 times in 365 days, never in TestFlight; Google: quota, only for apps installed from Play) and never report it. Each request is counted as an ask.
- No star screen of our own before the popup: both stores forbid filtering users before asking for a review. The old Dashboard star modal, the `review` route param and the `Users/update-rating` call were removed at the owner's request (2026-12-08). `updateRatingAPI` stays in `apiendpoints.ts` and `isRateGiven` in the profile data, unused.
- Settings → "Rate us" opens the store: iOS straight on "Write a Review", Android the Play Store page. The manifest `<queries>` (https, market, whatsapp) is needed for `Linking.canOpenURL` on Android 11+.

### Stats (redesign)
Field-by-field contract for the API step: `STATS_UI_HANDOFF.md`.
- **Data:** every number comes from `src/services/stats/statsRepository.ts`. It calls the `Stats/*` endpoints (every call sends `today`, the local date) plus `Habit/list-by-date` for the day sheet; only the motivation state and badge list are computed on the phone (`statsMath.ts`). `sampleData.ts` is only for the locked preview. Server errors carry a message key (`statsErrors.ts`). Shapes are in `types.ts`.
  - Every period shows the API metrics for exactly its range (the API stopped copying the whole-history `Habit/stats` numbers for a calendar month, 2026-12-15). The completion rate is shown as a whole percent for every period, including the report card.
  - Streaks always come from the API, never recomputed.
  - Responses are cached in memory (60 s for current data, 30 min for past periods) and saved per user for offline use (`statsCache.ts`).
- **Access:** `src/hooks/useStatsAccess.ts` = the `'Habitly Pro'` entitlement (SubscriptionContext `isProUser`, overridden by RevenueCat customer-info updates from `services/stats/proEntitlement.ts`, so purchase, restore and expiry apply without a restart) OR `STATS_ALLOWLIST_USER_IDS` in `src/config/statsAccess.ts` (`[1, 5]`, `TODO(API)`). It is read-only.
  - Free: the Week and Month tabs, streak, metrics, chart, motivation, calendar with day sheet, badges, the basic report card.
  - Pro: the Year and All tabs, Insights (`components/stats/insights/`), the habit detail, year heatmap and CSV export screens (`src/screens/Stats/`), the Pro part of the report card, the weekly report push.
- **Locked view:** `LockedInsights` shows static sample cards only, never real data, with PRO badges, a crown watermark, a 35% scrim (no blur library is installed), a "Sample preview" label and an unlock panel personalised with the user's free completions count. Every Stats paywall opens through `openStatsPaywall` (`services/stats/statsPaywall.ts`, analytics source `stats_locked`).
- **Stats tab:** uses `AppLayout hideProButton` (new optional prop, default false, so other screens are unchanged).
- **Sharing:** `services/stats/shareFile.ts` writes into the cache folder with react-native-blob-util.
  - Android shares through the app's own native module `share/HabitlyShareModule.kt`. It uses its own FileProvider, authority `${applicationId}.habitly.share`, defined in `res/xml/habitly_share_paths.xml`.
  - iOS uses RN `Share` with the file URL.
- **Weekly report:** a server push (the API's weekly job). The app only sends `PUT Stats/weekly-report-settings` (`enabled` = Pro and toggle on, `timeZoneId`) at start, on Pro changes and on the toggle, and cancels the old local `weekly_report` notification.
  - Kept in sync by `components/stats/WeeklyReportHost.tsx` (mounted in `App.tsx`) and by the toggle card on the Notifications screen.
  - Foreground pushes are translated from `titleKey` / `bodyKey` / `args` in `notificationService`, which also handles taps from background and closed states (`onNotificationOpenedApp`, `getInitialNotification`).
- **Analytics:** `Stats_*` events through `trackUserActivity` (list in the handoff file).

### Challenges
Community challenges on the API's `/api/challenges` endpoints (constant `challengesAPI` in `apiendpoints.ts`).
- **Entry points:** a "Challenges" row on the Profile screen, and a small muted sticky pill on Today (`components/challenges/ChallengesShortcut.tsx`, bottom-left opposite the FAB). The owner approved this one addition to the protected Today screen (2026-12-14): one import and one `<ChallengesShortcut />` line in `Dashboard/index.tsx`, nothing else. Keep it low-key, because Challenges is a secondary feature. `AppLayout`'s tab bar is protected, so there is no tab.
- **Routes:** `Challenges` (list), `ChallengeDetail { id, name? }`, `ChallengeForm { id? }` (create when no id), `ChallengeStats { id, name }`, `ChallengeParticipants { id, name }` (admin). Screens are in `src/screens/Challenges/`, parts in `src/components/challenges/`.
- **Data:** `src/services/challenges/challengeRepository.ts` only makes API calls, and every call sends `today` (the local date). Shapes are in `types.ts`. Rules the UI needs (form validation with the API's limits and error keys, whether tracking is allowed, history cell states) are in `challengeLogic.ts`. Server errors are message keys shown through `challenges.errors.<KEY>` (`challengeErrors.ts`). No response = `OFFLINE`. Nothing is queued offline.
- **Hooks:** `src/hooks/challenges/` (`useResource` / `usePagedList` and one hook per screen). Tracking is optimistic, one request per task, and only that task rolls back on error.
- **Access:** admin = user IDs in `CHALLENGE_ADMIN_USER_IDS` (`[5]`) in `src/config/statsAccess.ts`. Viewing and joining need no Pro. `CHALLENGE_CREATE_REQUIRES_PRO` (`false`): when true, non-admins without Pro see the paywall before the create form.
- **Tabs:** Live, Upcoming (the API's live tab leaves out challenges that have not started), Joined, Mine. Admins also get Pending (with a count badge; approve / reject there) and All.
- **Tracking:** today's value per task is upserted (`POST {id}/track`, 0 = undo). Step: 5 for minutes, 1 for times. Daily challenges track on scheduled days. **TODO(API):** Weekly / Monthly tracking needs the API to send `todayValue` per task (detail `myProgress.currentPeriodTasks` and the track response). Until then those controls are disabled with a note (`checklist.blocked.todayUnknown`).
- **Edit:** shown to admins (unless cancelled) and to the creator while Pending or Rejected. Once someone has joined, only name, description and a later end date can change (the API returns `CHALLENGE_LOCKED` otherwise).
- Never show emails (participants show name only). Analytics through `trackUserActivity`: `Challenges_List`, `Challenges_Detail`, `Challenges_Stats`, `Paywall_Open_challenges_create`.
- Texts are under the `challenges.*` keys, plus `profile.challenges` / `profile.challengesSubtitle`.

### Admin Stats
Growth analytics for the admin, from `GET api/admin/stats/overview` (constant `adminStatsOverviewAPI`).
- **Access:** `ADMIN_STATS_USER_IDS` (`[5]`) in `src/config/statsAccess.ts`, the same list as the API's `AdminStatsAccess.UserIds`. The app only hides the entry; the API answers 403 `FORBIDDEN` to anyone else, and the screen then shows "Not allowed". Separate from the Challenges admin list. No Pro check.
- **Entry point:** an admin-only "Admin Stats" row on Profile, in its own card just above Sign out (non-admins see no change). Route `AdminStats` (`src/screens/AdminStats/AdminStatsScreen.tsx`).
- **Data:** `src/services/adminStats/adminStatsRepository.ts` (API calls only) sends `days=7`, `today` (local yyyy-MM-dd) and `tzOffsetMinutes` (minutes ahead of UTC, clamped to ±840). The API returns the overview object itself, **not** the `{ succeeded, data }` envelope (the repository accepts both); errors use the envelope with `messageKey`. Shapes in `types.ts`. Hook `src/hooks/adminStats/useAdminStats.ts` (reuses `hooks/challenges/useResource`); `useIsAdminStatsUser` reads the stored `id`. The API caches each answer for 5 minutes.
- **UI** (`src/components/adminStats/`, react-native-svg like the Stats charts): `StatCard`, `ChangeBadge`, `DayBarChart` (one or grouped series, value on top, tap a day for the exact date and values), `DayLineChart`, `PlatformChart` (Registered | Active, iOS/Android grouped bars, unknown only as a grey note, split bar from `platform.totals`), `HabitStatsTable` (today highlighted), `ChartSection` (title + expandable day-wise value list as the text alternative), `Segmented`, `AdminStatsSkeleton`. iOS is always sky blue (`accents.default`), Android green (`palette.success`). "New users today" and its change come from the last two `registrations` days. Today = the response's `to`.
- **English only**, no i18n (admin tool). Analytics: `trackUserActivity('AdminStats')`.

### Activity ping and platform
- `src/hooks/useActivityPing.ts`, called once in `App.tsx`: on start, when the app becomes active and on route changes it calls `pingActivityIfNeeded()` (`src/services/activity/activityPing.ts`), which sends `POST api/activity/ping { platform: Platform.OS, appVersion, today }` at most once per local day per user (only when signed in). A failed ping is not remembered, so it is retried later; it never throws or blocks the UI.
- `appVersion` comes from `src/config/appVersion.ts` (no device-info library is installed). **Keep it in sync** with Android `versionName` and iOS `MARKETING_VERSION` when releasing.
- Signup (`Auth/signup`) also sends `platform: Platform.OS`. `Users/register-token` already sent it. Nothing else in registration changed.

### Notifications
`src/services/notificationService.ts` handles all push logic: permissions through `react-native-permissions` (including Android 13+ POST_NOTIFICATIONS), Notifee channels with a custom sound, FCM foreground and token-refresh listeners, and token registration (`Users/register-token`). The custom sound file must stay in place in the native projects (`android/app/src/main/res/raw/notification_sound.wav`, `ios/HabitlyUI/notification_sound.wav`).

### Localization
- i18next is set up in `src/localization/i18n.ts`. The chosen language is saved in AsyncStorage `languageCode` and falls back to `en`.
- Translation JSON files are in `src/localization/translations/` and are registered in `translations/index.ts`.
- **Every user-facing string goes through `useTranslation()` / `t()`.** When you add a key, add it to `en.json` and to every other language file (about 20). The files use CRLF line endings and mixed indentation, so insert keys as text and don't re-serialise the JSON. To add a language, create the JSON file, register it in `index.ts`, and add it to both language selector screens (`SelectLanguage`, `Profile/LanguageSelectorScreen`).
- `languageService.ts` changes the language and syncs it to the backend (`Users/update-language`).

### UI conventions
- Use `scaleWidth` / `scaleHeight` (and the other helpers) from `src/styles/responsive.ts` for sizes. They scale against a 375×812 base design.
- Icons come from `lucide-react-native`.
- For alerts and confirmations, use the shared `src/components/AppModal.tsx`, driven by a `modalConfig` state object `{ visible, type, title, message, onConfirm }`, instead of `Alert`. Several older screens still use `Alert.alert`.
- Logging: `console.error` / `console.warn` outside the protected area are wrapped in `if (__DEV__) { … }`, so they run in development only. Don't add `console.log` calls. Follow the same pattern for new logging.
- Colours outside the protected area are still hard-coded in each screen. They should move towards the design reference above (see PLAN.md).
