// src/screens/ReflectionTime/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
  Animated,
  Easing,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale, isTablet } from '../../styles/responsive';
import { putApi } from '../../services/commonAPIs';
import { updateReflectionTimeAPI } from '../../services/apiendpoints';
import { Moon } from 'lucide-react-native';
import { AppButton } from '../../components/common';
import { AuthErrorBanner } from '../../components/auth';
import { authBaseStyles, authGradient } from '../../styles/authTheme';
import { accents, cardGradient, palette, radius, spacing, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'ReflectionTime'>;

const ITEM_HEIGHT = scaleHeight(50);

// Helper arrays for wheel picker values
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const PERIODS = ['AM', 'PM'];

const ReflectionTimeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  // Time selection state (Default: 07:30 PM)
  const [selectedHour, setSelectedHour] = useState('07');
  const [selectedMinute, setSelectedMinute] = useState('30');
  const [selectedPeriod, setSelectedPeriod] = useState('PM');

  // Loading and Error States
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // FlatList Refs for initial scroll alignment
  const hoursListRef = useRef<FlatList>(null);
  const minutesListRef = useRef<FlatList>(null);
  const periodsListRef = useRef<FlatList>(null);

  // Entrance animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(25)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Format 12-hour selection into C# TimeOnly format ("HH:mm:ss")
  const formatToTimeOnly = (hourStr: string, minuteStr: string, periodStr: string): string => {
    let hour = parseInt(hourStr, 10);
    if (periodStr === 'PM' && hour < 12) {
      hour += 12;
    } else if (periodStr === 'AM' && hour === 12) {
      hour = 0;
    }
    const formattedHour = String(hour).padStart(2, '0');
    return `${formattedHour}:${minuteStr}:00`;
  };

  const handleContinue = () => {
    setErrorMessage('');
    const formattedTimeOnly = formatToTimeOnly(selectedHour, selectedMinute, selectedPeriod);

    const payload = {
      reflectionTime: formattedTimeOnly,
    };

    setIsLoading(true);
    putApi(
      updateReflectionTimeAPI,
      payload,
      (response: any) => {
        setIsLoading(false);
        if (response && (response.succeeded || response.isSuccess || response.status === 200)) {
          navigation.navigate('Dashboard');
        } else {
          setErrorMessage(response?.message || t('reflectionTime.errors.updateFailed'));
        }
      },
      (error: any) => {
        setIsLoading(false);
        const serverMsg =
          error?.response?.data?.message || error?.message || t('reflectionTime.errors.networkError');
        setErrorMessage(serverMsg);
      }
    );
  };

  // Wheel Scroll Handlers
  const handleScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
    data: string[],
    setter: (val: string) => void
  ) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const index = Math.round(offsetY / ITEM_HEIGHT);
    if (index >= 0 && index < data.length) {
      setter(data[index]);
    }
  };

  const renderPickerColumn = (
    data: string[],
    selectedValue: string,
    onSelect: (val: string) => void,
    listRef: React.RefObject<FlatList | null>
  ) => {
    const initialIndex = data.indexOf(selectedValue);

    return (
      <View style={styles.columnContainer}>
        <FlatList
          ref={listRef}
          data={data}
          keyExtractor={(item) => item}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          initialScrollIndex={initialIndex >= 0 ? initialIndex : 0}
          getItemLayout={(_, index) => ({
            length: ITEM_HEIGHT,
            offset: ITEM_HEIGHT * index,
            index,
          })}
          contentContainerStyle={{
            paddingVertical: ITEM_HEIGHT, // Centers first and last items
          }}
          onMomentumScrollEnd={(e) => handleScroll(e, data, onSelect)}
          renderItem={({ item }) => {
            const isSelected = item === selectedValue;
            return (
              <TouchableOpacity
                style={[styles.pickerItem, { height: ITEM_HEIGHT }]}
                onPress={() => onSelect(item)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    isSelected && styles.selectedPickerItemText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    );
  };

  return (
    <LinearGradient
      colors={authGradient.colors}
      locations={authGradient.locations}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Ambient background glow */}
      <View style={styles.ambientGlow} pointerEvents="none" />

      <SafeAreaView style={styles.safeArea}>
        <Animated.View
          style={[
            styles.contentContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Main Question Title & Badge */}
          <View style={styles.headerContainer}>
            <View style={styles.heroIconCircle} importantForAccessibility="no-hide-descendants">
              <Moon size={moderateScale(30)} color={accents.mindfulness} />
            </View>

            <View style={[styles.tagBadge, styles.tagBadgeCentered]}>
              <Text style={styles.tagBadgeText}>{t('reflectionTime.badge')}</Text>
            </View>

            <Text style={styles.questionText} accessibilityRole="header">
              {t('reflectionTime.title')}
            </Text>
            <Text style={styles.subText}>
              {t('reflectionTime.subtitle')}
            </Text>
          </View>

          {/* Time Picker Wheel Section */}
          <View style={styles.pickerSectionContainer}>
            {errorMessage ? <AuthErrorBanner message={errorMessage} style={styles.errorBanner} /> : null}

            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pickerWrapper}
            >
              {/* Active Selection Box */}
              <View style={styles.selectionHighlight} pointerEvents="none" />

              <View style={styles.pickerColumnsContainer}>
                {/* Hours Wheel */}
                {renderPickerColumn(HOURS, selectedHour, setSelectedHour, hoursListRef)}

                <Text style={styles.timeSeparator}>:</Text>

                {/* Minutes Wheel */}
                {renderPickerColumn(MINUTES, selectedMinute, setSelectedMinute, minutesListRef)}

                {/* AM / PM Wheel */}
                {renderPickerColumn(PERIODS, selectedPeriod, setSelectedPeriod, periodsListRef)}
              </View>
            </LinearGradient>
          </View>

          {/* Action Button */}
          <View style={styles.bottomContainer}>
            <View style={styles.primaryGlow}>
              <AppButton
                title={t('reflectionTime.buttons.continue')}
                onPress={handleContinue}
                loading={isLoading}
                disabled={isLoading}
                style={styles.primaryButton}
              />
            </View>
          </View>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  ...authBaseStyles,
  ambientGlow: {
    ...authBaseStyles.ambientGlow,
    top: '18%',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: scaleWidth(spacing.xxl),
    justifyContent: 'space-between',
    paddingTop: scaleHeight(spacing.xl),
    paddingBottom: scaleHeight(spacing.xl),
  },

  // Header Section
  headerContainer: {
    alignItems: 'center',
    marginTop: scaleHeight(spacing.md),
  },
  heroIconCircle: {
    width: moderateScale(64),
    height: moderateScale(64),
    borderRadius: moderateScale(32),
    backgroundColor: withAlpha(accents.mindfulness, 0.16),
    borderWidth: 1,
    borderColor: withAlpha(accents.mindfulness, 0.35),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scaleHeight(spacing.lg),
  },
  tagBadgeCentered: {
    alignSelf: 'center',
  },
  questionText: {
    fontSize: moderateScale(isTablet ? 36 : 28),
    fontWeight: '900',
    letterSpacing: -0.5,
    color: palette.textPrimary,
    textAlign: 'center',
    lineHeight: moderateScale(isTablet ? 44 : 36),
    marginBottom: scaleHeight(spacing.md),
  },
  subText: {
    fontSize: moderateScale(isTablet ? 16 : 14),
    fontWeight: '500',
    color: palette.textSecondary,
    textAlign: 'center',
    lineHeight: moderateScale(20),
    paddingHorizontal: scaleWidth(spacing.md),
  },

  // Picker Section Wrapper
  pickerSectionContainer: {
    width: '100%',
    alignItems: 'center',
  },
  errorBanner: {
    width: '100%',
    marginBottom: scaleHeight(spacing.lg),
  },

  // Time Picker Section
  pickerWrapper: {
    height: ITEM_HEIGHT * 3,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginVertical: scaleHeight(10),
    width: '100%',
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  selectionHighlight: {
    position: 'absolute',
    height: ITEM_HEIGHT,
    width: '90%',
    backgroundColor: palette.brandSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  pickerColumnsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  columnContainer: {
    height: ITEM_HEIGHT * 3,
    width: scaleWidth(80),
  },
  pickerItem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    color: palette.textMuted,
    fontSize: moderateScale(22),
    fontWeight: '600',
  },
  selectedPickerItemText: {
    color: palette.brandStart,
    fontSize: moderateScale(28),
    fontWeight: '900',
  },
  timeSeparator: {
    color: palette.brandStart,
    fontSize: moderateScale(26),
    fontWeight: '900',
    marginHorizontal: scaleWidth(spacing.xxs),
  },

  // Button Section
  bottomContainer: {
    marginBottom: scaleHeight(10),
    width: '100%',
  },
});

export default ReflectionTimeScreen;
