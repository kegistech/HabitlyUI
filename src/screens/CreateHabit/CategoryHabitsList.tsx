// src/screens/Habits/HabitTemplatesScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Laptop,
  Globe,
  BookOpen,
  GlassWater,
  Activity,
  Smile,
  Sparkles,
  Moon,
  Footprints,
  TrendingUp,
  Home,
  HeartIcon,
  Flame,
  SearchX,
} from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight } from '../../styles/responsive';
import { getApi } from '../../services/commonAPIs';
import { habitsMasterAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, EmptyState, Loader, MenuRow, ScreenHeader, ThemedAppModal } from '../../components/common';
import { palette, spacing, text, typography } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'CategoryHabitsList'>;

interface ExtraData {
  description?: string;
  imageName?: string;
  iconColor?: string;
  isTrendingHabit?: boolean;
  habitCategoryId?: number;
}

interface DropdownResponseDto {
  id: number | string;
  name: string;
  codeOrSubTitle?: string;
  extraData?: ExtraData;
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

interface HabitItem {
  id: number | string;
  title: string;
  subtitle: string;
  icon: any;
  iconColor: string;
}

// Map server icon strings to Lucide components
const getLucideIcon = (iconName?: string) => {
  switch (iconName?.toLowerCase()) {
    case 'laptop':
    case 'study':
      return Laptop;
    case 'globe':
    case 'language':
      return Globe;
    case 'book':
    case 'bookopen':
    case 'read':
      return BookOpen;
    case 'glasswater':
    case 'water':
      return GlassWater;
    case 'activity':
    case 'exercise':
      return Activity;
    case 'smile':
    case 'brush':
      return Smile;
    case 'sparkles':
    case 'meditate':
      return Sparkles;
    case 'moon':
    case 'sleep':
      return Moon;
    case 'footprints':
    case 'walk':
      return Footprints;
    case 'trending':
    case 'trendingup':
      return TrendingUp;
    case 'home':
      return Home;
    case 'heart':
      return HeartIcon;
    case 'flame':
      return Flame;
    default:
      return Sparkles;
  }
};

const CategoryHabitsListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();

  const categoryId = route.params?.categoryId;
  const categoryTitle = route.params?.categoryName || t('categoryHabits.defaultCategoryTitle');

  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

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

  const fetchHabits = useCallback(
    async (isRefreshingCall = false) => {
      if (isRefreshingCall) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      // Build query params dynamically
      const queryParams = categoryId ? `?habitCategoryId=${categoryId}` : '';
      const endpoint = `${habitsMasterAPI}${queryParams}`;

      await getApi(
        endpoint,
        (res: ApiResponse<DropdownResponseDto[]>) => {
          if (res?.succeeded && Array.isArray(res.data)) {
            const formattedHabits: HabitItem[] = res.data.map((item) => {
              const extra = item.extraData || {};
              const IconComponent = getLucideIcon(extra.imageName);

              return {
                id: item.id,
                title: item.name,
                subtitle: item.codeOrSubTitle || extra.description || '',
                icon: IconComponent,
                iconColor: extra.iconColor || '#29B6F6',
              };
            });

            setHabits(formattedHabits);
          } else {
            showAppModal(
  'error',
 t('categoryHabits.alerts.noticeTitle'),
 res?.message || t('categoryHabits.alerts.fetchError')
);

          }
          setIsLoading(false);
          setIsRefreshing(false);
        },
        (err: any) => {
          setIsLoading(false);
          setIsRefreshing(false);
          showAppModal(
  'error',
   t('categoryHabits.alerts.errorTitle'),
 err?.message || t('categoryHabits.alerts.connectError')
);
        }
      );
    },
    [categoryId, t]
  );

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSelectHabit = (habit: HabitItem) => {
    navigation.navigate('CreateRegularHabit', {
      habitName: habit.title,
      habitMasterId: habit.id,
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

      {/* 1. Header with Back Button */}
      <ScreenHeader title={categoryTitle} onBack={handleBack} />

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchHabits(true)}
            tintColor={palette.brandStart}
            colors={[palette.brandStart]}
            progressBackgroundColor={palette.card}
          />
        }
      >
        {/* Count Label */}
        <View style={styles.countContainer}>
          <Text style={text(typography.label, palette.textMuted)}>
            {t('categoryHabits.habitsCount', { count: habits.length })}
          </Text>
        </View>

        {/* 2. Main List Card */}
        {isLoading ? (
          <Loader style={styles.loaderContainer} />
        ) : habits.length === 0 ? (
          <EmptyState icon={SearchX} message={t('categoryHabits.emptyState')} />
        ) : (
          <Card padding={0}>
            {habits.map((item, index) => {
              const isLast = index === habits.length - 1;

              return (
                <MenuRow
                  key={item.id}
                  icon={item.icon}
                  iconColor={item.iconColor}
                  title={item.title}
                  subtitle={item.subtitle || undefined}
                  onPress={() => handleSelectHabit(item)}
                  divider={!isLast}
                />
              );
            })}
          </Card>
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
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.sm),
    paddingBottom: scaleHeight(spacing.xxl),
  },
  countContainer: {
    marginBottom: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  loaderContainer: {
    paddingVertical: scaleHeight(40),
  },
});

export default CategoryHabitsListScreen;
