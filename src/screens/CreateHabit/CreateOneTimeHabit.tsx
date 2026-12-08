// src/screens/Habits/CreateOneTimeHabit.tsx
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  StatusBar,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Calendar, ChevronRight } from 'lucide-react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi, postApi, putApi } from '../../services/commonAPIs';
import { colorCodesAPI, habitAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, ScalePressable, ScreenHeader, ThemedAppModal, Toggle } from '../../components/common';
import { AddReminderButton, ColorSwatch, ReminderRow, SavePill } from '../../components/habitForm';
import { palette, radius, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { queueReviewAfterSave } from '../../services/review/reviewPrompt';

export enum ValueTypeEnum {
  NumberOfTimes = 1,
  TimeInMinutes = 2,
}

export enum GoalTypeEnum {
  Daily = 1,
  Weekly = 2,
  Monthly = 3,
}

export enum HabitTypeEnum {
  Regular = 1,
  OneTime = 2,
}

type Props = NativeStackScreenProps<RootStackParamList, 'CreateOneTimeHabit'>;

interface DropdownResponseDto {
  id: number;
  name: string;
  codeOrSubTitle?: string;
}

interface ApiResponse<T> {
  succeeded: boolean;
  status: number;
  message?: string;
  data: T;
}

interface HabitEditData {
  id?: number;
  name: string;
  description?: string;
  habitMasterId?: number | null;
  colorCodeId: number;
  valueOfHabit: number;
  valueTypeId: ValueTypeEnum;
  isSetReminder: boolean;
  startDate?: string;
  reminders?: string[];
}

const CreateOneTimeHabitScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();

  const initialHabitData: HabitEditData | undefined = route.params?.habitData;

  const [habitName, setHabitName] = useState(route.params?.habitName || initialHabitData?.name || '');
  const [habitMasterId, setHabitMasterId] = useState<number | string | null>(
    route.params?.habitMasterId || initialHabitData?.habitMasterId || null
  );

  // Color selection state
  const [colors, setColors] = useState<DropdownResponseDto[]>([]);
  const [selectedColorId, setSelectedColorId] = useState<number>(initialHabitData?.colorCodeId || 0);
  const [selectedColorHex, setSelectedColorHex] = useState<string>('#FF7043');
  const [isColorsLoading, setIsColorsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Date selection state
  const [selectedDate, setSelectedDate] = useState<Date>(
    initialHabitData?.startDate ? new Date(initialHabitData.startDate) : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);

  // Reminders state
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(initialHabitData?.isSetReminder ?? true);
  const [reminders, setReminders] = useState<Date[]>([]);
  const [showTimePicker, setShowTimePicker] = useState<boolean>(false);
  const [pickerTime, setPickerTime] = useState<Date>(new Date());

  // Modal State Configuration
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

  // Fetch color codes on mount
  useEffect(() => {
    fetchColorCodes();
  }, []);

  const fetchColorCodes = async () => {
    setIsColorsLoading(true);
    await getApi(
      colorCodesAPI,
      (res: ApiResponse<DropdownResponseDto[]>) => {
        setIsColorsLoading(false);
        if (res?.succeeded && Array.isArray(res.data) && res.data.length > 0) {
          setColors(res.data);

          let initialColor = res.data[0];
          if (initialHabitData?.colorCodeId) {
            const matchedColor = res.data.find((c) => Number(c.id) === initialHabitData.colorCodeId);
            if (matchedColor) initialColor = matchedColor;
          }

          setSelectedColorId(Number(initialColor.id));
          setSelectedColorHex(initialColor.codeOrSubTitle || '#FF7043');
        }
      },
      (err: any) => {
        setIsColorsLoading(false);
        showAppModal(
          'error',
          t('createOneTimeHabit.alerts.errorTitle'),
          err?.message || t('createOneTimeHabit.alerts.fetchColorsFailed')
        );
      }
    );
  };

  // Bind initial data when editing
  useEffect(() => {
    if (initialHabitData) {
      if (initialHabitData.name) setHabitName(initialHabitData.name);
      if (initialHabitData.habitMasterId) setHabitMasterId(initialHabitData.habitMasterId);
      if (initialHabitData.isSetReminder !== undefined) setRemindersEnabled(initialHabitData.isSetReminder);
      if (initialHabitData.startDate) setSelectedDate(new Date(initialHabitData.startDate));

      if (initialHabitData.reminders && initialHabitData.reminders.length > 0) {
        const parsedReminders = initialHabitData.reminders.map((timeStr) => {
          const [hours, minutes] = timeStr.split(':').map(Number);
          const date = new Date();
          date.setHours(hours, minutes, 0, 0);
          return date;
        });
        setReminders(parsedReminders);
      }
    }
  }, [initialHabitData]);

  // Date picker handlers
  const handleDateChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type === 'set' && date) {
      setSelectedDate(date);
    }
  };

  const formatDateLabel = (date: Date): string => {
    const today = new Date();
    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();

    const formattedDate = date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    return isToday
      ? t('createOneTimeHabit.todayPrefix', { date: formattedDate })
      : formattedDate;
  };

  // Reminder handlers
  const handleAddReminderPress = () => {
    setPickerTime(new Date());
    setShowTimePicker(true);
  };

  const handleTimeChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (event.type === 'set' && date) {
      setReminders((prev) => [...prev, date]);
    }
  };

  const handleRemoveReminder = (index: number) => {
    setReminders((prev) => prev.filter((_, i) => i !== index));
  };

  const formatDisplayTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatTimeOnly = (date: Date): string => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  const handleSave = async () => {
    if (!habitName.trim()) {
      showAppModal(
        'warning',
        t('createOneTimeHabit.validation.title'),
        t('createOneTimeHabit.validation.emptyName')
      );
      return;
    }

    const formattedReminders = remindersEnabled ? reminders.map(formatTimeOnly) : null;

    const payload: any = {
      name: habitName.trim(),
      description: '',
      habitMasterId: habitMasterId ? Number(habitMasterId) : null,
      colorCodeId: selectedColorId,
      valueOfHabit: 1,
      valueTypeId: ValueTypeEnum.NumberOfTimes,
      isSetReminder: remindersEnabled,
      goalTypeId: GoalTypeEnum.Daily,
      goalRepeatAmount: 1,
      goalOnSunday: false,
      goalOnMonday: false,
      goalOnTuesDay: false,
      goalOnWednessday: false,
      goalOnThursday: false,
      goalOnFriday: false,
      goalOnSaturday: false,
      habitType: HabitTypeEnum.OneTime,
      startDate: selectedDate.toISOString(),
      reminders: formattedReminders,
    };

    setIsSubmitting(true);

    if (initialHabitData) {
      payload.id = initialHabitData?.id;
      await putApi(
        habitAPI,
        payload,
        (res: ApiResponse<any>) => {
          setIsSubmitting(false);
          if (res?.succeeded) {
            showAppModal(
              'success',
              t('createOneTimeHabit.alerts.successTitle'),
              t('createOneTimeHabit.alerts.updateSuccess'),
              () => {
                queueReviewAfterSave();
                navigation.navigate('Dashboard');
              }
            );
          } else {
            showAppModal(
              'error',
              t('createOneTimeHabit.alerts.errorTitle'),
              res?.message || t('createOneTimeHabit.alerts.updateFailed')
            );
          }
        },
        (err: any) => {
          setIsSubmitting(false);
          showAppModal(
            'error',
            t('createOneTimeHabit.alerts.errorTitle'),
            err?.message || t('createOneTimeHabit.alerts.updateError')
          );
        }
      );
    } else {
      await postApi(
        habitAPI,
        payload,
        (res: ApiResponse<any>) => {
          setIsSubmitting(false);
          if (res?.succeeded) {
            showAppModal(
              'success',
              t('createOneTimeHabit.alerts.successTitle'),
              t('createOneTimeHabit.alerts.createSuccess'),
              () => {
                queueReviewAfterSave();
                navigation.navigate('Dashboard');
              }
            );
          } else {
            showAppModal(
              'error',
              t('createOneTimeHabit.alerts.errorTitle'),
              res?.message || t('createOneTimeHabit.alerts.createFailed')
            );
          }
        },
        (err: any) => {
          setIsSubmitting(false);
          showAppModal(
            'error',
            t('createOneTimeHabit.alerts.errorTitle'),
            err?.message || t('createOneTimeHabit.alerts.createError')
          );
        }
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />

      {/* Header */}
      <ScreenHeader
        title={
          initialHabitData?.id
            ? t('createOneTimeHabit.headerTitleEdit')
            : t('createOneTimeHabit.headerTitleCreate')
        }
        onBack={() => navigation.goBack()}
        backIcon="close"
        right={
          <SavePill
            label={t('createOneTimeHabit.save')}
            accent={selectedColorHex}
            loading={isSubmitting}
            onPress={handleSave}
          />
        }
      />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Name and Color */}
          <Card style={styles.sectionCard}>
            {/* Task Name Input */}
            <View style={[styles.inputContainer, { borderBottomColor: selectedColorHex }]}>
              <TextInput
                style={styles.textInput}
                placeholder={t('createOneTimeHabit.habitNamePlaceholder')}
                placeholderTextColor={palette.textMuted}
                value={habitName}
                onChangeText={setHabitName}
                accessibilityLabel={t('createOneTimeHabit.habitNamePlaceholder')}
              />
            </View>

            {/* Color Code Selection */}
            <Text style={[text(typography.label, palette.textMuted), styles.sectionTitleLabel]}>
              {t('createOneTimeHabit.selectColor')}
            </Text>
            {isColorsLoading ? (
              <ActivityIndicator size="small" color={selectedColorHex} style={styles.inlineLoader} />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorsScroll}>
                {colors.map((colorItem) => {
                  const hexCode = colorItem.codeOrSubTitle || '#FF7043';
                  const isSelected = selectedColorId === Number(colorItem.id);

                  return (
                    <ColorSwatch
                      key={colorItem.id}
                      hex={hexCode}
                      selected={isSelected}
                      accessibilityLabel={colorItem.name}
                      onPress={() => {
                        setSelectedColorId(Number(colorItem.id));
                        setSelectedColorHex(hexCode);
                      }}
                    />
                  );
                })}
              </ScrollView>
            )}
          </Card>

          {/* Date Picker Button */}
          <Card style={styles.sectionCard} padding={0}>
            <ScalePressable
              style={styles.dateRow}
              pressedScale={0.98}
              onPress={() => setShowDatePicker(true)}
              accessibilityLabel={formatDateLabel(selectedDate)}
            >
              <View style={[styles.dateIconCircle, { backgroundColor: withAlpha(selectedColorHex, 0.18) }]}>
                <Calendar size={moderateScale(20)} color={selectedColorHex} />
              </View>
              <Text style={[text(typography.bodyStrong), styles.dateText]}>{formatDateLabel(selectedDate)}</Text>
              <ChevronRight size={moderateScale(18)} color={palette.textSecondary} />
            </ScalePressable>

            {showDatePicker && (
              <View style={styles.pickerWrap}>
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  onChange={handleDateChange}
                />
              </View>
            )}
          </Card>

          {/* Reminders */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>{t('createOneTimeHabit.getReminders')}</Text>
              <Toggle
                value={remindersEnabled}
                onValueChange={setRemindersEnabled}
                activeColor={selectedColorHex}
                accessibilityLabel={t('createOneTimeHabit.getReminders')}
              />
            </View>

            {/* Reminders List & Add Button */}
            {remindersEnabled && (
              <View style={styles.remindersWrapper}>
                {reminders.map((reminderTime, idx) => (
                  <ReminderRow
                    key={idx}
                    label={formatDisplayTime(reminderTime)}
                    accent={selectedColorHex}
                    onRemove={() => handleRemoveReminder(idx)}
                  />
                ))}

                <AddReminderButton
                  label={t('createOneTimeHabit.addReminderTime')}
                  accent={selectedColorHex}
                  onPress={handleAddReminderPress}
                />
              </View>
            )}

            {showTimePicker && (
              <DateTimePicker
                value={pickerTime}
                mode="time"
                is24Hour={false}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleTimeChange}
              />
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Reusable AppModal Integration */}
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
        buttonText={t('createOneTimeHabit.alerts.ok', { defaultValue: 'OK' })}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  flexOne: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.sm),
    paddingBottom: scaleHeight(40),
  },
  sectionCard: {
    marginBottom: scaleHeight(spacing.md),
  },
  inputContainer: {
    backgroundColor: palette.elevated,
    borderRadius: radius.sm,
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingVertical: scaleHeight(spacing.card),
    borderBottomWidth: 2,
    marginBottom: scaleHeight(spacing.lg),
  },
  textInput: {
    fontSize: moderateScale(17),
    fontWeight: '700',
    color: palette.textPrimary,
    padding: 0,
  },
  sectionTitleLabel: {
    marginBottom: scaleHeight(spacing.md),
  },
  inlineLoader: {
    alignSelf: 'flex-start',
    paddingVertical: scaleHeight(spacing.sm),
  },
  colorsScroll: {
    gap: scaleWidth(spacing.md),
    alignItems: 'center',
    paddingVertical: scaleHeight(spacing.xxs),
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.card),
  },
  dateIconCircle: {
    width: moderateScale(sizes.iconCircle - 4),
    height: moderateScale(sizes.iconCircle - 4),
    borderRadius: moderateScale((sizes.iconCircle - 4) / 2),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  dateText: {
    flex: 1,
    marginRight: scaleWidth(spacing.sm),
  },
  pickerWrap: {
    paddingHorizontal: scaleWidth(spacing.sm),
    paddingBottom: scaleHeight(spacing.sm),
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    flex: 1,
    fontSize: moderateScale(16),
    fontWeight: '800',
    letterSpacing: -0.2,
    color: palette.textPrimary,
    marginRight: scaleWidth(spacing.md),
  },
  remindersWrapper: {
    marginTop: scaleHeight(spacing.md),
  },
});

export default CreateOneTimeHabitScreen;
