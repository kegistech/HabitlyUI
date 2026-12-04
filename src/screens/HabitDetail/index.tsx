// src/screens/Habits/HabitDetailsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Check,
  TrendingUp,
  GlassWater, // Replace with dynamic icon as needed
} from 'lucide-react-native';

import AppLayout from '../AppLayout';
import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi, putApi } from '../../services/commonAPIs';
import { habitStatsAPI, archiveHabitAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, Loader, ScalePressable, ThemedAppModal } from '../../components/common';
import { MonthSwitcher, StatTile, StreakBanner } from '../../components/stats';
import { accentOf, accents, palette, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'HabitDetails'>;

export interface CalendarDayStat {
  date: string;
  dayNumber: number;
  completionStatus: number; // 0: None, 1: Partial, 2: Complete
  totalScheduledHabits: number;
  completedHabitsCount: number;
}

export interface HabitStatsData {
  month: number;
  year: number;
  calendarDays: CalendarDayStat[];
  currentStreak: number;
  longestStreak: number;
  totalTimesCompleted: number;
  habitCompletionRate: number;
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

const HabitDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { habitData } = route.params;

  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());

  const [statsData, setStatsData] = useState<HabitStatsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const daysOfWeek = t('habitDetails.daysOfWeek', { returnObjects: true }) as string[];
  const monthNames = t('habitDetails.monthNames', { returnObjects: true }) as string[];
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

  // Fetch Stats API for Specific Habit
  const fetchHabitStats = useCallback(
    async (month: number, year: number) => {
      setIsLoading(true);
      const endpoint = `${habitStatsAPI}?habitId=${habitData?.id}&month=${month}&year=${year}`;

      await getApi(
        endpoint,
        (res: ApiResponse<HabitStatsData>) => {
          setIsLoading(false);
          if (res?.succeeded && res.data) {
            setStatsData(res.data);
          } else {
            setStatsData(null);
          }
        },
        (err: any) => {
          setIsLoading(false);
          setStatsData(null);
          showAppModal(
  'error',
 t('common.error'),
            err?.message || t('habitDetails.alerts.fetchFailed')
);
        }
      );
    },
    [habitData, t]
  );

  useEffect(() => {
    fetchHabitStats(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, fetchHabitStats]);

  // Action Handlers
  const handleEdit = () => {
    if (habitData?.habitType === 1) {
      navigation.navigate('CreateRegularHabit', { habitData });
    } else if (habitData?.habitType === 2) {
      navigation.navigate('CreateOneTimeHabit', { habitData });
    }
  };

  const handleArchive = () => {
    Alert.alert(
      t('habitDetails.alerts.archiveTitle'),
      t('habitDetails.alerts.archiveMessage', { name: habitData?.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('habitDetails.actions.archive'),
          style: 'destructive',
          onPress: async () => {
            await putApi(
              `${archiveHabitAPI}/${habitData?.id}`,
              {},
              (_res: any) => {
                showAppModal(
  'success',
t('common.success'),
                  t('habitDetails.alerts.archiveSuccess')
);
               navigation.navigate('Dashboard') // Optional callback when OK is pressed
               
              },
              (err: any) => {
                showAppModal(
  'error',
  t('common.error'),
                  err?.message || t('habitDetails.alerts.archiveFailed')
);
              }
            );
          },
        },
      ]
    );
  };

  // Month Nav
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  // Render Dynamic Calendar Days
  const renderCalendarDays = () => {
    if (!statsData || !statsData.calendarDays) return null;

    const days = [];
    const firstDayOfMonth = new Date(selectedYear, selectedMonth - 1, 1).getDay();

    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<View key={`pad-${i}`} style={styles.calendarDayCell} />);
    }

    statsData.calendarDays.forEach((item) => {
      const isComplete = item.completionStatus === 2 || item.completionStatus === 1;

      days.push(
        <View key={`day-${item.dayNumber}`} style={styles.calendarDayCell}>
          <View style={[styles.dayCircle, isComplete && styles.completeCircle]}>
            <Text style={[styles.calendarDayText, isComplete && styles.completeDayText]}>
              {item.dayNumber}
            </Text>
          </View>
        </View>
      );
    });

    return days;
  };

  const accent = accentOf(habitData?.colorCode);

  return (
    <AppLayout navigation={navigation} currentRoute="Stats">
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
      />
      {/* 1. Screen Header */}
      <View style={styles.headerRow}>
        <ScalePressable
          style={styles.iconButton}
          onPress={() => navigation.goBack()}
          hitSlop={6}
          accessibilityLabel={t('common.goBack')}
        >
          <ArrowLeft size={moderateScale(22)} color={palette.textPrimary} />
        </ScalePressable>

        <View style={styles.headerActions}>
          <ScalePressable
            style={styles.iconButton}
            onPress={handleEdit}
            hitSlop={6}
            accessibilityLabel={t('habitDetails.actions.edit')}
          >
            <Pencil size={moderateScale(19)} color={palette.textPrimary} />
          </ScalePressable>
          <ScalePressable
            style={[styles.iconButton, styles.dangerButton]}
            onPress={handleArchive}
            hitSlop={6}
            accessibilityLabel={t('habitDetails.actions.archive')}
          >
            <Trash2 size={moderateScale(19)} color={palette.danger} />
          </ScalePressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 2. Top Habit Summary Section */}
        <Card style={styles.card}>
          <View style={styles.habitTitleRow}>
            <View style={[styles.iconBadge, { backgroundColor: withAlpha(accent, 0.2) }]}>
              <GlassWater size={moderateScale(22)} color={accent} />
            </View>
            <View style={styles.habitTexts}>
              <Text style={styles.habitTitle}>{habitData?.name}</Text>
              <Text style={styles.progressText}>
                <Text style={[styles.completedCount, { color: accent }]}>{habitData?.completedValue}</Text>
                <Text style={styles.targetCount}>
                  /{habitData?.targetValue} {habitData?.valueTypeName}
                </Text>
              </Text>
            </View>
          </View>
        </Card>

        {/* 3. Monthly Calendar Grid */}
        <Card style={styles.card}>
          <MonthSwitcher
            title={`${monthNames[selectedMonth - 1]} ${selectedYear}`}
            onPrev={handlePrevMonth}
            onNext={handleNextMonth}
          />

          <View style={styles.weekHeader}>
            {Array.isArray(daysOfWeek) &&
              daysOfWeek.map((day, idx) => (
                <Text key={idx} style={styles.weekDayText} numberOfLines={1}>
                  {day}
                </Text>
              ))}
          </View>

          {isLoading ? (
            <Loader size="small" style={styles.loaderContainer} />
          ) : (
            <View style={styles.calendarGrid}>{renderCalendarDays()}</View>
          )}
        </Card>

        {/* 4. Streak Banner Card */}
        <StreakBanner
          currentValue={t('habitDetails.dayCount', { count: statsData?.currentStreak ?? 0 })}
          currentLabel={t('habitDetails.currentStreak')}
          longestValue={t('habitDetails.dayCount', { count: statsData?.longestStreak ?? 0 })}
          longestLabel={t('habitDetails.longestStreak')}
        />

        {/* 5. 2-Column Metrics Grid */}
        <View style={styles.gridRow}>
          {/* Completion Rate */}
          <StatTile
            icon={TrendingUp}
            color={accents.productivity}
            value={statsData ? `${statsData.habitCompletionRate}%` : '0%'}
            label={t('habitDetails.completionRate')}
          />

          {/* Total Times Completed */}
          <StatTile
            icon={Check}
            color={palette.success}
            value={statsData ? statsData.totalTimesCompleted : 0}
            label={t('habitDetails.totalTimesCompleted')}
          />
        </View>
      </ScrollView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingVertical: scaleHeight(spacing.sm),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
  },
  iconButton: {
    width: moderateScale(sizes.touch),
    height: moderateScale(sizes.touch),
    borderRadius: moderateScale(sizes.touch / 2),
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButton: {
    backgroundColor: palette.dangerSoft,
    borderColor: palette.dangerBorder,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.xs),
    paddingBottom: scaleHeight(40),
  },
  card: {
    marginBottom: scaleHeight(spacing.md),
  },
  habitTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: moderateScale(sizes.iconCircle),
    height: moderateScale(sizes.iconCircle),
    borderRadius: moderateScale(sizes.iconCircle / 2),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  habitTexts: {
    flex: 1,
  },
  habitTitle: {
    fontSize: moderateScale(20),
    fontWeight: '800',
    letterSpacing: -0.3,
    color: palette.textPrimary,
  },
  progressText: {
    fontSize: moderateScale(15),
    fontWeight: '700',
    marginTop: scaleHeight(spacing.xxs),
  },
  completedCount: {
    fontWeight: '800',
  },
  targetCount: {
    color: palette.textSecondary,
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: scaleHeight(spacing.sm),
  },
  weekDayText: {
    ...text(typography.label, palette.textMuted),
    letterSpacing: 0.4,
    width: `${100 / 7}%`,
    textAlign: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDayCell: {
    width: `${100 / 7}%`,
    height: scaleWidth(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: scaleWidth(32),
    height: scaleWidth(32),
    borderRadius: scaleWidth(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeCircle: {
    backgroundColor: palette.success,
  },
  calendarDayText: {
    fontSize: moderateScale(13),
    fontWeight: '600',
    color: palette.textPrimary,
  },
  completeDayText: {
    color: palette.bg,
    fontWeight: '800',
  },
  loaderContainer: {
    paddingVertical: scaleHeight(30),
  },
  gridRow: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.md),
  },
});

export default HabitDetailsScreen;
