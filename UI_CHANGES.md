# UI changes

This file records each batch of visual changes that bring the app in line with the Today screen.
Only layout and styling change. Buttons, actions, text, navigation and saved data work exactly as before.
The protected area (the Today screen, AppLayout header and tab bar, theme.ts, components/ui) is not touched.

Shared building blocks used: `src/styles/designTokens.ts`, `src/styles/authTheme.ts`, `src/components/common/*`, `src/components/stats/*`, `src/components/habitForm/*` and `src/components/auth/*`.

---

## Polish 1: Motion in shared pieces (waiting for test and approval)

**Where:** every screen outside Today that uses the shared progress bar, pop-up, empty message or loading spinner. Today does not use these pieces, so it is not affected.

Press feedback (the "shrink when tapped" effect from Today) is already on every button, card, row and chip from the earlier batches. The only exceptions are the rows inside the time wheels, which keep their standard fade.

### What you will see
- **Progress bars** (All Habits): the coloured bar now grows smoothly from empty to its value when the list appears, and slides to the new value when it changes. It takes under half a second.
- **Pop-up messages** (errors, confirmations and success messages on all restyled screens): the card now pops in with a slight zoom while the dark background fades in. It takes 0.2 seconds, and the buttons can be tapped straight away.
- **Empty messages** (for example "No regular habits found." in All Habits and the empty category list): they now fade in and rise slightly, exactly like a habit card on Today.
- **Loading spinners:** they fade in instead of popping up, so short loads look less jumpy.

### How it stays smooth and safe
- The motion copies Today: the same timing as the habit cards (0.32 seconds, rising fade) and the same animation library already in the app. No new libraries.
- The animations run on the phone's animation thread, so they stay smooth on low-end Android phones.
- Nothing waits for an animation. Every button works immediately.
- If "Reduce motion" (iOS) or "Remove animations" (Android) is turned on, the animations are skipped.

### New shared piece
- `src/styles/animations.ts`: the shared entrance and timing settings, copied from Today. The next batch uses it for lists too.

### What did not change
- All values, numbers, texts, buttons and pop-up actions are the same. Only how they appear is new.

### Please test
- **All Habits (FEATURES.md section "All Habits"):** open it and watch the bars fill. Switch between the Regular and One-time tabs.
- **Any pop-up:** for example, a wrong password on Change Password or saving with no internet. Check that it appears smoothly and that OK or Cancel still work.
- **Empty lists:** check the empty tab in All Habits and a category with no templates, if you have one.
- **A low-end Android phone,** if you have one, and once with "Remove animations" switched on.

---

## Batch 7: Subscription (paywall) (waiting for test and approval)

**Screen:** Subscription (opened from "TRY PRO", the Profile Pro row, the habit limit alert and the daily prompt on Today)

This screen handles purchases, so only its look changed. Buying, restoring, the "Habitly Pro" check, the trial and limit rules and the reports sent to the backend are unchanged.

### What you will see
- **Background:** the near-black background is replaced with the Today navy, with a faint gold glow at the top.
- **Header:**
  - The close (X) button is now a round dark button, like the back buttons on other screens.
  - "RESTORE" is now a small pill with a restore icon, so it is easier to spot and tap.
- **Logo:** sits in a gold-tinted circle with a small gold crown badge (the Pro colour from the "TRY PRO" badge).
- **Title:** larger and bolder, in the same style as the sign-in screens.
- **Feature list:** now shown on a gradient card. Each line has a green check in a round circle, and long lines wrap instead of running off the screen.
- **Plan cards (Yearly and Monthly):**
  - Gradient cards with a round selection dot on the left. The selected plan has a teal border, a light teal tint and a filled dot with a check.
  - "BEST OFFER" on the Yearly card is now a gold pill with a sparkle icon, instead of a blue strip.
  - Screen readers announce the two plans as a choice and say which one is selected.
- **"Cancel or Manage Subscription"** (Pro users only): now a pill button with a settings icon instead of underlined text. It is easier to find and tap.
- **Bottom section:**
  - The "Continue" button uses the green brand gradient with a soft glow, like Today's "+" button. While a purchase or restore is running it shows a spinner and cannot be tapped, as before.
  - The price line below it is unchanged in content. The "Secure payment" line has a shield icon.
  - A thin line now separates the bottom section from the scrolling content.
  - The Terms and Privacy links are easier to tap, and they wrap onto two lines on narrow screens or with long translations.
