import { Platform } from 'react-native';

/**
 * The store version of this build, sent with the daily activity ping (POST api/activity/ping).
 * No device-info library is installed, so the numbers are kept here.
 * KEEP IN SYNC when releasing: Android `versionName` in android/app/build.gradle,
 * iOS `MARKETING_VERSION` of the HabitlyUI target in Xcode.
 */
export const APP_VERSION: string = Platform.select({ ios: '2.0.1', android: '2.7', default: '' }) ?? '';
