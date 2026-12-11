// src/screens/Login/index.tsx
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
} from 'react-native';
import { Lock, Mail } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { postApi, setAuthToken } from '../../services/commonAPIs';
import { loginAPI } from '../../services/apiendpoints';
import { setAppLanguage } from '../../localization/languageService';
import { trackUserActivity } from '../../services/trackingService';
import { AppButton, ScalePressable } from '../../components/common';
import { AuthErrorBanner } from '../../components/auth';
import { authBaseStyles, authGradient } from '../../styles/authTheme';
import { palette, spacing } from '../../styles/designTokens';


type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  // --- Form State ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // --- API & Validation States ---
  const [isLoading, setIsLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');

  // --- Entrance Animations ---
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(25)).current;
 useEffect(() => {
    trackUserActivity("Login");
  }, []);
  
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // --- Input Validations ---
  const validateForm = (): boolean => {
    let isValid = true;
    setEmailError('');
    setPasswordError('');
    setGeneralError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      setEmailError(t('login.errors.emailRequired', 'Email address is required.'));
      isValid = false;
    } else if (!emailRegex.test(email.trim())) {
      setEmailError(t('login.errors.emailInvalid', 'Please enter a valid email address.'));
      isValid = false;
    }

    if (!password) {
      setPasswordError(t('login.errors.passwordRequired', 'Password is required.'));
      isValid = false;
    }

    return isValid;
  };

  // --- API Call Handler ---
  const handleLogin = () => {
    if (!validateForm()) return;

    Keyboard.dismiss();
    setIsLoading(true);

    const payload = {
      email: email.trim(),
      password: password,
    };

    postApi(
      loginAPI,
      payload,
      async (response: any) => {
        setIsLoading(false);
        if (
          response &&
          (response.succeeded || response.isSuccess || response.status === 200 || response.token)
        ) {
          const token = response.token || response.data?.token;
          if (token) {
            await setAuthToken(token);
            await AsyncStorage.setItem('userToken', token);
          }
          if (response.data?.userDetail) {
            await AsyncStorage.setItem('userData', JSON.stringify(response.data.userDetail));
          }
          if (response.data?.userDetail?.id) {
            await AsyncStorage.setItem('id', String(response.data.userDetail?.id));
          }
         if (response.data?.userDetail?.languageCode) {
          setAppLanguage(response.data?.userDetail?.languageCode)   
          }
          navigation.replace('Dashboard');
        } else {
          setGeneralError(
            response?.message ||
              t('login.errors.loginFailed', 'Login failed. Please verify your credentials.')
          );
        }
      },
      (error: any) => {
        setIsLoading(false);
        const serverMsg =
          error?.response?.data?.message ||
          error?.message ||
          t('login.errors.loginError', 'Invalid email or password. Please try again.');
        setGeneralError(serverMsg);
      }
    );
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  const handleSignUpRedirect = () => {
    navigation.replace('SignUp');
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
                  <Text style={styles.tagBadgeText}>
                    {t('login.tagBadge', 'WELCOME BACK')}
                  </Text>
                </View>

                <Text style={styles.welcomeText} accessibilityRole="header">
                  {t('login.welcomeText', 'Sign In 👋')}
                </Text>
                <Text style={styles.subText}>
                  {t('login.subText', "Continue your streak and track today's progress.")}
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
                {/* Email Input */}
                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>
                    {t('login.emailLabel', 'EMAIL ADDRESS')}
                  </Text>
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
                      placeholder={t('login.emailPlaceholder', 'name@example.com')}
                      placeholderTextColor={palette.textMuted}
                      selectionColor={palette.brandStart}
                      accessibilityLabel={t('login.emailLabel', 'EMAIL ADDRESS')}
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
                    />
                  </View>
                  {emailError ? <Text style={styles.fieldErrorText}>{emailError}</Text> : null}
                </View>

                {/* Password Input */}
                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>
                    {t('login.passwordLabel', 'PASSWORD')}
                  </Text>
                  <View
                    style={[
                      styles.inputContainer,
                      passwordFocused && styles.inputFocused,
                      !!passwordError && styles.inputErrorBorder,
                    ]}
                  >
                    <Lock size={moderateScale(18)} color={passwordFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      placeholder={t('login.passwordPlaceholder', 'Enter your password')}
                      placeholderTextColor={palette.textMuted}
                      selectionColor={palette.brandStart}
                      accessibilityLabel={t('login.passwordLabel', 'PASSWORD')}
                      secureTextEntry={!isPasswordVisible}
                      value={password}
                      onChangeText={(val) => {
                        setPassword(val);
                        if (passwordError) setPasswordError('');
                        if (generalError) setGeneralError('');
                      }}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                    />
                    <ScalePressable
                      onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                      style={styles.eyeButton}
                      hitSlop={8}
                    >
                      <Text style={styles.eyeButtonText}>
                        {isPasswordVisible
                          ? t('login.hide', 'HIDE')
                          : t('login.show', 'SHOW')}
                      </Text>
                    </ScalePressable>
                  </View>
                  {passwordError ? (
                    <Text style={styles.fieldErrorText}>{passwordError}</Text>
                  ) : null}
                </View>

                {/* Forgot Password Link */}
                <ScalePressable
                  onPress={handleForgotPassword}
                  style={[styles.forgotPasswordContainer, styles.linkHit]}
                  hitSlop={6}
                >
                  <Text style={styles.forgotPasswordText}>
                    {t('login.forgotPassword', 'Forgot Password?')}
                  </Text>
                </ScalePressable>

                {/* Submit Button */}
                <View style={[styles.primaryGlow, styles.loginButton]}>
                  <AppButton
                    title={t('login.signInButton', 'SIGN IN')}
                    onPress={handleLogin}
                    loading={isLoading}
                    disabled={isLoading}
                    style={styles.primaryButton}
                  />
                </View>

                {/* Footer Switcher */}
                <View style={styles.footerContainer}>
                  <Text style={styles.footerText}>
                    {t('login.dontHaveAccount', "Don't have an account?")}{' '}
                  </Text>
                  <ScalePressable onPress={handleSignUpRedirect} style={styles.linkHit} hitSlop={6}>
                    <Text style={styles.footerLink}>
                      {t('login.signUp', 'Sign Up')}
                    </Text>
                  </ScalePressable>
                </View>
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
    justifyContent: 'center',
    paddingVertical: scaleHeight(spacing.xl),
  },

  // Header
  headerContainer: {
    marginBottom: scaleHeight(28),
  },

  // Form
  formContainer: {
    width: '100%',
  },
  inputIcon: {
    marginRight: scaleWidth(spacing.sm + 2),
  },

  // Actions
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: -scaleHeight(spacing.xs),
    marginBottom: scaleHeight(spacing.lg),
  },
  forgotPasswordText: {
    color: palette.brandStart,
    fontSize: moderateScale(13),
    fontWeight: '700',
  },
  loginButton: {
    marginBottom: scaleHeight(spacing.xl),
  },
});

export default LoginScreen;
