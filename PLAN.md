# Habitly: optimisation and UI consistency plan

Goal: optimise the code and make the rest of the app match the Today-screen design, **without changing logic or functionality**. The rules and the protected area are in `CLAUDE.md`. Every batch is checked against `FEATURES.md`.

Baseline: commit `d07da79`. Status: analysis only. No source code has been changed.

**Protected (out of scope for any change):** `src/screens/Dashboard/*`, `src/components/ui/*`, `src/styles/theme.ts`, `src/utils/haptics.ts`, `src/screens/AppLayout.tsx`, and the `dashboard.*` translation keys. Shared files used by Today (`responsive.ts`, `AppModal.tsx`, `SubscriptionContext.tsx`, `commonAPIs.js`, `apiendpoints.ts`, `trackingService.ts`, navigation, i18n) may only change in ways Today won't notice. Otherwise, use a separate variant or ask first.

---

## 1. Bugs found (reported only; each needs approval before any fix)

Certainty: **Confirmed** follows directly from the code. **Likely** and **Verify** need a device or backend check. 🔒 = inside the protected area. These are listed for your information only; I won't touch them.

| # | Area | Problem | Certainty |
|---|---|---|---|
| B1 | Notifications / auth | Sign-out doesn't clear `fcm_token`. When another user logs in on the same phone, the token "matches" and is **never registered for the new account**, so that account gets no pushes. | Confirmed |
| B2 | Auth / purchases | Sign-out doesn't call `Purchases.logOut()`, doesn't clear `userDetail` / `userToken`, and doesn't reset `SubscriptionContext`. | Confirmed |
| B3 | Auth / data | SignUp saves the user as `userDetail`, but Profile, Settings, Notifications and EditProfile read `userData`. New users see the name "User", no email, and default settings until they log in again. | Confirmed |
| B4 | Purchases | Purchase and restore don't call `refreshProfile()`, so `isProUser` stays false. **The limit alert and the daily auto-paywall can continue** until the app restarts. | Likely |
| B5 | Onboarding | Nothing navigates to WakeUpTime / ReflectionTime, so new users never set those times. | Confirmed (maybe intentional) |
| B6 | Reminders (iOS) | Inline `spinner` time pickers treat every wheel movement as `'set'`. On iOS this may add a reminder per scroll step (create-habit screens) or send an API call per step (Notifications), and the picker never closes. | Verify on iOS |
| B7 | Habits / streaks | Editing a regular habit sends `startDate: new Date()`, which may reset the habit's start date and history, depending on the backend. | Verify with backend |
| B8 | Habits | The time-of-day chips (Morning / Afternoon / Evening) are never saved and aren't restored when editing. | Confirmed |
| B9 | Habits | A daily habit can be saved with zero weekdays selected. | Confirmed |
| B10 | Habits | Archive shows success and navigates without checking `res.succeeded`. | Confirmed |
| B11 🔒 | Dates / timezone | Today sends `selectedDate.toISOString()` (UTC, with the current time of day). Near midnight, far from UTC, the server may read another day. The week strip doesn't update after midnight. | Verify with backend |
| B12 | Habit details | Edit depends on `habitData.habitType`. The Today list type has no such field, so Edit may do nothing when opened from Today. | Verify |
| B13 | Create habit | ✅ Cleaned up (owner approved): leftovers removed. Was: the info (i) button in CategoryHabitsList is **commented out**. Its handler is empty, and the `Info` import, `handleHabitInfo` and the `infoButton` style are leftovers. Not visible to users. | Confirmed |
| B14 | Profile | ✅ Cleaned up (owner approved): the unused `currentStreak` state was removed. Was: loaded from `userData` but never displayed. | Done |
| B15 | Profile | The "Try for free / PRO" row is shown to Pro users too. | Confirmed |
| B16 🔒 | i18n | The rating modal uses hard-coded English with the wrong app name ("Enjoying HabitZest?", "Rate Later", "Rate"). AppModal's default "OK" button isn't translated. | Confirmed |
| B17 | Language | The language changes locally before the API call. On failure, the selection reverts but the app language stays changed. | Confirmed |
| B18 | Layout | `App.tsx` wraps everything in a white `SafeAreaView` (top edge), and AppLayout adds another `insets.top` spacer. This may give double top padding or a white strip on tab screens. | Verify visually |
| B19 | Navigation | The bottom bar uses `navigate()` in a flat stack. Check whether tab switching grows the stack. Android back from Dashboard after signup returns to SelectLanguage. | Verify |
| B20 | API helper | `postApiFormData` puts `timeout` inside `headers`, where it has no effect. | Confirmed (low) |
| B21 🔒 | Limits | ✅ The debug `Alert.alert(JSON.stringify(userData.id))` in `checkAccessAndPrompt` was removed by the owner. The exemption for IDs 1 and 5 stays (intentional). Remaining note: that line still reads `userData.id` without `?.`, which crashes if the profile hasn't loaded yet (report only). | Popup removed; note open |
| B23 | Settings | `showAppModal` is called 5 times (toggle failure, privacy, store and WhatsApp errors), but `<AppModal>` is **never rendered**. Those error messages never appear: the toggle silently reverts, and failed links do nothing visible. | **Fixed** (2026-12-08, owner approved): `ThemedAppModal` is now rendered in SettingsScreen, like the other Profile screens. |
| B22 | Ads | Since `d07da79`, `SmallBannerAds` isn't rendered anywhere, so the app shows no ads at all. Confirm this is intended. | Confirmed |
| B24 | Create habit / i18n | The one-time task's date label always uses `toLocaleDateString('en-GB', …)`, so it shows English month names ("3 December 2026") in every app language. Only the "Today, …" prefix is translated. | Confirmed (found in UI batch 3, not fixed) |

