const store: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => store[k] ?? null),
  setItem: jest.fn(async (k: string, v: string) => {
    store[k] = v;
  }),
  removeItem: jest.fn(async (k: string) => {
    delete store[k];
  }),
}));

import {
  checkPromo,
  decidePromo,
  devSimulatePromoDay2,
  markPromo,
  PROMO_FIRST_DAY_KEY,
  PROMO_SHOWN_KEY,
  recordPromoDay1,
} from '../src/services/widgets/widgetPromo';

const at = (y: number, m: number, d: number, h = 10) =>
  new Date(y, m - 1, d, h);

describe('Day 2 widget promo rules', () => {
  beforeEach(() => {
    Object.keys(store).forEach(k => delete store[k]);
  });

  it('decides from the stored values', () => {
    expect(decidePromo('2026-12-04', null, null)).toBe('record_day1');
    expect(decidePromo('2026-12-04', 'garbage', null)).toBe('record_day1');
    expect(decidePromo('2026-12-04', '2026-12-04', null)).toBe('wait');
    expect(decidePromo('2026-12-05', '2026-12-04', null)).toBe('show');
    expect(decidePromo('2026-12-20', '2026-12-04', null)).toBe('show'); // missed Day 2: next visit
    expect(decidePromo('2026-12-03', '2026-12-04', null)).toBe('wait'); // clock moved back
    expect(decidePromo('2026-12-05', '2026-12-04', 'shown')).toBe('done');
    expect(decidePromo('2026-12-05', '2026-12-04', 'widget_installed')).toBe(
      'done',
    );
  });

  it('records Day 1, waits the same day, shows on a later calendar day, then never again', async () => {
    expect(await checkPromo(at(2026, 12, 4, 9))).toBe('record_day1');
    expect(store[PROMO_FIRST_DAY_KEY]).toBe('2026-12-04');
    expect(await checkPromo(at(2026, 12, 4, 23))).toBe('wait');
    expect(await checkPromo(at(2026, 12, 5, 0))).toBe('show'); // just after midnight counts
    await markPromo('shown');
    expect(await checkPromo(at(2026, 12, 9))).toBe('done');
  });

  it('dev helper makes today Day 2', async () => {
    store[PROMO_SHOWN_KEY] = 'shown';
    await devSimulatePromoDay2(at(2026, 3, 1));
    expect(store[PROMO_FIRST_DAY_KEY]).toBe('2026-02-28');
    expect(await checkPromo(at(2026, 3, 1))).toBe('show');
  });
});

describe('Day 1 recording', () => {
  beforeEach(() => {
    Object.keys(store).forEach(k => delete store[k]);
  });

  it('records Day 1 on the first arrival and never moves it', async () => {
    await recordPromoDay1(at(2026, 12, 4, 8));
    expect(store[PROMO_FIRST_DAY_KEY]).toBe('2026-12-04');
    await recordPromoDay1(at(2026, 12, 6, 8)); // a later blocked session must not move Day 1
    expect(store[PROMO_FIRST_DAY_KEY]).toBe('2026-12-04');
    expect(await checkPromo(at(2026, 12, 5, 9))).toBe('show'); // so the sheet is due on Day 2
  });
});
