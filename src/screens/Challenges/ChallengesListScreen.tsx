/**
 * Challenges list: tabs Live | Upcoming | Joined | Mine, plus Pending (with a count) and All for admins.
 * Paged (20 per page), pull-to-refresh, skeleton, empty and error states. Admins approve / reject on
 * the Pending tab. The "+" opens Create (behind the paywall only when CHALLENGE_CREATE_REQUIRES_PRO).
 */
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { CloudOff, Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { NavigationProps } from '../../navigation/navigation';
import { EmptyState, ScreenHeader, ThemedAppModal } from '../../components/common';
import ChallengeCard, { type CardMode } from '../../components/challenges/ChallengeCard';
import ChallengeTabs from '../../components/challenges/ChallengeTabs';
import { ListSkeleton } from '../../components/challenges/ChallengeSkeletons';
import { Fab, RejectDialog } from '../../components/challenges/FormParts';
import { useChallengeAdmin, useChallenges, usePendingCount } from '../../hooks/challenges';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { CHALLENGE_CREATE_REQUIRES_PRO } from '../../config/statsAccess';
import { approveChallenge, rejectChallenge } from '../../services/challenges/challengeRepository';
import { challengeErrorText, isErrorKey } from '../../services/challenges/challengeErrors';
import { trackUserActivity } from '../../services/trackingService';
import type { ChallengeListItem, ChallengeTab } from '../../services/challenges/types';
import { palette, spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

const USER_TABS: ChallengeTab[] = ['live', 'upcoming', 'joined', 'mine'];
const ADMIN_TABS: ChallengeTab[] = [...USER_TABS, 'pending', 'all'];

const ChallengesListScreen: React.FC<NavigationProps<'Challenges'>> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isAdmin } = useChallengeAdmin();
  const { isPro } = useStatsAccess();
  const [tab, setTab] = useState<ChallengeTab>('live');
  const list = useChallenges(tab);
  const pending = usePendingCount(isAdmin);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState<ChallengeListItem | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const { refresh } = list;
  const reloadPending = pending.reload;
  // Back from detail / create: refresh quietly so counts and join states are current.
  const firstFocus = React.useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        trackUserActivity('Challenges_List');
        return;
      }
      refresh();
      reloadPending(true);
    }, [refresh, reloadPending]),
  );

  const mode: CardMode = tab === 'pending' ? 'pending' : tab === 'mine' ? 'mine' : tab === 'all' ? 'admin' : 'default';

  const open = useCallback((item: ChallengeListItem) => navigation.navigate('ChallengeDetail', { id: item.id, name: item.name }), [navigation]);

  const removeFromPending = useCallback(
    (id: number) => {
      list.setItems(items => items.filter(i => i.id !== id));
      list.setTotal(n => Math.max(0, n - 1));
      pending.setData(n => (typeof n === 'number' ? Math.max(0, n - 1) : n));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [list.setItems, list.setTotal, pending.setData],
  );

  const approve = useCallback(
    async (item: ChallengeListItem) => {
      setBusyId(item.id);
      try {
        await approveChallenge(item.id);
        removeFromPending(item.id);
      } catch (e) {
        // Already handled by another admin: drop it from the list too.
        if (isErrorKey(e, 'CHALLENGE_INVALID_STATUS')) {
          removeFromPending(item.id);
        }
        setErrorText(challengeErrorText(e));
      } finally {
        setBusyId(null);
      }
    },
    [removeFromPending],
  );

  const reject = async (reason: string) => {
    if (!rejecting) {
      return;
    }
    setBusyId(rejecting.id);
    try {
      await rejectChallenge(rejecting.id, reason);
      removeFromPending(rejecting.id);
      setRejecting(null);
    } catch (e) {
      setErrorText(challengeErrorText(e));
    } finally {
      setBusyId(null);
    }
  };

  const create = () => {
    if (CHALLENGE_CREATE_REQUIRES_PRO && !isAdmin && !isPro) {
      trackUserActivity('Paywall_Open_challenges_create');
      navigation.navigate('Subscription');
      return;
    }
    navigation.navigate('ChallengeForm', {});
  };

  const renderItem = useCallback(
    ({ item }: { item: ChallengeListItem }) => (
      <ChallengeCard item={item} mode={mode} onPress={open} onApprove={approve} onReject={setRejecting} busy={busyId === item.id} />
    ),
    [approve, busyId, mode, open],
  );

  const empty = useMemo(() => {
    if (list.loading) {
      return <ListSkeleton />;
    }
    if (list.error) {
      const offline = isErrorKey(list.error, 'OFFLINE');
      return (
        <EmptyState
          icon={CloudOff}
          tone="error"
          title={t(offline ? 'challenges.states.offlineTitle' : 'challenges.states.errorTitle')}
          message={challengeErrorText(list.error)}
          actionLabel={t('challenges.retry')}
          onAction={list.retry}
        />
      );
    }
    return (
      <EmptyState
        icon={Trophy}
        title={t(`challenges.empty.${tab}Title`)}
        message={t(`challenges.empty.${tab}`)}
        actionLabel={tab === 'mine' ? t('challenges.create') : undefined}
        onAction={tab === 'mine' ? create : undefined}
      />
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.loading, list.error, list.retry, tab, t]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
      <ScreenHeader title={t('challenges.title')} onBack={() => navigation.goBack()} />
      <View>
        <ChallengeTabs tabs={isAdmin ? ADMIN_TABS : USER_TABS} value={tab} onChange={setTab} pendingCount={pending.data} />
      </View>
      <FlatList
        data={list.loading || list.error ? [] : list.items}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={[styles.content, { paddingBottom: scaleHeight(spacing.fabClearance) + insets.bottom }]}
        ListEmptyComponent={empty}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={list.loadingMore ? <ActivityIndicator color={palette.brandStart} style={styles.more} /> : null}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => {
              list.refresh();
              pending.reload(true);
            }}
            tintColor={palette.brandStart}
            colors={[palette.brandStart]}
          />
        }
        removeClippedSubviews
        initialNumToRender={6}
        windowSize={7}
      />
      <Fab onPress={create} label={t('challenges.create')} />
      <RejectDialog visible={rejecting !== null} busy={busyId !== null} onCancel={() => setRejecting(null)} onSubmit={reject} />
      <ThemedAppModal
        visible={errorText !== null}
        type="error"
        title={t('challenges.states.errorTitle')}
        message={errorText ?? ''}
        buttonText={t('challenges.ok')}
        onClose={() => setErrorText(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  content: {
    flexGrow: 1,
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.sm),
    paddingBottom: scaleHeight(spacing.fabClearance),
  },
  more: { marginVertical: scaleHeight(spacing.md) },
});

export default ChallengesListScreen;
