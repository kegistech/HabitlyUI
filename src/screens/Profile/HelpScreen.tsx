// src/screens/Settings/HelpScreen.tsx
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Mail, Globe, HelpCircle } from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { ModalType } from '../../components/AppModal';
import { Card, MenuRow, ScreenHeader, ThemedAppModal } from '../../components/common';
import { palette, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Help'>;

const EMAIL_ADDRESS = 'info@kegistech.com';
const WEBSITE_URL = 'https://www.kegistech.com';
const DISPLAY_WEBSITE_URL = 'www.kegistech.com';

const HelpScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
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

  const handleOpenEmail = async () => {
    const mailtoUrl = `mailto:${EMAIL_ADDRESS}`;
    try {
      const canOpen = await Linking.canOpenURL(mailtoUrl);
      if (canOpen) {
        await Linking.openURL(mailtoUrl);
      } else {
        showAppModal(
  'error',
 t('help.alerts.errorTitle'), t('help.alerts.emailError')
);

      }
    } catch {
       showAppModal(
  'error',
 t('help.alerts.errorTitle'), t('help.alerts.emailGenericError')
);
    }
  };

  const handleOpenWebsite = async () => {
    try {
      const canOpen = await Linking.canOpenURL(WEBSITE_URL);
      if (canOpen) {
        await Linking.openURL(WEBSITE_URL);
      } else {
         showAppModal(
  'error',
 t('help.alerts.errorTitle'), t('help.alerts.browserError')
);

      }
    } catch {
       showAppModal(
  'error',
 t('help.alerts.errorTitle'), t('help.alerts.websiteGenericError')
);
    }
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

      <ScreenHeader title={t('help.screenTitle')} onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Header Card */}
        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconCircle}>
              <HelpCircle size={moderateScale(26)} color={palette.defaultAccent} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={text(typography.cardTitle)}>{t('help.infoCard.title')}</Text>
              <Text style={[text(typography.secondary, palette.textSecondary), styles.infoSubtitle]}>
                {t('help.infoCard.subtitle')}
              </Text>
            </View>
          </View>
        </Card>

        {/* Contact Options */}
        <Text style={[text(typography.label, palette.textMuted), styles.sectionHeader]}>
          {t('help.sectionHeader')}
        </Text>
        <Card padding={0}>
          <MenuRow
            icon={Mail}
            title={t('help.contact.emailLabel')}
            subtitle={EMAIL_ADDRESS}
            onPress={handleOpenEmail}
            divider
          />
          <MenuRow
            icon={Globe}
            title={t('help.contact.websiteLabel')}
            subtitle={DISPLAY_WEBSITE_URL}
            onPress={handleOpenWebsite}
          />
        </Card>
      </ScrollView>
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
  infoCard: {
    marginBottom: scaleHeight(spacing.xxl),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconCircle: {
    width: moderateScale(sizes.iconCircle + 4),
    height: moderateScale(sizes.iconCircle + 4),
    borderRadius: moderateScale((sizes.iconCircle + 4) / 2),
    backgroundColor: withAlpha(palette.defaultAccent, 0.16),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.card),
  },
  infoTextContainer: {
    flex: 1,
  },
  infoSubtitle: {
    marginTop: scaleHeight(spacing.xxs),
    lineHeight: moderateScale(17),
  },
  sectionHeader: {
    marginBottom: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
});

export default HelpScreen;