- **Loading spinner** (while the plans load): teal instead of blue.
- **Pop-up messages** (store error, restore result, payment failed and others) use the themed pop-up from the earlier batches. The purchase success alert and the "Manage Subscription" confirmation are still the phone's own alerts, as before.

### What did not change
- Plans and prices come from the store exactly as before, and Yearly is still selected by default.
- Continue, Restore, Close, Cancel/Manage, Terms and Privacy do the same things and go to the same places.
- The purchase, cancel and failure reports to the backend, the "Habitly Pro" check and the links are untouched.
- No new translation keys. The close button's screen-reader label reuses the existing "Go back" text.

### Please test (FEATURES.md items to re-check)
- **Section 22, Subscription (paywall), all items.** Please test on a sandbox/test account:
  - Open it from "TRY PRO", from Profile and from the habit limit alert.
  - Close (X) goes back.
  - Switch between Yearly and Monthly. The teal border, the dot and the price line below Continue should follow your choice.
  - Buy a plan (sandbox): spinner, then the success alert, then Profile.
  - Cancel the store sheet: no error appears.
  - Restore with and without an active subscription.
  - As a Pro user: "Cancel or Manage Subscription" shows and opens the store's subscription page.
  - Terms and Privacy open in the browser.
- **Both platforms:** check notch and home-bar spacing, a small screen (the bottom section should not cover the plans), and a long language such as German or Russian.

---

## Batch 6: Onboarding (approved)

**Screens:** Select Language (shown right after Sign Up), Wake-Up Time, Reflection Time

Note: Wake-Up Time and Reflection Time are not opened by any screen at the moment (known item **B5** in PLAN.md). They were restyled anyway, so they are ready if they are switched on later.

### What you will see

**Select Language**
- **Header:** the same as the other screens, a bold title on the navy background. There is no back button, as before.
- **Language cards:** they look exactly like the Language screen in Profile (batch 4).
  - Each card is a gradient card with a globe icon in a round circle.
  - The current language has a green border, a green check and a green "Active language" pill next to its native name.
  - A spinner shows on the card while the language is being saved.
- **"Continue" button:** stays at the bottom, now using the green brand gradient with a soft glow. While a language is being saved it is faded and cannot be tapped, as before.

**Wake-Up Time and Reflection Time**
- **Background:** the purple gradient is replaced with the Today navy, like the sign-in screens.
- **Icon:** a new round icon above the badge, a yellow sun for Wake-Up Time and a purple moon for Reflection Time, so the two screens are easy to tell apart.
- **Time wheel:** sits on a gradient card.
  - The selected row is highlighted in brand teal.
  - The chosen numbers are teal, and the other numbers are muted.
- **Errors:** the red banner has a warning icon and is read out by screen readers.
- **"Continue" button:** uses the green brand gradient with a glow, and shows a spinner while saving.

### What did not change
- All languages, the Continue buttons, the time wheels (hours, minutes, AM/PM), their default times (08:00 AM and 07:30 PM) and how they scroll and snap are unchanged.
- Saving the language or time, the error messages and where each screen goes next are unchanged.
- No new translation keys.

### Please test (FEATURES.md items to re-check)
- **Select Language:**
  - Sign up with a new account to reach this screen.
  - Pick a language. The app should switch and the green card should move.
  - Tap Continue to open Today.
  - With no internet, check that the selection flips back and an alert appears.
- **Wake-Up / Reflection Time:** only if you open them for testing.
  - Scroll each wheel and tap a number.
  - Tap Continue. Wake-Up Time goes to Reflection Time, and Reflection Time goes to Today.
- **Both platforms:** check notch and home-bar spacing, a small screen and a long language such as German.

---

## Batch 5: Sign-in flow (approved)

**Screens:** Welcome (Auth), Login, Sign Up (with the country picker), Forgot Password (all three steps)

**Splash** already uses the Today navy and only shows the logo, so it is unchanged.

