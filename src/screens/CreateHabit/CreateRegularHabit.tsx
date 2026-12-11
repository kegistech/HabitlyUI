// src/screens/Habits/CreateRegularHabit.tsx
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Check } from 'lucide-react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi, postApi, putApi } from '../../services/commonAPIs';
import { colorCodesAPI, habitAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { Card, Loader, ScalePressable, ScreenHeader, ThemedAppModal, Toggle } from '../../components/common';
import { AddReminderButton, ChoiceChip, ColorSwatch, ReminderRow, SavePill } from '../../components/habitForm';
import { palette, radius, spacing, text, typography } from '../../styles/designTokens';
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

type Props = NativeStackScreenProps<RootStackParamList, 'CreateRegularHabit'>;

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
  goalTypeId: GoalTypeEnum;
  goalRepeatAmount: number;
  goalOnSunday: boolean;
  goalOnMonday: boolean;
  goalOnTuesDay: boolean;
  goalOnWednessday: boolean;
  goalOnThursday: boolean;
  goalOnFriday: boolean;
  goalOnSaturday: boolean;
  startDate?: string;
  reminders?: string[];
}

const WEEKLY_OPTIONS = ['1', '2', '3', '4', '5', '6'];
const MONTHLY_OPTIONS = ['1', '2', '3'];

