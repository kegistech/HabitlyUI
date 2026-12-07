/**
 * Day 2 widget promo: a bottom sheet over the Today screen, mounted from App.tsx so the
 * protected Today files stay untouched. Rules live in services/widgets/widgetPromo.ts.
 *
 * It only appears when:
 *  - the current screen is Today, without the rating-modal trigger (`review` param),
 *  - the profile has loaded and the screen has been stable for a moment (Today may open the
 *    paywall automatically right after loading; the promo never shows in a session where the
 *    paywall was opened or the rating modal may open, and waits for the next visit instead),
 *  - it is Day 2 or later, it has not been shown before, and no widget is placed yet.
 * If another screen opens within 2 s of the sheet appearing, it closes and is offered again later.
 *
 * "Add Widget" opens the Add Widget screen: free users see the widget paywall (Pro gate with
 * the existing Subscription screen), Pro users see the add instructions.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  DevSettings,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {
  NavigationContainerRefWithCurrent,
  ParamListBase,
} from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Animated, { SlideInDown } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Purchases from 'react-native-purchases';
import { LayoutGrid, Lock } from 'lucide-react-native';

import { useSubscription } from '../../context/SubscriptionContext';
import { ENTITLEMENT_ID } from '../../constants/revenuecat';
import { trackUserActivity } from '../../services/trackingService';
import { getInstalledWidgetCount } from '../../services/widgets/widgetBridge';
import { readWidgetExemptUser } from '../../services/widgets/widgetAccess';
import {
  checkPromo,
  devResetPromo,
  devSimulatePromoDay2,
  markPromo,
  recordPromoDay1,
  unmarkPromo,
} from '../../services/widgets/widgetPromo';
import { AppButton } from '../common';
import {
  cardGradient,
  palette,
  radius,
  spacing,
  text,
  typography,
  withAlpha,
} from '../../styles/designTokens';
import {
  moderateScale,
  scaleHeight,
  scaleWidth,
} from '../../styles/responsive';

/** Time Today must stay on screen (after the profile loads) before the sheet may appear. */
const STABLE_DELAY_MS = 2500;
/** A sheet interrupted by navigation this soon after appearing is offered again later. */
const INTERRUPT_GRACE_MS = 2000;

/** Analytics names sent through the existing backend tracking (`trackUserActivity`). */
export const PROMO_EVENTS = {
  shown: 'WidgetPromoShown',
  accepted: 'WidgetPromoAccepted',
  dismissed: 'WidgetPromoDismissed',
} as const;

let devMenuRegistered = false;

const logDev = (message: string, error?: unknown) => {
  if (__DEV__) {
    console.warn(`[widgetPromo] ${message}`, error ?? '');
  }
};

interface Props {
  navigationRef: NavigationContainerRefWithCurrent<ParamListBase>;
}

