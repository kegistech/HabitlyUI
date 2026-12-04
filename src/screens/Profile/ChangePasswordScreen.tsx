// src/screens/Settings/ChangePasswordScreen.tsx
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Lock } from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { postApi } from '../../services/commonAPIs';
import { changePasswordAPI } from '../../services/apiendpoints';
import { ModalType } from '../../components/AppModal';
import { AppButton, Card, ScalePressable, ScreenHeader, TextField, ThemedAppModal } from '../../components/common';
import { palette, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';

type Props = NativeStackScreenProps<RootStackParamList, 'ChangePassword'>;

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

interface ApiResponse<T = any> {
  succeeded: boolean;
  status: number;
  message?: string;
  data?: T;
}

const ChangePasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  const [showCurrentPassword, setShowCurrentPassword] = useState<boolean>(false);
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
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

  const handleChangePassword = async () => {
    // Form Validations
    if (!currentPassword.trim()) {
      showAppModal(
  'warning',
 t('changePassword.validation.errorTitle'),
        t('changePassword.validation.currentPasswordRequired')
);

      return;
    }

    if (!newPassword.trim()) {
       showAppModal(
  'warning',
 t('changePassword.validation.errorTitle'),
        t('changePassword.validation.newPasswordRequired')
);

      return;
    }

    if (newPassword.length < 8) {
       showAppModal(
  'warning',
 t('changePassword.validation.errorTitle'),
        t('changePassword.validation.minLength')
);
      return;
    }

    if (newPassword === currentPassword) {
        showAppModal(
  'warning',
    t('changePassword.validation.errorTitle'),
        t('changePassword.validation.sameAsCurrent')
);

      return;
    }

    if (newPassword !== confirmPassword) {
      showAppModal(
  'warning',
        t('changePassword.validation.errorTitle'),
        t('changePassword.validation.passwordMismatch')
);
      return;
    }

    const payload: ChangePasswordRequest = {
      currentPassword: currentPassword.trim(),
      newPassword: newPassword.trim(),
    };

    setIsLoading(true);

    await postApi(
      changePasswordAPI,
      payload,
      (res: ApiResponse) => {
        setIsLoading(false);
        if (res?.succeeded) {
          showAppModal(
  'success',
 t('changePassword.alerts.successTitle'),
            res?.message || t('changePassword.alerts.successMessage'),
  () => navigation.goBack() 
);

        } else {
          showAppModal(
  'error',
 t('changePassword.alerts.errorTitle'),
            res?.message || t('changePassword.alerts.fetchFailed')
);
        }
      },
      (err: any) => {
        setIsLoading(false);
          showAppModal(
  'error',
 t('changePassword.alerts.errorTitle'),
          err?.message || t('changePassword.alerts.genericError')
);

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

      <ScreenHeader title={t('changePassword.screenTitle')} onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Info Header */}
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={styles.infoIconCircle}>
                <Lock size={moderateScale(24)} color={palette.defaultAccent} />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={text(typography.cardTitle)}>{t('changePassword.infoCard.title')}</Text>
                <Text style={[text(typography.secondary, palette.textSecondary), styles.infoSubtitle]}>
                  {t('changePassword.infoCard.subtitle')}
                </Text>
              </View>
            </View>
          </Card>

          {/* Form Fields */}
          <TextField
            label={t('changePassword.labels.currentPassword')}
            placeholder={t('changePassword.placeholders.currentPassword')}
            secureTextEntry={!showCurrentPassword}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            autoCapitalize="none"
            right={
              <ScalePressable
                style={styles.eyeIconButton}
                hitSlop={8}
                onPress={() => setShowCurrentPassword((prev) => !prev)}
                accessibilityLabel={showCurrentPassword ? t('login.hide') : t('login.show')}
              >
                {showCurrentPassword ? (
                  <EyeOff size={moderateScale(20)} color={palette.textSecondary} />
                ) : (
                  <Eye size={moderateScale(20)} color={palette.textSecondary} />
                )}
              </ScalePressable>
            }
          />

          <TextField
            label={t('changePassword.labels.newPassword')}
            placeholder={t('changePassword.placeholders.newPassword')}
            secureTextEntry={!showNewPassword}
            value={newPassword}
            onChangeText={setNewPassword}
            autoCapitalize="none"
            right={
              <ScalePressable
                style={styles.eyeIconButton}
                hitSlop={8}
                onPress={() => setShowNewPassword((prev) => !prev)}
                accessibilityLabel={showNewPassword ? t('login.hide') : t('login.show')}
              >
                {showNewPassword ? (
                  <EyeOff size={moderateScale(20)} color={palette.textSecondary} />
                ) : (
                  <Eye size={moderateScale(20)} color={palette.textSecondary} />
                )}
              </ScalePressable>
            }
          />

          <TextField
            label={t('changePassword.labels.confirmPassword')}
            placeholder={t('changePassword.placeholders.confirmPassword')}
            secureTextEntry={!showConfirmPassword}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            autoCapitalize="none"
            right={
              <ScalePressable
                style={styles.eyeIconButton}
                hitSlop={8}
                onPress={() => setShowConfirmPassword((prev) => !prev)}
                accessibilityLabel={showConfirmPassword ? t('login.hide') : t('login.show')}
              >
                {showConfirmPassword ? (
                  <EyeOff size={moderateScale(20)} color={palette.textSecondary} />
                ) : (
                  <Eye size={moderateScale(20)} color={palette.textSecondary} />
                )}
              </ScalePressable>
            }
          />

          {/* Submit Button */}
          <AppButton
            title={t('changePassword.buttons.updatePassword')}
            onPress={handleChangePassword}
            loading={isLoading}
            disabled={isLoading}
            style={styles.submitButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContent: {
    flexGrow: 1,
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
  eyeIconButton: {
    width: moderateScale(36),
    height: moderateScale(36),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -scaleWidth(spacing.xs),
  },
  submitButton: {
    marginTop: scaleHeight(spacing.sm),
  },
});

export default ChangePasswordScreen;
