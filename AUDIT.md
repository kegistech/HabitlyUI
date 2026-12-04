# Audit: current working copy compared with the baseline

**Baseline:** there is no commit named "Baseline: latest UI and Today screen changes". The newest commit is `d07da79` ("changes for added default habits and UI changes"), which CLAUDE.md treats as the baseline. All work since then is **uncommitted**, so this audit compares the working copy with `d07da79`.

**Scope:** 54 changed files plus 10 new files and folders (the shared design pieces and the planning documents).

**How it was checked:**
- `git diff` against the baseline.
- A script that compares each screen's logic part line by line with the baseline. It also compares every handler, binding, navigation call and translation key in the render part.
- A count of sensitive calls (storage keys, API calls, endpoints, date functions, purchases, navigation, notifications, progress and streak fields) in every changed file.
- A full `tsc`, a full `eslint` and the Jest run.

---

## 1. Protected area: unchanged

| Check | Result |
|---|---|
| `Dashboard/index.tsx`, `HabitCard.tsx`, `SuggestedHabits.tsx`, `components/ui/*`, `theme.ts`, `haptics.ts`, `AppLayout.tsx` | Unchanged, except **one line in `Dashboard/index.tsx`**: the owner's own removal of the debug `Alert.alert(JSON.stringify(userData.id))` (PLAN.md B21). |
| `dashboard.*` and `appLayout.*` translation keys | Unchanged in all 20 languages. |

### Indirect changes (shared files the Today screen uses)

| Shared file | Change | Today affected? |
|---|---|---|
| `responsive.ts`, `AppModal.tsx`, `apiendpoints.ts`, `navigation.ts`, `RootNavigator.tsx` | None | No |
| `SubscriptionContext.tsx`, `commonAPIs.js`, `i18n.ts` | `console.error` now runs in development builds only | No |
| `trackingService.ts` | Removed a `console.log`. Same API call, same callbacks. | No |
| Translation files | Only 3 new keys added (`common.previousMonth`, `common.nextMonth`, `common.remove`) | No |
| New shared pieces (`designTokens`, `animations`, `components/common`, `stats`, `habitForm`, `auth`) | New files | No: the Today screen and AppLayout import none of them |

## 2. Accidental logic changes: none found

- **Screen logic:** in 9 of the 21 restyled screens, the logic part is identical to the baseline. In the other 12, the only differences are:
  - logging moved into development builds only
  - unused `catch (error)` variables removed
  - `RefObject<FlatList | null>` type fixes (WakeUp, Reflection)
  - `accent = accentOf(habitData?.colorCode)` (HabitDetail, colour only)
  - two owner-approved removals of unused code: Profile `currentStreak` (PLAN.md B14) and the empty `handleHabitInfo` in CategoryHabitsList, whose button was already commented out at the baseline
  - the Settings colour table now points to the Today palette
- **Render part:** every handler, translation key and navigation call from the baseline is still present.
  - The only differences are renames into the new components: `onPress={goBack}` became `onBack`, `onPress={handlePrevMonth}` became `onPrev`, `disabled={isSubmitting}` became `loading={isSubmitting}` (the component still disables the button).
  - No translation key was lost.
- **Storage keys, API calls and endpoints, purchases (`'Habitly Pro'`, `isProUser`), navigation targets, date functions (`toISOString`, `getDay`, `toLocale…`), progress fields (`completedValue`, `targetValue`, `isCompleted`) and screen tracking:** the same calls, the same number of times, in every file.
  - The only count differences are style names (`longestStreakRow` and similar). The longest streak itself is still shown on Stats and Habit Details.
- **Notifications:**
  - The background message handler is still registered; only its log line was removed.
  - The foreground "notification pressed" listener only logged before, and now does nothing. Same behaviour.
- **Deleted file:** `src/NotificationTester.tsx` was a debugging tool that no screen opened. It was removed in the earlier cleanup and is recorded in PLAN.md. See problem **P6**.

## 3. Lint, types, tests and leftovers

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npx eslint src index.js` | 17 errors, 5 warnings, **all already present at the baseline** (the baseline versions of these files had the same or more):<br>• Today screen and AppLayout (protected).<br>• Missing hook dependencies in the logic code of 13 screens (fixing them would change when the code runs, so they are left alone).<br>• The unused `modalConfig` in Settings (bug B23).<br>• Two old warnings (`==` in SmallBannerAds, `["Authorization"]` in commonAPIs).<br>• A shadowed `t` in the time-of-day filter. |
| `npx jest` | **Fails before running any test**, as at the baseline. Jest cannot read the navigation library's code, and the native modules are not mocked. So **no FEATURES item is verified by an automated test** (P5). |
| Unused styles | None found in the restyled screens. |
| Unused shared components | None. `ThemedModal` is used through `ThemedAppModal`. |
| Hard-coded colours outside the protected area | **Style leftovers:** Splash (2), StreakBanner (5), the category fallback colour in Create Habit (2). See P1–P3.<br>**Data defaults, kept on purpose:** the colour saved with a new habit (`#FF7043`, `#1E88E5`) and the colour used when the server sends none (`#29B6F6`). Changing these would change saved data. |
| Native `Alert.alert` still used | 8 calls in 7 screens. They are confirmations whose buttons are wired inside the logic code (sign out, archive, purchase success, manage subscription, language failure and others). Replacing them would mean changing handlers, so they stay. |
| Missing translations (already missing at the baseline) | `common.continue` (Select Language button) exists in no language, so it always shows English "Continue". `createOneTimeHabit.alerts.ok` is missing in 8 languages, which show English "OK". See P4. |

