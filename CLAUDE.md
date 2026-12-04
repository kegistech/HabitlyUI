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
| `src/screens/Dashboard/index.tsx` | Today screen (week strip, list, toasts, suggestions, pull-to-refresh, FAB, rating modal, paywall checks) |
| `src/screens/Dashboard/HabitCard.tsx` | Habit card (gradient card, round check button, stepper, glow) |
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
npx tsc --noEmit          # type-check (pre-existing errors in WakeUpTime/ReflectionTime FlatList refs)
```

Lint has pre-existing `react-hooks/exhaustive-deps` errors in `Dashboard/index.tsx` (protected; leave them). React Native 0.86 has no `StyleSheet.absoluteFillObject`, so use explicit `position: 'absolute'` with zero insets.

The only test is the template render test in `__tests__/App.test.tsx`. Native modules (Firebase, RevenueCat, Notifee, AdMob, FBSDK) are not mocked, so expect to add mocks before it passes.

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
  - Saving a habit → `Dashboard` with `{ review: 1 }`, which can open the rating modal.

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
