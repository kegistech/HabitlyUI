# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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
- Flow: Splash checks the `Token` key in AsyncStorage, then goes to `Dashboard` (`replace`) or to `Auth`. From Auth the user reaches Login, SignUp or ForgotPassword. After sign-up comes onboarding: SelectLanguage → WakeUpTime → ReflectionTime.

### API layer (`src/services/`)
- Endpoint paths are constants in `apiendpoints.ts`. Add new ones there.
- `commonAPIs.js` is plain JS and wraps axios as `getApi` / `postApi` / `putApi` (and others). They are **callback-based**: `(url, params, onSuccess, onError)`, except `getApi(url, onSuccess, onError, params)`. Each call reads the bearer token from AsyncStorage `Token`. They do not return promises you can await for the result.
- Backend responses look like `{ succeeded, data, message }`. Some screens also accept `isSuccess` / `status`.
- AsyncStorage keys in use: `Token` (auth token, read by the API layer and Splash), `id` (user ID), `userData` / `userDetail` (JSON user object), `languageCode`, `fcm_token`, `last_paywall_prompt_date`. Login also writes `userToken`, which nothing reads. Use `setAuthToken` / `clearAuthToken`, not raw keys.
- `trackingService.ts` → `trackUserActivity(screenName)` posts screen visits to the backend. Several screens call it on mount.

### Subscriptions and ads
- RevenueCat API keys and the entitlement `ENTITLEMENT_ID = 'Habitly Pro'` are in `src/constants/revenuecat.ts`.
- `src/context/SubscriptionContext.tsx` (`SubscriptionProvider`, wrapping the whole app) loads `Users/profile-summary`, merges in the RevenueCat entitlement as `userData.isProUser`, and provides helpers for trial expiry, renewal eligibility and paywall timing. Gate Pro features through this context. Current free-tier rule (Dashboard): users who are not Pro hit the paywall once they have 2 or more habits or their trial has expired.
- The paywall screen is `screens/Subscription`. Purchase state is also reported to the backend through `UserSubscription/manage-subscription`.
- AdMob banners use `src/components/SmallBannerAds.tsx`. The AdMob app IDs are in `app.json`. Banners are shown only when `!userData?.isProUser`.

### Notifications
`src/services/notificationService.ts` handles all push logic: permissions through `react-native-permissions` (including Android 13+ POST_NOTIFICATIONS), Notifee channels with a custom sound, FCM foreground and token-refresh listeners, and token registration (`Users/register-token`). The custom sound file must stay in place in the native projects (`android/app/src/main/res/raw/notification_sound.wav`, `ios/HabitlyUI/notification_sound.wav`). `src/NotificationTester.tsx` is a debugging tool and is not part of the navigation.

### Localization
- i18next is set up in `src/localization/i18n.ts`. The chosen language is saved in AsyncStorage `languageCode` and falls back to `en`.
- Translation JSON files are in `src/localization/translations/` and are registered in `translations/index.ts`.
- **Every user-facing string goes through `useTranslation()` / `t()`.** When you add a key, add it to `en.json` and to every other language file (about 20). To add a language, create the JSON file, register it in `index.ts`, and add it to the language selector screens.
- `languageService.ts` changes the language and syncs it to the backend (`Users/update-language`).

### UI conventions
- Use `scaleWidth` / `scaleHeight` (and the other helpers) from `src/styles/responsive.ts` for sizes. They scale against a 375×812 base design.
- Icons come from `lucide-react-native`.
- For alerts and confirmations, use the shared `src/components/AppModal.tsx`, driven by a `modalConfig` state object `{ visible, type, title, message, onConfirm }`, instead of `Alert`.
