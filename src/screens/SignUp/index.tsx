// src/screens/SignUp/index.tsx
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
  Linking,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Check, ChevronDown, Globe, Lock, Mail, User } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi, postApi } from '../../services/commonAPIs';
import { accessAPI, countriesAPI } from '../../services/apiendpoints';
import { trackUserActivity } from '../../services/trackingService';
import { AppButton, ScalePressable } from '../../components/common';
import { AuthErrorBanner } from '../../components/auth';
import { authBaseStyles, authGradient } from '../../styles/authTheme';
import { cardGradient, palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'SignUp'>;

interface CountryItem {
  id: number;
  name: string;
  codeOrSubTitle: string;
  extraData: {
    phoneCode: string;
    currency: string;
    latitude: number;
    longitude: number;
  };
}

const SignUpScreen: React.FC<Props> = ({ navigation }) => {
const { t } = useTranslation();

  // --- Form State ---
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryItem | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Focus states for input highlight
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Dropdown / Countries State
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [isCountryModalVisible, setIsCountryModalVisible] = useState(false);
  const [loadingCountries, setLoadingCountries] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // --- Entrance Animations ---
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(25)).current;
  useEffect(() => {
    trackUserActivity("SignUp");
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

    fetchCountries();
  }, []);

  const fetchCountries = () => {
    setLoadingCountries(true);
    getApi(
      countriesAPI,
      (response: any) => {
        setLoadingCountries(false);
        if (response && response.succeeded && response.data) {
          const loadedCountries: CountryItem[] = response.data;
          setCountries(loadedCountries);

          // Default select USA (id: 233)
          const defaultUSA = loadedCountries.find((item) => item.id === 233);
          if (defaultUSA) {
            setSelectedCountry(defaultUSA);
          } else if (loadedCountries.length > 0) {
            setSelectedCountry(loadedCountries[0]);
          }
        }
      },
      (error: any) => {
        setLoadingCountries(false);
        if (__DEV__) {
          console.warn('Failed to fetch countries', error);
        }
      }
    );
  };

  // --- Handlers ---
  const handleSignUp = async () => {
    setErrorMessage('');
    if (!fullName.trim() || !email.trim() || !password || !selectedCountry) {
      setErrorMessage(t('signUp.errors.requiredFields'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage(t('signUp.errors.invalidEmail'));
      return;
    }

    if (password.length < 8) {
      setErrorMessage(t('signUp.errors.passwordLength'));
      return;
    }

    let timeZoneId = 'UTC';
    try {
      timeZoneId = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch (e) {
      if (__DEV__) {
        console.warn('Could not resolve timezone', e);
      }
    }

    const payload = {
      name: fullName.trim(),
      email: email.trim().toLowerCase(),
      password: password,
      countryId: selectedCountry.id,
      timeZoneId: timeZoneId,
      platform: Platform.OS,
    };

    setIsLoading(true);
    postApi(
      accessAPI,
      payload,
      async (response: any) => {
        setIsLoading(false);
        if (response && response.succeeded) {
          try {
            if (response.data) {
              await AsyncStorage.setItem('userDetail', JSON.stringify(response.data.userDetail));
              if (response.data.token) {
                await AsyncStorage.setItem('Token', response.data.token);
              }
              if (response.data?.userDetail?.id) {
                await AsyncStorage.setItem('id', String(response.data.userDetail?.id));
              }
            }
          } catch (storageErr) {
            if (__DEV__) {
              console.warn('Error storing signup info', storageErr);
            }
          }
          navigation.replace('SelectLanguage');
        } else {
          setErrorMessage(response?.message || t('signUp.errors.registrationFailed'));
        }
      },
      (error: any) => {
        setIsLoading(false);
        const serverMsg = error?.response?.data?.message || error?.message || t('signUp.errors.networkError');
        setErrorMessage(serverMsg);
      }
    );
  };

  const handleSignInRedirect = () => {
    navigation.navigate('Login');
  };

  const openPrivacy = () => {
    Linking.openURL('https://www.kegistech.com/habitly-privacy-policy.html').catch((err) => {
      if (__DEV__) {
        console.warn('Could not open URL', err);
      }
    });
  };

  return (
    <LinearGradient
      colors={authGradient.colors}
      locations={authGradient.locations}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Decorative Ambient Radial Lighting */}
      <View style={styles.ambientLightTop} pointerEvents="none" />
      <View style={styles.ambientLightBottom} pointerEvents="none" />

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
              {/* Header Title */}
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
                  <Text style={styles.tagBadgeText}>{t('signUp.badge')}</Text>
                </View>
                <Text style={styles.welcomeText} accessibilityRole="header">{t('signUp.title')}</Text>
                <Text style={styles.subText}>{t('signUp.subtitle')}</Text>
              </Animated.View>

              {/* Error Banner */}
              {errorMessage ? <AuthErrorBanner message={errorMessage} /> : null}

              {/* Form Input Card */}
              <Animated.View
                style={[
                  styles.formCardWrap,
                  {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                  },
                ]}
              >
                <LinearGradient
                  colors={cardGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.formCard}
                >
                  {/* Full Name Input */}
                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>{t('signUp.labels.fullName')}</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        nameFocused && styles.inputFocused,
                      ]}
                    >
                      <User size={moderateScale(18)} color={nameFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                      <TextInput
                        style={styles.textInput}
                        placeholder={t('signUp.placeholders.fullName')}
                        placeholderTextColor={palette.textMuted}
                        selectionColor={palette.brandStart}
                        accessibilityLabel={t('signUp.labels.fullName')}
                        value={fullName}
                        onChangeText={setFullName}
                        autoCapitalize="words"
                        onFocus={() => setNameFocused(true)}
                        onBlur={() => setNameFocused(false)}
                      />
                    </View>
                  </View>

                  {/* Email Address Input */}
                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>{t('signUp.labels.email')}</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        emailFocused && styles.inputFocused,
                      ]}
                    >
                      <Mail size={moderateScale(18)} color={emailFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                      <TextInput
                        style={styles.textInput}
                        placeholder={t('signUp.placeholders.email')}
                        placeholderTextColor={palette.textMuted}
                        selectionColor={palette.brandStart}
                        accessibilityLabel={t('signUp.labels.email')}
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        onFocus={() => setEmailFocused(true)}
                        onBlur={() => setEmailFocused(false)}
                      />
                    </View>
                  </View>

                  {/* Password Input */}
                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>{t('signUp.labels.password')}</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        passwordFocused && styles.inputFocused,
                      ]}
                    >
                      <Lock size={moderateScale(18)} color={passwordFocused ? palette.brandStart : palette.textSecondary} style={styles.inputIcon} />
                      <TextInput
                        style={styles.textInput}
                        placeholder={t('signUp.placeholders.password')}
                        placeholderTextColor={palette.textMuted}
                        selectionColor={palette.brandStart}
                        accessibilityLabel={t('signUp.labels.password')}
                        secureTextEntry={!isPasswordVisible}
                        value={password}
                        onChangeText={setPassword}
                        onFocus={() => setPasswordFocused(true)}
                        onBlur={() => setPasswordFocused(false)}
                      />
                      <ScalePressable
                        onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                        style={styles.eyeButton}
                        hitSlop={8}
                      >
                        <Text style={styles.eyeButtonText}>
                          {isPasswordVisible ? t('signUp.hide') : t('signUp.show')}
                        </Text>
                      </ScalePressable>
                    </View>
                  </View>

                  {/* Country Dropdown Input */}
                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>{t('signUp.labels.country')}</Text>
                    <ScalePressable
                      pressedScale={0.98}
                      style={styles.inputContainer}
                      onPress={() => setIsCountryModalVisible(true)}
                      accessibilityLabel={`${t('signUp.labels.country')}, ${selectedCountry ? selectedCountry.name : t('signUp.placeholders.selectCountry')}`}
                    >
                      <Globe size={moderateScale(18)} color={palette.textSecondary} style={styles.inputIcon} />
                      <Text
                        style={[
                          styles.textInput,
                          styles.countryValue,
                          !selectedCountry && styles.countryPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {selectedCountry ? selectedCountry.name : t('signUp.placeholders.selectCountry')}
                      </Text>
                      <ChevronDown size={moderateScale(18)} color={palette.textSecondary} />
                    </ScalePressable>
                  </View>

                  {/* Create Account Action Button */}
                  <View style={[styles.primaryGlow, styles.signUpButton]}>
                    <AppButton
                      title={isLoading ? t('signUp.buttons.creatingAccount') : t('signUp.buttons.createAccount')}
                      onPress={handleSignUp}
                      disabled={isLoading}
                      style={styles.primaryButton}
                    />
                  </View>

                  {/* Legal Footer */}
                  <View style={styles.legalFooter}>
                    <Text style={styles.termsText}>
                      {t('signUp.legal.prefix')}
                      <Text style={styles.linkText} onPress={openPrivacy} accessibilityRole="link">
                        {t('signUp.legal.termsAndPrivacy')}
                      </Text>
                    </Text>
                  </View>

                  {/* Switch to Login Redirect */}
                  <View style={[styles.footerContainer, styles.footerDivider]}>
                    <Text style={styles.footerText}>{t('signUp.footer.alreadyHaveAccount')}</Text>
                    <ScalePressable onPress={handleSignInRedirect} style={styles.linkHit} hitSlop={6}>
                      <Text style={styles.footerLink}>{t('signUp.footer.signIn')}</Text>
                    </ScalePressable>
                  </View>
                </LinearGradient>
              </Animated.View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Country Selection Modal */}
      <Modal
        visible={isCountryModalVisible}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        onRequestClose={() => setIsCountryModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsCountryModalVisible(false)} accessible={false}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()} accessible={false}>
              <View style={styles.modalContent}>
                <View style={styles.modalPullHandle} />

                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle} accessibilityRole="header">{t('signUp.modal.title')}</Text>
                  <ScalePressable
                    onPress={() => setIsCountryModalVisible(false)}
                    style={styles.modalDoneButton}
                    hitSlop={6}
                  >
                    <Text style={styles.modalCloseText}>{t('signUp.modal.done')}</Text>
                  </ScalePressable>
                </View>

                {loadingCountries ? (
                  <View style={styles.modalLoadingContainer}>
                    <ActivityIndicator size="small" color={palette.brandStart} />
                    <Text style={styles.modalLoadingText}>
                      {t('signUp.loadingCountries')}
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={countries}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={({ item }) => {
                      const isSelected = selectedCountry?.id === item.id;
                      return (
                        <ScalePressable
                          style={[
                            styles.countryRow,
                            isSelected && styles.selectedCountryRow,
                          ]}
                          pressedScale={0.98}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: isSelected }}
                          accessibilityLabel={item.name}
                          onPress={() => {
                            setSelectedCountry(item);
                            setIsCountryModalVisible(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.countryRowText,
                              isSelected && styles.selectedCountryRowText,
                            ]}
                            numberOfLines={2}
                          >
                            {item.name}
                          </Text>
                          {item.codeOrSubTitle ? (
                            <Text style={styles.countrySubText}>{item.codeOrSubTitle}</Text>
                          ) : null}
                          {isSelected ? (
                            <Check size={moderateScale(18)} color={palette.success} style={styles.countryCheck} />
                          ) : null}
                        </ScalePressable>
                      );
                    }}
                    contentContainerStyle={styles.countryListContent}
                    showsVerticalScrollIndicator={false}
                  />
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  ...authBaseStyles,
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: scaleWidth(spacing.xl),
    justifyContent: 'center',
    paddingVertical: scaleHeight(spacing.xxl),
  },
  ambientLightTop: {
    position: 'absolute',
    top: -scaleWidth(60),
    right: -scaleWidth(40),
    width: scaleWidth(280),
    height: scaleWidth(280),
    borderRadius: 1000,
    backgroundColor: withAlpha(palette.defaultAccent, 0.12),
  },
  ambientLightBottom: {
    position: 'absolute',
    bottom: -scaleWidth(80),
    left: -scaleWidth(40),
    width: scaleWidth(280),
    height: scaleWidth(280),
    borderRadius: 1000,
    backgroundColor: withAlpha(palette.brandStart, 0.12),
  },

  // Header
  headerContainer: {
    marginBottom: scaleHeight(22),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },

  // Form Container Card
  formCardWrap: {
    width: '100%',
  },
  formCard: {
    borderRadius: radius.xxl,
    padding: scaleWidth(spacing.xl),
    borderWidth: 1,
    borderColor: palette.border,
  },
  inputContainer: {
    ...authBaseStyles.inputContainer,
    backgroundColor: withAlpha(palette.bg, 0.7),
  },
  inputIcon: {
    marginRight: scaleWidth(spacing.sm + 2),
  },
  countryValue: {
    textAlignVertical: 'center',
  },
  countryPlaceholder: {
    color: palette.textMuted,
  },

  // Action Button
  signUpButton: {
    marginTop: scaleHeight(spacing.sm),
    marginBottom: scaleHeight(spacing.lg),
  },

  // Footer & Legal
  legalFooter: {
    marginBottom: scaleHeight(spacing.md),
  },
  termsText: {
    color: palette.textMuted,
    fontSize: moderateScale(12),
    textAlign: 'center',
    lineHeight: moderateScale(17),
  },
  linkText: {
    color: palette.brandStart,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  footerDivider: {
    paddingTop: scaleHeight(spacing.sm),
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },

  // Modal Styles (bottom sheet)
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: palette.scrim,
  },
  modalContent: {
    backgroundColor: palette.card,
    borderTopLeftRadius: radius.xxl + 4,
    borderTopRightRadius: radius.xxl + 4,
    height: '65%',
    paddingHorizontal: scaleWidth(spacing.xl),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: Platform.OS === 'ios' ? scaleHeight(30) : scaleHeight(spacing.lg),
    borderTopWidth: 1,
    borderTopColor: palette.modalBorder,
  },
  modalPullHandle: {
    width: scaleWidth(40),
    height: 4,
    backgroundColor: palette.elevated,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: scaleHeight(spacing.md),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(spacing.sm),
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  modalTitle: {
    ...text(typography.modalTitle),
    flex: 1,
    marginRight: scaleWidth(spacing.md),
  },
  modalDoneButton: {
    minHeight: moderateScale(36),
    paddingHorizontal: scaleWidth(spacing.card),
    borderRadius: radius.pill,
    backgroundColor: palette.brandSoft,
    justifyContent: 'center',
  },
  modalCloseText: {
    color: palette.brandStart,
    fontSize: moderateScale(14),
    fontWeight: '800',
  },
  modalLoadingContainer: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
    gap: scaleHeight(spacing.sm),
  },
  modalLoadingText: {
    ...text(typography.body, palette.textSecondary),
  },
  countryListContent: {
    paddingBottom: scaleHeight(spacing.xxl),
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: moderateScale(48),
    paddingVertical: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.md),
    borderRadius: radius.sm,
    marginBottom: scaleHeight(2),
  },
  selectedCountryRow: {
    backgroundColor: palette.successSoft,
  },
  countryRowText: {
    flex: 1,
    color: palette.textPrimary,
    fontSize: moderateScale(15),
    fontWeight: '600',
    marginRight: scaleWidth(spacing.sm),
  },
  selectedCountryRowText: {
    color: palette.success,
    fontWeight: '800',
  },
  countrySubText: {
    ...text(typography.secondary, palette.textSecondary),
  },
  countryCheck: {
    marginLeft: scaleWidth(spacing.sm),
  },
});

export default SignUpScreen;