---

## 4. Problems found (waiting for your approval before fixing)

| # | Problem | Proposed fix | Risk |
|---|---|---|---|
| P1 | Splash has the navy colour typed in twice (`#0F172A`) | Use `palette.bg`. It is the same colour, so nothing looks different. | None |
| P2 | StreakBanner has white and navy typed in (`withAlpha('#FFFFFF', …)`, `withAlpha('#0F172A', …)`) | Use `palette.white` / `palette.bg`. Same colours. | None |
| P3 | Create Habit: a category without a colour falls back to the old sky blue `#29B6F6`, which is not in the Today palette | Fall back to the Today default accent `#38BDF8` (very slightly lighter). Display only; nothing is saved. | Very low |
| P4 | Two translation keys missing (see above) | Add `common.continue` to all 20 files and `createOneTimeHabit.alerts.ok` to the 8 files missing it. Text only. | Very low (this is a bug fix, so it needs your OK) |
| P5 | The Jest test cannot run | Add Jest settings and mocks for the native modules (config and test files only, no new libraries), so the app at least renders in a test. | Low (no app code changes) |
| P6 | `NotificationTester.tsx` was deleted, but CLAUDE.md rule 3 says nothing should be removed | If you did not mean to remove it, restore it from git (one command). If you approved it, I will only update PLAN.md so the record is clear. | None |
| P7 | Documentation is out of date: FEATURES.md still says Profile loads the streak (it was removed, B14), and says the purchase button shows the price (it says "Continue", and the price is on the line below) | Update the wording. | None |

**Bugs only reported, not fixed** (they need a separate decision; listed in PLAN.md): B5 (WakeUp/Reflection unreachable), B6 (iOS time pickers), B8 (time-of-day chips not saved), B9 (zero weekdays allowed), B23 (Settings error messages never shown), B24 (one-time task date always in English).

---

## 5. FEATURES.md item by item

**Legend:**
- **Code ✔:** the logic and every binding are identical to the baseline, checked by script and by reading.
- **+ Look:** the screen was restyled, so check its appearance on a phone.
- **Manual:** needs a real device (native, store, push or timing behaviour).
- **Test:** covered by an automated test. **None are**, because the test suite cannot run (P5).

