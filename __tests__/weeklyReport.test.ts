jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: { cancelTriggerNotification: jest.fn(), getInitialNotification: jest.fn() },
  EventType: { PRESS: 1 },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
jest.mock('../src/localization/i18n', () => ({
  __esModule: true,
  default: { t: (k: string, args?: object) => (args ? `${k} ${JSON.stringify(args)}` : k), exists: (k: string) => k.startsWith('notifications.') },
}));
jest.mock('../src/services/commonAPIs', () => ({
  getAuthToken: jest.fn(),
  putApi: jest.fn((_url: string, _body: unknown, onSuccess: () => void) => onSuccess()),
}));
jest.mock('../src/services/deepLinks', () => ({ openAppLink: jest.fn() }));

import notifee from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuthToken, putApi } from '../src/services/commonAPIs';
import { openAppLink } from '../src/services/deepLinks';
import { handleNotifeeEvent, isWeeklyReportEnabled, syncWeeklyReport, weeklyReportPushText } from '../src/services/stats/weeklyReport';

describe('weekly report', () => {
  beforeEach(() => jest.clearAllMocks());

  it('is on by default and off only when stored as false', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(null);
    expect(await isWeeklyReportEnabled()).toBe(true);
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('false');
    expect(await isWeeklyReportEnabled()).toBe(false);
  });

  it('cancels the old local notification and tells the server whether to send', async () => {
    (getAuthToken as jest.Mock).mockResolvedValue('token');
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    await syncWeeklyReport(false);
    await syncWeeklyReport(true);
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('false');
    await syncWeeklyReport(true);
    expect(notifee.cancelTriggerNotification).toHaveBeenCalledWith('weekly_report');
    expect((putApi as jest.Mock).mock.calls.map(c => c[0])).toEqual(Array(3).fill('Stats/weekly-report-settings'));
    expect((putApi as jest.Mock).mock.calls.map(c => c[1].enabled)).toEqual([false, true, false]);
    expect((putApi as jest.Mock).mock.calls[0][1].timeZoneId).toBeTruthy();
  });

  it('sends nothing to the server when signed out', async () => {
    (getAuthToken as jest.Mock).mockResolvedValue(null);
    await syncWeeklyReport(true);
    expect(putApi).not.toHaveBeenCalled();
  });

  it('translates the weekly push and ignores other pushes', () => {
    const data = {
      type: 'weekly_report',
      titleKey: 'notifications.weeklyReport.pushTitle',
      bodyKey: 'notifications.weeklyReport.pushBodyStats',
      args: '{"completed":23,"scheduled":28,"rate":82}',
    };
    expect(weeklyReportPushText(data)).toEqual({
      title: 'notifications.weeklyReport.pushTitle',
      body: 'notifications.weeklyReport.pushBodyStats {"completed":23,"scheduled":28,"rate":82}',
    });
    expect(weeklyReportPushText({ type: 'personalized' })).toBeNull();
  });

  it('opens only habitly:// links from pressed notifications', async () => {
    await handleNotifeeEvent({ type: 1, detail: { notification: { data: { link: 'habitly://stats' } } } } as any);
    await handleNotifeeEvent({ type: 1, detail: { notification: { data: { link: 'https://x.y' } } } } as any);
    await handleNotifeeEvent({ type: 3, detail: { notification: { data: { link: 'habitly://stats' } } } } as any);
    expect(openAppLink).toHaveBeenCalledTimes(1);
    expect(openAppLink).toHaveBeenCalledWith('habitly://stats');
  });
});