const WidgetPromoHost: React.FC<Props> = ({ navigationRef }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const subscription = useSubscription();
  const profileLoading: boolean = Boolean(subscription?.loading);
  const contextPro: boolean = Boolean(subscription?.userData?.isProUser);

  const [visible, setVisible] = useState(false);
  const [isPro, setIsPro] = useState(false);

  const visibleRef = useRef(false);
  const shownAt = useRef(0);
  const checking = useRef(false);
  const blockedThisSession = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = useRef(profileLoading);
  const contextProRef = useRef(contextPro);
  loadingRef.current = profileLoading;
  contextProRef.current = contextPro;

  const onToday = useCallback(() => {
    if (!navigationRef.isReady()) {
      return false;
    }
    const route = navigationRef.getCurrentRoute();
    const params = route?.params as { review?: number } | undefined;
    return route?.name === 'Dashboard' && params?.review === undefined;
  }, [navigationRef]);

  const readPro = useCallback(async () => {
    // User IDs 1 and 5 use widgets without Pro (see widgetAccess.ts): no Pro badge for them.
    if (await readWidgetExemptUser()) {
      return true;
    }
    try {
      const info = await Purchases.getCustomerInfo();
      return (
        typeof info?.entitlements?.active?.[ENTITLEMENT_ID] !== 'undefined'
      );
    } catch {
      return contextProRef.current;
    }
  }, []);

  const tryShow = useCallback(async () => {
    if (
      checking.current ||
      visibleRef.current ||
      blockedThisSession.current ||
      loadingRef.current ||
      !onToday()
    ) {
      return;
    }
    checking.current = true;
    try {
      if ((await checkPromo()) !== 'show') {
        return;
      }
      const placed = await getInstalledWidgetCount();
      if (placed !== null && placed > 0) {
        await markPromo('widget_installed');
        return;
      }
      const pro = await readPro();
      // Things may have changed while waiting: check again right before showing.
      if (blockedThisSession.current || !onToday()) {
        return;
      }
      await markPromo('shown');
      setIsPro(pro);
      shownAt.current = Date.now();
      visibleRef.current = true;
      setVisible(true);
      trackUserActivity(PROMO_EVENTS.shown);
    } catch (e) {
      logDev('check failed', e);
    } finally {
      checking.current = false;
    }
  }, [onToday, readPro]);

  const schedule = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      timer.current = null;
      tryShow();
    }, STABLE_DELAY_MS);
  }, [tryShow]);

  const cancelSchedule = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const close = () => {
    visibleRef.current = false;
    setVisible(false);
  };

  // Screen changes: start the wait on Today, remember the paywall, close if another screen opens.
  useEffect(() => {
    const unsubscribe = navigationRef.addListener('state', () => {
      const name = navigationRef.getCurrentRoute()?.name;
      const params = navigationRef.getCurrentRoute()?.params as
        | { review?: number }
        | undefined;
      // Day 1 starts on the first arrival at Today, even if this session is blocked below.
      if (name === 'Dashboard') {
        recordPromoDay1().catch(e => logDev('record day 1 failed', e));
      }
      // Paywall opened, or Today may show its rating modal: not this session.
      if (
        name === 'Subscription' ||
        (name === 'Dashboard' && params?.review !== undefined)
      ) {
        blockedThisSession.current = true;
      }
      if (visibleRef.current && name !== 'Dashboard') {
        close();
        if (Date.now() - shownAt.current < INTERRUPT_GRACE_MS) {
          unmarkPromo().catch(e => logDev('unmark failed', e));
        }
        return;
      }
      if (onToday()) {
        schedule();
      } else {
        cancelSchedule();
      }
    });
    return unsubscribe;
  }, [navigationRef, onToday, schedule]);

  // The profile loads after start-up; Today may open the paywall right after. Wait for it.
  useEffect(() => {
    if (!profileLoading && onToday()) {
      schedule();
    }
  }, [profileLoading, onToday, schedule]);

  // Missed Day 2 while the app stayed in the background: check again when it comes back.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && onToday()) {
        schedule();
      } else if (state !== 'active') {
        cancelSchedule();
      }
    });
    return () => sub.remove();
  }, [onToday, schedule]);

  useEffect(() => () => cancelSchedule(), []);

  // Development only: Dev Menu items to test Day 2 without changing the phone's date.
  useEffect(() => {
    if (!__DEV__ || devMenuRegistered) {
      return;
    }
    devMenuRegistered = true;
    DevSettings.addMenuItem('Widget promo: simulate Day 2', () => {
      devSimulatePromoDay2()
        .then(() => {
          blockedThisSession.current = false;
          schedule();
        })
        .catch(e => logDev('simulate failed', e));
    });
    DevSettings.addMenuItem('Widget promo: reset to Day 1', () => {
      devResetPromo().catch((e: unknown) => logDev('reset failed', e));
    });
  }, [schedule]);

  const handleAdd = () => {
    close();
    trackUserActivity(PROMO_EVENTS.accepted);
    if (navigationRef.isReady()) {
      navigationRef.navigate('AddWidget');
    }
  };

  const handleLater = () => {
    close();
    trackUserActivity(PROMO_EVENTS.dismissed);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleLater}
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={handleLater}
          accessibilityRole="button"
          accessibilityLabel={t('widgets.promoLater')}
        />
        <Animated.View entering={SlideInDown.duration(260)}>
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.sheet,
              {
                paddingBottom:
                  Math.max(insets.bottom, scaleHeight(spacing.lg)) +
                  scaleHeight(spacing.sm),
              },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.topRow}>
              <View style={styles.iconCircle}>
                <LayoutGrid
                  size={moderateScale(22)}
                  color={palette.brandStart}
                />
              </View>
              {!isPro ? (
                <View style={styles.proBadge}>
                  <Lock size={moderateScale(12)} color={palette.gold} />
                  <Text style={text(typography.pill, palette.gold)}>
                    {t('profile.pro')}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={text(typography.modalTitle)}
              accessibilityRole="header"
            >
              {t('widgets.promoTitle')}
            </Text>
            <Text
              style={[
                text(typography.body, palette.textSecondary),
                styles.body,
              ]}
            >
              {t('widgets.promoText')}
            </Text>
            <View style={styles.actions}>
              <AppButton title={t('widgets.promoAdd')} onPress={handleAdd} />
              <AppButton
                title={t('widgets.promoLater')}
                variant="secondary"
                onPress={handleLater}
              />
            </View>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: palette.overlay,
  },
  sheet: {
    borderTopLeftRadius: moderateScale(radius.xxl),
    borderTopRightRadius: moderateScale(radius.xxl),
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: palette.modalBorder,
    paddingHorizontal: scaleWidth(spacing.xl),
    paddingTop: scaleHeight(spacing.sm),
  },
  handle: {
    alignSelf: 'center',
    width: scaleWidth(40),
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(palette.textSecondary, 0.4),
    marginBottom: scaleHeight(spacing.lg),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scaleHeight(spacing.md),
  },
  iconCircle: {
    width: moderateScale(44),
    height: moderateScale(44),
    borderRadius: radius.pill,
    backgroundColor: palette.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proBadge: {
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
  body: {
    marginTop: scaleHeight(spacing.xs),
  },
  actions: {
    marginTop: scaleHeight(spacing.xl),
    gap: scaleHeight(spacing.sm),
  },
});

export default WidgetPromoHost;
