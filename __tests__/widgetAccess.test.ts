const store: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => store[k] ?? null),
}));

import {
  isWidgetExemptUserId,
  readWidgetExemptUser,
} from '../src/services/widgets/widgetAccess';

describe('widget access exemption (user IDs 1 and 5)', () => {
  it('exempts only IDs 1 and 5, stored as string or number', () => {
    expect(isWidgetExemptUserId('1')).toBe(true);
    expect(isWidgetExemptUserId(5)).toBe(true);
    expect(isWidgetExemptUserId('15')).toBe(false);
    expect(isWidgetExemptUserId('2')).toBe(false);
    expect(isWidgetExemptUserId(null)).toBe(false);
    expect(isWidgetExemptUserId('')).toBe(false);
  });

  it('reads the signed-in user id from storage', async () => {
    expect(await readWidgetExemptUser()).toBe(false); // signed out
    store.id = '5';
    expect(await readWidgetExemptUser()).toBe(true);
    store.id = '42';
    expect(await readWidgetExemptUser()).toBe(false);
  });
});
