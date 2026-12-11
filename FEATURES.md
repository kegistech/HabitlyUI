# Habitly: feature checklist

Use this list to confirm nothing broke after a change. It describes the app as it is in commit `d07da79` (including the owner's final Today-screen redesign). Each item is something a user can see or do. After each batch of changes, re-test the sections it touched on **Android and iOS**, as a **free user and a Pro user** where it matters.

Notation: `→` means "navigates to". `[API]` means the action calls the backend. `[Store]` means it writes to AsyncStorage. 🔒 marks the protected Today screen (re-test it after any change to a shared file).

---

## 0. App-wide / background
- [ ] Cold start shows Splash for at least 1.5 s.
- [ ] Notification permission prompt (iOS; Android 13+) on first launch.
- [ ] Android notification channels "Habit Reminders" (custom sound) and "Announcements" are created.
- [ ] Logged in: RevenueCat is identified with the user ID, and the FCM token is sent to the backend `[API]`. This happens on launch, on return to the foreground, and on every screen change.
- [ ] Foreground push is shown as a notification. Personalised pushes use the custom sound.
- [ ] Background or closed-app push is delivered (background handler).
- [ ] Meta SDK initialises, and advertiser tracking is enabled.
- [ ] Screen-visit tracking `[API]` fires on the screens that call it (Auth, Login, SignUp, Dashboard, …).
- [ ] App language follows the saved `languageCode` (default English). Every screen is translated.
- [ ] Header "TRY PRO" badge (Today, Stats, Profile, Habit Details) → Subscription.
- [ ] Bottom bar Today / Stats / Profile switches screens, with the active tab highlighted (green pill).

## 1. Splash
- [ ] Token saved → Dashboard (replace). Otherwise, or on an error → Auth (replace).

## 2. Auth (welcome)
- [ ] Animated background (glow orbs, pulsing rings) and fade-in content.
- [ ] Badge, title and subtitle.
- [ ] "GET STARTED FREE" → SignUp (replace). "Sign In" → Login (replace).

## 3. Login
- [ ] Email and password fields with a focus highlight. SHOW/HIDE password.
- [ ] Validation: email required, email format, password required. Errors appear per field and clear while typing.
- [ ] "SIGN IN" `[API]` with a spinner. On success: saves `Token`, `userToken`, `userData`, `id` `[Store]`, applies the user's language, → Dashboard.
- [ ] Error banner (server or network message).
- [ ] "Forgot Password?" → ForgotPassword. "Sign Up" → SignUp (replace).

## 4. Sign Up
- [ ] Full name, email and password fields. SHOW/HIDE password.
- [ ] Country picker modal (server list `[API]`, loading text, "Done", tap outside to close).
- [ ] Validation: required fields, email format, password length.
- [ ] Device time zone is sent with the signup.
- [ ] "Create account" `[API]` (label changes while loading). On success: saves `userDetail`, `Token`, `id` `[Store]` → SelectLanguage (replace).
- [ ] Error message on failure.
- [ ] "Terms & Privacy" opens the privacy policy. "Sign In" → Login.

## 5. Forgot Password (3 steps)
- [ ] Email step: validation, "Generate OTP" `[API]`.
- [ ] OTP step: shows the email, OTP input, validation (required, at least 4 characters), "Verify" `[API]`. 30 s resend countdown, then "Resend" `[API]`.
- [ ] New-password step: new and confirm fields, SHOW/HIDE, validation (required, length, match), "Update password" `[API]`. Success alert with "Login now" → Login.
- [ ] Back: on the OTP step it returns to the email step. Otherwise it leaves the screen ("Back to login" / "Back").
- [ ] Animated step transitions. Error banner.

## 6. Select Language (after signup)
- [ ] Language list. Tapping one changes the language immediately and saves it `[Store][API]`.
- [ ] Spinner on the item being updated. On failure: alert and the previous selection is restored.
- [ ] "Continue" → Dashboard.

## 7. Wake-up time / Reflection time (no screen links here at the moment)
- [ ] Wheel pickers for hour, minute and AM/PM (snap scrolling, tap to select).
- [ ] Wake-up "Continue" `[API]` (24-hour HH:mm:00) → ReflectionTime.
- [ ] Reflection "Continue" `[API]` → Dashboard.
- [ ] Error message on failure.

## 8. 🔒 Today (Dashboard)
- [ ] Week strip Sun–Sat for the current week, with today marked by a dot and the selected day highlighted. Tapping a day loads its habits `[API]`.
- [ ] Section title "TASKS & HABITS".
- [ ] Loading spinner (not shown during pull-to-refresh). Empty state "No habits scheduled for this date."
- [ ] Pull down to refresh the list `[API]`.
- [ ] Cards fade in one after another.
- [ ] Each habit card shows an icon in a circle tinted with the habit's colour (a check icon once completed), the name, and a goal-type pill (Daily / Weekly). It also shows a status line:
  - "Tracking disabled for future dates" on future days
  - "X of Y today" when the target is above 1
  - otherwise "Done for today" / "Not done yet"
- [ ] Tapping the card → HabitDetails (with the habit's data).
- [ ] Round check button: completes the habit (adds the remaining amount), or on a completed habit undoes it (resets to 0). It's disabled on future days and while saving.
- [ ] Completing plays the gradient fill, checkmark draw and particle burst. Undoing plays it in reverse. Android gives a short vibration on tap. The card glows green when completed.
- [ ] Target > 1: progress bar, plus − / + buttons. They're disabled at 0 or at the target, and + shows a spinner while saving.
- [ ] Updates appear immediately, then are saved `[API]`. On failure: error modal and the list reloads.
- [ ] Warnings still in the code: future date, "Goal Reached" and "Minimum Limit".
- [ ] Completion toast: "🎉 Habit complete! …", or "⭐ Perfect day! …" when this was the last open habit and there is more than one habit.
- [ ] Fewer than 3 habits on the selected day: up to 3 dimmed suggestions (Drink water, Read 10 pages, Meditate 5 minutes, Take a walk), skipping names the user already has. "Add" runs the limit check → CreateRegularHabit with the name pre-filled.
- [ ] Floating "+" (gradient): the limit check runs: a free user with 2 or more habits or an expired trial (except user IDs 1 and 5) gets "Limit Reached" (Cancel / Upgrade → Subscription). Otherwise → CreateHabit.
- [ ] Free user over the limit: Subscription opens automatically at most once a day, with a 50% chance `[Store last_paywall_prompt_date]`.
- [ ] Arriving with `review=1` and no rating given yet: 5-star rating modal. "Rate" `[API]`. With 4–5 stars the store review page opens. "Rate Later" closes it.
- [ ] Profile/subscription data is refreshed when the screen opens. The list reloads whenever the screen regains focus.
- [ ] No banner ad on this screen (removed in `d07da79`).

## 9. Create Habit (chooser)
- [ ] Close (X) → back.
- [ ] "Regular habit" → CreateRegularHabit. "One-time task" → CreateOneTimeHabit.
- [ ] Category grid `[API]` with icons and colours, pull-to-refresh, error modal. Tapping a category → CategoryHabitsList.

## 10. Category Habits List
- [ ] Back. Category title. Preset habits `[API]` with icons, pull-to-refresh, error modal.
- [ ] Tapping a habit → CreateRegularHabit pre-filled with its name and master ID.

## 11. Create / Edit Regular Habit
- [ ] Back and Save (disabled while saving).
- [ ] Name input (pre-filled from a preset, a suggestion or edit mode).
- [ ] Colour picker `[API]`. The selected colour tints the screen.
- [ ] Goal value input, plus value type "# of times" or "minutes".
- [ ] Frequency Daily / Weekly. Daily has the "Repeat every day" toggle and weekday chips. Weekly has times per week.
- [ ] Time-of-day chips (Morning / Afternoon / Evening).
- [ ] "Get reminders" switch. Add a reminder time (native time picker), the reminder list, delete a reminder.
- [ ] Validation: name required.
- [ ] Save (create: POST; edit: PUT with ID) `[API]`. Success modal → Dashboard with `review=1`. Error modal.
- [ ] Edit mode loads all existing values.

## 12. Create / Edit One-Time Task
- [ ] Back and Save. Name input. Colour picker `[API]`.
- [ ] Date picker (label shows "Today" etc.).
- [ ] Reminders switch (on by default). Add and delete reminder times.
- [ ] Save (POST / PUT) `[API]` → Dashboard with `review=1`. Error modal.

## 13. Habit Details
- [ ] Back, Edit (→ CreateRegularHabit or CreateOneTimeHabit by habit type), Archive (trash icon).
- [ ] Archive: confirmation (Cancel / Archive) `[API]`. Success modal → Dashboard. Error modal.
- [ ] Habit header (name, icon).
- [ ] Month navigation ◀ ▶ (wraps across years). Stats are reloaded `[API]`.
- [ ] Calendar grid: completed days filled, partial days ringed, leading blanks line up the weekdays.
- [ ] Current streak and longest streak. Completion rate % and total times completed.

## 14. Stats
- [ ] Month navigation ◀ ▶ `[API]`.
- [ ] Calendar grid (all / some / none complete).
- [ ] Current streak and longest streak card.
- [ ] Total perfect days, total times completed, completion rate %, average per day (one decimal).
- [ ] Loading state and error modal.

## 15. Profile
- [ ] User name and email (from saved `userData`). (The streak is loaded but not shown; see PLAN.md B14.)
- [ ] "Edit" → EditProfile.
- [ ] Menu: All habits, Notifications, Change language, Settings → respective screens.
- [ ] "Try for free" / PRO row → Subscription.
- [ ] Sign out: confirmation. Confirm clears `Token`, `userData`, `id` and resets to Auth.

## 16. All Habits
- [ ] Back. Tabs Regular / One-time.
- [ ] Upcoming habits list `[API]` with goal type and unit badges, and an empty state per tab.
- [ ] Tapping a habit → HabitDetails.

## 17. Notifications settings
- [ ] Five reminders with defaults: Today's plan 07:30, Morning plan 08:00, Afternoon plan 13:00, Evening plan 19:00, Today's results 20:45. Loaded from `userData`.
- [ ] On/off switch for each `[API][Store]`. Reverts and shows an alert on failure.
- [ ] Tapping a time opens the native time picker. The new time is saved `[API][Store]` and reverts on failure.

## 18. Settings
- [ ] Back.
- [ ] Sound switch and Vacation mode switch `[API][Store]`: shown immediately, and revert on failure. (The error modal is never shown; see PLAN.md B23.)
- [ ] Change password → ChangePassword. Help → Help.
- [ ] Privacy policy (browser). Rate us (App Store / Play Store).
- [ ] Share app via WhatsApp (falls back to WhatsApp web; error modal if neither works).

## 19. Change Password
- [ ] Current, new and confirm fields, each with a show/hide eye.
- [ ] Validation in modals: required, at least 8 characters, new ≠ current, confirm matches.
- [ ] Submit `[API]` → success modal → back. Error modal.

## 20. Help
- [ ] Info card. "Email us" (`mailto:`), Website (browser). Error modal if either can't open.

## 21. Language Selector (from Profile)
- [ ] Current language pre-selected (`languageCode`).
- [ ] Tapping a language changes it and saves it `[Store][API]`. Spinner. On failure: alert and revert. Back.

## 22. Subscription (paywall)
- [ ] Close (X) → back. "Restore".
- [ ] Plans from RevenueCat (Yearly, Monthly) with localised prices and the yearly per-month equivalent. Yearly selected by default.
- [ ] Selecting a plan.
- [ ] Purchase button (label shows the plan price, spinner while processing). On success: event sent `[API]`, success alert → Profile (replace).
- [ ] User cancels: no error, and a cancel event is sent `[API]`. Other errors: error modal and a failure event `[API]`.
- [ ] Restore: success modal → Profile, or a nothing-to-restore / error modal.
- [ ] Pro user: "Cancel or manage subscription" opens the store's subscription page.
- [ ] Terms (EULA) and Privacy policy links.
