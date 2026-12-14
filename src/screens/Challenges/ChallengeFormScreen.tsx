/**
 * Create / edit a challenge. Validation matches the API (challengeLogic.validateChallenge); the API's
 * own errors are shown with the same texts. Edit follows the API rules: the creator while Pending or
 * Rejected, or an admin; once people have joined only the name, description and a later end date may
 * change (other fields are locked here, and CHALLENGE_LOCKED from the API is explained).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { NavigationProps } from '../../navigation/navigation';
import { AppButton, Card, Chip, EmptyState, ScreenHeader, TextField, ThemedModal } from '../../components/common';
import { SectionLabel } from '../../components/stats/StatsCardHeader';
import { DateField, TaskEditorRow, WeekdayPicker, type TaskDraft } from '../../components/challenges/FormParts';
import { DetailSkeleton } from '../../components/challenges/ChallengeSkeletons';
import { frequencyLabel } from '../../components/challenges/challengeFormat';
import { useChallengeAdmin } from '../../hooks/challenges';
import { LIMITS, validateChallenge, type ValidationError } from '../../services/challenges/challengeLogic';
import { cancelChallenge, challengeToday, createChallenge, getChallenge, updateChallenge } from '../../services/challenges/challengeRepository';
import { challengeErrorText, isErrorKey } from '../../services/challenges/challengeErrors';
import { addDays } from '../../services/stats/statsMath';
import type { ChallengeDetail, ChallengeFrequency, ChallengeInput, TaskValueType } from '../../services/challenges/types';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

let keySeq = 0;
const newTask = (name = '', value = '', valueTypeId: TaskValueType = 1): TaskDraft => ({ key: `t${++keySeq}`, name, value, valueTypeId });

const SUGGESTIONS: { key: string; value: number; valueTypeId: TaskValueType }[] = [
  { key: 'walk', value: 30, valueTypeId: 2 },
  { key: 'water', value: 8, valueTypeId: 1 },
  { key: 'junk', value: 1, valueTypeId: 1 },
  { key: 'read', value: 10, valueTypeId: 1 },
];

const FREQUENCIES: ChallengeFrequency[] = [1, 2, 3];

const ChallengeFormScreen: React.FC<NavigationProps<'ChallengeForm'>> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const editId = route.params?.id;
  const { isAdmin } = useChallengeAdmin();
  const today = useMemo(() => challengeToday(), []);

  const [existing, setExisting] = useState<ChallengeDetail | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loading, setLoading] = useState(Boolean(editId));
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 29));
  const [frequency, setFrequency] = useState<ChallengeFrequency>(1);
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [tasks, setTasks] = useState<TaskDraft[]>(() => [newTask()]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string; type: 'success' | 'error' | 'warning'; then?: () => void } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const submitted = useRef(false);

  const load = useCallback(async () => {
    if (!editId) {
      return;
    }
    setLoading(true);
    try {
      const d = await getChallenge(editId);
      setExisting(d);
      setName(d.name);
      setDescription(d.description ?? '');
      setStartDate(d.startDate);
      setEndDate(d.endDate);
      setFrequency(d.frequency);
      setDays(d.frequency === 1 ? d.days : [0, 1, 2, 3, 4, 5, 6]);
      setTasks(d.tasks.map(x => newTask(x.name, String(x.valueOfTask), x.valueTypeId)));
      setLoadError(null);
    } catch (e) {
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  }, [editId]);

  useEffect(() => {
    load();
  }, [load]);

  /** With participants, only the name, description and a later end date may change. */
  const structureLocked = Boolean(existing && existing.joinedCount > 0);
  const canEdit = !existing || (existing.status !== 4 && (isAdmin || existing.status === 1 || existing.status === 3));

  const input: ChallengeInput = {
    name,
    description,
    startDate,
    endDate,
    frequency,
    days,
    tasks: tasks.map(x => ({ name: x.name, valueOfTask: Number(x.value) || 0, valueTypeId: x.valueTypeId })),
  };

  // Re-check while typing once the user has tried to submit.
  useEffect(() => {
    if (submitted.current) {
      setErrors(validateChallenge(input, today, existing?.startDate));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, description, startDate, endDate, frequency, days, tasks]);

  const errorFor = (field: string) => {
    const e = errors.find(x => x.field === field);
    return e ? String(t(`challenges.errors.${e.key}`, e.args)) : undefined;
  };

  const changeTask = useCallback((key: string, patch: Partial<TaskDraft>) => setTasks(ts => ts.map(x => (x.key === key ? { ...x, ...patch } : x))), []);
  const removeTask = useCallback((key: string) => setTasks(ts => (ts.length > LIMITS.minTasks ? ts.filter(x => x.key !== key) : ts)), []);
  const moveTask = useCallback(
    (key: string, by: -1 | 1) =>
      setTasks(ts => {
        const i = ts.findIndex(x => x.key === key);
        const j = i + by;
        if (i < 0 || j < 0 || j >= ts.length) {
          return ts;
        }
        const copy = [...ts];
        [copy[i], copy[j]] = [copy[j], copy[i]];
        return copy;
      }),
    [],
  );

  const addSuggestion = (s: (typeof SUGGESTIONS)[number]) => {
    const label = String(t(`challenges.suggest.${s.key}`));
    setTasks(ts => {
      const emptyIndex = ts.findIndex(x => !x.name.trim() && !x.value);
      if (emptyIndex >= 0) {
        return ts.map((x, i) => (i === emptyIndex ? { ...x, name: label, value: String(s.value), valueTypeId: s.valueTypeId } : x));
      }
      return ts.length >= LIMITS.maxTasks ? ts : [...ts, newTask(label, String(s.value), s.valueTypeId)];
    });
  };

  const submit = async () => {
    submitted.current = true;
    const found = validateChallenge(input, today, existing?.startDate);
    setErrors(found);
    if (found.length) {
      return;
    }
    setSaving(true);
    try {
      if (existing) {
        await updateChallenge(existing.id, input);
        navigation.goBack();
        return;
      }
      const saved = await createChallenge(input);
      const live = saved.status === 2;
      setModal({
        type: 'success',
        title: t(live ? 'challenges.form.liveTitle' : 'challenges.form.sentTitle'),
        message: t(live ? 'challenges.form.liveMessage' : 'challenges.form.sentMessage'),
        then: () => navigation.replace('ChallengeDetail', { id: saved.id, name: input.name.trim() }),
      });
    } catch (e) {
      const locked = isErrorKey(e, 'CHALLENGE_LOCKED');
      setModal({
        type: locked ? 'warning' : 'error',
        title: t(locked ? 'challenges.form.lockedTitle' : 'challenges.states.errorTitle'),
        message: challengeErrorText(e),
        then: locked ? load : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const doCancel = async () => {
    if (!existing) {
      return;
    }
    setSaving(true);
    try {
      await cancelChallenge(existing.id);
      setConfirmCancel(false);
      // Back to the list (the cancelled challenge's detail is no longer useful).
      navigation.navigate('Challenges');
    } catch (e) {
      setConfirmCancel(false);
      setModal({ type: 'error', title: t('challenges.states.errorTitle'), message: challengeErrorText(e) });
    } finally {
      setSaving(false);
    }
  };

  const title = t(editId ? 'challenges.form.editTitle' : 'challenges.form.createTitle');

  let body: React.ReactNode;
  if (loading) {
    body = <DetailSkeleton />;
  } else if (loadError) {
    body = <EmptyState tone="error" message={challengeErrorText(loadError)} actionLabel={t('challenges.retry')} onAction={load} />;
  } else if (!canEdit) {
    body = <EmptyState icon={Lock} message={t('challenges.errors.CHALLENGE_NOT_EDITABLE')} />;
  } else {
    body = (
      <>
        {structureLocked ? (
          <View style={styles.lockNote} accessibilityRole="alert">
            <Lock size={moderateScale(16)} color={palette.warning} />
            <Text style={[text(typography.secondary, palette.warning), styles.flex]}>{t('challenges.form.lockedNote')}</Text>
          </View>
        ) : null}

        <Card style={styles.section}>
          <TextField
            label={t('challenges.form.name')}
            value={name}
            onChangeText={setName}
            maxLength={LIMITS.nameMax}
            placeholder={t('challenges.form.namePlaceholder')}
            error={errorFor('name')}
          />
          <TextField
            label={t('challenges.form.description')}
            value={description}
            onChangeText={setDescription}
            maxLength={LIMITS.descriptionMax}
            placeholder={t('challenges.form.descriptionPlaceholder')}
            multiline
            helperText={`${description.length}/${LIMITS.descriptionMax}`}
            error={errorFor('description')}
            containerStyle={styles.gap}
          />
        </Card>

        <Card style={styles.section}>
          <DateField label={t('challenges.form.start')} value={startDate} min={existing?.startDate && existing.startDate < today ? existing.startDate : today} onChange={setStartDate} error={errorFor('startDate')} disabled={structureLocked} />
          <DateField label={t('challenges.form.end')} value={endDate} min={structureLocked ? existing?.endDate : startDate} onChange={setEndDate} error={errorFor('endDate')} />
          <Text style={[text(typography.label, palette.textMuted), styles.label]}>{t('challenges.form.frequency')}</Text>
          <View style={styles.segment} accessibilityRole="radiogroup">
            {FREQUENCIES.map(f => (
              <Chip key={f} label={frequencyLabel(t, f)} selected={frequency === f} disabled={structureLocked} onPress={() => setFrequency(f)} style={styles.segmentItem} />
            ))}
          </View>
          {frequency === 1 ? (
            <View style={styles.gap}>
              <Text style={[text(typography.label, palette.textMuted), styles.label]}>{t('challenges.form.days')}</Text>
              <WeekdayPicker value={days} onChange={structureLocked ? () => {} : setDays} error={errorFor('days')} />
            </View>
          ) : null}
        </Card>

        <SectionLabel title={t('challenges.form.tasks', { count: tasks.length, max: LIMITS.maxTasks })} />
        {!structureLocked ? (
          <View style={styles.suggestions}>
            {SUGGESTIONS.map(s => (
              <Chip
                key={s.key}
                label={t(`challenges.suggest.${s.key}`)}
                onPress={() => addSuggestion(s)}
                disabled={tasks.length >= LIMITS.maxTasks && !tasks.some(x => !x.name.trim() && !x.value)}
                icon={<Plus size={moderateScale(12)} color={palette.textSecondary} />}
                accessibilityLabel={t('challenges.form.addSuggestionA11y', { name: t(`challenges.suggest.${s.key}`) })}
              />
            ))}
          </View>
        ) : null}
        {tasks.map((task, i) => (
          <TaskEditorRow
            key={task.key}
            task={task}
            index={i}
            count={tasks.length}
            error={errorFor(`task:${i}`)}
            disabled={structureLocked}
            onChange={changeTask}
            onRemove={removeTask}
            onMove={moveTask}
          />
        ))}
        {errorFor('tasks') ? <Text style={text(typography.secondary, palette.danger)}>{errorFor('tasks')}</Text> : null}
        {!structureLocked && tasks.length < LIMITS.maxTasks ? (
          <AppButton title={t('challenges.form.addTask')} variant="outline" size="sm" onPress={() => setTasks(ts => [...ts, newTask()])} style={styles.addTask} />
        ) : null}

        {!existing && !isAdmin ? <Text style={[text(typography.secondary, palette.textMuted), styles.note]}>{t('challenges.form.approvalNote')}</Text> : null}
        <AppButton title={t(existing ? 'challenges.form.save' : 'challenges.form.submit')} onPress={submit} loading={saving} style={styles.submit} />
        {errors.length ? <Text style={[text(typography.secondary, palette.danger), styles.note]}>{t('challenges.form.fixErrors')}</Text> : null}
        {existing ? (
          <AppButton title={t('challenges.form.cancelChallenge')} variant="danger" onPress={() => setConfirmCancel(true)} disabled={saving} style={styles.cancelBtn} />
        ) : null}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
      <ScreenHeader title={title} onBack={() => navigation.goBack()} backIcon="close" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: scaleHeight(48) + insets.bottom }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {body}
        </ScrollView>
      </KeyboardAvoidingView>
      <ThemedModal
        visible={modal !== null}
        type={modal?.type ?? 'info'}
        title={modal?.title ?? ''}
        message={modal?.message}
        primaryLabel={t('challenges.ok')}
        onPrimary={() => {
          const then = modal?.then;
          setModal(null);
          then?.();
        }}
      />
      <ThemedModal
        visible={confirmCancel}
        type="warning"
        title={t('challenges.form.cancelTitle')}
        message={t('challenges.form.cancelMessage')}
        primaryLabel={t('challenges.form.cancelChallenge')}
        destructive
        loading={saving}
        onPrimary={doCancel}
        secondaryLabel={t('challenges.keep')}
        onSecondary={() => setConfirmCancel(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: scaleWidth(spacing.lg), paddingTop: scaleHeight(spacing.md), paddingBottom: scaleHeight(48) },
  section: { marginBottom: scaleHeight(spacing.md) },
  gap: { marginTop: scaleHeight(spacing.md) },
  label: { marginBottom: scaleHeight(spacing.xs) },
  segment: { flexDirection: 'row', gap: scaleWidth(spacing.sm) },
  segmentItem: { flex: 1, justifyContent: 'center', paddingVertical: scaleHeight(8) },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(spacing.xs), marginBottom: scaleHeight(spacing.md) },
  addTask: { alignSelf: 'center', marginTop: scaleHeight(spacing.xs) },
  note: { marginTop: scaleHeight(spacing.md), textAlign: 'center' },
  submit: { marginTop: scaleHeight(spacing.lg) },
  cancelBtn: { marginTop: scaleHeight(spacing.md) },
  lockNote: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.sm),
    padding: scaleWidth(spacing.md),
    borderRadius: moderateScale(14),
    backgroundColor: palette.warningSoft,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    marginBottom: scaleHeight(spacing.md),
  },
});

export default ChallengeFormScreen;
