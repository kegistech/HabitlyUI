// src/screens/Subscription/SubscriptionScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import { X, Check, Crown, RotateCcw, Settings2, ShieldCheck, Sparkles } from 'lucide-react-native';
import Purchases, { PurchasesPackage, PURCHASES_ERROR_CODE } from 'react-native-purchases';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { manageSubscriptionAPI } from '../../services/apiendpoints';
import { postApi } from '../../services/commonAPIs';
import { useSubscription } from '../../context/SubscriptionContext';
import { ModalType } from '../../components/AppModal';
import { AppButton, ScalePressable, ThemedAppModal } from '../../components/common';
import { cardGradient, palette, radius, shadows, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Subscription'>;
type PlanType = 'YEARLY' | 'MONTHLY';

// Replace these URLs with your actual policy links
const PRIVACY_POLICY_URL = 'https://www.kegistech.com/habitly-privacy-policy.html';
const EULA_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

const SubscriptionScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { userData } = useSubscription();

  const [selectedPlan, setSelectedPlan] = useState<PlanType>('YEARLY');
  const [loading, setLoading] = useState<boolean>(true);
  const [processing, setProcessing] = useState<boolean>(false);
  const [packages, setPackages] = useState<{ yearly?: PurchasesPackage; monthly?: PurchasesPackage }>({});

  const features = t('subscription.features', { returnObjects: true }) as string[];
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

// Helper function to easily trigger the modal from anywhere in the component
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

  useEffect(() => {
    fetchOfferings();
  }, []);

  const fetchOfferings = async () => {
    try {
      const offerings = await Purchases.getOfferings();
      if (offerings.current) {
        setPackages({
          yearly: offerings.current.annual || undefined,
          monthly: offerings.current.monthly || undefined,
        });
      }
    } catch (error) {
      if (__DEV__) {
        console.error('Error fetching offerings:', error);
      }
      showAppModal(
  'error',
        t('subscription.alerts.storeErrorTitle'),
        t('subscription.alerts.storeErrorMessage')
);

    } finally {
      setLoading(false);
    }
  };

  const openWebLink = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        showAppModal(
  'error',
      t('subscription.alerts.errorTitle'),
          t('subscription.alerts.cannotOpenLink', { url })
);
      }
    } catch {
       showAppModal(
  'error',
         t('subscription.alerts.errorTitle'),
        t('subscription.alerts.failedOpenLink')
);
    }
  };

  const trackSubscriptionStatus = async (
    status: number,
    pkg: PurchasesPackage,
    customerInfo?: any,
    errorMessage?: string,
    forceEventType?: string
  ) => {
    const months = selectedPlan === 'YEARLY' ? 12 : 1;
    let eventType = forceEventType;

    if (!eventType) {
      if (status === 1) {
        eventType = userData?.isProUser ? 'RENEWAL' : 'INITIAL_PURCHASE';
      } else if (status === 2) {
        eventType = 'CANCELLATION';
      } else {
        eventType = 'EXPIRATION';
      }
    }

    const payload = {
      EventType: eventType,
      Status: status,
      ProductId: pkg.product.identifier,
      Amount: pkg.product.price,
      TransactionId: customerInfo?.nonSubscriptionTransactions[0]?.transactionIdentifier || 'N/A',
      ExpirationMonth: months,
      ErrorNote: errorMessage || '',
    };

    postApi(
      manageSubscriptionAPI,
      payload,
      () => {},
      (error: any) => {
        if (__DEV__) {
          console.error('Backend sync network error:', error);
        }
      }
    );
  };

  const handlePurchase = async () => {
    const packageToBuy = selectedPlan === 'YEARLY' ? packages.yearly : packages.monthly;

    if (!packageToBuy) {
      showAppModal(
  'warning',
       t('subscription.alerts.errorTitle'),
        t('subscription.alerts.planUnavailable')
);
      return;
    }

    setProcessing(true);
    try {
      const { customerInfo } = await Purchases.purchasePackage(packageToBuy);

      if (customerInfo.entitlements.active['Habitly Pro']?.isActive) {
        await trackSubscriptionStatus(1, packageToBuy, customerInfo);

        Alert.alert(
          t('subscription.alerts.successTitle'),
          t('subscription.alerts.upgradedMessage'),
          [
            {
              text: t('subscription.alerts.continueBtn'),
              onPress: () => navigation.replace('Profile'),
            },
          ]
        );
      }
    } catch (error: any) {
      if (error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
        await trackSubscriptionStatus(2, packageToBuy);
      } else {
        await trackSubscriptionStatus(3, packageToBuy, undefined, error.message);
        showAppModal(
  'error',
 t('subscription.alerts.paymentFailedTitle'),
          error.message || t('subscription.alerts.unexpectedError')
);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleRestore = async () => {
    setProcessing(true);
    try {
      const customerInfo = await Purchases.restorePurchases();
      if (customerInfo.entitlements.active['Habitly Pro']?.isActive) {
        showAppModal(
        'success',
        t('subscription.alerts.restoredTitle'),
          t('subscription.alerts.restoredMessage')
            );

        navigation.replace('Profile');
      } else {
         showAppModal(
        'warning',
      t('subscription.alerts.noSubscriptionTitle'),
          t('subscription.alerts.noSubscriptionMessage')
            );
      }
    } catch (e: any) {
       showAppModal(
        'error',
        t('subscription.alerts.errorTitle'),
        `${t('subscription.alerts.restoreFailedPrefix')}${e.message}`
            );

    } finally {
      setProcessing(false);
    }
  };

  const handleCancelSubscription = async () => {
    Alert.alert(
      t('subscription.alerts.manageTitle'),
      t('subscription.alerts.manageMessage'),
      [
        { text: t('subscription.alerts.cancelBtn'), style: 'cancel' },
        {
          text: t('subscription.alerts.openSettingsBtn'),
          onPress: async () => {
            try {
              if (Platform.OS === 'ios') {
                Linking.openURL('https://apps.apple.com/account/subscriptions');
              } else {
                Linking.openURL('https://play.google.com/store/account/subscriptions');
              }

              const activePkg = selectedPlan === 'YEARLY' ? packages.yearly : packages.monthly;
              if (activePkg) {
                await trackSubscriptionStatus(
                  2,
                  activePkg,
                  undefined,
                  'User initiated cancellation flow',
                  'CANCELLATION'
                );
              }
            } catch {
                 showAppModal(
        'error',
        t('subscription.alerts.errorTitle'),
                t('subscription.alerts.cannotOpenSettings')
            );

            }
          },
        },
      ]
    );
  };

  // Helper to format monthly equivalent for yearly price
  const getYearlyMonthlyEquivalent = (): string => {
    if (!packages.yearly) return '';
    const monthlyCost = packages.yearly.product.price / 12;
    const currencySymbol = packages.yearly.product.priceString.replace(/[\d.,\s]/g, '');
    return `${currencySymbol}${monthlyCost.toFixed(2)}/month`;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={palette.brandStart} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
      />
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />

      {/* Ambient gold glow behind the hero */}
      <View style={styles.ambientGlow} pointerEvents="none" />

      {/* Header with Close & Restore Buttons */}
      <View style={styles.header}>
        <ScalePressable
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
          disabled={processing}
          accessibilityLabel={t('common.goBack')}
          hitSlop={8}
        >
          <X size={moderateScale(20)} color={palette.textPrimary} />
        </ScalePressable>

        <ScalePressable
          style={styles.restoreButton}
          onPress={handleRestore}
          disabled={processing}
          accessibilityLabel={t('subscription.restore')}
        >
          <RotateCcw size={moderateScale(13)} color={palette.textSecondary} />
          <Text style={styles.restoreText}>{t('subscription.restore')}</Text>
        </ScalePressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* App Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoRing}>
            <Image
              source={require('../../../assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <View style={styles.crownBadge} importantForAccessibility="no-hide-descendants">
            <Crown size={moderateScale(14)} color={palette.gold} />
          </View>
        </View>

        {/* Hero Title */}
        <Text style={styles.heroTitle} accessibilityRole="header">
          {t('subscription.heroTitle')}
        </Text>

        {/* Mandatory Apple Requirement: Feature Breakdown */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.featuresCard}
        >
          {features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <View style={styles.featureIconCircle}>
                <Check size={moderateScale(14)} color={palette.success} strokeWidth={3} />
              </View>
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </LinearGradient>

        {/* Pricing Options */}
        <View style={styles.plansContainer} accessibilityRole="radiogroup">
          {/* YEARLY PLAN */}
          <ScalePressable
            onPress={() => setSelectedPlan('YEARLY')}
            disabled={processing}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedPlan === 'YEARLY', disabled: processing }}
          >
            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.planCard, selectedPlan === 'YEARLY' && styles.selectedPlanCard]}
            >
              <View style={styles.bestOfferRow}>
                <View style={styles.bestOfferBadge}>
                  <Sparkles size={moderateScale(11)} color={palette.gold} />
                  <Text style={styles.bestOfferText}>{t('subscription.yearly.bestOffer')}</Text>
                </View>
              </View>

              <View style={styles.planCardContent}>
                <View style={[styles.radio, selectedPlan === 'YEARLY' && styles.radioSelected]}>
                  {selectedPlan === 'YEARLY' && (
                    <Check size={moderateScale(12)} color={palette.bg} strokeWidth={3} />
                  )}
                </View>

                <View style={styles.planTextGroup}>
                  <View style={styles.planTitleGroup}>
                    <Text style={styles.planTitle}>{t('subscription.yearly.title')}</Text>
                    <Text style={styles.planPriceMain}>
                      {packages.yearly ? `${packages.yearly.product.priceString}` : t('subscription.loading')}
                    </Text>
                  </View>

                  <Text style={styles.planSubtitle}>
                    {t('subscription.yearly.subtitle', { price: getYearlyMonthlyEquivalent() })}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </ScalePressable>

          {/* MONTHLY PLAN */}
          <ScalePressable
            onPress={() => setSelectedPlan('MONTHLY')}
            disabled={processing}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedPlan === 'MONTHLY', disabled: processing }}
          >
            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.planCard, selectedPlan === 'MONTHLY' && styles.selectedPlanCard]}
            >
              <View style={styles.planCardContent}>
                <View style={[styles.radio, selectedPlan === 'MONTHLY' && styles.radioSelected]}>
                  {selectedPlan === 'MONTHLY' && (
                    <Check size={moderateScale(12)} color={palette.bg} strokeWidth={3} />
                  )}
                </View>

                <View style={styles.planTextGroup}>
                  <View style={styles.planTitleGroup}>
                    <Text style={styles.planTitle}>{t('subscription.monthly.title')}</Text>
                    <Text style={styles.planPriceMain}>
                      {packages.monthly
                        ? t('subscription.monthly.priceFormat', { price: packages.monthly.product.priceString })
                        : t('subscription.loading')}
                    </Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </ScalePressable>
        </View>

        {userData?.isProUser && (
          <ScalePressable
            style={styles.manageButton}
            onPress={handleCancelSubscription}
            disabled={processing}
          >
            <Settings2 size={moderateScale(14)} color={palette.textSecondary} />
            <Text style={styles.manageSubscriptionText}>{t('subscription.cancelOrManage')}</Text>
          </ScalePressable>
        )}
      </ScrollView>

      {/* Bottom Sticky Section with Auto-Renewal & Legal Info */}
      <View style={styles.bottomBar}>
        <View style={[styles.continueGlow, processing && styles.noGlow]}>
          <AppButton
            title={t('subscription.continue')}
            onPress={handlePurchase}
            loading={processing}
            disabled={processing}
            style={styles.continueButton}
          />
        </View>

        {/* Dynamic Billing Subtext */}
        <Text style={styles.priceSummaryText}>
          {selectedPlan === 'YEARLY'
            ? packages.yearly
              ? t('subscription.plans.yearlyPrice', { price: packages.yearly.product.priceString })
              : t('subscription.plans.yearlyPlan')
            : packages.monthly
            ? t('subscription.plans.monthlyPrice', { price: packages.monthly.product.priceString })
            : t('subscription.plans.monthlyPlan')}
        </Text>

        <View style={styles.secureRow}>
          <ShieldCheck size={moderateScale(12)} color={palette.textSecondary} />
          <Text style={styles.disclaimerText}>
            {Platform.OS === 'ios'
              ? t('subscription.securePayment.ios')
              : t('subscription.securePayment.android')}
          </Text>
        </View>

        {/* Mandatory Apple Disclosures & Links */}
        <Text style={styles.autoRenewText}>
          {t('subscription.autoRenewDisclaimer')}
        </Text>

        <View style={styles.legalLinksContainer}>
          <ScalePressable onPress={() => openWebLink(EULA_URL)} accessibilityRole="link" hitSlop={8}>
            <Text style={styles.legalLinkText}>{t('subscription.legal.termsOfUse')}</Text>
          </ScalePressable>
          <Text style={styles.legalDivider}>•</Text>
          <ScalePressable onPress={() => openWebLink(PRIVACY_POLICY_URL)} accessibilityRole="link" hitSlop={8}>
            <Text style={styles.legalLinkText}>{t('subscription.legal.privacyPolicy')}</Text>
          </ScalePressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientGlow: {
    position: 'absolute',
    top: -scaleWidth(120),
    alignSelf: 'center',
    width: scaleWidth(320),
    height: scaleWidth(320),
    borderRadius: scaleWidth(160),
    backgroundColor: withAlpha(palette.gold, 0.06),
  },

  /* Header Bar */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingVertical: scaleHeight(spacing.sm),
  },
  closeButton: {
    width: moderateScale(sizes.iconCircle),
    height: moderateScale(sizes.iconCircle),
    borderRadius: moderateScale(sizes.iconCircle / 2),
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.xs),
    minHeight: moderateScale(sizes.touch) - 8,
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.xs),
    borderRadius: radius.pill,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
  },
  restoreText: {
    ...text(typography.pill, palette.textSecondary),
    letterSpacing: 1,
  },

  /* Scroll Content */
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.xs),
    paddingBottom: scaleHeight(spacing.xl),
  },

  /* Logo Graphic */
  logoContainer: {
    alignSelf: 'center',
    marginBottom: scaleHeight(spacing.lg),
  },
  logoRing: {
    width: moderateScale(84),
    height: moderateScale(84),
    borderRadius: moderateScale(42),
    backgroundColor: palette.goldSoft,
    borderWidth: 1,
    borderColor: palette.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: moderateScale(56),
    height: moderateScale(56),
  },
  crownBadge: {
    position: 'absolute',
    right: -moderateScale(2),
    bottom: -moderateScale(2),
    width: moderateScale(28),
    height: moderateScale(28),
    borderRadius: moderateScale(14),
    backgroundColor: palette.bg,
    borderWidth: 1,
    borderColor: palette.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Hero Title */
  heroTitle: {
    fontSize: moderateScale(26),
    fontWeight: '900',
    letterSpacing: -0.4,
    color: palette.textPrimary,
    lineHeight: moderateScale(32),
    marginBottom: scaleHeight(spacing.xl),
    textAlign: 'center',
    paddingHorizontal: scaleWidth(spacing.sm),
  },

  /* Feature List Styling */
  featuresCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.card),
    gap: scaleHeight(spacing.md),
    marginBottom: scaleHeight(spacing.xl),
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIconCircle: {
    width: moderateScale(26),
    height: moderateScale(26),
    borderRadius: moderateScale(13),
    backgroundColor: palette.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  featureText: {
    ...text(typography.body),
    flex: 1,
  },

  /* Pricing Options Container */
  plansContainer: {
    gap: scaleHeight(spacing.md),
    marginBottom: scaleHeight(spacing.lg),
  },

  /* Base Plan Card Style */
  planCard: {
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  selectedPlanCard: {
    borderColor: palette.brandStart,
    backgroundColor: palette.brandSoft,
  },

  /* Yearly Card Specifics */
  bestOfferRow: {
    flexDirection: 'row',
    paddingHorizontal: scaleWidth(spacing.card),
    paddingTop: scaleHeight(spacing.md),
  },
  bestOfferBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.xxs),
    paddingHorizontal: scaleWidth(spacing.sm),
    paddingVertical: scaleHeight(3),
    borderRadius: radius.pill,
    backgroundColor: palette.goldSoft,
    borderWidth: 1,
    borderColor: palette.goldBorder,
  },
  bestOfferText: {
    ...text(typography.pill, palette.gold),
    letterSpacing: 0.8,
  },

  planCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.card),
  },
  radio: {
    width: moderateScale(22),
    height: moderateScale(22),
    borderRadius: moderateScale(11),
    borderWidth: 2,
    borderColor: palette.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  radioSelected: {
    backgroundColor: palette.brandStart,
    borderColor: palette.brandStart,
  },
  planTextGroup: {
    flex: 1,
  },
  planTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: scaleWidth(spacing.sm),
  },
  planTitle: {
    ...text(typography.cardTitle),
    flexShrink: 1,
  },
  planPriceMain: {
    ...text(typography.cardTitle),
    fontSize: moderateScale(16),
  },
  planSubtitle: {
    ...text(typography.secondary, palette.textSecondary),
    marginTop: scaleHeight(spacing.xxs),
  },

  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: scaleWidth(spacing.xs),
    minHeight: moderateScale(sizes.touch),
    paddingHorizontal: scaleWidth(spacing.lg),
    marginTop: scaleHeight(spacing.xs),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  manageSubscriptionText: {
    ...text(typography.secondary, palette.textSecondary),
    flexShrink: 1,
  },

  /* Sticky Bottom Section */
  bottomBar: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(spacing.md),
    backgroundColor: palette.bg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    alignItems: 'center',
  },
  continueGlow: {
    width: '100%',
    borderRadius: moderateScale(radius.lg),
    marginBottom: scaleHeight(spacing.sm),
    ...shadows.glow,
  },
  noGlow: {
    shadowOpacity: 0,
    elevation: 0,
  },
  continueButton: {
    height: moderateScale(52),
    borderRadius: moderateScale(radius.lg),
  },
  priceSummaryText: {
    ...text(typography.bodyStrong),
    textAlign: 'center',
    marginBottom: scaleHeight(spacing.xxs),
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(spacing.xxs),
    marginBottom: scaleHeight(spacing.xs),
  },
  disclaimerText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    color: palette.textSecondary,
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  autoRenewText: {
    fontSize: moderateScale(10),
    lineHeight: moderateScale(14),
    color: palette.textMuted,
    textAlign: 'center',
    marginBottom: scaleHeight(spacing.xs),
    paddingHorizontal: scaleWidth(spacing.sm),
  },
  legalLinksContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  legalLinkText: {
    fontSize: moderateScale(11),
    fontWeight: '600',
    color: palette.textSecondary,
    textDecorationLine: 'underline',
  },
  legalDivider: {
    fontSize: moderateScale(11),
    color: palette.textMuted,
    marginHorizontal: scaleWidth(spacing.sm),
  },
});

export default SubscriptionScreen;
