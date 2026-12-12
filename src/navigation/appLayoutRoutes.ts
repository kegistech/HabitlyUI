// Screens drawn inside AppLayout (navy header with its own top safe-area spacer).
// Used on iOS by App.tsx (navy status-bar strip) and RootNavigator (top inset
// already applied by the root SafeAreaView). Add a route here if a new screen
// wraps itself in AppLayout.
export const APP_LAYOUT_ROUTES: ReadonlySet<string> = new Set([
  'Dashboard',
  'Stats',
  'Profile',
  'HabitDetails',
]);
