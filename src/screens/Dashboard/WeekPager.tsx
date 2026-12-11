// Swipeable week strip for the Today screen: one page per week (Sunday to Saturday).
// Opens on the current week; swipe right for earlier weeks, left for later weeks.
// Above the strip: the month of the visible week and a "Today" button, shown when another week
// or another day is in view, which goes back to the current week and selects today.
// Days are built exactly like the original strip (a copy of "now" moved with setDate), so the
// dates handed to Today keep the same time of day as before.
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { colors, withAlpha } from '../../styles/theme';
import ScalePressable from '../../components/ui/ScalePressable';

export interface WeekDay {
  dayLabel: string;
  fullDate: Date;
  dateNumber: number;
  isToday: boolean;
}

/** How far the user can swipe, in weeks, before and after the current week. */
const WEEKS_BACK = 52;
const WEEKS_FORWARD = 52;
const OFFSETS = Array.from({ length: WEEKS_BACK + WEEKS_FORWARD + 1 }, (_, i) => i - WEEKS_BACK);
const LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The week `offset` weeks away from the week of `today` (0 = current week). */
export const buildWeek = (today: Date, offset: number): WeekDay[] => {
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay() + offset * 7);
  return LABELS.map((dayLabel, i) => {
    const dayDate = new Date(sunday);
    dayDate.setDate(sunday.getDate() + i);
    return {
      dayLabel,
      fullDate: dayDate,
      dateNumber: dayDate.getDate(),
      isToday:
        dayDate.getDate() === today.getDate() &&
        dayDate.getMonth() === today.getMonth() &&
        dayDate.getFullYear() === today.getFullYear(),
    };
  });
};

const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Month (and year) name in the app language; English if the phone cannot format it. */
const formatMonth = (date: Date, locale: string, withYear: boolean): string => {
  try {
    return date.toLocaleDateString(locale, withYear ? { month: 'long', year: 'numeric' } : { month: 'long' });
  } catch {
    const name = EN_MONTHS[date.getMonth()];
    return withYear ? `${name} ${date.getFullYear()}` : name;
  }
};

/**
 * Label for a week: "December 2026", or both months when the week spans two
 * ("November – December 2026", "December 2026 – January 2027").
 */
export const weekMonthLabel = (days: WeekDay[], locale: string): string => {
  const first = days[0].fullDate;
  const last = days[days.length - 1].fullDate;
  if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) {
    return formatMonth(first, locale, true);
  }
  const sameYear = first.getFullYear() === last.getFullYear();
  return `${formatMonth(first, locale, !sameYear)} – ${formatMonth(last, locale, true)}`;
};

interface Props {
  /** "Now" when Today opened; the current week is built from it. */
  today: Date;
  /** Card style of the strip (background, border, radius, margins). */
  style?: StyleProp<ViewStyle>;
  /** Draws the seven day chips of one week. */
  renderWeek: (days: WeekDay[]) => React.ReactNode;
  /** App language (i18n code) for the month name. */
  locale: string;
  /** True when today is the selected day. */
  isTodaySelected: boolean;
  /** Selects today (the pager itself scrolls back to the current week). */
  onToday: () => void;
  /** Text of the Today button and its screen-reader label. */
  todayLabel: string;
  todayA11yLabel: string;
}

const WeekPager: React.FC<Props> = ({
  today,
  style,
  renderWeek,
  locale,
  isTodaySelected,
  onToday,
  todayLabel,
  todayA11yLabel,
}) => {
  const [width, setWidth] = useState(0);
  /** Week in view, in weeks from the current week. */
  const [visibleOffset, setVisibleOffset] = useState(0);
  const listRef = useRef<FlatList<number>>(null);

  const widthRef = useRef(0);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const next = Math.round(e.nativeEvent.layout.width);
    if (next !== widthRef.current) {
      widthRef.current = next;
      setWidth(next);
      // The list is rebuilt for the new width and opens on the current week again.
      setVisibleOffset(0);
    }
  }, []);

  const currentWeek = useMemo(() => buildWeek(today, 0), [today]);
  const monthLabel = useMemo(
    () => weekMonthLabel(visibleOffset === 0 ? currentWeek : buildWeek(today, visibleOffset), locale),
    [visibleOffset, currentWeek, today, locale],
  );

  const onScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width === 0) {
        return;
      }
      const index = Math.round(e.nativeEvent.contentOffset.x / width);
      setVisibleOffset(Math.min(Math.max(index, 0), OFFSETS.length - 1) - WEEKS_BACK);
    },
    [width],
  );

  const goToToday = useCallback(() => {
    listRef.current?.scrollToIndex({ index: WEEKS_BACK, animated: true });
    setVisibleOffset(0);
    onToday();
  }, [onToday]);

  const showToday = visibleOffset !== 0 || !isTodaySelected;

  const renderItem: ListRenderItem<number> = useCallback(
    ({ item: offset }) => (
      <View style={[styles.page, { width }]}>
        {renderWeek(offset === 0 ? currentWeek : buildWeek(today, offset))}
      </View>
    ),
    [width, renderWeek, currentWeek, today],
  );

  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({ length: width, offset: width * index, index }),
    [width],
  );

  return (
    <>
    <View style={styles.header}>
      <Text style={styles.month} numberOfLines={1} accessibilityRole="header">
        {monthLabel}
      </Text>
      {showToday ? (
        <ScalePressable
          onPress={goToToday}
          style={styles.todayButton}
          accessibilityRole="button"
          accessibilityLabel={todayA11yLabel}
          hitSlop={8}
        >
          <Text style={styles.todayText}>{todayLabel}</Text>
        </ScalePressable>
      ) : null}
    </View>
    <View style={[style, styles.container]} onLayout={onLayout}>
      {width === 0 ? (
        // First frame, before the width is known: the current week, same layout.
        <View style={styles.page}>{renderWeek(currentWeek)}</View>
      ) : (
        <FlatList
          ref={listRef}
          key={width}
          data={OFFSETS}
          keyExtractor={String}
          renderItem={renderItem}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={WEEKS_BACK}
          getItemLayout={getItemLayout}
          initialNumToRender={1}
          windowSize={3}
          maxToRenderPerBatch={2}
          nestedScrollEnabled
          onMomentumScrollEnd={onScrollEnd}
        />
      )}
    </View>
    </>
  );
};

const styles = StyleSheet.create({
  // Month label + Today button above the strip
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: scaleHeight(28),
    marginBottom: scaleHeight(8),
    paddingHorizontal: scaleWidth(4),
  },
  month: {
    flex: 1,
    fontSize: moderateScale(15),
    fontWeight: '800',
    letterSpacing: -0.2,
    color: colors.textPrimary,
    marginRight: scaleWidth(8),
  },
  todayButton: {
    paddingHorizontal: scaleWidth(12),
    paddingVertical: scaleHeight(5),
    borderRadius: 999,
    backgroundColor: withAlpha(colors.brandStart, 0.16),
  },
  todayText: {
    fontSize: moderateScale(11),
    fontWeight: '700',
    letterSpacing: 0.3,
    color: colors.brandStart,
  },
  // The pages carry the row layout and side padding, so a swipe uses the full card width.
  container: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingHorizontal: 0,
    overflow: 'hidden',
  },
  page: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(6),
  },
});

export default WeekPager;
