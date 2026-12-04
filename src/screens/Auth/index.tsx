// src/screens/Auth/index.tsx
import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  StatusBar,
  Animated,
  Easing,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale, isTablet } from '../../styles/responsive';
import { trackUserActivity } from '../../services/trackingService';
import { AppButton } from '../../components/common';
import { authBaseStyles, authGradient } from '../../styles/authTheme';
import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

const AuthScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  // --- Multi-Layer Animation References ---
  const pulseAnim = useRef(new Animated.Value(0)).current; // For ambient glowing orbs
  const ringScale = useRef(new Animated.Value(0.8)).current; // For concentric habit rings
  const ringOpacity = useRef(new Animated.Value(0.3)).current;
  const contentFade = useRef(new Animated.Value(0)).current; // UI entrance fade
  const contentSlide = useRef(new Animated.Value(30)).current; // UI entrance slide
   useEffect(() => {
    trackUserActivity("Auth");
  }, []);
  
  useEffect(() => {
    // 1. Endless Breathing Animation Loop (Layered Graphic)
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 3500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 3500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(ringScale, {
            toValue: 1.15,
            duration: 4000,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ringScale, {
            toValue: 0.85,
            duration: 4000,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(ringOpacity, {
            toValue: 0.7,
            duration: 3000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(ringOpacity, {
            toValue: 0.2,
            duration: 3000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();

    // 2. Content Staggered Entrance Animation
    Animated.parallel([
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(contentSlide, {
        toValue: 0,
        duration: 800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // --- Dynamic Interpolations ---
  const glowScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1.25],
  });

  const glowOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.65],
  });

  // --- Handlers ---
  const handleSignUp = () => {
    navigation.replace('SignUp');
  };

  const handleSignIn = () => {
    navigation.replace('Login');
  };

  return (
    <LinearGradient
      colors={authGradient.colors}
      locations={authGradient.locations}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ================= LAYER 1 & 2: MULTI-LAYER ANIMATED BACKGROUND ================= */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Animated Glow Orb 1 (Brand Teal Glow) */}
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbPrimary,
            {
              transform: [{ scale: glowScale }],
              opacity: glowOpacity,
            },
          ]}
        />

        {/* Animated Glow Orb 2 (Sky Accent Glow) */}
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbSecondary,
            {
              transform: [{ scale: glowScale }],
              opacity: glowOpacity,
            },
          ]}
        />

        {/* Concentric Habit Tracker Momentum Rings */}
        <View style={styles.ringsContainer}>
          <Animated.View
            style={[
              styles.habitRing,
              styles.ringOuter,
              {
                transform: [{ scale: ringScale }],
                opacity: ringOpacity,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.habitRing,
              styles.ringMiddle,
              {
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          <View style={styles.ringCenterBadge}>
            <View style={styles.centerDot} />
          </View>
        </View>
      </View>

      {/* ================= LAYER 3: FOREGROUND CONTENT ================= */}
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          {/* Header Section */}
          <Animated.View
            style={[
              styles.headerContainer,
              {
                opacity: contentFade,
                transform: [{ translateY: contentSlide }],
              },
            ]}
          >
            <View style={styles.tagBadge}>
              <Text style={styles.tagBadgeText}>
                {t('auth.tagBadge', 'HABIT BUILDER')}
              </Text>
            </View>

            <Text style={styles.title} accessibilityRole="header">
              {t('auth.title', 'Small habits.\nRemarkable wins.')}
            </Text>
            <Text style={styles.subtitle}>
              {t(
                'auth.subtitle',
                'Transform your daily routines into lifelong streaks. Take control of your day now.'
              )}
            </Text>
          </Animated.View>

          {/* Spacer to keep layout balanced */}
          <View style={styles.flexibleSpacer} />

          {/* Action Buttons Section */}
          <Animated.View
            style={[
              styles.bottomContainer,
              {
                opacity: contentFade,
                transform: [{ translateY: contentSlide }],
              },
            ]}
          >
            {/* Primary Action Button (Sign Up) */}
            <View style={styles.primaryGlow}>
              <AppButton
                title={t('auth.getStartedFree', 'GET STARTED FREE')}
                onPress={handleSignUp}
                style={styles.heroButton}
              />
            </View>

            {/* Secondary Action Button (Sign In) */}
            <AppButton
              title={t('auth.signIn', 'Sign In')}
              onPress={handleSignIn}
              variant="outline"
              style={[styles.heroButton, styles.secondaryButton]}
            />
          </Animated.View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: scaleWidth(spacing.xxl),
    justifyContent: 'space-between',
  },

  // --- Background Multi-Layer Graphics Styles ---
  glowOrb: {
    position: 'absolute',
    borderRadius: 1000,
  },
  glowOrbPrimary: {
    width: scaleWidth(260),
    height: scaleWidth(260),
    backgroundColor: withAlpha(palette.brandStart, 0.16),
    top: '22%',
    alignSelf: 'center',
    shadowColor: palette.brandStart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 50,
    elevation: 20,
  },
  glowOrbSecondary: {
    width: scaleWidth(180),
    height: scaleWidth(180),
    backgroundColor: withAlpha(palette.defaultAccent, 0.14),
    top: '30%',
    left: '10%',
  },
  ringsContainer: {
    position: 'absolute',
    top: '22%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitRing: {
    position: 'absolute',
    borderRadius: 1000,
    borderWidth: 1,
  },
  ringOuter: {
    width: scaleWidth(220),
    height: scaleWidth(220),
    borderColor: withAlpha(palette.brandStart, 0.35),
    borderStyle: 'dashed',
  },
  ringMiddle: {
    width: scaleWidth(150),
    height: scaleWidth(150),
    borderColor: withAlpha(palette.defaultAccent, 0.35),
  },
  ringCenterBadge: {
    width: scaleWidth(60),
    height: scaleWidth(60),
    borderRadius: scaleWidth(30),
    backgroundColor: withAlpha(palette.brandStart, 0.18),
    borderWidth: 1.5,
    borderColor: palette.brandStart,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerDot: {
    width: scaleWidth(14),
    height: scaleWidth(14),
    borderRadius: scaleWidth(7),
    backgroundColor: palette.brandEnd,
  },

  // --- Foreground Content Styles ---
  headerContainer: {
    marginTop: scaleHeight(28),
    alignItems: 'center',
  },
  tagBadge: {
    backgroundColor: palette.brandSoft,
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.xs),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    marginBottom: scaleHeight(spacing.lg),
  },
  tagBadgeText: {
    ...text(typography.label, palette.brandStart),
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  title: {
    fontSize: moderateScale(isTablet ? 42 : 32),
    fontWeight: '900',
    letterSpacing: -0.5,
    color: palette.textPrimary,
    textAlign: 'center',
    lineHeight: moderateScale(isTablet ? 50 : 38),
    marginBottom: scaleHeight(spacing.md),
  },
  subtitle: {
    fontSize: moderateScale(isTablet ? 19 : 15),
    fontWeight: '500',
    color: palette.textSecondary,
    textAlign: 'center',
    lineHeight: moderateScale(isTablet ? 26 : 22),
    paddingHorizontal: scaleWidth(10),
  },
  flexibleSpacer: {
    flex: 1,
  },
  bottomContainer: {
    marginBottom: scaleHeight(spacing.xxl),
    alignItems: 'stretch',
    gap: scaleHeight(spacing.md),
  },
  primaryGlow: authBaseStyles.primaryGlow,
  heroButton: {
    height: moderateScale(52),
    borderRadius: moderateScale(radius.lg),
  },
  secondaryButton: {
    backgroundColor: withAlpha(palette.brandStart, 0.08),
  },
});

export default AuthScreen;
