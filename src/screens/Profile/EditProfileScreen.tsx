// src/screens/Profile/EditProfileScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { AlertCircle, User, Globe, MapPin, Check, ChevronDown } from 'lucide-react-native';
import { Dropdown } from 'react-native-element-dropdown';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { getApi, putApi } from '../../services/commonAPIs';
import { countriesAPI, statesAPI, editProfileAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { AppButton, Loader, ScreenHeader, TextField, ThemedAppModal } from '../../components/common';
import { palette, radius, sizes, spacing, text as textStyle, typography } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

export interface DropdownItem {
  label: string;
  value: number;
}

interface ApiResponse<T = any> {
  succeeded?: boolean;
  isSuccess?: boolean;
  status?: number;
  message?: string;
  data?: T;
}

const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  // --- Form State ---
  const [name, setName] = useState<string>('');
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null);

  // --- Dropdown Options ---
  const [countries, setCountries] = useState<DropdownItem[]>([]);
  const [states, setStates] = useState<DropdownItem[]>([]);

  // --- UI & Loading States ---
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isStatesLoading, setIsStatesLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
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

  // 1. Fetch Initial Data (User Data & Countries)
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setIsInitialLoading(true);

      // Fetch stored user details
      const storedUserData = await AsyncStorage.getItem('userData');
      let userData: any = null;

      if (storedUserData) {
        userData = JSON.parse(storedUserData);
        if (userData?.name) setName(userData.name);
      }

      const initialCountryId = userData?.countryId || null;
      const initialStateId = userData?.stateId || null;

      // Fetch Countries list using common getApi
      getApi(
        countriesAPI,
        async (response: any) => {
          const rawList = response?.data || response || [];
          const countryList: DropdownItem[] = rawList.map((item: any) => ({
            label: item.name || item.countryName || item.label,
            value: item.id || item.countryId || item.value,
          }));

          setCountries(countryList);

          // Pre-select country & state if available
          if (initialCountryId) {
            setSelectedCountryId(initialCountryId);
            fetchStatesForCountry(initialCountryId, initialStateId);
          } else {
            setIsInitialLoading(false);
          }
        },
        (error: any) => {
          if (__DEV__) {
            console.error('Error fetching countries:', error);
          }
          setIsInitialLoading(false);
        }
      );
    } catch (err: any) {
      if (__DEV__) {
        console.error('Error loading user profile:', err);
      }
      setIsInitialLoading(false);
    }
  };

  // 2. Fetch States by Country ID using common getApi
  const fetchStatesForCountry = (countryId: number, initialStateIdToSet?: number | null) => {
    setIsStatesLoading(true);
    const endpoint = `${statesAPI}?countryId=${countryId}`;

    getApi(
      endpoint,
      (response: any) => {
        setIsStatesLoading(false);
        setIsInitialLoading(false);

        const rawList = response?.data || response || [];
        const stateList: DropdownItem[] = rawList.map((item: any) => ({
          label: item.name || item.stateName || item.label,
          value: item.id || item.stateId || item.value,
        }));

        setStates(stateList);

        if (initialStateIdToSet) {
          setSelectedStateId(initialStateIdToSet);
        }
      },
      (error: any) => {
        if (__DEV__) {
          console.error('Error fetching states:', error);
        }
        setIsStatesLoading(false);
        setIsInitialLoading(false);
        setStates([]);
      }
    );
  };

  // 3. Handle Country Dropdown Change
  const handleCountryChange = (item: DropdownItem) => {
    setSelectedCountryId(item.value);
    setSelectedStateId(null);
    setStates([]);
    fetchStatesForCountry(item.value);
  };

  // 4. Save Profile Changes using common putApi
  const handleSave = () => {
    if (!name.trim()) {
      setErrorMessage(t('editProfile.validation.nameRequired'));
      return;
    }

    setErrorMessage('');
    setIsSaving(true);

    const payload = {
      name: name.trim(),
      countryId: selectedCountryId,
      stateId: selectedStateId,
    };

    putApi(
      editProfileAPI,
      payload,
      async (response: ApiResponse) => {
        setIsSaving(false);
        if (
          response &&
          (response.succeeded || response.isSuccess || response.status === 200 || response.data)
        ) {
          // Update cached user details in AsyncStorage
          const storedUserData = await AsyncStorage.getItem('userData');
          let parsedData = storedUserData ? JSON.parse(storedUserData) : {};

          const updatedUserData = {
            ...parsedData,
            name: payload.name,
            countryId: payload.countryId,
            stateId: payload.stateId,
          };
          await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
showAppModal(
  'success',
  t('editProfile.alerts.successTitle'),
            t('editProfile.alerts.successMessage'),
  () => navigation.goBack()
);
        } else {
          setErrorMessage(response?.message || t('editProfile.alerts.updateFailed'));
        }
      },
      (error: any) => {
        setIsSaving(false);
        const serverMsg =
          error?.response?.data?.message ||
          error?.message ||
          t('editProfile.alerts.genericError');
        setErrorMessage(serverMsg);
      }
    );
  };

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

      {/* Header Bar */}
      <ScreenHeader title={t('editProfile.screenTitle')} onBack={() => navigation.goBack()} />

      {isInitialLoading ? (
        <Loader variant="fullscreen" />
      ) : (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Error Banner */}
            {errorMessage ? (
              <View style={styles.errorBanner} accessibilityRole="alert" accessibilityLiveRegion="polite">
                <AlertCircle size={moderateScale(18)} color={palette.danger} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Form Inputs Container */}
            <View>
              {/* Name Input */}
              <TextField
                label={t('editProfile.labels.fullName')}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder={t('editProfile.placeholders.fullName')}
                left={<User size={moderateScale(18)} color={palette.textSecondary} />}
                containerStyle={styles.inputGroup}
              />

              {/* Country Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('editProfile.labels.country')}</Text>
                <View style={styles.inputWrapper}>
                  <Globe size={moderateScale(18)} color={palette.textSecondary} style={styles.inputIcon} />
                  <Dropdown
                    style={styles.dropdown}
                    placeholderStyle={styles.dropdownPlaceholder}
                    selectedTextStyle={styles.dropdownSelectedText}
                    containerStyle={styles.dropdownContainer}
                    itemTextStyle={styles.dropdownItemText}
                    itemContainerStyle={styles.dropdownItemContainer}
                    activeColor={palette.elevated}
                    data={countries}
                    labelField="label"
                    valueField="value"
                    placeholder={t('editProfile.placeholders.country')}
                    value={selectedCountryId}
                    onChange={handleCountryChange}
                    renderRightIcon={() => (
                      <ChevronDown size={moderateScale(18)} color={palette.textSecondary} />
                    )}
                    accessibilityLabel={t('editProfile.labels.country')}
                  />
                </View>
              </View>

              {/* State Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('editProfile.labels.state')}</Text>
                <View style={[styles.inputWrapper, !selectedCountryId && styles.inputDisabled]}>
                  <MapPin size={moderateScale(18)} color={palette.textSecondary} style={styles.inputIcon} />
                  {isStatesLoading ? (
                    <ActivityIndicator size="small" color={palette.brandStart} style={styles.flexOne} />
                  ) : (
                    <Dropdown
                      style={styles.dropdown}
                      placeholderStyle={styles.dropdownPlaceholder}
                      selectedTextStyle={styles.dropdownSelectedText}
                      containerStyle={styles.dropdownContainer}
                      itemTextStyle={styles.dropdownItemText}
                      itemContainerStyle={styles.dropdownItemContainer}
                      activeColor={palette.elevated}
                      data={states}
                      labelField="label"
                      valueField="value"
                      placeholder={
                        selectedCountryId
                          ? t('editProfile.placeholders.state')
                          : t('editProfile.placeholders.selectCountryFirst')
                      }
                      value={selectedStateId}
                      disable={!selectedCountryId}
                      onChange={(item: DropdownItem) => setSelectedStateId(item.value)}
                      renderRightIcon={() => (
                        <ChevronDown size={moderateScale(18)} color={palette.textSecondary} />
                      )}
                      accessibilityLabel={t('editProfile.labels.state')}
                    />
                  )}
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Bottom Action Button */}
          <View style={styles.bottomBar}>
            <AppButton
              title={t('editProfile.buttons.saveChanges')}
              onPress={handleSave}
              loading={isSaving}
              disabled={isSaving}
              icon={<Check size={moderateScale(20)} color={palette.white} />}
            />
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  flexOne: {
    flex: 1,
  },

  /* Scroll Content */
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.lg),
    paddingBottom: scaleHeight(spacing.xl),
  },

  /* Error Banner */
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    backgroundColor: palette.dangerSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.dangerBorder,
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.md),
    marginBottom: scaleHeight(spacing.lg),
  },
  errorText: {
    flex: 1,
    ...textStyle(typography.body, palette.danger),
    fontSize: moderateScale(13),
  },

  /* Form */
  inputGroup: {
    marginBottom: scaleHeight(spacing.lg),
  },
  inputLabel: {
    ...textStyle(typography.label, palette.textMuted),
    marginBottom: scaleHeight(spacing.sm),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.card,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: scaleWidth(spacing.md),
    minHeight: moderateScale(sizes.button),
  },
  inputDisabled: {
    opacity: 0.6,
  },
  inputIcon: {
    marginRight: scaleWidth(spacing.sm),
  },

  /* Dropdown Styling */
  dropdown: {
    flex: 1,
    minHeight: moderateScale(sizes.button - 2),
  },
  dropdownPlaceholder: {
    fontSize: moderateScale(15),
    color: palette.textMuted,
    fontWeight: '500',
  },
  dropdownSelectedText: {
    fontSize: moderateScale(15),
    color: palette.textPrimary,
    fontWeight: '600',
  },
  dropdownContainer: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  dropdownItemContainer: {
    backgroundColor: palette.card,
  },
  dropdownItemText: {
    color: palette.textPrimary,
    fontSize: moderateScale(14),
    fontWeight: '600',
  },

  /* Bottom Bar */
  bottomBar: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(spacing.md),
    backgroundColor: palette.bg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
});

export default EditProfileScreen;
