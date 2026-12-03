import { Platform, Vibration } from 'react-native';

/**
 * Light tap feedback.
 * Android: a very short vibration. iOS: no-op, because RN's built-in Vibration
 * can't do a light impact (it always plays a full ~400ms buzz).
 * To get real iOS haptics, install `react-native-haptic-feedback` (needs pod install)
 * and call `trigger('impactLight')` here — every caller goes through this function.
 */
export const lightHaptic = (): void => {
  if (Platform.OS === 'android') {
    Vibration.vibrate(12);
  }
};