const CreateRegularHabit: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();

  const initialHabitData: HabitEditData | undefined = route.params?.habitData;

  const [habitName, setHabitName] = useState(route.params?.habitName || initialHabitData?.name || '');
  const [habitMasterId, setHabitMasterId] = useState<number | string | null>(
    route.params?.habitMasterId || initialHabitData?.habitMasterId || null
  );

  const [valueType, setValueType] = useState<ValueTypeEnum>(
    initialHabitData?.valueTypeId ?? ValueTypeEnum.NumberOfTimes
  );
  const [goalValue, setGoalValue] = useState<string>(
    initialHabitData?.valueOfHabit ? String(initialHabitData.valueOfHabit) : '1'
  );

  const [colors, setColors] = useState<DropdownResponseDto[]>([]);
  const [selectedColorId, setSelectedColorId] = useState<number>(initialHabitData?.colorCodeId || 0);
  const [selectedColorHex, setSelectedColorHex] = useState<string>('#1E88E5');
  const [isColorsLoading, setIsColorsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [goalTypeId, setGoalTypeId] = useState<GoalTypeEnum>(
    initialHabitData?.goalTypeId ?? GoalTypeEnum.Daily
  );
  const [repeatEveryDay, setRepeatEveryDay] = useState(true);
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [goalRepeatAmount, setGoalRepeatAmount] = useState<number>(initialHabitData?.goalRepeatAmount || 1);

  const [selectedTimesOfDay, setSelectedTimesOfDay] = useState<string[]>([]);

  const [remindersEnabled, setRemindersEnabled] = useState(initialHabitData?.isSetReminder ?? false);
  const [reminders, setReminders] = useState<Date[]>([]);
  const [showPicker, setShowPicker] = useState<boolean>(false);
  const [pickerTime, setPickerTime] = useState<Date>(new Date());

  // Modal State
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

  const dailyDays = [
    t('createRegularHabit.daysOfWeek.sunday'),
    t('createRegularHabit.daysOfWeek.monday'),
    t('createRegularHabit.daysOfWeek.tuesday'),
    t('createRegularHabit.daysOfWeek.wednesday'),
    t('createRegularHabit.daysOfWeek.thursday'),
    t('createRegularHabit.daysOfWeek.friday'),
    t('createRegularHabit.daysOfWeek.saturday'),
  ];

  const frequencies: { label: string; value: GoalTypeEnum }[] = [
    { label: t('createRegularHabit.frequencies.daily'), value: GoalTypeEnum.Daily },
    { label: t('createRegularHabit.frequencies.weekly'), value: GoalTypeEnum.Weekly },
    { label: t('createRegularHabit.frequencies.monthly'), value: GoalTypeEnum.Monthly },
  ];

  const timeOfDayList = [
    { key: 'Morning', label: t('createRegularHabit.timesOfDay.morning') },
    { key: 'Afternoon', label: t('createRegularHabit.timesOfDay.afternoon') },
    { key: 'Evening', label: t('createRegularHabit.timesOfDay.evening') },
  ];

  // Fetch color codes and bind edit data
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
          setSelectedColorHex(initialColor.codeOrSubTitle || '#1E88E5');
        }
      },
      (err: any) => {
        setIsColorsLoading(false);
        showAppModal(
          'error',
          t('createRegularHabit.alerts.errorTitle'),
          err?.message || t('createRegularHabit.alerts.fetchColorsFailed')
        );
      }
    );
  };

  // Bind existing habit values if editing
  useEffect(() => {
    if (initialHabitData) {
      if (initialHabitData.name) setHabitName(initialHabitData.name);
      if (initialHabitData.habitMasterId) setHabitMasterId(initialHabitData.habitMasterId);
      if (initialHabitData.valueOfHabit) setGoalValue(String(initialHabitData.valueOfHabit));
      if (initialHabitData.valueTypeId) setValueType(initialHabitData.valueTypeId);
      if (initialHabitData.isSetReminder !== undefined) setRemindersEnabled(initialHabitData.isSetReminder);
      if (initialHabitData.goalTypeId) setGoalTypeId(initialHabitData.goalTypeId);
      if (initialHabitData.goalRepeatAmount) setGoalRepeatAmount(initialHabitData.goalRepeatAmount);

      if (initialHabitData.goalTypeId === GoalTypeEnum.Daily) {
        const days: number[] = [];
        if (initialHabitData.goalOnSunday) days.push(0);
        if (initialHabitData.goalOnMonday) days.push(1);
        if (initialHabitData.goalOnTuesDay) days.push(2);
        if (initialHabitData.goalOnWednessday) days.push(3);
        if (initialHabitData.goalOnThursday) days.push(4);
        if (initialHabitData.goalOnFriday) days.push(5);
        if (initialHabitData.goalOnSaturday) days.push(6);
        setSelectedDays(days);
        setRepeatEveryDay(days.length === 7);
      }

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

  const handleFrequencyChange = (type: GoalTypeEnum) => {
    setGoalTypeId(type);
    if (type === GoalTypeEnum.Daily) {
      setRepeatEveryDay(true);
      setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
      setGoalRepeatAmount(1);
    } else {
      setGoalRepeatAmount(1);
    }
  };

  const toggleDay = (index: number) => {
    let updatedDays: number[];
    if (selectedDays.includes(index)) {
      updatedDays = selectedDays.filter((d) => d !== index);
    } else {
      updatedDays = [...selectedDays, index];
    }
    setSelectedDays(updatedDays);
    setRepeatEveryDay(updatedDays.length === dailyDays.length);
  };

  const handleRepeatEveryDayToggle = () => {
    const nextState = !repeatEveryDay;
    setRepeatEveryDay(nextState);
    setSelectedDays(nextState ? [0, 1, 2, 3, 4, 5, 6] : []);
  };

  const toggleTimeOfDay = (timeKey: string) => {
    if (selectedTimesOfDay.includes(timeKey)) {
      setSelectedTimesOfDay(selectedTimesOfDay.filter((t) => t !== timeKey));
    } else {
      setSelectedTimesOfDay([...selectedTimesOfDay, timeKey]);
    }
  };

  const handleAddReminderPress = () => {
    setPickerTime(new Date());
    setShowPicker(true);
  };

  const handleTimeChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (event.type === 'set' && date) {
      setReminders((prev) => [...prev, date]);
    }
  };

  const handleRemoveReminder = (index: number) => {
    setReminders((prev) => prev.filter((_, i) => i !== index));
  };

  const formatTime = (date: Date) => {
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
        t('createRegularHabit.alerts.validationTitle'),
        t('createRegularHabit.alerts.enterHabitName')
      );
      return;
    }

    const formattedReminders = remindersEnabled ? reminders.map(formatTimeOnly) : null;
    const isDaily = goalTypeId === GoalTypeEnum.Daily;

    const payload: any = {
      name: habitName.trim(),
      description: '',
      habitMasterId: habitMasterId ? Number(habitMasterId) : null,
      colorCodeId: selectedColorId,
      valueOfHabit: Number(goalValue) || 1,
      valueTypeId: valueType,
      isSetReminder: remindersEnabled,
      goalTypeId: goalTypeId,
      goalRepeatAmount: isDaily ? 1 : goalRepeatAmount,
      goalOnSunday: isDaily ? selectedDays.includes(0) : false,
      goalOnMonday: isDaily ? selectedDays.includes(1) : false,
      goalOnTuesDay: isDaily ? selectedDays.includes(2) : false,
      goalOnWednessday: isDaily ? selectedDays.includes(3) : false,
      goalOnThursday: isDaily ? selectedDays.includes(4) : false,
      goalOnFriday: isDaily ? selectedDays.includes(5) : false,
      goalOnSaturday: isDaily ? selectedDays.includes(6) : false,
      habitType: HabitTypeEnum.Regular,
      startDate: new Date().toISOString(),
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
              t('createRegularHabit.alerts.successTitle'),
              t('createRegularHabit.alerts.habitUpdatedSuccess'),
              () => {
                queueReviewAfterSave();
                navigation.navigate('Dashboard');
              }
            );
          } else {
            showAppModal(
              'error',
              t('createRegularHabit.alerts.errorTitle'),
              res?.message || t('createRegularHabit.alerts.habitUpdateFailed')
            );
          }
        },
        (err: any) => {
          setIsSubmitting(false);
          showAppModal(
            'error',
            t('createRegularHabit.alerts.errorTitle'),
            err?.message || t('createRegularHabit.alerts.updateError')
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
              t('createRegularHabit.alerts.successTitle'),
              t('createRegularHabit.alerts.habitCreatedSuccess'),
              () => {
                queueReviewAfterSave();
                navigation.navigate('Dashboard');
              }
            );
          } else {
            showAppModal(
              'error',
              t('createRegularHabit.alerts.errorTitle'),
              res?.message || t('createRegularHabit.alerts.habitCreateFailed')
            );
          }
        },
        (err: any) => {
          setIsSubmitting(false);
          showAppModal(
            'error',
            t('createRegularHabit.alerts.errorTitle'),
            err?.message || t('createRegularHabit.alerts.createError')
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
          initialHabitData
            ? t('createRegularHabit.headerTitleEdit')
            : t('createRegularHabit.headerTitleNew')
        }
        onBack={() => navigation.goBack()}
        backIcon="close"
        right={
          <SavePill
            label={t('createRegularHabit.save')}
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
            {/* Habit Name Input */}
            <View style={[styles.inputContainer, { borderBottomColor: selectedColorHex }]}>
              <TextInput
                style={styles.textInput}
                placeholder={t('createRegularHabit.placeholderName')}
                placeholderTextColor={palette.textMuted}
                value={habitName}
                onChangeText={setHabitName}
                accessibilityLabel={t('createRegularHabit.placeholderName')}
              />
            </View>

            {/* Color Selection */}
            <Text style={[text(typography.label, palette.textMuted), styles.sectionTitleLabel]}>
              {t('createRegularHabit.selectColor')}
            </Text>
            {isColorsLoading ? (
              <Loader size="small" style={styles.inlineLoader} />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorsScroll}>
                {colors.map((colorItem) => {
                  const hexCode = colorItem.codeOrSubTitle || '#1E88E5';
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

          {/* Goal Section */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t('createRegularHabit.goalForHabit')}</Text>

            <View style={styles.chipRow}>
              <ChoiceChip
                label={t('createRegularHabit.numberOfTimes')}
                selected={valueType === ValueTypeEnum.NumberOfTimes}
                accent={selectedColorHex}
                stretch
                onPress={() => setValueType(ValueTypeEnum.NumberOfTimes)}
              />
              <ChoiceChip
                label={t('createRegularHabit.time')}
                selected={valueType === ValueTypeEnum.TimeInMinutes}
                accent={selectedColorHex}
                stretch
                onPress={() => setValueType(ValueTypeEnum.TimeInMinutes)}
              />
            </View>

            <View style={styles.goalInputWrapper}>
              <TextInput
                style={styles.goalInput}
                keyboardType="numeric"
                value={goalValue}
                onChangeText={setGoalValue}
                placeholder="1"
                placeholderTextColor={palette.textMuted}
                accessibilityLabel={t('createRegularHabit.goalForHabit')}
              />
              <Text style={styles.goalInputSuffix}>
                {valueType === ValueTypeEnum.NumberOfTimes
                  ? t('createRegularHabit.timesSuffix')
                  : t('createRegularHabit.minutesSuffix')}
              </Text>
            </View>
          </Card>

          {/* Frequency Options */}
          <Card style={styles.sectionCard}>
            <View style={styles.chipRow}>
              {frequencies.map((item) => (
                <ChoiceChip
                  key={item.value}
                  label={item.label}
                  selected={goalTypeId === item.value}
                  accent={selectedColorHex}
                  stretch
                  onPress={() => handleFrequencyChange(item.value)}
                />
              ))}
            </View>

            {goalTypeId === GoalTypeEnum.Daily && (
              <>
                <View style={[styles.rowBetween, styles.repeatRow]}>
                  <Text style={[styles.sectionTitle, styles.rowTitle]}>{t('createRegularHabit.repeatEveryDay')}</Text>
                  <ScalePressable
                    onPress={handleRepeatEveryDayToggle}
                    hitSlop={10}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: repeatEveryDay }}
                    accessibilityLabel={t('createRegularHabit.repeatEveryDay')}
                    style={[
                      styles.checkbox,
                      repeatEveryDay && { backgroundColor: selectedColorHex, borderColor: selectedColorHex },
                    ]}
                  >
                    {repeatEveryDay && <Check size={moderateScale(15)} color={palette.white} strokeWidth={3} />}
                  </ScalePressable>
                </View>

                <View style={styles.optionsRow}>
                  {dailyDays.map((day, index) => {
                    const isSelected = selectedDays.includes(index);
                    return (
                      <ChoiceChip
                        key={index}
                        label={day}
                        shape="circle"
                        role="checkbox"
                        selected={isSelected}
                        accent={selectedColorHex}
                        style={styles.dayChip}
                        onPress={() => toggleDay(index)}
                      />
                    );
                  })}
                </View>
              </>
            )}

            {goalTypeId === GoalTypeEnum.Weekly && (
              <View style={styles.optionsRow}>
                {WEEKLY_OPTIONS.map((val) => {
                  const isSelected = goalRepeatAmount === Number(val);
                  return (
                    <ChoiceChip
                      key={val}
                      label={val}
                      shape="circle"
                      selected={isSelected}
                      accent={selectedColorHex}
                      style={styles.dayChip}
                      onPress={() => setGoalRepeatAmount(Number(val))}
                    />
                  );
                })}
              </View>
            )}

            {goalTypeId === GoalTypeEnum.Monthly && (
              <View style={[styles.optionsRow, styles.optionsRowStart]}>
                {MONTHLY_OPTIONS.map((val) => {
                  const isSelected = goalRepeatAmount === Number(val);
                  return (
                    <ChoiceChip
                      key={val}
                      label={val}
                      shape="circle"
                      selected={isSelected}
                      accent={selectedColorHex}
                      style={styles.dayChip}
                      onPress={() => setGoalRepeatAmount(Number(val))}
                    />
                  );
                })}
              </View>
            )}
          </Card>

          {/* Repeat Daily In */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t('createRegularHabit.repeatDailyIn')}</Text>

            <View style={styles.timeOfDayRow}>
              {timeOfDayList.map((time) => {
                const isSelected = selectedTimesOfDay.includes(time.key);
                return (
                  <ChoiceChip
                    key={time.key}
                    label={time.label}
                    role="checkbox"
                    selected={isSelected}
                    accent={selectedColorHex}
                    onPress={() => toggleTimeOfDay(time.key)}
                  />
                );
              })}
            </View>
          </Card>

          {/* Reminders */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, styles.rowTitle]}>{t('createRegularHabit.getReminders')}</Text>
              <Toggle
                value={remindersEnabled}
                onValueChange={setRemindersEnabled}
                activeColor={selectedColorHex}
                accessibilityLabel={t('createRegularHabit.getReminders')}
              />
            </View>

            {remindersEnabled && (
              <View style={styles.remindersWrapper}>
                {reminders.map((reminderTime, idx) => (
                  <ReminderRow
                    key={idx}
                    label={formatTime(reminderTime)}
                    accent={selectedColorHex}
                    onRemove={() => handleRemoveReminder(idx)}
                  />
                ))}

                <AddReminderButton
                  label={t('createRegularHabit.addReminderTime')}
                  accent={selectedColorHex}
                  onPress={handleAddReminderPress}
                />
              </View>
            )}

            {showPicker && (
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

      {/* Reusable Dynamic Modal Integration */}
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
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
  sectionTitle: {
    fontSize: moderateScale(16),
    fontWeight: '800',
    letterSpacing: -0.2,
    color: palette.textPrimary,
    marginBottom: scaleHeight(spacing.md),
  },
  rowTitle: {
    flex: 1,
    marginBottom: 0,
    marginRight: scaleWidth(spacing.md),
  },
  chipRow: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.sm),
  },
  goalInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.elevated,
    borderRadius: radius.sm,
    paddingHorizontal: scaleWidth(spacing.lg),
    minHeight: moderateScale(48),
    marginTop: scaleHeight(spacing.md),
  },
  goalInput: {
    fontSize: moderateScale(16),
    fontWeight: '700',
    color: palette.textPrimary,
    flex: 1,
    paddingVertical: scaleHeight(spacing.sm),
  },
  goalInputSuffix: {
    ...text(typography.body, palette.textSecondary),
    marginLeft: scaleWidth(spacing.sm),
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  repeatRow: {
    marginTop: scaleHeight(spacing.lg),
  },
  checkbox: {
    width: moderateScale(26),
    height: moderateScale(26),
    borderRadius: moderateScale(8),
    borderWidth: 2,
    borderColor: palette.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: scaleHeight(spacing.lg),
  },
  optionsRowStart: {
    justifyContent: 'flex-start',
    gap: scaleWidth(spacing.md),
  },
  dayChip: {
    width: scaleWidth(38),
    height: scaleWidth(38),
    borderRadius: scaleWidth(19),
  },
  timeOfDayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scaleWidth(spacing.sm),
  },
  remindersWrapper: {
    marginTop: scaleHeight(spacing.md),
  },
});

export default CreateRegularHabit;