### What you will see (all four screens)
- **Background:** the purple/indigo gradient is replaced with the Today navy gradient. The soft glows behind the content are now brand teal and sky blue instead of emerald and violet.
- **Colours:** the green accents (badge, links, "SHOW/HIDE", focused field border) use the Today brand teal.
- **Main buttons:** "Get started free", "Sign in", "Create account", "Generate OTP", "Verify OTP" and "Update password" use the same green brand gradient and glow as the "+" button on Today. They shrink slightly when tapped.
- **Fields:**
  - Each field has a small uppercase label and a dark rounded box.
  - An icon sits on the left: mail, lock, person or globe. It turns teal while you type.
  - The border turns teal while you type and red if there is an error.
- **Error messages:** the red banner has a warning icon, and screen readers announce it.
- **Links:** "Forgot password?", "Sign up", "Sign in" and "Resend" have bigger tap areas and shrink when tapped.
- **Keyboard:** tapping a button or link while the keyboard is open now works on the first tap. Before, the first tap only closed the keyboard.

### Per screen
- **Welcome:** same animated rings and glow, now in teal and blue.
  - "GET STARTED FREE" uses the brand gradient.
  - "Sign In" is a teal outlined button.
- **Login:** same layout. The fields have mail and lock icons, and the button shows a spinner while signing in.
- **Sign Up:**
  - **Form card:** now a gradient card like the Today cards.
  - **Country field:** has a globe icon and a chevron arrow instead of the "▼" character. A long country name is shortened with "…".
  - **Country picker:** a dark rounded sheet. "Done" is a teal pill. While countries load, a spinner shows. The selected country is green with a check mark.
- **Forgot Password:**
  - **Back button:** now a round pill with an arrow icon. It still says "Back to login" on the first step and "Back" on the others.
  - **Step bar:** a thin three-part bar under the badge shows the current step (1 of 3, 2 of 3, 3 of 3).
  - **Code field:** the code is bigger and spaced out.
  - **Resend link:** the countdown is greyed out until you can resend.

### What did not change
- Every field, button, link, text and step is still there, in the same order, and does the same thing.
- Validation, error messages, the sign-in, sign-up and reset requests, what is saved on the phone, and where each screen goes next are unchanged. That includes the native "Success" alert after resetting a password.
- The entrance animations and the Welcome screen's background animation are unchanged.
- No new translation keys.

### New shared pieces (new files only)
- `src/styles/authTheme.ts`: the shared look of the sign-in screens (background, badge, title, fields, buttons, links).
- `src/components/auth/AuthErrorBanner.tsx`: the red error banner.

### Please test (FEATURES.md items to re-check)
- **Welcome:** "Get started free" opens Sign Up, and "Sign in" opens Login.
- **Login:**
  - Empty fields show the red messages under each field.
  - A wrong password shows the red banner.
  - A correct login opens Today.
  - "Forgot password?" and "Sign up" work.
  - SHOW/HIDE works.
- **Sign Up:**
  - Fill in the form. Open the country picker, pick a country and tap Done.
  - Try a short password to see the error.
  - Create an account. It should open Select Language.
  - The privacy link opens the browser.
- **Forgot Password:**
  - Go through email, then code (wait for Resend to become active), then new password.
  - Check that Back works at each step.
  - The success alert should take you to Login.
- **Both platforms:**
  - With the keyboard open on a small phone, check that every field and button can be reached and tapped.
  - Check notch and home-bar spacing, and a long language such as German.

---

## Batch 4: All Habits, Notifications, Edit Profile, Language (approved)

**Screens:** the four screens opened from the Profile menu (Settings was done in batch 1)

All four now use the same header as Settings and Help: a round back button and a centred title on the navy background. A long title is shortened with "…". Loading spinners are brand teal.

### What you will see

**All Habits**
- **Tabs:** "Regular" / "One-time" is now a rounded pill switch. The selected tab is highlighted in green, like the active tab in the bottom bar.
- **Habit cards:** each habit is a gradient card that looks like the Today habit cards.
  - The icon sits in a round tinted circle.
  - The goal type ("Daily" etc.) is a small blue pill. It no longer has a ★ in front.
  - The progress bar is thin and rounded.
  - Completed habits get a green border, a green icon, a green count and a green bar.
- **Long names:** names can use two lines before being shortened.
- **Empty tab:** the message has its icon in a soft circle.
- **Tapping:** a card shrinks slightly when tapped and opens Habit Details, as before.