| § | Item | Status |
|---|---|---|
| 0 | Splash at least 1.5 s | Code ✔ |
| 0 | Notification permission prompt | Code ✔ · Manual |
| 0 | Android channels with custom sound | Code ✔ · Manual |
| 0 | RevenueCat login and FCM token sync (launch, foreground, route change) | Code ✔ · Manual |
| 0 | Foreground push shown, custom sound | Code ✔ · Manual |
| 0 | Background / closed-app push delivered | Code ✔ (handler still registered) · **Manual, important** |
| 0 | Meta SDK init | Code ✔ |
| 0 | Screen-visit tracking | Code ✔ (same calls on the same screens) |
| 0 | Language follows `languageCode`; every screen translated | Code ✔ · Manual (long languages); see P4 |
| 0 | Header "TRY PRO" → Subscription | Code ✔ (protected, unchanged) |
| 0 | Bottom bar with active pill | Code ✔ (protected, unchanged) |
| 1 | Splash → Dashboard / Auth | Code ✔ |
| 2 | Auth animated background and fade-in | Code ✔ (all 5 animations kept) · + Look |
| 2 | Badge, title, subtitle | Code ✔ · + Look |
| 2 | Get Started → SignUp; Sign In → Login | Code ✔ |
| 3 | Login fields, focus highlight, show/hide | Code ✔ · + Look |
| 3 | Login validation per field, clears while typing | Code ✔ |
| 3 | Sign in, spinner, storage, language, → Dashboard | Code ✔ · Manual (real login) |
| 3 | Error banner | Code ✔ · + Look |
| 3 | Forgot password / Sign up links | Code ✔ |
| 4 | Sign Up fields, show/hide | Code ✔ · + Look |
| 4 | Country picker (loading text, Done, tap outside) | Code ✔ · + Look |
| 4 | Validation | Code ✔ |
| 4 | Time zone sent | Code ✔ |
| 4 | Create account, storage, → SelectLanguage | Code ✔ · Manual |
| 4 | Error message | Code ✔ · + Look |
| 4 | Terms & Privacy link, Sign In link | Code ✔ |
| 5 | Forgot Password: email step | Code ✔ · + Look |
| 5 | OTP step, 30 s resend countdown | Code ✔ · Manual (timer) |
| 5 | New password step, success → Login | Code ✔ · + Look |
| 5 | Back behaviour per step | Code ✔ |
| 5 | Step animations, error banner | Code ✔ · + Look |
| 6 | Select Language: list, change and save | Code ✔ · + Look |
| 6 | Spinner, revert on failure | Code ✔ · Manual (offline) |
| 6 | Continue → Dashboard | Code ✔ (label always English, P4) |
| 7 | WakeUp/Reflection wheels | Code ✔ (wheel code unchanged) · + Look (only if opened, B5) |
| 7 | Continue / API / error | Code ✔ |
| 8 | **Today: every item** | Code ✔ (protected files unchanged; shared files only had logging changes) · Manual smoke test recommended |
| 9 | Create Habit close, Regular / One-time | Code ✔ · + Look |
| 9 | Category grid, pull-to-refresh, error modal | Code ✔ · + Look |
| 10 | Category list: back, title, presets, pull-to-refresh, error modal | Code ✔ · + Look |
| 10 | Tap preset → CreateRegularHabit pre-filled | Code ✔ |
| 11 | Back and Save (disabled while saving) | Code ✔ (`SavePill` disables while loading) |
| 11 | Name input pre-fill | Code ✔ |
| 11 | Colour picker tints the screen | Code ✔ · + Look |
| 11 | Goal value and type | Code ✔ · + Look |
| 11 | Daily / Weekly, repeat toggle, weekdays, times per week | Code ✔ · + Look |
| 11 | Time-of-day chips | Code ✔ (still not saved, B8) |
| 11 | Reminders switch, add / list / delete | Code ✔ · Manual (native picker, B6 on iOS) |
| 11 | Validation, save POST/PUT, success → Dashboard `review=1`, edit mode | Code ✔ · Manual |
| 12 | One-time: back, save, name, colour | Code ✔ · + Look |
| 12 | Date picker label | Code ✔ (English month names, B24) · Manual |
| 12 | Reminders on by default, add / delete | Code ✔ · Manual |
| 12 | Save → Dashboard `review=1` | Code ✔ · Manual |
| 13 | Habit Details: back, edit, archive | Code ✔ · + Look |
| 13 | Archive confirmation, success / error | Code ✔ · Manual |
| 13 | Header name and icon | Code ✔ · + Look |
| 13 | Month navigation, wraps years, reload | Code ✔ |
| 13 | Calendar: filled / ringed / blanks | Code ✔ · + Look |
| 13 | Current / longest streak, rate, total | Code ✔ (same fields shown) · + Look |
| 14 | Stats: month navigation | Code ✔ |
| 14 | Calendar | Code ✔ · + Look |
| 14 | Streak card | Code ✔ · + Look |
| 14 | 4 stat tiles (average one decimal) | Code ✔ (same expressions) · + Look |
| 14 | Loading and error modal | Code ✔ · + Look |
| 15 | Profile name and email | Code ✔ · + Look (P7: wording) |
| 15 | Edit, menu rows, Try for free / PRO | Code ✔ · + Look |
| 15 | Sign out confirmation, clears storage → Auth | Code ✔ · Manual |
| 16 | All Habits: back, tabs | Code ✔ · + Look |
| 16 | List with badges, empty state per tab | Code ✔ · + Look (animated bar, Polish 1) |
| 16 | Tap → HabitDetails | Code ✔ |
| 17 | Notifications: five reminders with defaults | Code ✔ |
| 17 | On/off switch, revert on failure | Code ✔ · Manual (offline) |
| 17 | Time picker, save, revert | Code ✔ · Manual (B6 on iOS) |
| 18 | Settings: back, switches with revert | Code ✔ · + Look (error modal never shown, B23) |
| 18 | Change password, Help | Code ✔ |
| 18 | Privacy, Rate us, Share via WhatsApp | Code ✔ · Manual |
| 19 | Change Password fields, eyes, validation, submit | Code ✔ · + Look · Manual |
| 20 | Help: email, website, error modal | Code ✔ · Manual |
| 21 | Language selector: preselected, change, spinner, revert, back | Code ✔ · + Look |
| 22 | Paywall: close, restore | Code ✔ · + Look |
| 22 | Plans and prices, yearly default, select | Code ✔ · Manual (store) |
| 22 | Purchase, spinner, success → Profile | Code ✔ · **Manual (sandbox), important** |
| 22 | Cancel / error handling and events | Code ✔ · Manual (sandbox) |
| 22 | Restore | Code ✔ · Manual (sandbox) |
| 22 | Pro: cancel or manage | Code ✔ · Manual |
| 22 | Terms and Privacy links | Code ✔ |

**Totals:**
- Logic: all items **Code ✔**.
- Automated tests: **0** (P5).
- Every restyled screen needs a **look check** on a phone.
- Device-only behaviour (push, purchases, native pickers, login and sign-up, timers, offline reverts) needs **manual testing**.
