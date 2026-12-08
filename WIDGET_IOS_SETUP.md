# iOS widget setup (Xcode steps)

These steps add the **HabitlyWidget** extension and connect it to the app through the App Group:
- **Home Screen widgets** (small, medium, large): iOS 15.1+.
- **Lock Screen widgets** (circular, rectangular, inline): iOS 16+ only. On iOS 15 they are simply not offered.

**What is already written:**
- the widget sources (`ios/HabitlyWidgetSources/`)
- the shared snapshot reader (`ios/Shared/`)
- the app-side bridge (`ios/HabitlyUI/WidgetBridge/`)
- the `habitly://` deep links (Info.plist, AppDelegate, `src/services/deepLinks.ts`)

You need a Mac with **Xcode 15 or newer**; Xcode 16 is recommended. Work in `ios/HabitlyUI.xcworkspace`, never in the `.xcodeproj`.

**Values used below:**

| | Value |
|---|---|
| Team | Kegistech (`6G9482229X`) |
| App bundle ID | `com.kegistech.habitly` |
| Widget bundle ID | `com.kegistech.habitly.HabitlyWidget` |
| App Group | `group.com.kegistech.habitly` |
| Minimum iOS (app and widget) | **15.1** |
| Version / build (must match the app) | **2.0.0 / 10** today |

---

## 1. Apple Developer portal

**Skip this section if your Apple ID has the Admin or App Manager role:** Xcode's automatic signing creates all of this in steps 4 and 6.

1. Go to developer.apple.com → Certificates, IDs & Profiles → **Identifiers** → **+** → **App Groups**.
   - Description: `Habitly shared`.
   - Identifier: `group.com.kegistech.habitly`.
2. Open **Identifiers** → `com.kegistech.habitly`:
   - Tick **App Groups** → **Configure** → select `group.com.kegistech.habitly` → **Save**.
   - Keep Push Notifications and In-App Purchase as they are.
3. **Identifiers** → **+** → **App IDs** → **App**:
   - Description: `Habitly Widget`.
   - Bundle ID (Explicit): `com.kegistech.habitly.HabitlyWidget`.
   - Tick **App Groups**, then configure it with the same group.
4. **Profiles** (only if you use manual signing): create development and App Store profiles for **both** IDs. Re-download the app's profiles, because the App Group changes them.

## 2. Create the widget target

1. Open `ios/HabitlyUI.xcworkspace`.
2. **File → New → Target… → iOS → Widget Extension → Next.**
3. Fill in:
   - **Product Name:** `HabitlyWidget`
   - **Team:** Kegistech
   - **Bundle Identifier:** check it shows `com.kegistech.habitly.HabitlyWidget`
   - **Untick** "Include Live Activity", "Include Control" (Xcode 16) and "Include Configuration App Intent".
   - **Project:** HabitlyUI. **Embed in Application:** HabitlyUI.
4. **Finish**. When asked "Activate HabitlyWidget scheme?", click **Activate**. You can switch back to the HabitlyUI scheme later.

Xcode creates an `ios/HabitlyWidget/` folder with Swift files, `Assets.xcassets` and `Info.plist`.

## 3. Put in the Habitly widget code

1. In the Project navigator, open the new **HabitlyWidget** folder.
2. Select the generated `HabitlyWidget.swift` and `HabitlyWidgetBundle.swift` (plus `AppIntent.swift`, `HabitlyWidgetLiveActivity.swift` or `HabitlyWidgetControl.swift` if they exist) → right-click → **Delete → Move to Trash**.
3. **Keep** `Assets.xcassets` and `Info.plist`.
4. In Finder, **move** every file from `ios/HabitlyWidgetSources/` into `ios/HabitlyWidget/`:
   - `HabitlyWidget.swift`
   - `HabitlyWidgetViews.swift`
   - `HabitlyLockScreenWidget.swift`
   - `WidgetPalette.swift`
   - `Localizable.xcstrings`
   - `PrivacyInfo.xcprivacy`

   Then delete the empty `HabitlyWidgetSources` folder.
