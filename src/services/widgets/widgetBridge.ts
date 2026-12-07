/**
 * Thin wrapper around the native `HabitlyWidgetBridge` module.
 * - iOS: writes to the App Group `group.com.kegistech.habitly` and reloads WidgetKit timelines.
 * - Android: writes to SharedPreferences `habitly_widget` and asks installed widgets to redraw.
 *
 * Every call is safe when the native module is not installed yet (for example before the
 * Xcode steps in WIDGET_PLAN.md are done): it simply does nothing.
 */
import { NativeModules, TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

import type { WidgetSnapshot } from './widgetSnapshot';

interface WidgetBridgeModule extends TurboModule {
  setSnapshot(json: string): Promise<boolean>;
  clearSnapshot(): Promise<boolean>;
  getSnapshot(): Promise<string | null>;
  getInstalledWidgetCount?(): Promise<number>;
  /** Android only. */
  isPinSupported?(): Promise<boolean>;
  /** Android only. */
  requestPin?(size: string): Promise<boolean>;
}

const MODULE_NAME = 'HabitlyWidgetBridge';

const getModule = (): WidgetBridgeModule | null => {
  try {
    return (TurboModuleRegistry.get<WidgetBridgeModule>(MODULE_NAME) ??
      (NativeModules[MODULE_NAME] as WidgetBridgeModule | undefined) ??
      null) as WidgetBridgeModule | null;
  } catch {
    return null;
  }
};

const logDev = (message: string, error?: unknown) => {
  if (__DEV__) {
    console.warn(`[widgets] ${message}`, error ?? '');
  }
};

export const isWidgetBridgeAvailable = (): boolean => getModule() !== null;

export const writeWidgetSnapshot = async (snapshot: WidgetSnapshot): Promise<boolean> => {
  const mod = getModule();
  if (!mod) {
    return false;
  }
  try {
    return await mod.setSnapshot(JSON.stringify(snapshot));
  } catch (e) {
    logDev('could not save snapshot', e);
    return false;
  }
};

export const clearWidgetSnapshot = async (): Promise<boolean> => {
  const mod = getModule();
  if (!mod) {
    return false;
  }
  try {
    return await mod.clearSnapshot();
  } catch (e) {
    logDev('could not clear snapshot', e);
    return false;
  }
};

/** Reads back the stored snapshot (for debugging); `null` when missing or unreadable. */
export const readWidgetSnapshot = async (): Promise<WidgetSnapshot | null> => {
  const mod = getModule();
  if (!mod) {
    return null;
  }
  try {
    const json = await mod.getSnapshot();
    return json ? (JSON.parse(json) as WidgetSnapshot) : null;
  } catch {
    return null;
  }
};

export type WidgetPinSize = 'small' | 'medium' | 'large';

/** Android: true when the launcher supports the system "Add widget" dialog. Always false on iOS. */
export const isPinWidgetSupported = async (): Promise<boolean> => {
  const mod = getModule();
  if (!mod || typeof mod.isPinSupported !== 'function') {
    return false;
  }
  try {
    return await mod.isPinSupported();
  } catch {
    return false;
  }
};

/** Android: opens the launcher's "Add widget" dialog. Resolves false when it could not be shown. */
export const requestPinWidget = async (size: WidgetPinSize): Promise<boolean> => {
  const mod = getModule();
  if (!mod || typeof mod.requestPin !== 'function') {
    return false;
  }
  try {
    return await mod.requestPin(size);
  } catch (e) {
    logDev('could not request widget pin', e);
    return false;
  }
};

/**
 * How many Habitly widgets are placed (Android home screen; iOS Home Screen and Lock Screen).
 * `null` when it cannot be detected (no native module, older build, or an error).
 */
export const getInstalledWidgetCount = async (): Promise<number | null> => {
  const mod = getModule();
  if (!mod || typeof mod.getInstalledWidgetCount !== 'function') {
    return null;
  }
  try {
    const count = await mod.getInstalledWidgetCount();
    return typeof count === 'number' && count >= 0 ? count : null;
  } catch {
    return null;
  }
};
