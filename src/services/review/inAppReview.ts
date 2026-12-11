/**
 * Thin wrapper around the native `HabitlyReview` module: the stores' own review popup
 * (Google Play In-App Review on Android, StoreKit on iOS). The user rates and writes the review
 * without leaving the app.
 *
 * The stores decide whether the popup really appears (quotas, already reviewed, sideloaded
 * builds...), and they never tell the app. `true` only means the request was handed over.
 * Safe when the native module is missing (for example before the iOS files are in Xcode).
 */
import { NativeModules, TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

interface ReviewModule extends TurboModule {
  requestReview(): Promise<boolean>;
}

const MODULE_NAME = 'HabitlyReview';

const getModule = (): ReviewModule | null => {
  try {
    return (TurboModuleRegistry.get<ReviewModule>(MODULE_NAME) ??
      (NativeModules[MODULE_NAME] as ReviewModule | undefined) ??
      null) as ReviewModule | null;
  } catch {
    return null;
  }
};

export const isInAppReviewAvailable = (): boolean => getModule() !== null;

export const requestInAppReview = async (): Promise<boolean> => {
  const mod = getModule();
  if (!mod) {
    return false;
  }
  try {
    return await mod.requestReview();
  } catch (e) {
    if (__DEV__) {
      console.warn('[review] request failed', e);
    }
    return false;
  }
};
