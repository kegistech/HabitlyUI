/**
 * Admin: participants of a challenge. Searchable by display name (the API filters), paged (50 per page).
 * Shows the display name only, never an email.
 */
import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloudOff, Search, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { NavigationProps } from '../../navigation/navigation';
import { Card, Chip, EmptyState, ScreenHeader, TextField } from '../../components/common';
import { ListSkeleton } from '../../components/challenges/ChallengeSkeletons';
import { formatDay } from '../../components/stats/statsFormat';
import { useParticipants } from '../../hooks/challenges';
import { percent } from '../../services/challenges/challengeLogic';
import { challengeErrorText } from '../../services/challenges/challengeErrors';
import type { Participant } from '../../services/challenges/types';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

const ChallengeParticipantsScreen: React.FC<NavigationProps<'ChallengeParticipants'>> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { id, name } = route.params;
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const list = useParticipants(id, search);

  // Search after the user stops typing for 400 ms.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(timer);
  }, [query]);

  const renderItem = useCallback(({ item }: { item: Participant }) => <ParticipantRow item={item} />, []);

  let empty: React.ReactElement;
  if (list.loading) {
    empty = <ListSkeleton rows={6} height={76} />;
  } else if (list.error) {
    empty = <EmptyState icon={CloudOff} tone="error" title={t('challenges.states.errorTitle')} message={challengeErrorText(list.error)} actionLabel={t('challenges.retry')} onAction={list.retry} />;
  } else {
    empty = <EmptyState icon={Users} message={t(search ? 'challenges.participants.noMatch' : 'challenges.participants.empty')} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
      <ScreenHeader title={t('challenges.participants.title')} onBack={() => navigation.goBack()} />
      <View style={styles.searchWrap}>
        <Text style={[text(typography.secondary, palette.textSecondary), styles.subtitle]} numberOfLines={1}>
          {name} · {t('challenges.participants.count', { count: list.total })}
        </Text>
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder={t('challenges.participants.search')}
          left={<Search size={moderateScale(16)} color={palette.textMuted} />}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel={t('challenges.participants.search')}
        />
      </View>
      <FlatList
        data={list.loading || list.error ? [] : list.items}
        keyExtractor={item => String(item.userId)}
        renderItem={renderItem}
        contentContainerStyle={[styles.content, { paddingBottom: scaleHeight(40) + insets.bottom }]}
        ListEmptyComponent={empty}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={list.loadingMore ? <ActivityIndicator color={palette.brandStart} style={styles.more} /> : null}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={palette.brandStart} colors={[palette.brandStart]} />}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews
      />
    </SafeAreaView>
  );
};

const ParticipantRow = memo(({ item }: { item: Participant }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const joined = t('challenges.participants.joinedOn', { date: formatDay(item.joinedOn, locale, true) });
  const last = item.lastTrackedOn ? t('challenges.participants.lastTracked', { date: formatDay(item.lastTrackedOn, locale) }) : t('challenges.participants.neverTracked');
  return (
    <Card style={styles.row} padding={spacing.md}>
      <View style={styles.rowTop} accessible accessibilityLabel={`${item.displayName}, ${percent(item.completionRate)}, ${joined}, ${last}`}>
        <View style={styles.flex}>
          <Text style={text(typography.bodyStrong)} numberOfLines={1}>
            {item.displayName || t('challenges.participants.noName')}
          </Text>
          <Text style={text(typography.secondary, palette.textSecondary)}>{joined}</Text>
          <Text style={text(typography.secondary, palette.textMuted)}>{last}</Text>
        </View>
        <View style={styles.right}>
          <Text style={text(typography.counter)}>{percent(item.completionRate)}</Text>
          {!item.isActive ? <Chip label={t('challenges.participants.left')} status="error" /> : null}
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  flex: { flex: 1 },
  searchWrap: { paddingHorizontal: scaleWidth(spacing.lg), paddingTop: scaleHeight(spacing.md) },
  subtitle: { marginBottom: scaleHeight(spacing.sm) },
  content: { flexGrow: 1, paddingHorizontal: scaleWidth(spacing.lg), paddingTop: scaleHeight(spacing.md), paddingBottom: scaleHeight(40) },
  row: { marginBottom: scaleHeight(spacing.sm) },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.sm) },
  right: { alignItems: 'flex-end', gap: scaleHeight(spacing.xxs) },
  more: { marginVertical: scaleHeight(spacing.md) },
});

export default ChallengeParticipantsScreen;
