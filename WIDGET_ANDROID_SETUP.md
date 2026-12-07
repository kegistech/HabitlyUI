# Android widget setup and testing

The Habitly **Today** widget for the Android home screen. It is built with **Jetpack Glance** (`androidx.glance:glance-appwidget:1.1.1`) and has the same content, states and taps as the iOS widget.

No manual Android Studio steps are needed. A normal `npm run android` (or a release build) includes the widget. After pulling these changes, do a **full native rebuild**; reloading Metro is not enough.

## Why Glance, and what it added

Glance works with this project:
- **Kotlin:** the project uses Kotlin 2.1.20, so the Compose compiler plugin is the matching `org.jetbrains.kotlin:compose-compiler-gradle-plugin:2.1.20`.
- **Compose runtime:** already in the app through RevenueCat's paywall UI.
- **Android versions:** minSdk 24 is supported.

Build changes:

| File | Change |
|---|---|
| `android/build.gradle` | `classpath` for the Kotlin Compose compiler plugin (same version as Kotlin) |
| `android/app/build.gradle` | `apply plugin: "org.jetbrains.kotlin.plugin.compose"` and `implementation 'androidx.glance:glance-appwidget:1.1.1'` |

If Glance is ever rejected, the same layouts can be rebuilt with classic `RemoteViews` XML. The snapshot, updater and receivers would stay as they are.

## Files

| File | What it does |
|---|---|
| `widget/HabitlyGlanceWidget.kt` | The widget: picks a state, picks a layout from the current size, sets colours and taps |
| `widget/WidgetDisplay.kt` | The states (same rules and order as iOS) and the deep links |
| `widget/HabitlyWidgetReceivers.kt` | Three picker entries (small 2×2, medium 4×2, large 4×4) sharing one widget |
| `widget/RingRenderer.kt` | Draws the progress ring as a small bitmap, tinted for light/dark mode |
| `widget/WidgetUpdater.kt` | Redraws placed widgets and sets the midnight alarm |
| `widget/WidgetTimeChangeReceiver.kt` | Midnight, time zone and clock changes → redraw |
| `res/xml/habitly_widget_*_info.xml` | Widget sizes, resizing, categories, no periodic updates |
| `res/values*/widget_strings.xml` | Widget texts in all 19 app languages (generated from the iOS table) |
| `res/values/widget_colors.xml`, `res/values-night/widget_colors.xml` | Background colours for light and dark mode |
| `res/drawable/widget_*.xml` | Background, pill, dot and icons (white, tinted in code) |
| `res/layout/widget_preview_*.xml` | Picker previews on Android 12+ (sample text, no user data) |
| `AndroidManifest.xml` | The three receivers, and a `habitly://` link filter on `MainActivity` |

## How it behaves

**States** (same as iOS):

| Situation | Widget | Tap opens |
|---|---|---|
| Pro, open habits | Ring, "x/y done", streak. Medium: date and up to 3 pending habits. Large: up to 6 habits, a progress bar and the week | Today |
| Pro, all done | "All habits done today" (green) | Today |
| Pro, no habits today | "Add your first habit" | Today |
| Free user | "Pro required" + "Tap to upgrade", **no habit data** | Paywall |
| Signed out / no data | "Open Habitly to get started" | App (normal sign-in) |
| New day, or a different time zone, app not opened | "Open Habitly to update" | Today |

**Layout follows size.** The layout is picked from the widget's real size, so any entry can be resized into another layout:
- narrower than 220 dp → small
- 220 dp or wider → medium
- 220 dp or wider *and* 220 dp or taller → large

Medium and large show fewer habit rows when the launcher makes the widget short, so nothing is cut off.

**Light and dark mode** follow the phone's setting:
- On **Android 12+** the colours switch at once.
- On **Android 7–11** they switch at the next redraw (the next app change, or midnight).

**Battery.** There are no periodic updates (`updatePeriodMillis = 0`), no WorkManager and no network use in the widget. The widget redraws only when:
- the app writes new data (add, edit, delete, complete, undo, Pro change, app open)
- the time zone or clock changes
- **once after local midnight**, through an *inexact, non-waking* alarm. The redraw happens when the phone next wakes, and the widget then shows "Open Habitly to update".

**Long names** end with "…" on one line.

**Language** follows the phone's language.

## Lock screen: only where the device supports it

