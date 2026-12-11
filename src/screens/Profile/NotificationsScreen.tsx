// src/screens/Notifications/NotificationsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Clock, Pencil } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { putApi } from '../../services/commonAPIs';
import { notificationsUserAPI } from '../../services/apiendpoints';
import { Card, Loader, ScalePressable, ScreenHeader, Toggle } from '../../components/common';
import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import WeeklyReportToggleCard from '../../components/stats/WeeklyReportToggleCard';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

type NotificationKey =
  | 'todays_plan'
  | 'morning_plan'
  | 'afternoon_plan'
  | 'evening_plan'
  | 'today_results';

interface NotificationSetting {
  id: NotificationKey;
  titleKey: string;
  descriptionKey: string;
  isEnabled: boolean;
  time: string; // Display format (e.g., "07:30 am")
}

// Helpers for Time Conversion
const formatTimeForDisplay = (date: Date): string => {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  hours = hours ? hours : 12; // '0' becomes '12'
  const strHours = hours < 10 ? `0${hours}` : `${hours}`;
  const strMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${strHours}:${strMinutes} ${ampm}`;
};

const parseDisplayTimeToDate = (timeStr: string): Date => {
  const d = new Date();
  try {
    const parts = timeStr.trim().split(' ');
    if (parts.length === 2) {
      const [time, period] = parts;
      let [hours, minutes] = time.split(':').map(Number);
      if (period.toLowerCase() === 'pm' && hours < 12) hours += 12;
      if (period.toLowerCase() === 'am' && hours === 12) hours = 0;
      d.setHours(hours, minutes, 0, 0);
    }
  } catch (e) {
    if (__DEV__) {
      console.error('Error parsing time:', e);
    }
  }
  return d;
};

const convertDisplayToTimeOnly = (timeStr: string): string => {
  const date = parseDisplayTimeToDate(timeStr);
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}:00`;
};

const convertTimeOnlyToDisplay = (
  timeOnlyStr?: string,
  defaultFallback: string = '08:00 am'
): string => {
  if (!timeOnlyStr) return defaultFallback;
  try {
    const [hStr, mStr] = timeOnlyStr.split(':');
    const d = new Date();
    d.setHours(parseInt(hStr, 10), parseInt(mStr, 10), 0, 0);
    return formatTimeForDisplay(d);
  } catch {
    return defaultFallback;
  }
};

