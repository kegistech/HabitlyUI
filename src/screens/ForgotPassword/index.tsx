// src/screens/ForgotPassword/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  StatusBar,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
} from 'react-native';
import { ArrowLeft, Lock, Mail } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { postApi } from '../../services/commonAPIs';
import {
  forgotPasswordAPI,
  verifyForgotPasswordOtpAPI,
  resetPasswordAPI,
} from '../../services/apiendpoints';
import { AppButton, ScalePressable } from '../../components/common';
import { AuthErrorBanner } from '../../components/auth';
import { authBaseStyles, authGradient } from '../../styles/authTheme';
import { palette, radius, spacing } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;
type Step = 'EMAIL' | 'OTP' | 'NEW_PASSWORD';

const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  // --- Flow State ---
  const [currentStep, setCurrentStep] = useState<Step>('EMAIL');
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');

  // Form Fields
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Field Errors
  const [emailError, setEmailError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  // Focus States
  const [emailFocused, setEmailFocused] = useState(false);
  const [otpFocused, setOtpFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  // Resend Timer State
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);

  // --- Animation Setup ---
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  const animateStepTransition = (nextStep: Step) => {
    setGeneralError('');

    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setCurrentStep(nextStep);
      slideAnim.setValue(15);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 350,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  // Handle Back Button
  const handleBackPress = () => {
    if (currentStep === 'OTP') {
      animateStepTransition('EMAIL');
    } else if (currentStep === 'NEW_PASSWORD') {
      animateStepTransition('OTP');
    } else {
      navigation.goBack();
    }
  };

  // OTP Countdown Timer
  useEffect(() => {
    let interval: any;
    if (currentStep === 'OTP' && timer > 0) {
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [currentStep, timer]);

  // --- Step Validations ---
  const validateEmailStep = (): boolean => {
    setEmailError('');
    setGeneralError('');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      setEmailError(t('forgotPassword.errors.emailRequired'));
      return false;
    }
    if (!emailRegex.test(email.trim())) {
      setEmailError(t('forgotPassword.errors.invalidEmail'));
      return false;
    }
    return true;
  };

  const validateOtpStep = (): boolean => {
    setOtpError('');
    setGeneralError('');
    if (!otp.trim()) {
      setOtpError(t('forgotPassword.errors.otpRequired'));
      return false;
    }
    if (otp.trim().length < 4) {
      setOtpError(t('forgotPassword.errors.invalidOtp'));
      return false;
    }
    return true;
  };

  const validatePasswordStep = (): boolean => {
    setPasswordError('');
    setConfirmPasswordError('');
    setGeneralError('');
    let isValid = true;

    if (!newPassword) {
      setPasswordError(t('forgotPassword.errors.passwordRequired'));
      isValid = false;
    } else if (newPassword.length < 8) {
      setPasswordError(t('forgotPassword.errors.passwordLength'));
      isValid = false;
    }

    if (!confirmPassword) {
      setConfirmPasswordError(t('forgotPassword.errors.confirmPasswordRequired'));
      isValid = false;
    } else if (newPassword !== confirmPassword) {
      setConfirmPasswordError(t('forgotPassword.errors.passwordsMismatch'));
      isValid = false;
    }

    return isValid;
  };

  // --- API Handlers ---

  // STEP 1: Request OTP
  const handleSendOtp = () => {
    if (!validateEmailStep()) return;

    Keyboard.dismiss();
    setIsLoading(true);

    const payload = { email: email.trim() };

    postApi(
      forgotPasswordAPI,
      payload,
      (response: any) => {
        setIsLoading(false);
        if (response && (response.succeeded || response.isSuccess || response.status === 200 || response.success)) {
          setTimer(30);
          setCanResend(false);
          animateStepTransition('OTP');
        } else {
          setGeneralError(response?.message || t('forgotPassword.errors.sendOtpFailed'));
        }
      },
      (error: any) => {
        setIsLoading(false);
        const serverMsg = error?.response?.data?.message || error?.message || t('forgotPassword.errors.networkError');
        setGeneralError(serverMsg);
      }
    );
  };

  // STEP 2: Verify OTP
  const handleVerifyOtp = () => {
    if (!validateOtpStep()) return;

    Keyboard.dismiss();
    setIsLoading(true);

    const payload = {
      email: email.trim(),
      otp: otp.trim(),
    };

    postApi(
      verifyForgotPasswordOtpAPI,
      payload,
      (response: any) => {
        setIsLoading(false);
        if (response && (response.succeeded || response.isSuccess || response.status === 200 || response.success)) {
          animateStepTransition('NEW_PASSWORD');
        } else {
          setGeneralError(response?.message || t('forgotPassword.errors.invalidOtp'));
        }
      },
      (error: any) => {
        setIsLoading(false);
        const serverMsg = error?.response?.data?.message || error?.message || t('forgotPassword.errors.invalidOtp');
        setGeneralError(serverMsg);
      }
    );
  };

  // STEP 3: Reset Password
  const handleUpdatePassword = () => {
    if (!validatePasswordStep()) return;

    Keyboard.dismiss();
    setIsLoading(true);

    const payload = {
      email: email.trim(),
      otp: otp.trim(),
      newPassword: newPassword,
    };

    postApi(
      resetPasswordAPI,
      payload,
      (response: any) => {
        setIsLoading(false);
        if (response && (response.succeeded || response.isSuccess || response.status === 200 || response.success)) {
          Alert.alert(
            t('forgotPassword.success'),
            t('forgotPassword.successMsg'),
            [{ text: t('forgotPassword.loginNow'), onPress: () => navigation.navigate('Login') }]
          );
        } else {
          setGeneralError(response?.message || t('forgotPassword.errors.updatePasswordFailed'));
        }
      },
      (error: any) => {
        setIsLoading(false);
        const serverMsg = error?.response?.data?.message || error?.message || t('forgotPassword.errors.updatePasswordFailed');
        setGeneralError(serverMsg);
      }
    );
  };

  // Resend OTP Helper
  const handleResendOtp = () => {
    if (!canResend || isLoading) return;

    setIsLoading(true);
    setGeneralError('');

    postApi(
      forgotPasswordAPI,
      { email: email.trim() },
      (response: any) => {
        setIsLoading(false);
        if (response && (response.succeeded || response.isSuccess || response.status === 200 || response.success)) {
          setTimer(30);
          setCanResend(false);
        } else {
          setGeneralError(response?.message || t('forgotPassword.errors.resendFailed'));
        }
      },
      (error: any) => {
        setIsLoading(false);
        setGeneralError(error?.response?.data?.message || error?.message || t('forgotPassword.errors.resendFailed'));
      }
    );
  };

  return (
    <LinearGradient
      colors={authGradient.colors}
      locations={authGradient.locations}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Ambient background glow */}
      <View style={styles.ambientGlow} pointerEvents="none" />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              bounces={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Back Action Header */}
              <ScalePressable
                onPress={handleBackPress}
                style={styles.backButton}
                hitSlop={6}
                accessibilityLabel={
                  currentStep === 'EMAIL' ? t('forgotPassword.backToLogin') : t('forgotPassword.back')
                }
              >
                <ArrowLeft size={moderateScale(18)} color={palette.textPrimary} />
                <Text style={styles.backButtonText} numberOfLines={1}>
                  {currentStep === 'EMAIL'
                    ? t('forgotPassword.backToLogin')
                    : t('forgotPassword.back')}
                </Text>
              </ScalePressable>

              {/* Header Info */}
              <Animated.View
                style={[
                  styles.headerContainer,
                  {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                  },
                ]}
              >
                <View style={styles.tagBadge}>
                  <Text style={styles.tagBadgeText}>{t('forgotPassword.tag')}</Text>
                </View>

                {/* Step progress (1 of 3, 2 of 3, 3 of 3) */}
                <View style={styles.stepRow} importantForAccessibility="no-hide-descendants">
                  {(['EMAIL', 'OTP', 'NEW_PASSWORD'] as Step[]).map((step, index) => {
                    const currentIndex = ['EMAIL', 'OTP', 'NEW_PASSWORD'].indexOf(currentStep);
                    return (
                      <View
                        key={step}
                        style={[styles.stepBar, index <= currentIndex && styles.stepBarActive]}
                      />
                    );
                  })}
                </View>

                <Text style={styles.welcomeText} accessibilityRole="header">
                  {currentStep === 'EMAIL' && t('forgotPassword.titleEmail')}
                  {currentStep === 'OTP' && t('forgotPassword.titleOtp')}
                  {currentStep === 'NEW_PASSWORD' && t('forgotPassword.titlePassword')}
                </Text>
                <Text style={styles.subText}>
                  {currentStep === 'EMAIL' && t('forgotPassword.subEmail')}
                  {currentStep === 'OTP' && `${t('forgotPassword.subOtp')} ${email}`}
                  {currentStep === 'NEW_PASSWORD' && t('forgotPassword.subPassword')}
                </Text>
              </Animated.View>

              {/* General Error Banner */}
              {generalError ? <AuthErrorBanner message={generalError} /> : null}

              {/* Form Section */}
              <Animated.View
                style={[
                  styles.formContainer,
                  {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                  },
                ]}
              >
                {/* STEP 1: EMAIL */}
                {currentStep === 'EMAIL' && (
                  <>
                    <View style={styles.inputWrapper}>
                      <Text style={styles.inputLabel}>{t('forgotPassword.labels.email')}</Text>
                      <View
                        style={[
                          styles.inputContainer,
                          emailFocused && styles.inputFocused,
                          !!emailError && styles.inputErrorBorder,
                        ]}
                      >
                        <Mail size={moderateScale(18)} color={emailFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                        <TextInput
                          style={styles.textInput}
                          placeholder={t('forgotPassword.placeholders.email')}
                          placeholderTextColor={palette.textMuted}
                          selectionColor={palette.brandStart}
                          accessibilityLabel={t('forgotPassword.labels.email')}
                          value={email}
                          onChangeText={(val) => {
                            setEmail(val);
                            if (emailError) setEmailError('');
                            if (generalError) setGeneralError('');
                          }}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          onFocus={() => setEmailFocused(true)}
                          onBlur={() => setEmailFocused(false)}
                          editable={!isLoading}
                        />
                      </View>
                      {emailError ? <Text style={styles.fieldErrorText}>{emailError}</Text> : null}
                    </View>

                    <View style={[styles.primaryGlow, styles.actionButton]}>
                      <AppButton
                        title={t('forgotPassword.buttons.generateOtp')}
                        onPress={handleSendOtp}
                        loading={isLoading}
                        disabled={isLoading}
                        style={styles.primaryButton}
                      />
                    </View>
                  </>
                )}

                {/* STEP 2: OTP */}
                {currentStep === 'OTP' && (
                  <>
                    <View style={styles.inputWrapper}>
                      <Text style={styles.inputLabel}>{t('forgotPassword.labels.otp')}</Text>
                      <View
                        style={[
                          styles.inputContainer,
                          otpFocused && styles.inputFocused,
                          !!otpError && styles.inputErrorBorder,
                        ]}
                      >
                        <TextInput
                          style={[styles.textInput, styles.otpInput]}
                          placeholder={t('forgotPassword.placeholders.otp')}
                          placeholderTextColor={palette.textMuted}
                          selectionColor={palette.brandStart}
                          accessibilityLabel={t('forgotPassword.labels.otp')}
                          value={otp}
                          onChangeText={(val) => {
                            setOtp(val);
                            if (otpError) setOtpError('');
                            if (generalError) setGeneralError('');
                          }}
                          keyboardType="number-pad"
                          maxLength={6}
                          onFocus={() => setOtpFocused(true)}
                          onBlur={() => setOtpFocused(false)}
                          editable={!isLoading}
                        />
                      </View>
                      {otpError ? <Text style={styles.fieldErrorText}>{otpError}</Text> : null}
                    </View>

                    {/* Resend Timer */}
                    <View style={styles.resendContainer}>
                      <Text style={styles.resendText}>
                        {t('forgotPassword.noOtp')}{' '}
                      </Text>
                      <ScalePressable
                        onPress={handleResendOtp}
                        disabled={!canResend || isLoading}
                        style={styles.linkHit}
                        hitSlop={6}
                      >
                        <Text style={[styles.resendLink, (!canResend || isLoading) && styles.disabledLink]}>
                          {canResend
                            ? t('forgotPassword.buttons.resend')
                            : `${t('forgotPassword.buttons.resendIn')} ${timer}s`}
                        </Text>
                      </ScalePressable>
                    </View>

                    <View style={[styles.primaryGlow, styles.actionButton]}>
                      <AppButton
                        title={t('forgotPassword.buttons.verifyOtp')}
                        onPress={handleVerifyOtp}
                        loading={isLoading}
                        disabled={isLoading}
                        style={styles.primaryButton}
                      />
                    </View>
                  </>
                )}

                {/* STEP 3: NEW PASSWORD */}
                {currentStep === 'NEW_PASSWORD' && (
                  <>
                    <View style={styles.inputWrapper}>
                      <Text style={styles.inputLabel}>
                        {t('forgotPassword.labels.newPassword')}
                      </Text>
                      <View
                        style={[
                          styles.inputContainer,
                          passFocused && styles.inputFocused,
                          !!passwordError && styles.inputErrorBorder,
                        ]}
                      >
                        <Lock size={moderateScale(18)} color={passFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                        <TextInput
                          style={styles.textInput}
                          placeholder={t('forgotPassword.placeholders.minPassword')}
                          placeholderTextColor={palette.textMuted}
                          selectionColor={palette.brandStart}
                          accessibilityLabel={t('forgotPassword.labels.newPassword')}
                          secureTextEntry={!isPasswordVisible}
                          value={newPassword}
                          onChangeText={(val) => {
                            setNewPassword(val);
                            if (passwordError) setPasswordError('');
                            if (generalError) setGeneralError('');
                          }}
                          onFocus={() => setPassFocused(true)}
                          onBlur={() => setPassFocused(false)}
                          editable={!isLoading}
                        />
                        <ScalePressable
                          onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                          style={styles.eyeButton}
                          hitSlop={8}
                        >
                          <Text style={styles.eyeButtonText}>
                            {isPasswordVisible
                              ? t('forgotPassword.hide')
                              : t('forgotPassword.show')}
                          </Text>
                        </ScalePressable>
                      </View>
                      {passwordError ? <Text style={styles.fieldErrorText}>{passwordError}</Text> : null}
                    </View>

                    <View style={styles.inputWrapper}>
                      <Text style={styles.inputLabel}>
                        {t('forgotPassword.labels.confirmPassword')}
                      </Text>
                      <View
                        style={[
                          styles.inputContainer,
                          confirmFocused && styles.inputFocused,
                          !!confirmPasswordError && styles.inputErrorBorder,
                        ]}
                      >
                        <Lock size={moderateScale(18)} color={confirmFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                        <TextInput
                          style={styles.textInput}
                          placeholder={t('forgotPassword.placeholders.reEnterPassword')}
                          placeholderTextColor={palette.textMuted}
                          selectionColor={palette.brandStart}
                          accessibilityLabel={t('forgotPassword.labels.confirmPassword')}
                          secureTextEntry={!isPasswordVisible}
                          value={confirmPassword}
                          onChangeText={(val) => {
                            setConfirmPassword(val);
                            if (confirmPasswordError) setConfirmPasswordError('');
                            if (generalError) setGeneralError('');
                          }}
                          onFocus={() => setConfirmFocused(true)}
                          onBlur={() => setConfirmFocused(false)}
                          editable={!isLoading}
                        />
                      </View>
                      {confirmPasswordError ? (
                        <Text style={styles.fieldErrorText}>{confirmPasswordError}</Text>
                      ) : null}
                    </View>

                    <View style={[styles.primaryGlow, styles.actionButton]}>
                      <AppButton
                        title={t('forgotPassword.buttons.updatePassword')}
                        onPress={handleUpdatePassword}
                        loading={isLoading}
                        disabled={isLoading}
                        style={styles.primaryButton}
                      />
                    </View>
                  </>
                )}
              </Animated.View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  ...authBaseStyles,
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: scaleWidth(spacing.xxl),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(spacing.xl),
  },

  // Back button (pill)
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: scaleWidth(spacing.xs),
    minHeight: moderateScale(40),
    paddingHorizontal: scaleWidth(spacing.md),
    borderRadius: radius.pill,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: scaleHeight(spacing.xxl + 4),
    maxWidth: '100%',
  },
  backButtonText: {
    color: palette.textPrimary,
    fontSize: moderateScale(14),
    fontWeight: '700',
    flexShrink: 1,
  },

  // Header
  headerContainer: {
    marginBottom: scaleHeight(28),
  },
  stepRow: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.xs),
    marginBottom: scaleHeight(spacing.lg),
  },
  stepBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.elevated,
  },
  stepBarActive: {
    backgroundColor: palette.brandStart,
  },

  // Form
  formContainer: {
    width: '100%',
  },
  inputIcon: {
    marginRight: scaleWidth(spacing.sm + 2),
  },
  otpInput: {
    fontSize: moderateScale(22),
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
  },

  // Resend
  resendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scaleHeight(spacing.lg),
  },
  resendText: {
    color: palette.textSecondary,
    fontSize: moderateScale(14),
    fontWeight: '500',
  },
  resendLink: {
    color: palette.brandStart,
    fontSize: moderateScale(14),
    fontWeight: '800',
  },
  disabledLink: {
    color: palette.textMuted,
  },

  // Action
  actionButton: {
    marginTop: scaleHeight(spacing.sm),
  },
});

export default ForgotPasswordScreen;