5. Back in Xcode:
   - **Blue folder icon** on `HabitlyWidget` (Xcode 16 synchronized folder): the files appear by themselves.
   - **Yellow folder icon** (classic group): drag the 6 files from Finder onto the `HabitlyWidget` group → tick **Copy items if needed: off** and **Add to targets: HabitlyWidget only** → Finish.
6. Click `PrivacyInfo.xcprivacy` → File inspector (right panel) → **Target Membership**: only **HabitlyWidget** ticked.

## 4. Shared and bridge files (both targets)

Skip any file that is already in the project from phase 2.

1. Drag `ios/Shared` into the Project navigator under the **HabitlyUI** project root:
   - Choose **Create groups**.
   - **Add to targets:** tick **HabitlyUI** *and* **HabitlyWidget**.
2. Drag `ios/HabitlyUI/WidgetBridge` onto the **HabitlyUI** group:
   - Choose **Create groups**.
   - **Add to targets: HabitlyUI only.**
   - If Xcode offers a bridging header, click **Don't Create**.
3. Check the target membership:

   | File | Target membership |
   |---|---|
   | `Shared/WidgetSnapshot.swift` | HabitlyUI ✔ and HabitlyWidget ✔ |
   | `WidgetBridge/HabitlyWidgetBridge.swift` | HabitlyUI only |
   | `WidgetBridge/HabitlyWidgetBridge.m` | HabitlyUI only |

4. Not a widget file, but added the same way: drag `ios/HabitlyUI/Review` (store rating popup, `HabitlyReview.swift` + `.m`) onto the **HabitlyUI** group → **Create groups** → **Add to targets: HabitlyUI only.**

## 5. Widget target settings

Select the project → **TARGETS → HabitlyWidget**.

1. **General → Minimum Deployments → iOS: `15.1`.** Xcode sets the newest iOS by default, which would hide the widget on older phones. Newer APIs are gated in code (`containerBackground` runs on iOS 17+ only).
2. **General → Identity:**
   - **Version:** `2.0.0`.
   - **Build:** `10`.
   - These must always equal the app's. Raise both together for each release.
3. **Signing & Capabilities → All:**
   - Tick **Automatically manage signing**.
   - **Team:** Kegistech.
   - Bundle Identifier: `com.kegistech.habitly.HabitlyWidget`.
4. **Build Settings** (search for each):
   - **iOS Deployment Target** = `15.1` for Debug and Release.
   - **Swift Language Version** = Swift 5.

## 6. App Group on both targets

Today the **app's Debug configuration has no entitlements file** (only Release has `HabitlyUI/HabitlyUIRelease.entitlements`). Fix that first, so the App Group applies to Debug and Release alike:

1. **TARGETS → HabitlyUI → Build Settings**, search **Code Signing Entitlements**.
2. Set **Debug** to `HabitlyUI/HabitlyUIRelease.entitlements` (the same file Release uses).

Then add the App Group:

3. **TARGETS → HabitlyUI → Signing & Capabilities**:
   - Choose the **All** tab, not Debug or Release.
   - Click **+ Capability** → **App Groups**.
   - Click **+** → `group.com.kegistech.habitly`, and make sure its tick box is on.
4. **TARGETS → HabitlyWidget → Signing & Capabilities → All** → **+ Capability** → **App Groups**:
   - Tick the **same** `group.com.kegistech.habitly`.
   - Xcode creates `HabitlyWidget/HabitlyWidget.entitlements`.
5. Check:
   - `HabitlyUIRelease.entitlements` now has `com.apple.security.application-groups` with the group, and still has `aps-environment`.
   - The widget's entitlements file has the same group.
   - If the group shows in **red**, the portal step is missing, or your role can't create groups (section 1).

## 7. CocoaPods and build phases

1. In Terminal: `cd ios && bundle exec pod install`.
   - The widget needs no pods. If the Podfile ever gets a `target 'HabitlyWidget'` block, remove it.
2. Build the **HabitlyUI** scheme (⌘B).
3. **If you get "Cycle inside HabitlyUI; building could produce unreliable results":**
   - Go to **TARGETS → HabitlyUI → Build Phases**.
   - Drag **Embed Foundation Extensions** (older Xcode: "Embed App Extensions") up, so it sits right after **Link Binary With Libraries** and before all the `[CP] …` and script phases.
   - Build again.

