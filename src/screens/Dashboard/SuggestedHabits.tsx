import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { BookOpen, Droplets, Footprints, Plus, Sparkles } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../../components/ui/ScalePressable';
import { accents, colors, withAlpha } from '../../styles/theme';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

const SUGGESTIONS = [
  { key: 'water', Icon: Droplets, accent: accents.default },
  { key: 'read', Icon: BookOpen, accent: accents.learning },
  { key: 'meditate', Icon: Sparkles, accent: accents.mindfulness },
  { key: 'walk', Icon: Footprints, accent: accents.health },
] as const;

interface Props {
  existingNames: string[];
  onAdd: (habitName: string) => void;
  max?: number;
}

/** Dimmed "template" cards shown while the user has only a few habits. */
const SuggestedHabits: React.FC<Props> = ({ existingNames, onAdd, max = 3 }) => {
  const { t } = useTranslation();
  const taken = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  const items = SUGGESTIONS.map((s) => ({ ...s, name: t(`dashboard.suggested.items.${s.key}`) }))
    .filter((s) => !taken.has(s.name.toLowerCase()))
    .slice(0, max);

  if (items.length === 0) return null;

  return (
    <Animated.View entering={FadeIn.delay(150)} style={styles.container}>
      <Text style={styles.header}>{t('dashboard.suggested.title')}</Text>
      {items.map(({ key, Icon, accent, name }) => (
        <View key={key} style={styles.card}>
          <View style={[styles.iconCircle, { backgroundColor: withAlpha(accent, 0.18) }]}>
            <Icon size={20} color={accent} />
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <ScalePressable
            style={styles.addBtn}
            onPress={() => onAdd(name)}
            accessibilityLabel={t('dashboard.suggested.addA11y', { name })}
          >
            <Plus size={14} color={colors.brandStart} />
            <Text style={styles.addText}>{t('dashboard.suggested.add')}</Text>
          </ScalePressable>
        </View>
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: scaleHeight(8),
  },
  header: {
    fontSize: moderateScale(11),
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: scaleHeight(10),
    paddingHorizontal: scaleWidth(4),
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(14),
    paddingVertical: scaleHeight(12),
    borderRadius: moderateScale(18),
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(148, 163, 184, 0.25)',
    backgroundColor: 'rgba(30, 41, 59, 0.45)',
    marginBottom: scaleHeight(10),
    opacity: 0.75,
  },
  iconCircle: {
    width: scaleWidth(38),
    height: scaleWidth(38),
    borderRadius: scaleWidth(19),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(12),
  },
  name: {
    flex: 1,
    fontSize: moderateScale(15),
    fontWeight: '700',
    color: colors.textSecondary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: scaleWidth(12),
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: withAlpha(colors.brandStart, 0.5),
  },
  addText: {
    fontSize: moderateScale(12),
    fontWeight: '700',
    color: colors.brandStart,
  },
});

export default SuggestedHabits;
