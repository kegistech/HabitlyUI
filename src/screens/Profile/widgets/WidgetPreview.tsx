/**
 * Static pictures of the Habitly widgets (sample data only, never the user's habits),
 * drawn to look like the real native widgets: medium Home Screen widget, small widget,
 * and a Lock Screen style circle. Used by the Add Widget screen.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import {
  Circle as CircleIcon,
  CircleDot,
  Flame,
  Lock,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import {
  accents,
  cardGradient,
  palette,
  radius,
  text,
  typography,
  withAlpha,
} from '../../../styles/designTokens';
import { moderateScale, scaleWidth } from '../../../styles/responsive';

const SAMPLE = { done: 2, total: 5, streak: 6 };
const PROGRESS = SAMPLE.done / SAMPLE.total;

interface RingProps {
  size: number;
  stroke: number;
  progress: number;
  color: string;
  track: string;
  children?: React.ReactNode;
}

const Ring: React.FC<RingProps> = ({
  size,
  stroke,
  progress,
  color,
  track,
  children,
}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.ringSvg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={track}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * progress} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
};

const Streak: React.FC = () => (
  <View style={styles.streak}>
    <Flame
      size={moderateScale(11)}
      color={palette.warning}
      fill={palette.warning}
    />
    <Text style={[text(typography.pill, palette.warning), styles.streakText]}>
      {SAMPLE.streak}
    </Text>
  </View>
);

const WidgetCard: React.FC<{ style?: object; children: React.ReactNode }> = ({
  style,
  children,
}) => (
  <LinearGradient
    colors={cardGradient}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={[styles.widget, style]}
  >
    {children}
  </LinearGradient>
);

interface Props {
  /** Dim the pictures and show a lock badge (free users). */
  locked?: boolean;
}

const WidgetPreview: React.FC<Props> = ({ locked = false }) => {
  const { t } = useTranslation();
  const percent = `${Math.round(PROGRESS * 100)}%`;
  const doneText = t('widgets.previewDone', {
    done: SAMPLE.done,
    total: SAMPLE.total,
  });
  const habits = [
    {
      name: t('widgets.previewHabit1'),
      color: accents.learning,
      Icon: CircleDot,
    },
    {
      name: t('widgets.previewHabit2'),
      color: accents.mindfulness,
      Icon: CircleIcon,
    },
    {
      name: t('widgets.previewHabit3'),
      color: accents.productivity,
      Icon: CircleIcon,
    },
  ];

  return (
    <View>
      <View
        style={[styles.wrap, locked && styles.locked]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('widgets.previewLabel')}
      >
        {/* Medium Home Screen widget */}
        <WidgetCard style={styles.medium}>
          <View style={styles.mediumLeft}>
            <Text style={text(typography.secondary, palette.textSecondary)}>
              {t('widgets.previewToday')}
            </Text>
            <Ring
              size={moderateScale(50)}
              stroke={moderateScale(6)}
              progress={PROGRESS}
              color={palette.brandStart}
              track={palette.track}
            >
              <Text style={text({ fontSize: 12, fontWeight: '800' })}>
                {percent}
              </Text>
            </Ring>
            <Text
              style={text({ fontSize: 14, fontWeight: '800' })}
              numberOfLines={1}
            >
              {doneText}
            </Text>
            <Streak />
          </View>
          <View style={styles.mediumRight}>
            <Text
              style={text(
                {
                  fontSize: 10,
                  fontWeight: '700',
                  letterSpacing: 1.2,
                  textTransform: 'uppercase',
                },
                palette.textMuted,
              )}
            >
              {t('widgets.previewUpNext')}
            </Text>
            {habits.map(({ name, color, Icon }) => (
              <View key={name} style={styles.habitRow}>
                <Icon size={moderateScale(15)} color={color} />
                <Text
                  style={[
                    text({ fontSize: 13, fontWeight: '600' }),
                    styles.habitName,
                  ]}
                  numberOfLines={1}
                >
                  {name}
                </Text>
              </View>
            ))}
          </View>
        </WidgetCard>

        <View style={styles.row}>
          {/* Small Home Screen widget */}
          <WidgetCard style={styles.small}>
            <View style={styles.smallTop}>
              <Ring
                size={moderateScale(46)}
                stroke={moderateScale(6)}
                progress={PROGRESS}
                color={palette.brandStart}
                track={palette.track}
              >
                <Text style={text({ fontSize: 11, fontWeight: '800' })}>
                  {percent}
                </Text>
              </Ring>
              <Streak />
            </View>
            <Text
              style={text({ fontSize: 15, fontWeight: '800' })}
              numberOfLines={1}
            >
              {doneText}
            </Text>
          </WidgetCard>

          {/* Lock Screen style (monochrome) */}
          <View style={styles.lockTile}>
            <Text
              style={[
                text(
                  { fontSize: 26, fontWeight: '700' },
                  withAlpha(palette.white, 0.9),
                ),
                styles.clock,
              ]}
            >
              9:41
            </Text>
            <View style={styles.lockRow}>
              <Ring
                size={moderateScale(40)}
                stroke={moderateScale(4)}
                progress={PROGRESS}
                color={palette.white}
                track={withAlpha(palette.white, 0.25)}
              >
                <Text
                  style={text(
                    { fontSize: 10, fontWeight: '800' },
                    palette.white,
                  )}
                >
                  {SAMPLE.done}/{SAMPLE.total}
                </Text>
              </Ring>
              <View style={styles.lockInline}>
                <Flame
                  size={moderateScale(12)}
                  color={withAlpha(palette.white, 0.85)}
                />
                <Text
                  style={text(
                    { fontSize: 11, fontWeight: '700' },
                    withAlpha(palette.white, 0.85),
                  )}
                >
                  {SAMPLE.streak}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {locked ? (
        <View style={styles.lockBadge} pointerEvents="none">
          <Lock size={moderateScale(14)} color={palette.gold} />
          <Text style={text(typography.pill, palette.gold)}>
            {t('profile.pro')}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  wrap: {
    gap: scaleWidth(10),
  },
  locked: {
    opacity: 0.75,
  },
  widget: {
    borderRadius: moderateScale(radius.xxl),
    borderWidth: 1,
    borderColor: palette.border,
    padding: moderateScale(12),
  },
  medium: {
    flexDirection: 'row',
    gap: scaleWidth(12),
    minHeight: moderateScale(150),
  },
  mediumLeft: {
    width: moderateScale(96),
    justifyContent: 'space-between',
    gap: moderateScale(4),
  },
  mediumRight: {
    flex: 1,
    gap: moderateScale(8),
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
  },
  habitName: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: scaleWidth(10),
  },
  small: {
    flex: 1,
    aspectRatio: 1,
    justifyContent: 'space-between',
  },
  smallTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(palette.warning, 0.16),
  },
  streakText: {
    letterSpacing: 0,
  },
  lockTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: moderateScale(radius.xxl),
    backgroundColor: palette.tabBar,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: moderateScale(8),
  },
  clock: {
    letterSpacing: -0.5,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
  },
  lockInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  lockBadge: {
    position: 'absolute',
    top: moderateScale(10),
    right: moderateScale(10),
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.goldSoft,
    borderWidth: 1,
    borderColor: palette.goldBorder,
  },
});

export default WidgetPreview;