The widget declares `widgetCategory="home_screen|keyguard"`. That is **only a permission to be placed there**; most phones never offer it:

| Device | Lock screen widgets? |
|---|---|
| Android 5–14 phones (stock Android, Samsung, Xiaomi, etc.) | **No.** Third-party lock screen widgets do not exist there. |
| Android 4.2–4.4 | Yes, but this app's minimum is Android 7, so it doesn't apply. |
| Some Android 15+ tablets and Pixel devices (lock screen "hub" / communal widgets, when the maker enables it) | **Possibly.** The widget can then be added from the lock screen widget list. |
| Samsung Good Lock / launcher-specific features | Depends on the maker. Not guaranteed. |

**When it does run on a lock screen or hub**, the widget hides habit names (like iOS privacy mode) and shows only counts ("3 left"), the ring, the streak and the week. Taps still need the phone to be unlocked before the app opens.

**Do not promise lock screen widgets on Android** in store text or in the app.

## Test checklist

Build and install: `npm run android` (debug) and, once, a **release** build (R8 is on in release).

**1. Add the widgets**
- Long-press the home screen → **Widgets** → **Habitly**.
- Add the small, medium and large widgets.
- **Check:** the picker shows the three entries with a name and description. On Android 12+ there is a preview.

**2. States** (sign in with a Pro test account, then a free one):
- Go through every row of the state table above.
- **Free user:** no habit names or counts are visible anywhere.

**3. Updates without opening the widget**
- Complete a habit in the app, then go home. The widget changes within a few seconds.
- Undo it. The widget changes back.
- Add, edit and delete a habit. The widget follows each change.
- Buy Pro in the sandbox, or let a test subscription lapse. The widget unlocks or locks.

**4. Midnight**
- Turn off automatic time → set the clock to 23:58 → wait past midnight with the app closed.
- **Check:** the widget shows "Open Habitly to update", not yesterday's ticks.
- Open the app. The new day appears.

**5. Time zone**
- Change the time zone in Settings with the app closed.
- **Check:** the widget shows "Open Habitly to update".

**6. Resize**
- Long-press a widget → drag the handles.
- **Check:** small grows into medium, then large, and shrinks back. Nothing overlaps or is cut off.

**7. Light and dark mode**
- Toggle dark theme in quick settings.
- **Check:** Android 12+ switches at once. Android 7–11 switches after the next app change.
- Text stays readable in both.

**8. Long names and large text**
- Use a habit name of 60+ characters. It must end with "…".
- Set Settings → Display → font size to the largest. The layout must not break.

**9. Language**
- Switch the phone to German, Japanese and Hindi.
- **Check:** the widget texts and dates change.

**10. Taps**
- A Pro widget opens Today. A locked widget opens the paywall.
- Test with the app closed (it passes Splash first) and with the app in the background.
- Without a widget:
  - `adb shell am start -a android.intent.action.VIEW -d "habitly://subscription"` opens the paywall.
  - `adb shell am start -a android.intent.action.VIEW -d "habitly://today"` opens Today.

**11. Launchers:** check at least the Pixel Launcher, Samsung One UI Home, and one third-party launcher (Nova or Microsoft Launcher), plus one Android 7–9 device or emulator. On each:
- the corners are rounded (on Android 12+ the launcher may round them itself)
- the background shows
- resizing works
- taps work

**12. Signed out**
- Sign out.
- **Check:** every widget shows "Open Habitly to get started" with no data.

**13. Reboot**
- Reboot the phone.
- **Check:** the widget still shows the last data. The day check still works: "Open Habitly to update" after midnight.

**14. Lock screen** (only on a device that offers lock screen or hub widgets):
- Add the widget there.
- **Check:** no habit names show, only counts. A tap asks to unlock first.

## Troubleshooting

| Problem | Fix |
|---|---|
| Widget always shows "Open Habitly to get started" | Open the app and sign in once; the app writes the data on open. In debug builds, check Metro for `[widgets]` warnings. |
| Widget not in the picker | Uninstall and reinstall (launchers cache the widget list), then rebuild natively. |
| Widget doesn't change after completing a habit | Make sure the build is native-rebuilt with the bridge module. `adb logcat -s HabitlyWidget` shows update errors. |
| Tap opens the app but not the right screen | Check the `habitly` intent filter on `MainActivity` and `src/services/deepLinks.ts`. |
