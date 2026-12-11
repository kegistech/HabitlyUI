// src/screens/Habits/AllHabitsScreen.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Activity, CheckCircle2, Target } from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi } from '../../services/commonAPIs';
import { upcomingHabitsAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, Chip, EmptyState, Loader, ProgressBar, ScalePressable, ScreenHeader, ThemedAppModal } from '../../components/common';
import { palette, radius, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'AllHabits'>;

type TabType = 'REGULAR' | 'ONE_TIME';

export interface UpcomingHabitResponse {
  habitId: number;
  name: string;
  description?: string;
  colorCodeId: number;
  targetValue: number;
  completedValue: number;
  pendingValue: number;
  valueTypeName: string;
  goalTypeName: string;
  habitType: number; // 1: Regular Habit, 2: One-Time Task
  isCompleted: boolean;
  reminders: string[];
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

const AllHabitsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>('REGULAR');
  const [allHabits, setAllHabits] = useState<UpcomingHabitResponse[]>([]);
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
  useEffect(() => {
    fetchUpcomingHabits();
  }, []);

  const fetchUpcomingHabits = async () => {
    setIsLoading(true);
    await getApi(
      upcomingHabitsAPI,
      (res: ApiResponse<UpcomingHabitResponse[]>) => {
        setIsLoading(false);
        if (res?.succeeded && Array.isArray(res.data)) {
          setAllHabits(res.data);
        } else {
          setAllHabits([]);
        }
      },
      (err: any) => {
        setIsLoading(false);
        setAllHabits([]);
       showAppModal(
  'error',
 t('allHabits.alerts.errorTitle'),
          err?.message || t('allHabits.alerts.fetchFailed')
);
      }
    );
  };

  // Filter habits according to active tab based on habitType (1 = Regular, 2 = One-Time)
  const displayedHabits = useMemo(() => {
    return allHabits.filter((habit) => {
      if (activeTab === 'REGULAR') {
        return habit.habitType === 1;
      }
      if (activeTab === 'ONE_TIME') {
        return habit.habitType === 2;
      }
      return true;
    });
  }, [allHabits, activeTab]);

  const handleNavigateToDetails = (item: UpcomingHabitResponse) => {
    navigation.navigate('HabitDetails', {
      habitData: item,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
      />
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />

      {/* 1. Header Bar */}
      <ScreenHeader title={t('allHabits.screenTitle')} onBack={() => navigation.goBack()} />

      {/* 2. Navigation Tabs */}
      <View style={styles.tabContainer} accessibilityRole="tablist">
        <ScalePressable
          style={[styles.tabButton, activeTab === 'REGULAR' && styles.activeTabButton]}
          onPress={() => setActiveTab('REGULAR')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'REGULAR' }}
        >
          <Text
            style={[styles.tabText, activeTab === 'REGULAR' && styles.activeTabText]}
            numberOfLines={1}
          >
            {t('allHabits.tabs.regular')}
          </Text>
        </ScalePressable>

        <ScalePressable
          style={[styles.tabButton, activeTab === 'ONE_TIME' && styles.activeTabButton]}
          onPress={() => setActiveTab('ONE_TIME')}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'ONE_TIME' }}
        >
          <Text
            style={[styles.tabText, activeTab === 'ONE_TIME' && styles.activeTabText]}
            numberOfLines={1}
          >
            {t('allHabits.tabs.oneTime')}
          </Text>
        </ScalePressable>
      </View>

      {/* 3. Main Content Area */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <Loader style={styles.loaderContainer} />
        ) : displayedHabits.length === 0 ? (
          <EmptyState
            icon={Target}
            message={
              activeTab === 'REGULAR'
                ? t('allHabits.emptyState.regular')
                : t('allHabits.emptyState.oneTime')
            }
          />
        ) : (
          <View style={styles.tabContentContainer}>
            {displayedHabits.map((item) => {
              const progressPercent = Math.min(
                100,
                Math.round((item.completedValue / Math.max(1, item.targetValue)) * 100)
              );

              return (
                <ScalePressable
                  key={item.habitId}
                  onPress={() => handleNavigateToDetails(item)}
                  accessibilityLabel={`${item.name}, ${item.completedValue}/${item.targetValue} ${item.valueTypeName || t('allHabits.defaults.times')}`}
                >
                  <Card tone={item.isCompleted ? 'success' : 'default'}>
                    {/* Card Header Row */}
                    <View style={styles.habitCardTop}>
                      <View style={styles.habitCardLeft}>
                        <View
                          style={[
                            styles.iconContainer,
                            item.isCompleted && styles.completedIconContainer,
                          ]}
                        >
                          {item.isCompleted ? (
                            <CheckCircle2 size={moderateScale(22)} color={palette.success} />
                          ) : (
                            <Activity size={moderateScale(22)} color={palette.defaultAccent} />
                          )}
                        </View>
                        <View style={styles.habitInfo}>
                          <Text style={styles.habitTitle} numberOfLines={2}>{item.name}</Text>
                          {item.description ? (
                            <Text style={styles.habitDescription} numberOfLines={1}>
                              {item.description}
                            </Text>
                          ) : null}
                          <Chip
                            label={item.goalTypeName || t('allHabits.defaults.daily')}
                            color={palette.defaultAccent}
                            style={styles.badge}
                          />
                        </View>
                      </View>

                      <View style={styles.habitCardRight}>
                        <Text style={styles.progressCounter}>
                          <Text style={[styles.currentProgress, item.isCompleted && styles.currentProgressDone]}>
                            {item.completedValue}
                          </Text>
                          /{item.targetValue}
                        </Text>
                        <Text style={styles.progressUnit} numberOfLines={1}>
                          {item.valueTypeName || t('allHabits.defaults.times')}
                        </Text>
                      </View>
                    </View>

                    {/* Progress Bar */}
                    <ProgressBar
                      progress={progressPercent / 100}
                      color={palette.defaultAccent}
                      completed={item.isCompleted}
                      style={styles.progressBar}
                    />
                  </Card>
                </ScalePressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },

  /* Tabs (segmented pill) */
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: scaleWidth(spacing.lg),
    marginTop: scaleHeight(spacing.xs),
    padding: scaleWidth(spacing.xxs),
    borderRadius: radius.pill,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
  },
  tabButton: {
    flex: 1,
    minHeight: moderateScale(40),
    paddingHorizontal: scaleWidth(spacing.sm),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  activeTabButton: {
    backgroundColor: palette.successSoft,
  },
  tabText: {
    fontSize: moderateScale(13),
    fontWeight: '800',
    letterSpacing: 0.3,
    color: palette.textSecondary,
  },
  activeTabText: {
    color: palette.success,
  },

  /* Scroll Content */
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.lg),
    paddingBottom: scaleHeight(40),
  },
  tabContentContainer: {
    gap: scaleHeight(spacing.md),
  },

  /* Habit Card (Today style) */
  habitCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  habitCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: moderateScale(sizes.iconCircle),
    height: moderateScale(sizes.iconCircle),
    borderRadius: moderateScale(sizes.iconCircle / 2),
    backgroundColor: withAlpha(palette.defaultAccent, 0.2),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  completedIconContainer: {
    backgroundColor: palette.successSoft,
  },
  habitInfo: {
    justifyContent: 'center',
    flex: 1,
  },
  habitTitle: {
    ...text(typography.cardTitle),
    marginBottom: scaleHeight(2),
  },
  habitDescription: {
    ...text(typography.secondary, palette.textSecondary),
    marginBottom: scaleHeight(spacing.xxs),
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: scaleHeight(spacing.xxs),
  },
  habitCardRight: {
    alignItems: 'flex-end',
    marginLeft: scaleWidth(spacing.md),
    maxWidth: '35%',
  },
  progressCounter: {
    fontSize: moderateScale(15),
    fontWeight: '800',
    color: palette.textMuted,
  },
  currentProgress: {
    color: palette.defaultAccent,
  },
  currentProgressDone: {
    color: palette.success,
  },
  progressUnit: {
    ...text(typography.secondary, palette.textSecondary),
    marginTop: 2,
  },
  progressBar: {
    marginTop: scaleHeight(spacing.md),
  },

  loaderContainer: {
    paddingVertical: scaleHeight(40),
  },
});

export default AllHabitsScreen;
