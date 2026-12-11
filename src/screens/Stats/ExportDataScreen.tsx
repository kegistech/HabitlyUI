import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { CalendarDays, Download } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, Card, Chip, Loader } from '../../components/common';
import ScalePressable from '../../components/ui/ScalePressable';
import StatsScreenFrame from '../../components/stats/StatsScreenFrame';
import ProGate from '../../components/stats/ProGate';
import { StatsCardHeader } from '../../components/stats/StatsCardHeader';
import { formatDay } from '../../components/stats/statsFormat';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { openStatsPaywall } from '../../services/stats/statsPaywall';
import { useStatsFirstDay } from '../../hooks/useStatsFirstDay';
import { getExportRows } from '../../services/stats/statsRepository';
import { statsErrorText } from '../../services/stats/statsErrors';
import { addDays, dayKey, daysBetween, parseDayKey } from '../../services/stats/statsMath';
import { shareFile, writeShareFile } from '../../services/stats/shareFile';
import { trackUserActivity } from '../../services/trackingService';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { NavigationProps } from '../../navigation/navigation';
import type { DayKey } from '../../services/stats/types';

type Preset = '7' | '30' | '90' | 'year' | 'custom';
const PRESETS: Preset[] = ['7', '30', '90', 'year', 'custom'];
/** Longest range one export may cover (the `Stats/export` limit). */
export const MAX_EXPORT_DAYS = 366;

/** CSV field: quoted when it holds a comma, quote or line break. */
const csvField = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Pro: export day-by-day habit results as CSV (headers stay English for spreadsheets). */
const ExportDataScreen: React.FC<NavigationProps<'ExportData'>> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const { isPro, loading: accessLoading } = useStatsAccess();
  const firstDay = useStatsFirstDay();
  const today = dayKey(new Date());
  const [preset, setPreset] = useState<Preset>('30');
  const [customStart, setCustomStart] = useState<DayKey>(addDays(today, -29));
  const [customEnd, setCustomEnd] = useState<DayKey>(today);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    trackUserActivity('Stats_Export');
  }, []);

  const range = useMemo(() => {
    let start: DayKey;
    let end: DayKey = today;
    if (preset === 'custom') {
      start = customStart;
      end = customEnd;
    } else if (preset === 'year') {
      start = `${today.slice(0, 4)}-01-01`;
    } else {
      start = addDays(today, -(Number(preset) - 1));
    }
    if (firstDay && start < firstDay) {
      start = firstDay;
    }
    return { start, end };
  }, [preset, customStart, customEnd, today, firstDay]);

  const length = daysBetween(range.start, range.end) + 1;
  const invalid = range.start > range.end;
  const tooLong = length > MAX_EXPORT_DAYS;

  const onPick = (event: DateTimePickerEvent, date?: Date) => {
    const which = picker;
    if (Platform.OS === 'android') {
      setPicker(null);
    }
    if (event.type === 'set' && date && which) {
      const key = dayKey(date);
      if (which === 'start') {
        setCustomStart(key);
      } else {
        setCustomEnd(key);
      }
    }
  };

  const exportCsv = async () => {
    if (invalid || tooLong || busy) {
      return;
    }
    setBusy(true);
    setMessage(null);
    trackUserActivity(`Stats_ExportCsv_${preset}`);
    try {
      const rows = await getExportRows(range.start, range.end);
      if (rows.length === 0) {
        setMessage({ tone: 'info', text: t('stats.export.empty') });
        return;
      }
      const lines = [
        'date,habit,scheduled,status,value,goal,unit',
        ...rows.map(r => [r.date, csvField(r.habit), r.scheduled ? 'yes' : 'no', r.status, r.value, r.goal, csvField(r.unit)].join(',')),
      ];
      // BOM so spreadsheet apps read non-English habit names as UTF-8.
      const path = await writeShareFile(`habitzest-${range.start}-${range.end}.csv`, `\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
      await shareFile(path, 'text/csv', t('stats.export.shareTitle'));
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] export failed', e);
      }
      setMessage({ tone: 'error', text: statsErrorText(e, t('stats.export.error')) });
    } finally {
      setBusy(false);
    }
  };

  let body: React.ReactNode;
  if (accessLoading) {
    body = <Loader />;
  } else if (!isPro) {
    body = <ProGate place="Export" onUnlock={() => openStatsPaywall(() => navigation.navigate('Subscription'))} />;
  } else {
    body = (
      <>
        <Card style={styles.card}>
          <StatsCardHeader title={t('stats.export.range')} />
          <View style={styles.chips}>
            {PRESETS.map(p => (
              <Chip key={p} label={t(`stats.export.presets.${p}`)} selected={preset === p} onPress={() => setPreset(p)} />
            ))}
          </View>
          {preset === 'custom' ? (
            <View style={styles.dates}>
              {(['start', 'end'] as const).map(which => {
                const value = which === 'start' ? customStart : customEnd;
                const label = t(`stats.export.${which}`);
                return (
                  <ScalePressable
                    key={which}
                    style={styles.dateButton}
                    onPress={() => setPicker(p => (p === which ? null : which))}
                    accessibilityRole="button"
                    accessibilityLabel={`${label}: ${formatDay(value, locale, true)}`}
                  >
                    <CalendarDays size={moderateScale(16)} color={palette.textSecondary} />
                    <View>
                      <Text style={text(typography.secondary, palette.textMuted)}>{label}</Text>
                      <Text style={text(typography.bodyStrong)}>{formatDay(value, locale, true)}</Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </View>
          ) : null}
          {picker ? (
            <DateTimePicker
              value={parseDayKey(picker === 'start' ? customStart : customEnd)}
              mode="date"
              maximumDate={new Date()}
              minimumDate={firstDay ? parseDayKey(firstDay) : undefined}
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={onPick}
            />
          ) : null}
          <Text style={[text(typography.secondary, invalid || tooLong ? palette.danger : palette.textSecondary), styles.summary]}>
            {invalid
              ? t('stats.export.invalid')
              : tooLong
              ? t('stats.export.tooLong', { max: MAX_EXPORT_DAYS })
              : `${formatDay(range.start, locale, true)} – ${formatDay(range.end, locale, true)} · ${t('stats.days', { count: length })}`}
          </Text>
        </Card>
        <Card style={styles.card}>
          <StatsCardHeader title={t('stats.export.formatTitle')} />
          <Text style={text(typography.body, palette.textSecondary)}>{t('stats.export.formatHint')}</Text>
        </Card>
        {message ? (
          <Text style={[text(typography.secondary, message.tone === 'error' ? palette.danger : palette.textSecondary), styles.message]} accessibilityLiveRegion="polite">
            {message.text}
          </Text>
        ) : null}
        <AppButton
          title={busy ? t('stats.export.preparing') : t('stats.export.button')}
          onPress={exportCsv}
          loading={busy}
          disabled={invalid || tooLong}
          icon={<Download size={18} color={palette.textPrimary} />}
        />
      </>
    );
  }

  return (
    <StatsScreenFrame title={t('stats.export.title')} onBack={() => navigation.goBack()}>
      {body}
    </StatsScreenFrame>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(spacing.sm) },
  dates: { flexDirection: 'row', gap: scaleWidth(spacing.sm), marginTop: scaleHeight(spacing.md) },
  dateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    padding: scaleWidth(spacing.md),
    borderRadius: moderateScale(14),
    backgroundColor: palette.controlBg,
    borderWidth: 1,
    borderColor: palette.border,
  },
  summary: { marginTop: scaleHeight(spacing.md) },
  message: { marginBottom: scaleHeight(spacing.md), textAlign: 'center' },
});

export default ExportDataScreen;
