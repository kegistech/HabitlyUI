/**
 * Who may use widgets without the Pro entitlement.
 *
 * User IDs 1 and 5 are exempt, the same accounts the Today screen exempts from the free-tier
 * habit limit (owner's decision). Everyone else needs the RevenueCat 'Habitly Pro' entitlement.
 * The ID is the signed-in user's stored `id` (AsyncStorage, written at login and sign-up).
 * Read-only: no purchase or subscription logic lives here.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const WIDGET_EXEMPT_USER_IDS: readonly number[] = [1, 5];

export const isWidgetExemptUserId = (id: unknown): boolean =>
  id !== null &&
  id !== undefined &&
  id !== '' &&
  WIDGET_EXEMPT_USER_IDS.includes(Number(id));

/** True when the signed-in user is one of the exempt accounts. */
export const readWidgetExemptUser = async (): Promise<boolean> => {
  try {
    return isWidgetExemptUserId(await AsyncStorage.getItem('id'));
  } catch {
    return false;
  }
};