## 8. Run and check

1. Run the **HabitlyUI** scheme on a device or simulator. Sign in.
2. Go to the Home Screen → long-press → **Edit → Add Widget** (iOS 17+), or **+** (iOS 15–16) → **Habitly** → add Small, Medium and Large.
3. **Check each state:**

   | Situation | Expected widget | Tap opens |
   |---|---|---|
   | Pro user with open habits | Ring and "x/y done" with streak; medium shows up to 3 pending; large shows up to 6 habits, a bar and the week | Today |
   | Pro, all habits done | "All habits done today" (green check) | Today |
   | Pro, no habits today | "Add your first habit" | Today |
   | Free user | "Pro required" + "Tap to upgrade", **no habit data** | Paywall |
   | Signed out | "Open Habitly to get started" | App (normal sign-in) |
   | After midnight, app not opened | "Open Habitly to update" | Today |
   | Widget gallery / placeholder | Sample data (Pro look) | — |

4. **Also check:**
   - **Light and dark mode:** Settings → Display & Brightness.
   - **Long habit names:** a name of 60+ characters must be cut with "…" without breaking the layout.
   - **Large text:** Settings → Accessibility → Larger Text.
   - **Language:** the widget follows the **phone's** language. All 19 app languages are included.
   - **Older iOS:** an **iOS 15** or 16 simulator. The widget has no container background API there, and must still look right.
   - **Deep links without a widget:**
     - `xcrun simctl openurl booted habitly://subscription` opens the paywall.
     - `xcrun simctl openurl booted habitly://today` opens Today.
     - With the app closed, it first passes Splash.
5. **Lock Screen (iOS 16+ device or simulator):**
   - Lock the phone → long-press the Lock Screen → **Customize → Lock Screen** → tap the widget area under the clock → **Habitly** → add **Circular** and **Rectangular**. Tap the date above the clock to add **Inline**.

   | Situation | Circular | Rectangular | Inline |
   |---|---|---|---|
   | Pro, open habits | Ring with "2/5" | "Up next", next habit name, progress bar "2/5" | 🔥 6 · 3 left |
   | Pro, all done | Full ring with ✓ | ✓ All done + full bar | 🔥 6 · All done |
   | Pro, no habits | ＋ | ＋ Add a habit | Add a habit |
   | Free user | 🔒 Pro | 🔒 Pro required / Tap to upgrade | 🔒 Pro required |
   | Signed out / out of date | ↻ | ↻ Open Habitly | Open Habitly |

   - **Tap:** a free user's widget opens the **paywall** after unlocking; a Pro widget opens **Today**.
   - **Privacy:** Settings → Face ID & Passcode → under "Allow access when locked", turn off **Lock Screen widget data** (wording varies by iOS version) → lock the phone. The habit name in the rectangular widget must be hidden (redacted). The counts stay visible.
   - **Tints:** try a few Lock Screen colour filters and photo backgrounds. Everything must stay readable in the single tint the system applies.
   - **Long names:** a 60+ character habit name must be cut to one line.
   - **iOS 15:** on an iOS 15 simulator, the Home Screen widgets still work, and no Lock Screen widget is listed.
6. **Archive** (Product → Archive) once to confirm both targets sign for distribution.

## Troubleshooting

| Problem | Fix |
|---|---|
| Widget always shows "Open Habitly to get started" | The App Group is missing on one target, or the IDs differ. Check section 6. In a debug build, look for `[widgets] could not save snapshot` / `E_NO_APP_GROUP` in the Metro log. |
| Widget not listed in the gallery | The deployment target of the widget is above the device's iOS (section 5, step 1), or the scheme was not rebuilt after adding the target. |
| Build error `@main` defined twice | A generated `HabitlyWidgetBundle.swift` is still in the target (section 3, step 2). |
| Strings show keys like `all_done` | `Localizable.xcstrings` is not in the HabitlyWidget target. |
| Tap on widget does nothing in the app | Check that `habitly` is under Info → URL Types of the HabitlyUI target, and that `AppDelegate.swift` has the `open url` method. |
