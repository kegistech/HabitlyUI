/**
 * "Add widget" screen, opened from Settings.
 *
 * - Free users: "Pro required", widget previews, benefits, "Upgrade to Pro" (the existing
 *   Subscription paywall, unchanged) and "Not now".
 * - Pro on Android: the launcher's own "Add widget" dialog where supported, otherwise manual steps.
 * - Pro on iOS: step-by-step Home Screen and Lock Screen instructions.
 *
 * Pro status is read from RevenueCat with the same entitlement check the app already uses
 * (read-only: no purchase logic here). The widgets themselves lock or unlock through the widget
 * sync, which listens to RevenueCat changes; this screen also asks for a refresh when it opens.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Purchases, { CustomerInfo } from 'react-native-purchases';
import {
  CheckCircle2,
  Flame,
  Lock,
  LucideIcon,
  Smartphone,
  TrendingUp,
} from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { useSubscription } from '../../context/SubscriptionContext';
import { ENTITLEMENT_ID } from '../../constants/revenuecat';
import {
  isPinWidgetSupported,
  requestPinWidget,
  WidgetPinSize,
} from '../../services/widgets/widgetBridge';
import { refreshWidgetsNow } from '../../services/widgets/widgetSync';
import { readWidgetExemptUser } from '../../services/widgets/widgetAccess';
import {
  AppButton,
  Card,
  Chip,
  Loader,
  ScreenHeader,
} from '../../components/common';
import {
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
import WidgetPreview from './widgets/WidgetPreview';

type Props = NativeStackScreenProps<RootStackParamList, 'AddWidget'>;

type PinState = 'idle' | 'requested' | 'failed';

const isProFromInfo = (info: CustomerInfo | null | undefined): boolean =>
  typeof info?.entitlements?.active?.[ENTITLEMENT_ID] !== 'undefined';

const iosMajorVersion = (): number => {
  if (Platform.OS !== 'ios') {
    return 0;
  }
  const major = parseInt(String(Platform.Version).split('.')[0], 10);
  return Number.isNaN(major) ? 0 : major;
};

/** Staggered entrance like the Today list (50 ms per item). */
const enter = (index: number) => FadeInDown.delay(index * 50).duration(250);

const AddWidgetScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const subscription = useSubscription();
  const contextPro: boolean = Boolean(subscription?.userData?.isProUser);

  const [isPro, setIsPro] = useState<boolean | null>(null);
  const [justUnlocked, setJustUnlocked] = useState(false);
  const [pinSupported, setPinSupported] = useState(false);
  const [pinSize, setPinSize] = useState<WidgetPinSize>('medium');
  const [pinState, setPinState] = useState<PinState>('idle');
  const [pinning, setPinning] = useState(false);
  const previousPro = useRef<boolean | null>(null);
  /** User IDs 1 and 5 use widgets without Pro (see widgetAccess.ts). */
  const exemptUser = useRef(false);

  const applyPro = useCallback((entitled: boolean) => {
    const value = exemptUser.current || entitled;
    if (previousPro.current === false && value) {
      setJustUnlocked(true);
    }
    previousPro.current = value;
    setIsPro(value);
  }, []);

  // Re-check Pro every time the screen is shown (for example after coming back from the paywall).
  useFocusEffect(
    useCallback(() => {
      let active = true;
      refreshWidgetsNow();
      readWidgetExemptUser()
        .then(exempt => {
          exemptUser.current = exempt;
          return Purchases.getCustomerInfo();
        })
        .then(info => {
          if (active) {
            applyPro(isProFromInfo(info));
          }
        })
        .catch(e => {
          if (__DEV__) {
            console.warn('[AddWidget] could not read Pro status', e);
          }
          if (active) {
            applyPro(contextPro);
          }
        });
      return () => {
        active = false;
      };
    }, [applyPro, contextPro]),
  );

  // Purchase, restore or expiry while this screen is open: switch at once.
  useEffect(() => {
    const listener = (info: CustomerInfo) => applyPro(isProFromInfo(info));
    try {
      Purchases.addCustomerInfoUpdateListener(listener);
    } catch {
      return undefined;
    }
    return () => {
      try {
        Purchases.removeCustomerInfoUpdateListener(listener);
      } catch {
        // already removed
      }
    };
  }, [applyPro]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      isPinWidgetSupported().then(setPinSupported);
    }
  }, []);

  const handlePin = useCallback(async () => {
    setPinning(true);
    const ok = await requestPinWidget(pinSize);
    setPinning(false);
    setPinState(ok ? 'requested' : 'failed');
  }, [pinSize]);

  const header = (
    <ScreenHeader
      title={t('widgets.title')}
      onBack={() => navigation.goBack()}
    />
  );

  if (isPro === null) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
        {header}
        <Loader variant="fullscreen" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
      {header}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={enter(0)}>
          <WidgetPreview locked={!isPro} />
        </Animated.View>

        {isPro ? (
          <>
            {justUnlocked ? (
              <Animated.View entering={enter(1)} style={styles.unlockedBanner}>
                <CheckCircle2
                  size={moderateScale(18)}
                  color={palette.success}
                />
                <Text
                  style={[
                    text(typography.body, palette.textPrimary),
                    styles.flex,
                  ]}
                >
                  {t('widgets.unlocked')}
                </Text>
              </Animated.View>
            ) : null}

            <Animated.View entering={enter(1)} style={styles.titleBlock}>
              <Text style={text(typography.modalTitle)}>
                {t('widgets.proTitle')}
              </Text>
              <Text style={text(typography.body, palette.textSecondary)}>
                {t('widgets.proSubtitle')}
              </Text>
            </Animated.View>

            {Platform.OS === 'android' ? (
              <AndroidSection
                pinSupported={pinSupported}
                pinSize={pinSize}
                onSize={size => {
                  setPinSize(size);
                  setPinState('idle');
                }}
                pinState={pinState}
                pinning={pinning}
                onPin={handlePin}
              />
            ) : (
              <IosSection />
            )}
          </>
        ) : (
          <>
            <Animated.View entering={enter(1)} style={styles.titleBlock}>
              <View style={styles.proPill}>
                <Lock size={moderateScale(12)} color={palette.gold} />
                <Text style={text(typography.pill, palette.gold)}>
                  {t('profile.pro')}
                </Text>
              </View>
              <Text style={text(typography.modalTitle)}>
                {t('widgets.lockedTitle')}
              </Text>
              <Text style={text(typography.body, palette.textSecondary)}>
                {t('widgets.lockedSubtitle')}
              </Text>
            </Animated.View>

            <Animated.View entering={enter(2)}>
              <Card>
                <Benefit
                  icon={TrendingUp}
                  color={palette.brandStart}
                  label={t('widgets.benefitProgress')}
                />
                <Benefit
                  icon={Flame}
                  color={palette.warning}
                  label={t('widgets.benefitStreak')}
                />
                <Benefit
                  icon={Smartphone}
                  color={palette.defaultAccent}
                  label={t('widgets.benefitLockScreen')}
                  last
                />
              </Card>
            </Animated.View>

            <Animated.View entering={enter(3)} style={styles.actions}>
              <AppButton
                title={t('widgets.upgrade')}
                onPress={() => navigation.navigate('Subscription')}
              />
              <AppButton
                title={t('widgets.notNow')}
                variant="secondary"
                onPress={() => navigation.goBack()}
              />
            </Animated.View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// region Sections

const Benefit: React.FC<{
  icon: LucideIcon;
  color: string;
  label: string;
  last?: boolean;
}> = ({ icon: Icon, color, label, last }) => (
  <View style={[styles.benefit, !last && styles.benefitGap]}>
    <View
      style={[styles.iconCircle, { backgroundColor: withAlpha(color, 0.16) }]}
    >
      <Icon size={moderateScale(18)} color={color} />
    </View>
    <Text style={[text(typography.bodyStrong), styles.flex]}>{label}</Text>
  </View>
);

const Steps: React.FC<{
  title: string;
  steps: string[];
  index: number;
  note?: string;
}> = ({ title, steps, index, note }) => (
  <Animated.View entering={enter(index)}>
    <Text
      style={[text(typography.label, palette.textMuted), styles.sectionTitle]}
    >
      {title}
    </Text>
    <Card>
      {steps.map((step, i) => (
        <View
          key={step}
          style={[styles.step, i < steps.length - 1 && styles.stepGap]}
        >
          <View style={styles.stepNumber}>
            <Text style={text(typography.counter, palette.brandStart)}>
              {i + 1}
            </Text>
          </View>
          <Text style={[text(typography.body), styles.flex]}>{step}</Text>
        </View>
      ))}
      {note ? (
        <Text
          style={[
            text(typography.secondary, palette.textSecondary),
            styles.note,
          ]}
        >
          {note}
        </Text>
      ) : null}
    </Card>
  </Animated.View>
);

interface AndroidProps {
  pinSupported: boolean;
  pinSize: WidgetPinSize;
  onSize: (size: WidgetPinSize) => void;
  pinState: PinState;
  pinning: boolean;
  onPin: () => void;
}

const AndroidSection: React.FC<AndroidProps> = ({
  pinSupported,
  pinSize,
  onSize,
  pinState,
  pinning,
  onPin,
}) => {
  const { t } = useTranslation();
  const sizes: { key: WidgetPinSize; label: string }[] = [
    { key: 'small', label: t('widgets.sizeSmall') },
    { key: 'medium', label: t('widgets.sizeMedium') },
    { key: 'large', label: t('widgets.sizeLarge') },
  ];
  const manualSteps = [
    t('widgets.android1'),
    t('widgets.android2'),
    t('widgets.android3'),
    t('widgets.android4'),
  ];

  return (
    <>
      {pinSupported ? (
        <Animated.View entering={enter(2)}>
          <Text
            style={[
              text(typography.label, palette.textMuted),
              styles.sectionTitle,
            ]}
          >
            {t('widgets.chooseSize')}
          </Text>
          <View style={styles.chips}>
            {sizes.map(s => (
              <Chip
                key={s.key}
                label={s.label}
                selected={pinSize === s.key}
                onPress={() => onSize(s.key)}
              />
            ))}
          </View>
          <AppButton
            title={t('widgets.addToHome')}
            onPress={onPin}
            loading={pinning}
          />
          {pinState === 'requested' ? (
            <Text
              style={[
                text(typography.secondary, palette.success),
                styles.pinResult,
              ]}
            >
              {t('widgets.pinRequested')}
            </Text>
          ) : null}
          {pinState === 'failed' ? (
            <Text
              style={[
                text(typography.secondary, palette.warning),
                styles.pinResult,
              ]}
            >
              {t('widgets.pinFailed')}
            </Text>
          ) : null}
        </Animated.View>
      ) : null}

      <Steps
        title={t('widgets.manualTitle')}
        steps={manualSteps}
        index={3}
        note={t('widgets.androidLockNote')}
      />
    </>
  );
};

const IosSection: React.FC = () => {
  const { t } = useTranslation();
  const lockScreenSupported = iosMajorVersion() >= 16;
  return (
    <>
      <Steps
        title={t('widgets.iosHomeTitle')}
        steps={[
          t('widgets.iosHome1'),
          t('widgets.iosHome2'),
          t('widgets.iosHome3'),
        ]}
        index={2}
      />
      {lockScreenSupported ? (
        <Steps
          title={t('widgets.iosLockTitle')}
          steps={[
            t('widgets.iosLock1'),
            t('widgets.iosLock2'),
            t('widgets.iosLock3'),
          ]}
          index={3}
        />
      ) : (
        <Animated.View entering={enter(3)}>
          <Text
            style={[
              text(typography.label, palette.textMuted),
              styles.sectionTitle,
            ]}
          >
            {t('widgets.iosLockTitle')}
          </Text>
          <Card>
            <Text style={text(typography.body, palette.textSecondary)}>
              {t('widgets.iosLockOld')}
            </Text>
          </Card>
        </Animated.View>
      )}
    </>
  );
};

// endregion

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.lg),
    paddingBottom: scaleHeight(40),
    gap: scaleHeight(spacing.xl),
  },
  flex: {
    flex: 1,
  },
  titleBlock: {
    gap: scaleHeight(spacing.xs),
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.goldSoft,
    borderWidth: 1,
    borderColor: palette.goldBorder,
    marginBottom: scaleHeight(spacing.xxs),
  },
  unlockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    padding: moderateScale(spacing.card),
    borderRadius: moderateScale(radius.xl),
    backgroundColor: palette.successSoft,
    borderWidth: 1,
    borderColor: palette.successBorder,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.md),
  },
  benefitGap: {
    marginBottom: scaleHeight(spacing.md),
  },
  iconCircle: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: scaleHeight(spacing.sm),
  },
  sectionTitle: {
    marginBottom: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  chips: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.sm),
    marginBottom: scaleHeight(spacing.md),
  },
  pinResult: {
    marginTop: scaleHeight(spacing.sm),
    textAlign: 'center',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scaleWidth(spacing.md),
  },
  stepGap: {
    marginBottom: scaleHeight(spacing.md),
  },
  stepNumber: {
    width: moderateScale(26),
    height: moderateScale(26),
    borderRadius: radius.pill,
    backgroundColor: palette.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    marginTop: scaleHeight(spacing.md),
  },
});

export default AddWidgetScreen;