## 2. Code quality issues (outside the protected area)

1. **Very large screen files** (400–980 lines) that mix data loading, handlers, layout and styles. Examples: CreateRegularHabit (979), ForgotPassword (817), SignUp (749), CreateOneTimeHabit (685), Subscription (662).
2. **Duplication**:
   - The `modalConfig` + `showAppModal` boilerplate is in 12 non-protected screens.
   - The language list (about 150 lines) is in both SelectLanguage and LanguageSelectorScreen.
   - WakeUpTime and ReflectionTime are near-identical, including the wheel picker.
   - CreateRegularHabit and CreateOneTimeHabit repeat the colour picker, reminder list and save flow.
   - The month navigation and calendar grid are in both Stats and HabitDetail.
   - The store IDs and URLs are in both Settings and Dashboard.
3. **Inconsistent API response checks** (`succeeded || isSuccess || status === 200 …`). There's heavy use of `any`. The API layer is plain JS.
4. The string `'Habitly Pro'` is hard-coded (SubscriptionContext, Subscription) instead of using `ENTITLEMENT_ID`.
5. Colours and font weights are hard-coded in every non-protected screen. There's no shared spacing or type scale.
6. ✅ Done (batch 2): `console.log` calls removed; `console.error` / `console.warn` outside the protected area wrapped in `__DEV__`. (Dashboard is protected and still has its own.)
7. **Type errors:** WakeUpTime and ReflectionTime (FlatList ref types). There are unused imports in several files.
8. **Dead or unused code** (keep it; flagged only): ~~`NotificationTester.tsx`~~ (deleted in batch 2), the `userToken` key, `SmallBannerAds` (B22), and probably-unused helpers in `commonAPIs.js` (to verify).
9. `.env` is committed. AdMob unit IDs are hard-coded.
10. No meaningful automated tests.

## 3. Performance issues (outside the protected area)

