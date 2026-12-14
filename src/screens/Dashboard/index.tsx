// src/screens/Dashboard/TodayScreen.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Plus, Target } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';

import AppLayout from '../AppLayout';
import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi, postApi } from '../../services/commonAPIs';
import { habitsByDateAPI, trackHabitAPI } from '../../services/apiendpoints';
import { useSubscription } from '../../context/SubscriptionContext';
import { useFocusEffect } from '@react-navigation/native';
import { AppModal, ModalType } from '../../components/AppModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScalePressable from '../../components/ui/ScalePressable';
import Toast from '../../components/ui/Toast';
import { brandGradient, colors } from '../../styles/theme';
import HabitCard from './HabitCard';
import SuggestedHabits from './SuggestedHabits';
import WeekPager from './WeekPager';
import { trackUserActivity } from '../../services/trackingService';
import ChallengesShortcut from '../../components/challenges/ChallengesShortcut';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

interface CalendarDay {
  dayLabel: string;
  fullDate: Date;
  dateNumber: number;
  isToday: boolean;
}

export interface HabitListResponse {
  id: number;
  name: string;
  description?: string;
  colorCodeId: number;
  targetValue: number;
  completedValue: number;
  pendingValue: number;
  valueTypeName: string;
  goalTypeName: string;
  isCompleted: boolean;
  reminders: string[];
  colorCode: string;
}

export interface TrackHabitValueRequest {
  habitId: number;
  trackDate: string;
  value: number;
  isIncrement: boolean;
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

const DashboardScreen: React.FC<Props> = ({ navigation }) => {
  const { t, i18n } = useTranslation();

  // Dynamically calculate current week (Sunday to Saturday)
  const currentWeekDays: CalendarDay[] = useMemo(() => {
    const today = new Date();
    const currentDayOfWeek = today.getDay(); // 0: Sunday, 1: Monday, ..., 6: Saturday

    const sunday = new Date(today);
    sunday.setDate(today.getDate() - currentDayOfWeek);

    const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const days: CalendarDay[] = [];

    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(sunday);
      dayDate.setDate(sunday.getDate() + i);

      const isToday =
        dayDate.getDate() === today.getDate() &&
        dayDate.getMonth() === today.getMonth() &&
        dayDate.getFullYear() === today.getFullYear();

      days.push({
        dayLabel: labels[i],
        fullDate: dayDate,
        dateNumber: dayDate.getDate(),
        isToday,
      });
    }

    return days;
  }, []);

  // Default selected date: Today
  const todayDateObj = useMemo(() => {
    const foundToday = currentWeekDays.find((d) => d.isToday);
    return foundToday ? foundToday.fullDate : new Date();
  }, [currentWeekDays]);

  const [selectedDate, setSelectedDate] = useState<Date>(todayDateObj);
  const [habits, setHabits] = useState<HabitListResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [trackingHabitId, setTrackingHabitId] = useState<number | null>(null);
  const { userData, refreshProfile, isUserTrialDaysExpired } = useSubscription();

const [modalConfig, setModalConfig] = useState<{
  visible: boolean;
  type: ModalType;
  title: string;
  message: string;
  onConfirm?: () => void;
}>({
  visible: false,
  type: 'success',
  title: '',
  message: '',
});

// Helper function to easily trigger the modal from anywhere in the component
const showAppModal = (
  type: ModalType,
  title: string,
  message: string,
  onConfirm?: () => void
) => {
  setModalConfig({
    visible: true,
    type,
    title,
    message,
    onConfirm,
  });
};

  useEffect(() => {
    trackUserActivity("Dashboard");
  }, []);
  // Helper to check if selected date is in the future relative to today
  const isFutureDate = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkDate = new Date(selectedDate);
    checkDate.setHours(0, 0, 0, 0);