**Notifications**
- Each reminder is a gradient card: title and switch on top, description underneath.
- The switches use the brand teal. While a change is saving, a small spinner shows next to the switch and the switch is greyed out. Before, the switch was hidden while saving.
- The time is now a bigger tappable pill with a clock in a tinted circle and a pencil. That makes it clearer that you can tap it to change the time.
- The two notes at the top and bottom use the standard secondary text style.

**Edit Profile**
- **Fields:** Full name, Country and State all use the same input style: dark rounded box, small uppercase label above, icon on the left. The name field gets a teal border while you type.
- **State field:** while no country is chosen, it is slightly faded, which shows it is not available yet.
- **Dropdown lists:** dark, with rounded corners.
- **Errors:** the red error message has a warning icon and is read out by screen readers.
- **"Save changes" button:** stays at the bottom, now using the green brand gradient with a check icon. It shows a spinner while saving.

**Language**
- Each language is a gradient card with a globe icon in a round circle.
- The current language has a green border, a green check and a green "Active language" pill next to its native name, matching the "done" look on Today.
- While the new language is being saved, a spinner appears on that card. Other cards cannot be tapped until it finishes, as before.

**Screen readers:**
- All Habits: the tabs are read as tabs. Each habit card reads its name and progress.
- Language: each card reads its name and native name, and whether it is selected.
- Notifications: each switch reads the reminder's name.

### What did not change
- All lists, switches, times, fields, buttons and messages are still there, in the same order, and do the same thing.
- Data loading, saving, the error messages (including the native alerts on Notifications and Language) and the progress numbers are unchanged.
- No new translation keys.

### Please test (FEATURES.md items to re-check)
- **All Habits:**
  - Switch tabs and open a habit.
  - Check that completed habits are green and the progress numbers and bars are right.
  - Check that an empty tab shows its message.
- **Notifications:**
  - Turn each reminder on and off. It should stay set after you leave and come back.
  - Change a time.
  - With no internet, check that the switch flips back and an alert appears.
- **Edit Profile:**
  - Change your name, country and state, then save. The success popup should take you back, and Profile should show the new name.
  - Try an empty name to see the red error.
  - Test with the keyboard open on a small phone.
- **Language:** pick another language. The app should switch, and the green card should move to the new language.
- **Both platforms:** check notch and home-bar spacing, and a long language such as German.

---

## Batch 3: Create Habit flow (approved)

**Screens:** Create Habit (the chooser opened by "+"), Category habit list, New / Edit regular habit, New / Edit one-time task

### What you will see

**Create Habit (chooser)**
- New header: round close (X) button and a centred title on the navy background.
- "Regular habit" and "One-time task" are gradient cards with a round tinted icon and a right arrow. They shrink slightly when tapped.
- The category section label is small, uppercase and muted, like the labels on Today.
- Category cards are gradient cards. Each keeps its own colour and icon in a round circle, followed by a right arrow.
- The pull-to-refresh spinner and the loading spinner are brand teal.

**Category habit list**
- Same header style, with a back button and the category name. A long name is shortened with "…".
- The "N habits" count is a small uppercase label.
- The habits sit in one gradient card with thin separators. Each icon sits in a round circle tinted with its colour, and each row has a right arrow.
- When a category has no habits, the message now has an icon above it.

