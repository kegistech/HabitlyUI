import React, { useEffect, useState, useRef } from 'react';
import { StatusBar, StyleSheet, AppState, AppStateStatus, Platform } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Purchases from 'react-native-purchases';
import './localization/i18n';
import RootNavigator from './navigation/RootNavigator';
import { APP_LAYOUT_ROUTES } from './navigation/appLayoutRoutes';
import WidgetPromoHost from './components/widgetPromo/WidgetPromoHost';
import { SubscriptionProvider } from './context/SubscriptionContext';
import { API_KEY } from './constants/revenuecat';
import { getUserId } from './services/commonAPIs';
import {
  requestNotificationPermission,
  createNotificationChannels,
  syncFCMTokenWithBackend,
  setupNotificationListeners,
} from './services/notificationService';
import { Settings } from 'react-native-fbsdk-next';
import { notifyWidgetRouteChange, startWidgetSync } from './services/widgets/widgetSync';
import { notifyDeepLinkRouteChange, startDeepLinks } from './services/deepLinks';
import { notifyReviewRouteChange, registerReviewDevMenu } from './services/review/reviewPrompt';
import { startReviewMoments } from './services/review/reviewMoments';
import WeeklyReportHost from './components/stats/WeeklyReportHost';
import { useActivityPing } from './hooks/useActivityPing';
import { openInitialNotificationLink } from './services/stats/weeklyReport';

// Create Navigation Reference
export const navigationRef = createNavigationContainerRef();

const App = (): React.JSX.Element => {
  const [isReady, setIsReady] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);
  const routeNameRef = useRef<string | undefined>(undefined);
  // Only for the root background colour below (iOS status-bar strip)
  const [visibleRouteName, setVisibleRouteName] = useState<string | undefined>(undefined);

  // Daily activity ping (once per local day, silent; see services/activity/activityPing.ts)
  useActivityPing(navigationRef);

  /**
   * Helper to sync User ID & FCM Token across RevenueCat and Backend
   */
  const syncUserSessionAndToken = async (): Promise<void> => {
    try {
      const userId = await getUserId();
      const isValidUserId =
        userId && userId !== 'null' && userId !== 'undefined' && userId !== '';

      if (isValidUserId) {
        // Identify user in RevenueCat if logged in
        if (API_KEY) {
          await Purchases.logIn(userId.toString());
        }
        // Sync FCM Token
        await syncFCMTokenWithBackend();
      }
    } catch (error) {
      if (__DEV__) {
        console.error('Failed to sync user session and token:', error);
      }
    }
  };

  /**
   * Callback fired every time user navigates between screens
   */
  const handleNavigationStateChange = async () => {
    if (!navigationRef.isReady()) return;

    const previousRouteName = routeNameRef.current;
    const currentRoute = navigationRef.getCurrentRoute() as { name: string } | undefined;
  const currentRouteName = currentRoute?.name;

    if (previousRouteName !== currentRouteName) {
      routeNameRef.current = currentRouteName;
      setVisibleRouteName(currentRouteName);
      // Home/lock screen widgets: clear on sign-out, refresh after sign-in
      notifyWidgetRouteChange(currentRouteName);
      // Widget taps (habitly://...) open once Splash has finished
      notifyDeepLinkRouteChange();
      // Store rating popup after a habit save (rules in services/review/reviewPrompt.ts)
      notifyReviewRouteChange(currentRouteName);

      // When transitioning into main app screens post-login/signup
      if (currentRouteName && currentRouteName !== 'Login' && currentRouteName !== 'SignUp') {
        await syncUserSessionAndToken();
      }
    }
  };

  useEffect(() => {
    // Initialize Meta SDK configuration
    Settings.initializeSDK();
    
    // Optional: Auto-log app events (like app activation)
    Settings.setAdvertiserTrackingEnabled(true);
  }, []);
  
  useEffect(() => {
    const initApp = async () => {
      try {
        // 1. Initial RevenueCat Configuration
        const userId = await getUserId();
        const isValidUserId = userId && userId !== 'null' && userId !== 'undefined' && userId !== '';
        if (isValidUserId && API_KEY) {
          Purchases.configure({ apiKey: API_KEY, appUserID: userId.toString() });
        } else if (API_KEY) {
          Purchases.configure({ apiKey: API_KEY });
        }

        // Keep home/lock screen widgets in sync (no-op until the native widget module is installed)
        startWidgetSync();
        registerReviewDevMenu();
        // Store rating at the "all habits done today" moment (read-only API watcher)
        startReviewMoments();

        // 2. Setup Push Notification System & Listeners
        const granted = await requestNotificationPermission();
        if (granted) {
          await createNotificationChannels();
          cleanupRef.current = setupNotificationListeners();
        }

        // 3. Sync immediately on cold-boot if user is already logged in
        await syncUserSessionAndToken();

        setIsReady(true);
      } catch (error) {
        if (__DEV__) {
          console.error('Initialization error:', error);
        }
        setIsReady(true);
      }
    };

    initApp();

    // 4. Listen for App coming to Foreground from Background
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        await syncUserSessionAndToken();
      }
    };

    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      if (cleanupRef.current) cleanupRef.current();
      appStateSubscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <SubscriptionProvider>
        <NavigationContainer
          ref={navigationRef}
          onReady={() => {
            if (navigationRef.isReady()) {
           const currentRoute = navigationRef.getCurrentRoute() as { name: string } | undefined;
            routeNameRef.current = currentRoute?.name;
            setVisibleRouteName(currentRoute?.name);
            notifyWidgetRouteChange(currentRoute?.name);
            notifyReviewRouteChange(currentRoute?.name);
            startDeepLinks(navigationRef);
            // Weekly report notification tapped while the app was closed -> Stats
            openInitialNotificationLink();
            }
          }}
          onStateChange={handleNavigationStateChange}
        >
          <SafeAreaView
            style={[
              styles.safeAreaContainer,
              // iOS: the AppLayout screens (Today, Stats, Profile, HabitDetails) are navy
              // up to the top edge; the white strip only stays on the other screens.
              Platform.OS === 'ios' &&
                visibleRouteName !== undefined &&
                APP_LAYOUT_ROUTES.has(visibleRouteName) &&
                styles.safeAreaContainerAppLayout,
            ]}
            edges={['top', 'left', 'right']}
          >
            {isReady && <RootNavigator />}
          </SafeAreaView>
          {/* Day 2 widget promo sheet (over Today; Today's own files are unchanged) */}
          {isReady && <WidgetPromoHost navigationRef={navigationRef} />}
          {/* Weekly report setting (Pro), sent to the server at start and on Pro changes */}
          {isReady && <WeeklyReportHost />}
        </NavigationContainer>
      </SubscriptionProvider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  safeAreaContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  safeAreaContainerAppLayout: { backgroundColor: '#0F172A' },
});

export default App;