1. `syncUserSessionAndToken` (`App.tsx`) runs on **every screen change**: `Purchases.logIn`, FCM `getToken` and AsyncStorage reads. *(Auth and purchases area, so it needs approval.)*
2. Lists rendered with `ScrollView` + `.map` and no memoisation (All Habits, category grids, language lists).
3. Inline style objects and arrow functions created on every render in most screens (minor).
4. Every API call resets axios `baseURL` and reads the token from AsyncStorage *(shared with Today: only a change Today wouldn't notice; low priority)*.
5. Possible stack growth from tab navigation (B19).

## 4. UI consistency issues (outside the protected area, compared with the design reference in CLAUDE.md)

1. **Old palettes are still used:**
   - Stats, Profile, HabitDetail, All Habits, Settings, Notifications, Edit Profile, Change Password, Help and Language use charcoal `#1E222D` / `#161820` / `#272C3A` with sky blue `#29B6F6` and green `#00E676`.
   - These now sit inside the navy AppLayout frame (`#0F172A`), so cards and backgrounds clash on Stats, Profile and HabitDetail.
2. **The auth flow** (Auth, Login, SignUp, ForgotPassword, SelectLanguage, WakeUp, Reflection) uses an indigo gradient (`#0F172A → #1E1B4B → #312E81`) with emerald buttons (`#10B981`). It's close to the reference but not the same brand gradient.
3. **Mixed dialogs:** `AppModal` versus `Alert.alert` (sign out, archive confirmation, purchase success, password-reset success, language errors).
4. **Headers differ on every sub-screen:** ArrowLeft, X or "← Back" text, with different title sizes and weights.
5. **Inconsistent buttons:** gradient versus solid, varying radii and heights, and no shared press feedback (the reference uses `ScalePressable`).
6. **Typography and spacing:** weights jump between 700, 800 and 900, there's no section-label style, and card padding and radius vary (12–20).
7. **Accessibility:** icon-only buttons have no screen-reader labels, and some touch targets are small (eye toggles, header icons).
8. **Empty and loading states** look different on every screen.
9. **Confusing or stale information:** "Average per daily" (Stats), the streak loaded but not shown on Profile (B14), the Pro row shown to Pro users (B15).
10. Possible double top inset (B18).

---

## 5. Step-by-step plan (lowest risk first, protected files never touched)

Each step is a small batch. It ends with a list of changed files, an explanation, the `FEATURES.md` sections to re-test (always including 🔒 section 8 if a shared file was touched), and a pause for your review. Phases 1–4 change no handler, API call, storage key or navigation call.

### Phase 0: Baseline (no code)
0.1 Tag `d07da79` (plus these docs) as the baseline.
0.2 You run through `FEATURES.md` once on Android and iOS.

### Phase 1: Cleanup with no runtime effect (non-protected files only)
1.1 ✅ Done (batch 1): unused imports and variables removed, type-only errors fixed (FlatList ref types in WakeUpTime / ReflectionTime).
1.2 Prettier formatting, one file at a time.
1.3 Replace the hard-coded `'Habitly Pro'` with `ENTITLEMENT_ID` (same value) in Subscription. *Note:* SubscriptionContext is shared with Today. The value is identical, but the change is listed separately for your approval.

### Phase 2: Design-system additions (new files only; nothing existing changes)
2.1 `src/styles/designTokens.ts`: imports `colors` / `accents` from `theme.ts` (read-only) and **adds** spacing, radius, type scale, shadow presets and the section-label style, all taken from the Today screen.
2.2 New presentational components in `src/components/common/` (logic-free, built on `ScalePressable` / `theme.ts` without modifying them):
   - `ScreenHeader` (back button, title, optional right action)
   - `PrimaryButton` / `SecondaryButton`
   - `Card` (gradient and hairline border)
   - `ListRow` (icon, label, chevron)
   - `SectionLabel`, `EmptyState`, `LoadingState`
   - `ThemedModal`: a variant of `AppModal` in the new style, so `AppModal` itself stays unchanged for Today.

### Phase 3: Remove duplication (same behaviour, non-protected screens only)
3.1 A `useAppModal()` hook for the 12 non-protected screens. Dashboard keeps its own copy.
3.2 One shared language list constant for SelectLanguage and LanguageSelector (identical data).
3.3 A shared `TimeWheelPicker` view for WakeUpTime / ReflectionTime. The time-formatting functions stay as they are.
3.4 A shared `MonthCalendarGrid` view for Stats and HabitDetail (display only).
3.5 Shared `ColorPicker` and `ReminderList` views for the two create-habit screens. State and handlers stay in the screens.

### Phase 4: Restyle screens to the design reference, one per batch (style only, every element kept)
In each screen: theme tokens, the new header, buttons and cards, `ScalePressable` press feedback, screen-reader labels, and consistent empty and loading states. No changes to handlers, API calls, storage or navigation.
4.1 Help → 4.2 Change Password → 4.3 Settings → 4.4 Language Selector + Select Language → 4.5 All Habits → 4.6 Notifications → 4.7 Edit Profile → 4.8 Profile → 4.9 Stats → 4.10 Habit Details → 4.11 Create Habit chooser + Category list → 4.12 Create One-Time → 4.13 Create Regular → 4.14 Splash / Auth / Login / Sign Up / Forgot Password → 4.15 WakeUp / Reflection → 4.16 Subscription (last: purchases and App Store paywall rules).
*(AppLayout is protected. Stats, Profile and HabitDetail are restyled to fit inside it, without changing it.)*

### Phase 5: Performance, same behaviour (non-protected)
5.1 `React.memo` list rows and `useCallback` handlers (All Habits, category lists, language lists).
5.2 `FlatList` for lists that can grow.
5.3 ✅ Done early (batch 2): `console.*` wrapped in `__DEV__` checks or removed.

### Phase 6: Only with your explicit approval
6.1 Bug fixes from section 1, **one per batch**. The sensitive ones are B1–B4 (auth and purchases), B6 (reminders), B7 / B11 (dates and streaks), and the protected-area items B11, B16 and B21.
6.2 Reduce how often `syncUserSessionAndToken` runs (auth and purchases).
6.3 Any change to a protected or shared file that Today could notice.
6.4 Any library addition or upgrade.
