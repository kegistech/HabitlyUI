// src/screens/Settings/SettingsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  ScrollView,
  StatusBar,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import {
  Volume2,
  Umbrella,
  HelpCircle,
  Info,
  ThumbsUp,
  Share2,
  Lock,
  LayoutGrid,
} from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight } from '../../styles/responsive';
import { putApi } from '../../services/commonAPIs';
import { settingUserAPI } from '../../services/apiendpoints';
import { dayKey } from '../../services/stats/statsMath';
import { ModalType } from '../../components/AppModal';
import { Card, Loader, MenuRow, ScreenHeader, ThemedAppModal, Toggle } from '../../components/common';
import { accents, palette, spacing, text, typography } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

type ToggleField = 'sound' | 'vacation';

interface UserSettings {
  soundOn?: boolean;
  vacationModeOn?: boolean;
}

interface UserData {
  settings?: UserSettings;
  soundOn?: boolean;
  vacationModeOn?: boolean;
  [key: string]: unknown;
}

// App Details & External URLs
const PRIVACY_POLICY_URL = 'https://kegistech.com/habitly-privacy-policy.html';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.kegistech.habitly';
const APP_STORE_URL = 'https://apps.apple.com/us/app/habitzest-daily-habit-tracker/id6804195230';
// "Rate us" opens the App Store straight on "Write a Review" (the Play Store link opens the app
// page in the Play Store app, where the rating section is)
const APP_STORE_REVIEW_URL = `${APP_STORE_URL}?action=write-review`;

// Row icon colours, taken from the Today palette
const ICON_COLORS = {
  sound: palette.defaultAccent,
  vacation: palette.warning,
  password: palette.success,
  help: accents.mindfulness,
  privacy: accents.productivity,
  rate: accents.social,
  share: accents.health,
  widget: palette.brandStart,
};

