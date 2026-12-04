// src/screens/Stats/YourStatsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  Check,
  TrendingUp,
  BarChart2,
  Sparkles,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import AppLayout from '../AppLayout';
import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi } from '../../services/commonAPIs';
import { habitStatsAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, Loader, ThemedAppModal } from '../../components/common';
import { MonthSwitcher, StatTile, StreakBanner } from '../../components/stats';
import { accents, palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Stats'>;

export interface CalendarDayStat {
  date: string;
  dayNumber: number;
  completionStatus: number; // 0: None, 1: Partial/Some, 2: All complete
  totalScheduledHabits: number;
  completedHabitsCount: number;
}

export interface HabitStatsData {
  month: number;
  year: number;
  calendarDays: CalendarDayStat[];
  currentStreak: number;
  longestStreak: number;
  totalPerfectDays: number;
  totalTimesCompleted: number;
  habitCompletionRate: number;
  averagePerDaily: number;
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

const StatsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  const daysOfWeek = [
    t('stats.daysOfWeek.sun'),
    t('stats.daysOfWeek.mon'),
    t('stats.daysOfWeek.tue'),
    t('stats.daysOfWeek.wed'),
    t('stats.daysOfWeek.thu'),
    t('stats.daysOfWeek.fri'),
    t('stats.daysOfWeek.sat'),
  ];

  const monthNames = t('stats.months', { returnObjects: true }) as string[];

  // Default to current Month and Year
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());

  const [statsData, setStatsData] = useState<HabitStatsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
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

  // Fetch Stats API
  const fetchStats = useCallback(
    async (month: number, year: number) => {
      setIsLoading(true);
      const endpoint = `${habitStatsAPI}?month=${month}&year=${year}`;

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
  t('stats.errors.fetchFailedTitle'),
            err?.message || t('stats.errors.fetchFailedMessage')
);
        }
      );
    },
    [t]
  );

  useEffect(() => {
    fetchStats(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, fetchStats]);

  // Handle Month Navigation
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

  // Render Dynamic Calendar Grid with API Completion Status
  const renderCalendarDays = () => {
    if (!statsData || !statsData.calendarDays) return null;

    const days = [];

    // Determine start day index for offset (0: Sun, 1: Mon, ..., 6: Sat)
    const firstDayOfMonth = new Date(selectedYear, selectedMonth - 1, 1).getDay();

    // Render leading empty padding cells
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<View key={`pad-${i}`} style={styles.calendarDayCell} />);
    }

    // Render API calendar day cells
    statsData.calendarDays.forEach((item) => {
      const isAllComplete = item.completionStatus === 2;
      const isSomeComplete = item.completionStatus === 1;

      days.push(
        <View key={`day-${item.dayNumber}`} style={styles.calendarDayCell}>
          <View
            style={[
              styles.dayCircle,
              isAllComplete && styles.allCompleteCircle,
              isSomeComplete && styles.someCompleteRing,
            ]}
          >
            <Text
              style={[
                styles.calendarDayText,
                isAllComplete && styles.allCompleteDayText,
              ]}
            >
              {item.dayNumber}
            </Text>
          </View>
        </View>
      );
    });

    return days;
  };

  return (
    <AppLayout navigation={navigation} currentRoute="Stats" title={t('stats.title')}>
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
      />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Monthly Calendar Card */}
        <Card style={styles.card}>
          {/* Month Navigation Header */}
          <MonthSwitcher
            title={`${monthNames[selectedMonth - 1]} ${selectedYear}`}
            onPrev={handlePrevMonth}
            onNext={handleNextMonth}
          />

          {/* Days of Week Header */}
          <View style={styles.weekHeader}>
            {daysOfWeek.map((day, idx) => (
              <Text key={idx} style={styles.weekDayText} numberOfLines={1}>
                {day}
              </Text>
            ))}
          </View>

          {/* Dynamic Calendar Grid */}
          {isLoading ? (
            <Loader size="small" style={styles.loaderContainer} />
          ) : (
            <View style={styles.calendarGrid}>{renderCalendarDays()}</View>
          )}

          {/* Legend */}
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View style={styles.legendDot} />
              <Text style={styles.legendText}>{t('stats.legend.allComplete')}</Text>
            </View>

            <View style={styles.legendItem}>
              <View style={styles.legendRing} />
              <Text style={styles.legendText}>{t('stats.legend.someComplete')}</Text>
            </View>
          </View>
        </Card>

        {/* 2. Motivational Speech Banner */}
        <View style={styles.quoteCard}>
          <View style={styles.quoteIconCircle}>
            <Sparkles size={moderateScale(18)} color={palette.brandStart} />
          </View>
          <Text style={styles.quoteText}>{t('stats.quote')}</Text>
        </View>

        {/* 3. Streak Banner Card */}
        <StreakBanner
          currentValue={t('stats.days', { count: statsData?.currentStreak ?? 0 })}
          currentLabel={t('stats.currentStreak')}
          longestValue={t('stats.days', { count: statsData?.longestStreak ?? 0 })}
          longestLabel={t('stats.longestStreak')}
        />

        {/* 4. 2x2 Stats Grid */}
        <View style={styles.statsGrid}>
          {/* Row 1 */}
          <View style={styles.gridRow}>
            {/* Total Perfect Days */}
            <StatTile
              icon={Calendar}
              color={accents.mindfulness}
              value={t('stats.days', { count: statsData?.totalPerfectDays ?? 0 })}
              label={t('stats.totalPerfectDays')}
            />

            {/* Total Times Completed */}
            <StatTile
              icon={Check}
              color={palette.success}
              value={statsData ? statsData.totalTimesCompleted : 0}
              label={t('stats.totalTimesCompleted')}
            />
          </View>

          {/* Row 2 */}
          <View style={styles.gridRow}>
            {/* Habit Completion Rate */}
            <StatTile
              icon={TrendingUp}
              color={accents.productivity}
              value={statsData ? `${statsData.habitCompletionRate}%` : '0%'}
              label={t('stats.habitCompletionRate')}
            />

            {/* Average Per Daily */}
            <StatTile
              icon={BarChart2}
              color={accents.social}
              value={statsData ? statsData.averagePerDaily.toFixed(1) : '0.0'}
              label={t('stats.averagePerDaily')}
            />
          </View>
        </View>
      </ScrollView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(100),
  },

  /* Card Base */
  card: {
    marginBottom: scaleHeight(spacing.md),
  },

  /* Calendar Card */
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
    marginBottom: scaleHeight(spacing.sm),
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
  allCompleteCircle: {
    backgroundColor: palette.success,
  },
  someCompleteRing: {
    borderWidth: 2,
    borderColor: palette.success,
    backgroundColor: palette.successSoft,
  },
  calendarDayText: {
    fontSize: moderateScale(13),
    fontWeight: '600',
    color: palette.textPrimary,
  },
  allCompleteDayText: {
    color: palette.bg,
    fontWeight: '800',
  },
  loaderContainer: {
    paddingVertical: scaleHeight(30),
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: scaleWidth(spacing.xxl),
    rowGap: scaleHeight(spacing.xs),
    marginTop: scaleHeight(spacing.xs),
    paddingTop: scaleHeight(spacing.md),
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: scaleWidth(10),
    height: scaleWidth(10),
    borderRadius: scaleWidth(5),
    marginRight: scaleWidth(spacing.sm),
    backgroundColor: palette.success,
  },
  legendRing: {
    width: scaleWidth(10),
    height: scaleWidth(10),
    borderRadius: scaleWidth(5),
    borderWidth: 2,
    marginRight: scaleWidth(spacing.sm),
    borderColor: palette.success,
  },
  legendText: {
    ...text(typography.secondary, palette.textSecondary),
  },

  /* Speech Quote Card */
  quoteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.brandSoft,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    borderRadius: radius.xl,
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.card),
    marginBottom: scaleHeight(spacing.md),
  },
  quoteIconCircle: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    backgroundColor: withAlpha(palette.brandStart, 0.18),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  quoteText: {
    flex: 1,
    ...text(typography.body, palette.textPrimary),
    lineHeight: moderateScale(20),
  },

  /* 2x2 Stats Grid */
  statsGrid: {
    gap: scaleHeight(spacing.md),
  },
  gridRow: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.md),
  },
});

export default StatsScreen;
