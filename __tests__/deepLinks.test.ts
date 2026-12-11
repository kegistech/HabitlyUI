jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn() }));
jest.mock('react-native', () => ({ Linking: { getInitialURL: jest.fn(), addEventListener: jest.fn() } }));

import { parseWidgetLink } from '../src/services/deepLinks';

describe('widget deep links', () => {
  it('maps the widget links to screens', () => {
    expect(parseWidgetLink('habitly://today')).toBe('Dashboard');
    expect(parseWidgetLink('habitly://subscription')).toBe('Subscription');
    expect(parseWidgetLink('habitly://stats')).toBe('Stats');
    expect(parseWidgetLink('HABITLY://Today?x=1')).toBe('Dashboard');
  });

  it('ignores anything else', () => {
    expect(parseWidgetLink(null)).toBeNull();
    expect(parseWidgetLink('')).toBeNull();
    expect(parseWidgetLink('habitly://settings')).toBeNull();
    expect(parseWidgetLink('fb2585198061983137://authorize')).toBeNull();
    expect(parseWidgetLink('https://habitly.app/today')).toBeNull();
  });
});
