jest.mock('../src/services/trackingService', () => ({ trackUserActivity: jest.fn() }));

import { trackUserActivity } from '../src/services/trackingService';
import { notifyStatsEntitlement, openStatsPaywall, resetStatsPaywallForTests } from '../src/services/stats/statsPaywall';

const track = trackUserActivity as jest.Mock;

describe('stats paywall analytics', () => {
  beforeEach(() => {
    track.mockClear();
    resetStatsPaywallForTests();
  });

  it('tracks the paywall open with the stats_locked source and navigates', () => {
    const navigate = jest.fn();
    openStatsPaywall(navigate);
    expect(track).toHaveBeenCalledWith('Paywall_Open_stats_locked');
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('tracks a purchase when Pro turns on after a Stats paywall', () => {
    openStatsPaywall(() => {});
    track.mockClear();
    notifyStatsEntitlement(true);
    expect(track).toHaveBeenCalledWith('Stats_Purchase_stats_locked');
    track.mockClear();
    notifyStatsEntitlement(true); // counted once
    expect(track).not.toHaveBeenCalled();
  });

  it('does not track without a Stats paywall, or after the 60 minute window', () => {
    notifyStatsEntitlement(true);
    expect(track).not.toHaveBeenCalled();
    openStatsPaywall(() => {});
    track.mockClear();
    notifyStatsEntitlement(true, Date.now() + 61 * 60 * 1000);
    expect(track).not.toHaveBeenCalled();
  });

  it('ignores the entitlement turning off', () => {
    openStatsPaywall(() => {});
    track.mockClear();
    notifyStatsEntitlement(false);
    expect(track).not.toHaveBeenCalled();
  });
});
