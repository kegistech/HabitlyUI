// src/screens/CreateHabitMenu/index.tsx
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
  CalendarDays,
  CheckSquare,
  TrendingUp,
  Home,
  HeartIcon,
  Flame,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi } from '../../services/commonAPIs';
import { habitCategoriesAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, Loader, ScalePressable, ScreenHeader, ThemedAppModal } from '../../components/common';
import { accents, palette, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateHabit'>;

interface CategoryExtraData {
  description?: string;
  imageName?: string;
  iconColor?: string;
}

interface DropdownResponseDto {
  id: string | number;
  name: string;
  extraData?: CategoryExtraData;
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

interface CategoryCard {
  id: string | number;
  title: string;
  subtitle: string;
  icon: any;
  accentColor: string;
  badgeBg: string;
}

// Map server icon names/colors or provide sensible defaults
const getCategoryGraphic = (iconName?: string, hexColor?: string) => {
  const accentColor = hexColor || '#29B6F6';
  const badgeBg = hexColor ? `${hexColor}26` : 'rgba(41, 182, 246, 0.15)';

  let IconComponent = Sparkles;
  switch (iconName?.toLowerCase()) {
    case 'trending':
    case 'trendingup':
      IconComponent = TrendingUp;
      break;
    case 'home':
    case 'staying_home':
      IconComponent = Home;
      break;
    case 'heart':
    case 'hearticon':
    case 'preventive_care':
      IconComponent = HeartIcon;
      break;
    case 'flame':
    case 'must_have':
      IconComponent = Flame;
      break;
    default:
      IconComponent = Sparkles;
      break;
  }

  return { IconComponent, accentColor, badgeBg };
};

const CreateHabitScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  const [categories, setCategories] = useState<CategoryCard[]>([]);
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

  const fetchCategories = useCallback(
    async (isRefreshingCall = false) => {
      if (isRefreshingCall) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      await getApi(
        habitCategoriesAPI,
        (res: ApiResponse<DropdownResponseDto[]>) => {
          if (res?.succeeded && Array.isArray(res.data)) {
            const formattedCategories: CategoryCard[] = res.data.map((item) => {
              const extra = item.extraData || {};
              const { IconComponent, accentColor, badgeBg } = getCategoryGraphic(
                extra.imageName,
                extra.iconColor
              );

              return {
                id: item.id,
                title: item.name,
                subtitle: extra.description || t('createHabitMenu.defaultCategorySubtitle'),
                icon: IconComponent,
                accentColor,
                badgeBg,
              };
            });

            setCategories(formattedCategories);
          } else {
            showAppModal(
  'warning',
 t('createHabitMenu.alerts.noticeTitle'),
              res?.message || t('createHabitMenu.alerts.fetchError')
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
  t('createHabitMenu.alerts.errorTitle'),
 err?.message || t('createHabitMenu.alerts.connectError')
);
        }
      );
    },
    [t]
  );

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleClose = () => {
    navigation.goBack();
  };

  const handleSelectRegularHabit = () => {
    navigation.navigate('CreateRegularHabit');
  };

  const handleSelectOneTimeTask = () => {
    navigation.navigate('CreateOneTimeHabit');
  };

  const handleSelectCategory = (categoryId: string | number, categoryName: string) => {
    // Navigating with category ID so the next screen can query habits by category ID
    navigation.navigate('CategoryHabitsList', {
      categoryId,
      categoryName,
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

      {/* Header with Close Button */}
      <ScreenHeader title={t('createHabitMenu.headerTitle')} onBack={handleClose} backIcon="close" />

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchCategories(true)}
            tintColor={palette.brandStart}
            colors={[palette.brandStart]}
            progressBackgroundColor={palette.card}
          />
        }
      >
        {/* Top Type Selectors */}
        <ScalePressable style={styles.typeCardWrap} onPress={handleSelectRegularHabit} accessibilityLabel={t('createHabitMenu.regularHabit')}>
          <Card style={styles.typeCard}>
            <View style={styles.typeRow}>
              <View style={[styles.typeIconBox, { backgroundColor: withAlpha(palette.defaultAccent, 0.16) }]}>
                <CalendarDays size={moderateScale(22)} color={palette.defaultAccent} />
              </View>
              <Text style={[text(typography.cardTitle), styles.typeTitle]}>{t('createHabitMenu.regularHabit')}</Text>
              <ChevronRight size={moderateScale(18)} color={palette.textSecondary} />
            </View>
          </Card>
        </ScalePressable>

        <ScalePressable style={styles.typeCardWrap} onPress={handleSelectOneTimeTask} accessibilityLabel={t('createHabitMenu.oneTimeTask')}>
          <Card style={styles.typeCard}>
            <View style={styles.typeRow}>
              <View style={[styles.typeIconBox, { backgroundColor: withAlpha(accents.productivity, 0.16) }]}>
                <CheckSquare size={moderateScale(22)} color={accents.productivity} />
              </View>
              <Text style={[text(typography.cardTitle), styles.typeTitle]}>{t('createHabitMenu.oneTimeTask')}</Text>
              <ChevronRight size={moderateScale(18)} color={palette.textSecondary} />
            </View>
          </Card>
        </ScalePressable>

        {/* Section Divider Header */}
        <View style={styles.sectionHeader}>
          <Text style={text(typography.label, palette.textMuted)}>{t('createHabitMenu.sectionHeader')}</Text>
        </View>

        {/* Category Discovery List */}
        {isLoading ? (
          <Loader style={styles.loaderContainer} />
        ) : (
          categories.map((cat) => {
            const IconComponent = cat.icon;
            return (
              <ScalePressable
                key={cat.id}
                style={styles.typeCardWrap}
                onPress={() => handleSelectCategory(cat.id, cat.title)}
                accessibilityLabel={`${cat.title}, ${cat.subtitle}`}
              >
                <Card style={styles.categoryCard}>
                  <View style={styles.typeRow}>
                    <View style={styles.categoryLeftText}>
                      <Text style={[text(typography.cardTitle), styles.catTitle]}>{cat.title}</Text>
                      <Text style={styles.catSubtitle}>{cat.subtitle}</Text>
                    </View>

                    <View style={styles.categoryRightGraphic}>
                      <View style={[styles.graphicCircleBg, { backgroundColor: cat.badgeBg }]}>
                        <IconComponent size={moderateScale(26)} color={cat.accentColor} />
                      </View>
                      <ChevronRight size={moderateScale(18)} color={palette.textSecondary} style={styles.chevron} />
                    </View>
                  </View>
                </Card>
              </ScalePressable>
            );
          })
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
    paddingBottom: scaleHeight(40),
  },

  // Primary Option Cards
  typeCardWrap: {
    marginBottom: scaleHeight(spacing.md),
  },
  typeCard: {
    paddingVertical: scaleHeight(spacing.lg),
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeIconBox: {
    width: moderateScale(sizes.iconCircle),
    height: moderateScale(sizes.iconCircle),
    borderRadius: moderateScale(sizes.iconCircle / 2),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.card),
  },
  typeTitle: {
    flex: 1,
    marginRight: scaleWidth(spacing.sm),
  },

  // Section Header
  sectionHeader: {
    marginTop: scaleHeight(spacing.md),
    marginBottom: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },

  loaderContainer: {
    paddingVertical: scaleHeight(30),
  },

  // Category Cards
  categoryCard: {
    paddingVertical: scaleHeight(spacing.lg),
  },
  categoryLeftText: {
    flex: 1,
    paddingRight: scaleWidth(spacing.md),
  },
  catTitle: {
    marginBottom: scaleHeight(spacing.xxs),
  },
  catSubtitle: {
    ...text(typography.secondary, palette.textSecondary),
    lineHeight: moderateScale(17),
  },
  categoryRightGraphic: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  graphicCircleBg: {
    width: moderateScale(52),
    height: moderateScale(52),
    borderRadius: moderateScale(26),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    marginLeft: scaleWidth(spacing.xs),
  },
});

export default CreateHabitScreen;
