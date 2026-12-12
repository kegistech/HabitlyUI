import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import FirebaseCore
import FirebaseMessaging
import UserNotifications

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate, MessagingDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?
  // Kept for SceneDelegate, which starts React Native once the window scene exists
  var launchOptions: [UIApplication.LaunchOptionsKey: Any]?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    
    // ============================================
    // STEP 1: Initialize Firebase (SAFELY)
    // ============================================
    if FirebaseApp.app() == nil {
      FirebaseApp.configure()
    }

    // ============================================
    // STEP 2: Configure APNs & Notification Delegates
    // ============================================
    UNUserNotificationCenter.current().delegate = self
    Messaging.messaging().delegate = self

    // Register application for remote notifications via APNs
    application.registerForRemoteNotifications()

    // ============================================
    // STEP 3: React Native Setup
    // ============================================
    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory
    self.launchOptions = launchOptions

    // The window and React Native are started in SceneDelegate (UIScene life cycle,
    // required by the iOS 27 SDK; apps without it fail to launch).

    return true
  }

  // ============================================
  // UIScene life cycle: one window scene, handled by SceneDelegate
  // ============================================
  func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    let configuration = UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
    configuration.delegateClass = SceneDelegate.self
    return configuration
  }

  // ============================================
  // STEP 4: APNs Token Registration Handler
  // ============================================
  func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
  ) {
    // Explicitly pass APNs token to Firebase Messaging
    Messaging.messaging().apnsToken = deviceToken
  }

  func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
  ) {
    print("Failed to register for remote notifications: \(error.localizedDescription)")
  }

  // ============================================
  // STEP 5: Firebase Messaging Delegate
  // ============================================
  func messaging(_ messaging: Messaging, didReceiveRegistrationToken fcmToken: String?) {
    if let token = fcmToken {
      print("FCM Token Generated: \(token)")
    }
  }

  // ============================================
  // Deep links (habitly://today, habitly://subscription from the widgets)
  // ============================================
  func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    return RCTLinkingManager.application(app, open: url, options: options)
  }

  // ============================================
  // STEP 6: Foreground Notification Handling
  // ============================================
  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    // Allow notifications to display while app is in foreground
    completionHandler([.banner, .sound, .badge])
  }
}

// ============================================
// Scene Delegate (creates the window and starts React Native)
// ============================================
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let appDelegate = UIApplication.shared.delegate as? AppDelegate,
          let factory = appDelegate.reactNativeFactory else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window

    // With scenes, a link that cold-starts the app (habitly://today, habitly://subscription,
    // habitly://stats) arrives here instead of in launchOptions. Put it back under the
    // launch-options URL key so React Native's Linking.getInitialURL() still returns it.
    var launchOptions = appDelegate.launchOptions ?? [:]
    if let url = connectionOptions.urlContexts.first?.url {
      launchOptions[.url] = url
    }

    factory.startReactNative(
      withModuleName: "HabitlyUI",
      in: window,
      launchOptions: launchOptions
    )
  }

  // Links opened while the app is running (widget taps) arrive here with scenes.
  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    guard let url = URLContexts.first?.url else { return }
    _ = RCTLinkingManager.application(UIApplication.shared, open: url, options: [:])
  }
}

// ============================================
// React Native Delegate
// ============================================
class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