    return checkDate.getTime() > today.getTime();
  }, [selectedDate]);

  useEffect(() => {
    refreshProfile();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchHabitsByDate(selectedDate);
    }, [selectedDate])
  );

  const fetchHabitsByDate = async (date: Date) => {
    setIsLoading(true);
    const formattedDate = date.toISOString();
    const endpoint = `${habitsByDateAPI}?date=${encodeURIComponent(formattedDate)}`;

    await getApi(
      endpoint,
      (res: ApiResponse<HabitListResponse[]>) => {
        setIsLoading(false);
        if (res?.succeeded && Array.isArray(res.data)) {
          setHabits(res.data);
        } else {
          setHabits([]);
        }
      },
      (err: any) => {
        setIsLoading(false);
        setHabits([]);
        showAppModal(
  'error',
 t('dashboard.alerts.errorTitle'),
          err?.message || t('dashboard.alerts.fetchError')
);
      }
    );
  };

  const checkAccessAndPrompt = (): boolean => {
    const trialExpired = isUserTrialDaysExpired(userData?.createdOn);
    // 1. Check if user is Basic and reached limit
    if ((!userData?.isProUser && ((userData?.totalHabits ?? 0) >= 2 || trialExpired))&&(userData.id!==1&&userData.id!==5)) {
      Alert.alert(
        t('dashboard.alerts.limitReachedTitle'),
        t('dashboard.alerts.limitReachedMessage'),
        [
          { text: t('dashboard.alerts.cancel') },
          { text: t('dashboard.alerts.upgrade'), onPress: () => navigation.navigate('Subscription') },
        ]
      );
      return false;
    }
    return true;
  };

  useEffect(() => {
    const checkGlobalPaywallTrigger = async () => {
    const trialExpired = isUserTrialDaysExpired(userData?.createdOn);
    // 1. Check if user is Basic and reached limit
    if (!userData?.isProUser && ((userData?.totalHabits ?? 0) >= 2 || trialExpired)) {
  

    const todayStr = new Date().toDateString();
    const lastPromptDate = await AsyncStorage.getItem('last_paywall_prompt_date');

    if (lastPromptDate === todayStr) {
      // Already checked/prompted today, do not run again
      return;
    }

    // Example logic: If the user opens the app 7 days a week, 
    // pick a random condition or decide whether to trigger it once on the first app launch of the day.
    const shouldTriggerRandomly = Math.random() < 0.5; // adjust frequency probability if desired

    if (shouldTriggerRandomly) {
      await AsyncStorage.setItem('last_paywall_prompt_date', todayStr);
      
      // Directly navigate to Subscription screen globally
      // (Ensure you have access to your navigation container or ref here)
       navigation.navigate('Subscription')
    }
  }
  else{
    return;
  }
  };

  if (userData) {
    checkGlobalPaywallTrigger();
  }
}, [userData]);


  // Track habit handler with validation and API integration
  const handleTrackHabit = async (
    item: HabitListResponse,
    isIncrement: boolean,
    amountToTrack: number
  ) => {
    // 1. Future Date Check
    if (isFutureDate) {
     showAppModal(
  'warning',
 t('dashboard.alerts.futureDateTitle'),
        t('dashboard.alerts.futureDateMessage')
);
      return;
    }

    // 2. Incremental and Decremental Limit Checks
    if (isIncrement) {
      if (item.completedValue >= item.targetValue) {
      showAppModal(
  'warning',
  t('dashboard.alerts.goalReachedTitle'),
          t('dashboard.alerts.goalReachedMessage')
);
        return;
      }
    } else {
      if (item.completedValue <= 0) {
          showAppModal(
  'warning',
          t('dashboard.alerts.minLimitTitle'),
          t('dashboard.alerts.minLimitMessage')
);

        return;
      }
    }

    const payload: TrackHabitValueRequest = {
      habitId: item.id,
      trackDate: selectedDate.toISOString(),
      value: amountToTrack,
      isIncrement: isIncrement,
    };

    // Optimistic UI update
    setHabits((prevHabits) =>
      prevHabits.map((h) => {
        if (h.id === item.id) {
          const newCompleted = isIncrement
            ? Math.min(h.targetValue, h.completedValue + amountToTrack)
            : Math.max(0, h.completedValue - amountToTrack);
          return {
            ...h,
            completedValue: newCompleted,
            pendingValue: Math.max(0, h.targetValue - newCompleted),
            isCompleted: newCompleted >= h.targetValue,
          };
        }
        return h;
      })
    );

    setTrackingHabitId(item.id);

    await postApi(
      trackHabitAPI,
      payload,
      (res: ApiResponse<any>) => {
        setTrackingHabitId(null);
        if (!res?.succeeded) {
          showAppModal(
  'error',
  t('dashboard.alerts.errorTitle'),
            res?.message || t('dashboard.alerts.trackError')
);

          fetchHabitsByDate(selectedDate);
        }
      },
      (err: any) => {
        setTrackingHabitId(null);
        showAppModal(
         'error',
          t('dashboard.alerts.errorTitle'),
          err?.message || t('dashboard.alerts.connectError')
);

        fetchHabitsByDate(selectedDate);
      }
    );
  };

  const handleAddHabit = async () => {
    const canProceed = checkAccessAndPrompt();
    if (!canProceed) return;

    navigation.navigate('CreateHabit');
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear()
    );
  };

  const handleNavigateToDetails = (item: HabitListResponse) => {
    navigation.navigate('HabitDetails', {
      habitData: item,
    });
  };

  // ---- UI-only helpers (toast, pull-to-refresh, suggestions) ----
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  useEffect(() => {
    if (!isLoading) setIsRefreshing(false);
  }, [isLoading]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setToastKey((k) => k + 1);
  };

  // Shows a toast when the tap is about to complete a habit.
  const celebrateCompletion = (item: HabitListResponse) => {
    if (isFutureDate) return;
    const allOthersDone = habits.every((h) => h.id === item.id || h.isCompleted);
    showToast(
      allOthersDone && habits.length > 1
        ? t('dashboard.toast.perfectDay')
        : t('dashboard.toast.complete')
    );
  };

  const handleToggleDone = (item: HabitListResponse) => {
    if (item.isCompleted) {
      // Undo: Decrement all completed progress back to 0
      handleTrackHabit(item, false, item.completedValue);
    } else {
      // Mark Done: Increment remaining value to reach targetValue
      const remaining = Math.max(0, item.targetValue - item.completedValue);
      if (remaining > 0) {
        celebrateCompletion(item);
        handleTrackHabit(item, true, remaining);
      }
    }
  };

  const handleIncrement = (item: HabitListResponse) => {
    if (item.completedValue + 1 >= item.targetValue) {
      celebrateCompletion(item);
    }
    handleTrackHabit(item, true, 1);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchHabitsByDate(selectedDate);
  };

  const handleAddSuggested = (habitName: string) => {
    const canProceed = checkAccessAndPrompt();
    if (!canProceed) return;
    navigation.navigate('CreateRegularHabit', { habitName });
  };

  const showLoader = isLoading && !isRefreshing;

  return (
    <AppLayout navigation={navigation} currentRoute="Dashboard" title={t('dashboard.title')}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.brandStart}
            colors={[colors.brandStart, colors.brandEnd]}
            progressBackgroundColor={colors.card}
          />
        }
      >
        <AppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
      />
        {/* Weekly Calendar Header Bar: swipe for earlier / later weeks (WeekPager.tsx) */}
        <WeekPager
          today={todayDateObj}
          style={styles.calendarContainer}
          locale={i18n.language || 'en'}
          isTodaySelected={isSameDay(selectedDate, todayDateObj)}
          onToday={() => setSelectedDate(todayDateObj)}
          todayLabel={t('dashboard.title')}
          todayA11yLabel={t('weekStrip.goToTodayA11y')}
          renderWeek={(weekDays) => weekDays.map((item) => {
            const isSelected = isSameDay(selectedDate, item.fullDate);
            return (
              <ScalePressable
                key={item.fullDate.toISOString()}
                onPress={() => setSelectedDate(item.fullDate)}
                style={[styles.dayColumn, isSelected && styles.selectedDayColumn]}
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={item.fullDate.toDateString()}
              >
                <Text style={[styles.dayLabel, isSelected && styles.selectedDayLabel]}>
                  {item.dayLabel}
                </Text>
                <Text style={[styles.dateNumber, isSelected && styles.selectedDateNumber]}>
                  {item.dateNumber}
                </Text>
                <View style={[styles.todayIndicatorDot, !item.isToday && styles.hiddenDot]} />
              </ScalePressable>
            );
          })}
        />

        {/* Section Header */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={styles.sectionTitle}>{t('dashboard.sectionTitle')}</Text>
        </View>

        {/* Dynamic Habit List */}
        {showLoader ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={colors.brandStart} />
          </View>
        ) : (
          <>
            {habits.length === 0 && (
              <View style={styles.emptyContainer}>
                <Target size={42} color={colors.textMuted} />
                <Text style={styles.emptyText}>{t('dashboard.emptyHabits')}</Text>
              </View>
            )}

            {habits.map((item, index) => (
              <HabitCard
                key={item.id}
                item={item}
                index={index}
                isFutureDate={isFutureDate}
                isTracking={trackingHabitId === item.id}
                onPressCard={() => handleNavigateToDetails(item)}
                onToggleDone={() => handleToggleDone(item)}
                onIncrement={() => handleIncrement(item)}
                onDecrement={() => handleTrackHabit(item, false, 1)}
              />
            ))}

            {habits.length < 3 && (
              <SuggestedHabits
                existingNames={habits.map((h) => h.name)}
                onAdd={handleAddSuggested}
              />
            )}
          </>
        )}
      </ScrollView>

      <Toast message={toastMessage} showKey={toastKey} bottom={scaleHeight(96)} />

      <ChallengesShortcut />

      {/* Floating Action Button (FAB) */}
      <ScalePressable
        style={styles.fabButton}
        pressedScale={0.92}
        onPress={handleAddHabit}
        accessibilityLabel={t('dashboard.addHabitA11y')}
      >
        <LinearGradient
          colors={brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabGradient}
        >
          <Plus size={28} color="#FFFFFF" />
        </LinearGradient>
      </ScalePressable>

    </AppLayout>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: scaleWidth(16),
    paddingTop: scaleHeight(12),
    paddingBottom: scaleHeight(110),
  },

  // Calendar Header
  calendarContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: scaleHeight(8),
    marginBottom: scaleHeight(20),
    backgroundColor: colors.card,
    borderRadius: moderateScale(18),
    paddingHorizontal: scaleWidth(6),
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: scaleWidth(42),
    paddingVertical: scaleHeight(8),
    borderRadius: moderateScale(14),
  },
  selectedDayColumn: {
    backgroundColor: 'rgba(0, 201, 167, 0.16)',
  },
  dayLabel: {
    fontSize: moderateScale(11),
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: scaleHeight(4),
  },
  selectedDayLabel: {
    color: colors.brandStart,
  },
  dateNumber: {
    fontSize: moderateScale(16),
    fontWeight: '700',
    color: colors.textSecondary,
  },
  selectedDateNumber: {
    color: colors.textPrimary,
    fontWeight: '900',
  },
  todayIndicatorDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.success,
    marginTop: scaleHeight(4),
  },
  hiddenDot: {
    opacity: 0,
  },

  // Section Header
  sectionHeaderContainer: {
    marginBottom: scaleHeight(12),
    paddingHorizontal: scaleWidth(4),
  },
  sectionTitle: {
    fontSize: moderateScale(11),
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1.4,
  },

  loaderContainer: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: scaleHeight(28),
    alignItems: 'center',
    gap: scaleHeight(10),
  },
  emptyText: {
    fontSize: moderateScale(14),
    color: colors.textSecondary,
    fontWeight: '600',
  },

  // Floating Action Button
  fabButton: {
    position: 'absolute',
    bottom: scaleHeight(24),
    right: scaleWidth(20),
    width: scaleWidth(58),
    height: scaleWidth(58),
    borderRadius: scaleWidth(29),
    elevation: 8,
    shadowColor: colors.brandStart,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  fabGradient: {
    flex: 1,
    borderRadius: scaleWidth(29),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default DashboardScreen;