const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  // State Management
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [vacationMode, setVacationMode] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [updatingField, setUpdatingField] = useState<ToggleField | null>(null);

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

  // 1. Hydrate Initial Values from Local Cache
  useEffect(() => {
    let isMounted = true;

    const loadSettingsFromStorage = async (): Promise<void> => {
      try {
        const storedUserData = await AsyncStorage.getItem('userData');
        if (storedUserData && isMounted) {
          const parsedData: UserData = JSON.parse(storedUserData);
          
          if (typeof parsedData.soundOn === 'boolean') {
            setSoundEnabled(parsedData.soundOn);
          }
          if (typeof parsedData.vacationModeOn === 'boolean') {
            setVacationMode(parsedData.vacationModeOn);
          }
        }
      } catch (error) {
        if (__DEV__) {
          console.error('[SettingsScreen] Failed to load local settings:', error);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadSettingsFromStorage();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Helper: Sync Local AsyncStorage Cache
  const updateLocalSettingsCache = async (
    soundVal: boolean,
    vacationVal: boolean
  ): Promise<void> => {
    try {
      const storedUserData = await AsyncStorage.getItem('userData');
      if (storedUserData) {
        const parsedData: UserData = JSON.parse(storedUserData);
        const updatedData: UserData = {
          ...parsedData,
          settings: {
            ...parsedData.settings,
            soundOn: soundVal,
            vacationModeOn: vacationVal,
          },
          soundOn: soundVal,
          vacationModeOn: vacationVal,
        };
        await AsyncStorage.setItem('userData', JSON.stringify(updatedData));
      }
    } catch (error) {
      if (__DEV__) {
        console.error('[SettingsScreen] Failed to update local settings cache:', error);
      }
    }
  };

  // 3. API Handler: Optimistic Settings Toggle
  const handleToggleSetting = async (field: ToggleField, newValue: boolean): Promise<void> => {
    const nextSound = field === 'sound' ? newValue : soundEnabled;
    const nextVacation = field === 'vacation' ? newValue : vacationMode;

    // Optimistic UI updates
    if (field === 'sound') setSoundEnabled(newValue);
    if (field === 'vacation') setVacationMode(newValue);

    setUpdatingField(field);

    const payload = {
      soundOn: nextSound,
      vacationModeOn: nextVacation,
      // the user's local date, so the server records the vacation day correctly
      ...(field === 'vacation' ? { today: dayKey(new Date()) } : {}),
    };

    try {
      await putApi(
        settingUserAPI,
        payload,
        async () => {
          setUpdatingField(null);
          await updateLocalSettingsCache(nextSound, nextVacation);
        },
        (err: { message?: string }) => {
          setUpdatingField(null);
          // Revert toggle state on failure
          if (field === 'sound') setSoundEnabled(!newValue);
          if (field === 'vacation') setVacationMode(!newValue);

           showAppModal(
  'error',
 t('common.error'), 
 err?.message || t('settings.errors.failedUpdate')
);
        }
      );
    } catch {
      setUpdatingField(null);
      if (field === 'sound') setSoundEnabled(!newValue);
      if (field === 'vacation') setVacationMode(!newValue);
        showAppModal(
  'error',
t('common.error'),
 t('settings.errors.unexpectedNetwork')
);
    }
  };

  // 4. Link Handler Helper
  const openExternalUrl = useCallback(async (url: string, errorMessage: string): Promise<void> => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        showAppModal(
  'error',
t('common.error'), 
errorMessage
);
      }
    } catch {

       showAppModal(
  'error',
t('common.error'), 
t('settings.errors.genericLink')
);
    }
  }, [t]);

  const handleOpenPrivacyPolicy = useCallback(() => {
    openExternalUrl(PRIVACY_POLICY_URL, t('settings.errors.privacyPolicy'));
  }, [openExternalUrl, t]);

  const handleRateUs = useCallback(() => {
    const storeUrl = Platform.OS === 'ios' ? APP_STORE_REVIEW_URL : PLAY_STORE_URL;
    openExternalUrl(storeUrl, t('settings.errors.appStore'));
  }, [openExternalUrl, t]);

  // 5. WhatsApp Sharing Handler
  const handleShareAppWhatsApp = useCallback(async (): Promise<void> => {
    const shareMessage = t('settings.shareMessage', {
      playStoreUrl: PLAY_STORE_URL,
      appStoreUrl: APP_STORE_URL,
    });
    const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(shareMessage)}`;
    const webWhatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;

    try {
      const supported = await Linking.canOpenURL(whatsappUrl);
      if (supported) {
        await Linking.openURL(whatsappUrl);
      } else {
        await Linking.openURL(webWhatsappUrl);
      }
    } catch {
       showAppModal(
  'error',
t('common.error'),
 t('settings.errors.whatsapp')
);
    }
  }, [t]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      {/* Error / info popup used by showAppModal (links, settings updates) */}
      <ThemedAppModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
        onConfirm={modalConfig.onConfirm}
      />
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />

      <ScreenHeader title={t('settings.headerTitle')} onBack={() => navigation.goBack()} />

      {isLoading ? (
        <Loader variant="fullscreen" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* WIDGETS SECTION */}
          <Text style={[text(typography.label, palette.textMuted), styles.sectionTitle]}>
            {t('widgets.title')}
          </Text>
          <Card padding={0} style={styles.sectionCard}>
            <MenuRow
              icon={LayoutGrid}
              iconColor={ICON_COLORS.widget}
              title={t('widgets.settingsRow')}
              subtitle={t('widgets.settingsRowSubtitle')}
              onPress={() => navigation.navigate('AddWidget')}
            />
          </Card>

          {/* GENERAL SECTION */}
          <Text style={[text(typography.label, palette.textMuted), styles.sectionTitle]}>
            {t('settings.generalTitle')}
          </Text>
          <Card padding={0}>
            {/* Sound Toggle */}
            <MenuRow
              icon={Volume2}
              iconColor={ICON_COLORS.sound}
              title={t('settings.sound')}
              divider
              right={
                <Toggle
                  value={soundEnabled}
                  onValueChange={(val) => handleToggleSetting('sound', val)}
                  loading={updatingField === 'sound'}
                  accessibilityLabel={t('settings.sound')}
                />
              }
            />

            {/* Vacation Mode Toggle */}
            <MenuRow
              icon={Umbrella}
              iconColor={ICON_COLORS.vacation}
              title={t('settings.vacationMode')}
              subtitle={t('settings.vacationSubtitle')}
              divider
              right={
                <Toggle
                  value={vacationMode}
                  onValueChange={(val) => handleToggleSetting('vacation', val)}
                  loading={updatingField === 'vacation'}
                  accessibilityLabel={t('settings.vacationMode')}
                />
              }
            />

            {/* Change Password */}
            <MenuRow
              icon={Lock}
              iconColor={ICON_COLORS.password}
              title={t('settings.changePassword')}
              onPress={() => navigation.navigate('ChangePassword')}
              divider
            />

            {/* Help */}
            <MenuRow
              icon={HelpCircle}
              iconColor={ICON_COLORS.help}
              title={t('settings.help')}
              onPress={() => navigation.navigate('Help')}
              divider
            />

            {/* Privacy Policy */}
            <MenuRow
              icon={Info}
              iconColor={ICON_COLORS.privacy}
              title={t('settings.privacyPolicy')}
              onPress={handleOpenPrivacyPolicy}
              divider
            />

            {/* Rate Us */}
            <MenuRow
              icon={ThumbsUp}
              iconColor={ICON_COLORS.rate}
              title={t('settings.rateUs')}
              onPress={handleRateUs}
              divider
            />

            {/* Share App via WhatsApp */}
            <MenuRow
              icon={Share2}
              iconColor={ICON_COLORS.share}
              title={t('settings.shareApp')}
              onPress={handleShareAppWhatsApp}
            />
          </Card>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.lg),
    paddingBottom: scaleHeight(40),
  },
  sectionTitle: {
    marginBottom: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  sectionCard: {
    marginBottom: scaleHeight(spacing.xl),
  },
});

export default SettingsScreen;