const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Time Picker Modal State
  const [showPicker, setShowPicker] = useState<boolean>(false);
  const [selectedItemForTime, setSelectedItemForTime] = useState<NotificationSetting | null>(null);
  const [tempPickerDate, setTempPickerDate] = useState<Date>(new Date());

  const [notifications, setNotifications] = useState<NotificationSetting[]>([
    {
      id: 'todays_plan',
      titleKey: 'notifications.items.todays_plan.title',
      descriptionKey: 'notifications.items.todays_plan.description',
      isEnabled: true,
      time: '07:30 am',
    },
    {
      id: 'morning_plan',
      titleKey: 'notifications.items.morning_plan.title',
      descriptionKey: 'notifications.items.morning_plan.description',
      isEnabled: true,
      time: '08:00 am',
    },
    {
      id: 'afternoon_plan',
      titleKey: 'notifications.items.afternoon_plan.title',
      descriptionKey: 'notifications.items.afternoon_plan.description',
      isEnabled: true,
      time: '01:00 pm',
    },
    {
      id: 'evening_plan',
      titleKey: 'notifications.items.evening_plan.title',
      descriptionKey: 'notifications.items.evening_plan.description',
      isEnabled: true,
      time: '07:00 pm',
    },
    {
      id: 'today_results',
      titleKey: 'notifications.items.today_results.title',
      descriptionKey: 'notifications.items.today_results.description',
      isEnabled: true,
      time: '08:45 pm',
    },
  ]);

  // Map raw API / Storage data into component state
  const applyNotificationData = (notifData: any) => {
    if (!notifData) return;

    setNotifications((prev) =>
      prev.map((item) => {
        switch (item.id) {
          case 'todays_plan':
            return {
              ...item,
              isEnabled:
                typeof notifData.todaysPlanNotification === 'boolean'
                  ? notifData.todaysPlanNotification
                  : item.isEnabled,
              time: convertTimeOnlyToDisplay(notifData.todaysPlanTime, item.time),
            };
          case 'morning_plan':
            return {
              ...item,
              isEnabled:
                typeof notifData.morningPlanNotification === 'boolean'
                  ? notifData.morningPlanNotification
                  : item.isEnabled,
              time: convertTimeOnlyToDisplay(notifData.morningPlanTime, item.time),
            };
          case 'afternoon_plan':
            return {
              ...item,
              isEnabled:
                typeof notifData.afternoonPlanNotification === 'boolean'
                  ? notifData.afternoonPlanNotification
                  : item.isEnabled,
              time: convertTimeOnlyToDisplay(notifData.afternoonPlanTime, item.time),
            };
          case 'evening_plan':
            return {
              ...item,
              isEnabled:
                typeof notifData.eveningPlanNotification === 'boolean'
                  ? notifData.eveningPlanNotification
                  : item.isEnabled,
              time: convertTimeOnlyToDisplay(notifData.eveningPlanTime, item.time),
            };
          case 'today_results':
            return {
              ...item,
              isEnabled:
                typeof notifData.todaysResultNotification === 'boolean'
                  ? notifData.todaysResultNotification
                  : item.isEnabled,
              time: convertTimeOnlyToDisplay(notifData.todaysResultTime, item.time),
            };
          default:
            return item;
        }
      })
    );
  };

  // Load cached data from local storage on mount
  useEffect(() => {
    const loadNotificationSettings = async () => {
      setIsLoading(true);
      try {
        const storedUserData = await AsyncStorage.getItem('userData');
        if (storedUserData) {
          const parsed = JSON.parse(storedUserData);
          applyNotificationData(parsed);
        }
      } catch (cacheErr) {
        if (__DEV__) {
          console.error('Failed to read notifications from local storage:', cacheErr);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadNotificationSettings();
  }, []);

  // Build API Request Payload
  const buildApiPayload = (updatedList: NotificationSetting[]) => {
    const findItem = (id: NotificationKey) => updatedList.find((x) => x.id === id);

    const todaysPlan = findItem('todays_plan');
    const morningPlan = findItem('morning_plan');
    const afternoonPlan = findItem('afternoon_plan');
    const eveningPlan = findItem('evening_plan');
    const todaysResult = findItem('today_results');

    return {
      todaysPlanNotification: todaysPlan?.isEnabled ?? false,
      todaysPlanTime: convertDisplayToTimeOnly(todaysPlan?.time || '07:30 am'),
      morningPlanNotification: morningPlan?.isEnabled ?? false,
      morningPlanTime: convertDisplayToTimeOnly(morningPlan?.time || '08:00 am'),
      afternoonPlanNotification: afternoonPlan?.isEnabled ?? false,
      afternoonPlanTime: convertDisplayToTimeOnly(afternoonPlan?.time || '01:00 pm'),
      eveningPlanNotification: eveningPlan?.isEnabled ?? false,
      eveningPlanTime: convertDisplayToTimeOnly(eveningPlan?.time || '07:00 pm'),
      todaysResultNotification: todaysResult?.isEnabled ?? false,
      todaysResultTime: convertDisplayToTimeOnly(todaysResult?.time || '08:45 pm'),
    };
  };

  // Sync to AsyncStorage
  const updateLocalStorage = async (updatedList: NotificationSetting[]) => {
    try {
      const storedUserData = await AsyncStorage.getItem('userData');
      if (storedUserData) {
        const parsed = JSON.parse(storedUserData);
        const payload = buildApiPayload(updatedList);
        const updatedData = {
          ...parsed,
          ...payload,
          notifications: payload,
        };
        await AsyncStorage.setItem('userData', JSON.stringify(updatedData));
      }
    } catch (error) {
      if (__DEV__) {
        console.error('Failed to sync notifications cache:', error);
      }
    }
  };

  // API Dispatch Helper
  const syncNotificationSettings = async (
    updatedList: NotificationSetting[],
    targetId: string,
    revertCallback: () => void
  ) => {
    setUpdatingId(targetId);
    const payload = buildApiPayload(updatedList);

    await putApi(
      notificationsUserAPI,
      payload,
      async () => {
        setUpdatingId(null);
        await updateLocalStorage(updatedList);
      },
      (err: any) => {
        setUpdatingId(null);
        revertCallback();
        Alert.alert(
          t('notifications.alerts.errorTitle'),
          err?.message || t('notifications.alerts.genericUpdateError')
        );
      }
    );
  };

  // Switch Toggle Handler
  const toggleSwitch = (id: NotificationKey) => {
    const previousState = [...notifications];
    const updatedList = notifications.map((item) =>
      item.id === id ? { ...item, isEnabled: !item.isEnabled } : item
    );

    setNotifications(updatedList);
    syncNotificationSettings(updatedList, id, () => setNotifications(previousState));
  };

  // Open Native Clock Modal
  const handleEditTime = (item: NotificationSetting) => {
    setSelectedItemForTime(item);
    setTempPickerDate(parseDisplayTimeToDate(item.time));
    setShowPicker(true);
  };

  // Time Picker Selection Handler
  const handleTimeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }

    if (event.type === 'set' && selectedDate && selectedItemForTime) {
      const newDisplayTime = formatTimeForDisplay(selectedDate);
      const previousState = [...notifications];

      const updatedList = notifications.map((item) =>
        item.id === selectedItemForTime.id ? { ...item, time: newDisplayTime } : item
      );

      setNotifications(updatedList);
      syncNotificationSettings(updatedList, selectedItemForTime.id, () =>
        setNotifications(previousState)
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />

      {/* Header Bar */}
      <ScreenHeader title={t('notifications.screenTitle')} onBack={() => navigation.goBack()} />

      {isLoading ? (
        <Loader variant="fullscreen" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.topNoticeText}>{t('notifications.topNotice')}</Text>

          {/* Cards List */}
          <View style={styles.cardsContainer}>
            {notifications.map((item) => (
              <Card key={item.id}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{t(item.titleKey)}</Text>
                  <Toggle
                    value={item.isEnabled}
                    onValueChange={() => toggleSwitch(item.id)}
                    loading={updatingId === item.id}
                    accessibilityLabel={t(item.titleKey)}
                  />
                </View>

                <Text style={styles.cardDescription}>{t(item.descriptionKey)}</Text>

                {item.isEnabled && item.time && (
                  <ScalePressable
                    style={styles.timePickerButton}
                    pressedScale={0.98}
                    onPress={() => handleEditTime(item)}
                    accessibilityLabel={`${t(item.titleKey)}, ${item.time}`}
                  >
                    <View style={styles.clockCircle}>
                      <Clock size={moderateScale(18)} color={palette.defaultAccent} />
                    </View>
                    <Text style={styles.timeText}>{item.time}</Text>
                    <Pencil size={moderateScale(16)} color={palette.defaultAccent} />
                  </ScalePressable>
                )}
              </Card>
            ))}
            {/* Weekly report push (Pro, local notification, stored on the phone only) */}
            <WeeklyReportToggleCard onUnlock={() => navigation.navigate('Subscription')} />
          </View>

          <Text style={styles.bottomNoticeText}>{t('notifications.bottomNotice')}</Text>
        </ScrollView>
      )}

      {/* Clock Time Picker Dialog */}
      {showPicker && (
        <DateTimePicker
          value={tempPickerDate}
          mode="time"
          is24Hour={false}
          display="spinner"
          onChange={handleTimeChange}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.sm),
    paddingBottom: scaleHeight(40),
  },
  topNoticeText: {
    ...text(typography.secondary, palette.textSecondary),
    lineHeight: moderateScale(17),
    marginBottom: scaleHeight(spacing.lg),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  bottomNoticeText: {
    ...text(typography.secondary, palette.textMuted),
    marginTop: scaleHeight(spacing.xl),
    paddingHorizontal: scaleWidth(spacing.xxs),
    lineHeight: moderateScale(17),
  },
  cardsContainer: {
    gap: scaleHeight(spacing.md),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scaleHeight(spacing.xs),
  },
  cardTitle: {
    ...text(typography.cardTitle),
    flex: 1,
    marginRight: scaleWidth(spacing.md),
  },
  cardDescription: {
    ...text(typography.body, palette.textSecondary),
    fontWeight: '500',
    lineHeight: moderateScale(19),
  },
  timePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scaleHeight(spacing.md),
    paddingLeft: scaleWidth(spacing.xs),
    paddingRight: scaleWidth(spacing.card),
    minHeight: moderateScale(48),
    borderRadius: radius.md,
    backgroundColor: withAlpha(palette.defaultAccent, 0.1),
    borderWidth: 1,
    borderColor: withAlpha(palette.defaultAccent, 0.25),
  },
  clockCircle: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: moderateScale(17),
    backgroundColor: withAlpha(palette.defaultAccent, 0.18),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  timeText: {
    flex: 1,
    fontSize: moderateScale(17),
    fontWeight: '800',
    color: palette.textPrimary,
  },
});

export default NotificationsScreen;