**New / Edit regular habit**
- **Header:** round close (X) button, centred title, and "SAVE" as a pill on the right. The pill uses the colour you picked for the habit. While saving it shows a spinner and cannot be tapped again.
- **Sections:** the long single card is split into five cards, so each part is easy to find:
  1. Name and colour
  2. Goal (# of times / Time, plus the number)
  3. How often (Daily / Weekly / Monthly, with the days or counts)
  4. Time of day (Morning / Afternoon / Evening)
  5. Reminders
- **Chips:** all choice chips are grey when off and filled with your habit colour when on.
  - Weekday circles get a little smaller on narrow phones, so all seven always fit.
  - The time-of-day chips move onto a second line if a translation is long.
- **"Repeat every day":** the checkbox is slightly bigger and has rounded corners.
- **Reminders:** the switch uses your habit colour.
  - Each reminder time shows a clock in a tinted circle and a red delete button with a bigger tap area.
  - "Add reminder time" is a dashed button in your habit colour.
- **Keyboard:** on iOS the form now moves up when the keyboard opens. On both platforms, tapping a chip while the keyboard is open works on the first tap.

**New / Edit one-time task**
- Same header, Save pill, name/colour card and reminders card as above.
- The date is a tappable row in its own card: a calendar icon in a tinted circle, the date, and a right arrow. The date picker opens inside the same card.

**Screen readers:** colour swatches read the colour name. Chips report whether they are selected. The checkbox reports checked or unchecked. Each reminder's delete button reads "Remove 08:30 AM" (for example).

### New shared pieces (new files only)
- `src/components/habitForm/`, used by both forms so they always match:
  - `ChoiceChip`
  - `ColorSwatch`
  - `SavePill`
  - `ReminderRow` and `AddReminderButton`
- One new translation key, added to all 20 languages: `common.remove` ("Remove"). It is used only as the screen-reader label for removing a reminder.

### What did not change
- Every option, chip, switch and button is still there, in the same order, and does the same thing. That includes the Morning / Afternoon / Evening chips, which are still not saved (known bug **B8**).
- Saving, validation messages, the success popup and the return to Today (with the rating check) are unchanged.
- Date and time pickers open and behave exactly as before. On iOS they still have the known problem **B6**.
- What is sent to the server is unchanged.

### Bug found while working (reported, not fixed)
- **B24** (added to PLAN.md): the one-time task date is always shown with English month names, whatever the app language.

### Please test (FEATURES.md items to re-check)
- **Chooser:**
  - "+" on Today opens it, and X closes it.
  - Regular habit, One-time task and every category open the right screen.
  - Pull down to refresh.
- **Category list:**
  - The list loads, and tapping a habit opens New habit with the name filled in.
  - Pull to refresh.
  - Try a category with no habits, if one exists.
- **Regular habit:**
  - Create one. Change the colour (the Save pill, chips and switch follow it).
  - Switch # of times / Time and type a number.
  - Try Daily (untick some days, then use "Repeat every day"), Weekly and Monthly.
  - Add and remove reminders, then Save.
  - Edit an existing habit and check that all values are restored.
  - Test with the keyboard open on a small phone.
- **One-time task:** create one, pick a date, add and remove reminders, Save. Then edit it.
- **Both platforms:** check notch and home-bar spacing, a long language such as German, and a small screen.

---

## Batch 2: Stats and Habit Details (approved)

**Screens:** Stats (tab), Habit Details (opened by tapping a habit on Today or in All Habits)

The header and bottom tab bar on both screens are unchanged (they belong to the protected AppLayout).

### What you will see

**Stats**
- **Calendar card:** a gradient card with a thin border, like the Today habit cards.
  - The month arrows are round buttons that shrink when tapped. The month name sits in the middle and is shortened with "…" if it is very long.
  - Weekday names are small, uppercase and muted.
  - Day circles are slightly bigger and easier to read.
  - "All complete" days are solid green (the Today success green) with dark numbers. "Some complete" days have a green ring with a soft green fill.
  - The legend under the calendar uses the same green and wraps onto two lines if the text is long.
- **Motivation quote:** now in a soft teal card with a small sparkle icon.
- **Streak banner:**
  - Now uses the green brand gradient (the same as the Today "+" button) instead of blue.
  - The longest streak sits in a small dark pill with a gold trophy.
  - The round badge on the right now shows a flame instead of a star medal, the usual icon for streaks.
  - Very long numbers shrink to fit instead of overflowing.
- **Four number tiles:** gradient cards, each with its icon in a tinted circle (purple, green, amber, pink), a big number and a label.
- **Loading:** the spinner inside the calendar is brand teal.

**Habit Details**
- **Top bar:** Back, Edit and Archive are round 44-pt buttons, easier to tap. Archive is tinted red so it is clearly the destructive action.
  - Each button now has a screen-reader label (Go back / Edit / Archive).
- **Habit summary:** now a gradient card.
  - The icon circle and the "done" number use the habit's own colour, the same colour as its card on Today.
  - The name wraps instead of running off the screen.
- **Calendar, streak banner and number tiles:** look the same as on Stats. Completed days are green.

### New shared pieces (new files only)
- `src/components/stats/`, used by both screens so they always match:
  - `MonthSwitcher`: month title with previous and next buttons.
  - `StreakBanner`: the gradient streak card.
  - `StatTile`: one number tile.
- Two new translation keys, added to all 20 languages: `common.previousMonth` and `common.nextMonth`. They are only used as screen-reader labels for the month arrows.

### What did not change
- Changing the month still loads that month's data in the same way. The calendar still starts on the right weekday.
- Edit still opens the same edit screen (regular or one-time habit).
- Archive still asks for confirmation first. On success it shows the message and returns to Today.
- All numbers, streaks and percentages are calculated and shown exactly as before. Only their look changed.

### Please test (FEATURES.md items to re-check)
- **Stats:**
  - Move back and forward between months, including across a year (December to January).
  - Check that the right days are full green or ringed, and that the four numbers and both streaks match what you saw before.
  - Check that an error popup still appears with no internet.
- **Habit Details:**
  - Open a habit from Today and from All Habits.
  - Check the habit's colour, name and progress.
  - Change months.
  - Tap Edit (it opens the right edit screen) and Archive (it asks first, then returns to Today).
- **Both platforms:**
  - Check notch and home-bar spacing.
  - Try a long habit name and a long language such as German.

---

## Batch 1: Profile and Settings flow (approved)

**Screens:** Profile, Settings, Help, Change Password

### What you will see

**Profile**
- The name and email card is now a gradient card with a thin border, like the Today habit cards.
- "Edit" is a small blue pill button that shrinks slightly when you tap it.
- The menu is split into three cards so it is easier to scan:
  1. All Habits, Notifications, Change Language, Settings
  2. Try for free, with a gold crown, a gold "PRO" badge and a gold border
  3. Sign Out, in red
- Each icon sits in a round, softly tinted circle. Each row has a right arrow and shrinks slightly when tapped.
- The header and bottom tab bar are unchanged (they belong to the protected AppLayout).

**Settings**
- New header: round back button, centred title, navy background.
- All rows sit in one gradient card with thin separators. Each icon is in a tinted circle, using the Today colours.
- The Sound and Vacation Mode switches now use the brand teal colour when on. While a change is saving, a small spinner appears next to the switch, and the switch is greyed out until the save finishes. Before, the switch was hidden while saving.
- Change Password, Help, Privacy Policy, Rate Us and Share App now show a right arrow, so it is clear they open something.
- The first loading spinner is now brand teal.

**Help**
- Same header as Settings.
- The info card at the top is a gradient card with a blue help icon in a tinted circle.
- "Contact" is a small uppercase section label.
- Email and Website are two rows in one card, each with its icon, the address underneath and a right arrow.
- Messages (for example "cannot open email") use the Today-style popup.

**Change Password**
- Same header as Settings.
- The info card at the top is a gradient card with a lock icon in a tinted circle.
- The three password fields use the new input style: rounded, dark, with the label above.
- Each eye button now has a screen-reader label (Show / Hide) and a bigger tap area.
- The "Update Password" button uses the green brand gradient. It shows a spinner while saving and cannot be tapped twice.
- Success and error messages use the Today-style popup.
- The keyboard still pushes the form up on iOS, and tapping outside the fields still works while the keyboard is open.

### Small change to a shared building block
- `MenuRow` (new in the theme batch) no longer cuts text off after two lines. Long translations, such as the Vacation Mode description, now wrap in full.

### What did not change
- Every button, switch, link and menu item is still there, in the same order, doing the same thing.
- Sign Out still shows the same confirmation dialog.
- Settings still saves Sound and Vacation Mode the same way. If saving fails, the switch still flips back.
- The Settings error popup is still not shown (known bug **B23** in PLAN.md). It is reported, not fixed.

### Please test (FEATURES.md items to re-check)
- **Profile:** your name and email show. Edit opens Edit Profile. All Habits, Notifications, Change Language, Settings and Try for free open the right screens. Sign Out asks first and then logs out.
- **Settings:** the Sound and Vacation Mode switches save, and stay set after you leave and come back. Change Password and Help open. Privacy Policy and Rate Us open the browser or store. Share App opens WhatsApp.
- **Help:** Email opens the mail app. Website opens the browser.
- **Change Password:** the eye buttons show and hide each field. Empty or mismatched fields show an error popup. A correct change shows success. The button is disabled while saving. Test with the keyboard open on a small phone.
- **Both platforms:** check notch and home-bar spacing, and test a long language such as German or Russian.
