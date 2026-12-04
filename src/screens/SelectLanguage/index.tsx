// src/screens/Settings/SelectLanguage.tsx
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Check, Globe } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { changeAppLanguage } from '../../localization/languageService';
import { AppButton, Card, Chip, ScalePressable, ScreenHeader } from '../../components/common';
import { palette, radius, shadows, spacing, text, typography, withAlpha } from '../../styles/designTokens';


type Props = NativeStackScreenProps<RootStackParamList, 'SelectLanguage'>;

interface LanguageOption {
  code: string;
  titleKey: string;
  nativeTitleKey: string;
  descriptionKey: string;
}

const AVAILABLE_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    titleKey: 'languageSelector.languages.en.title',
    nativeTitleKey: 'languageSelector.languages.en.nativeTitle',
    descriptionKey: 'languageSelector.languages.en.description',
  },
  {
    code: 'ja',
    titleKey: 'languageSelector.languages.ja.title',
    nativeTitleKey: 'languageSelector.languages.ja.nativeTitle',
    descriptionKey: 'languageSelector.languages.ja.description',
  },
  {
    code: 'de',
    titleKey: 'languageSelector.languages.de.title',
    nativeTitleKey: 'languageSelector.languages.de.nativeTitle',
    descriptionKey: 'languageSelector.languages.de.description',
  },
  {
    code: 'fr',
    titleKey: 'languageSelector.languages.fr.title',
    nativeTitleKey: 'languageSelector.languages.fr.nativeTitle',
    descriptionKey: 'languageSelector.languages.fr.description',
  },
  {
    code: 'ko',
    titleKey: 'languageSelector.languages.ko.title',
    nativeTitleKey: 'languageSelector.languages.ko.nativeTitle',
    descriptionKey: 'languageSelector.languages.ko.description',
  },
  {
    code: 'es',
    titleKey: 'languageSelector.languages.es.title',
    nativeTitleKey: 'languageSelector.languages.es.nativeTitle',
    descriptionKey: 'languageSelector.languages.es.description',
  },
  {
    code: 'da',
    titleKey: 'languageSelector.languages.da.title',
    nativeTitleKey: 'languageSelector.languages.da.nativeTitle',
    descriptionKey: 'languageSelector.languages.da.description',
  },
  {
    code: 'nb',
    titleKey: 'languageSelector.languages.nb.title',
    nativeTitleKey: 'languageSelector.languages.nb.nativeTitle',
    descriptionKey: 'languageSelector.languages.nb.description',
  },
  {
    code: 'sv',
    titleKey: 'languageSelector.languages.sv.title',
    nativeTitleKey: 'languageSelector.languages.sv.nativeTitle',
    descriptionKey: 'languageSelector.languages.sv.description',
  },
  {
    code: 'it',
    titleKey: 'languageSelector.languages.it.title',
    nativeTitleKey: 'languageSelector.languages.it.nativeTitle',
    descriptionKey: 'languageSelector.languages.it.description',
  },
  {
    code: 'zh-zhTW',
    titleKey: 'languageSelector.languages.zh-Hans.title',
    nativeTitleKey: 'languageSelector.languages.zh-Hans.nativeTitle',
    descriptionKey: 'languageSelector.languages.zh-Hans.description',
  },
  {
    code: 'zh-Hant',
    titleKey: 'languageSelector.languages.zh-Hant.title',
    nativeTitleKey: 'languageSelector.languages.zh-Hant.nativeTitle',
    descriptionKey: 'languageSelector.languages.zh-Hant.description',
  },
  {
    code: 'pt',
    titleKey: 'languageSelector.languages.pt.title',
    nativeTitleKey: 'languageSelector.languages.pt.nativeTitle',
    descriptionKey: 'languageSelector.languages.pt.description',
  },
  {
    code: 'ru',
    titleKey: 'languageSelector.languages.ru.title',
    nativeTitleKey: 'languageSelector.languages.ru.nativeTitle',
    descriptionKey: 'languageSelector.languages.ru.description',
  },
  {
    code: 'tr',
    titleKey: 'languageSelector.languages.tr.title',
    nativeTitleKey: 'languageSelector.languages.tr.nativeTitle',
    descriptionKey: 'languageSelector.languages.tr.description',
  },
  {
    code: 'pl',
    titleKey: 'languageSelector.languages.pl.title',
    nativeTitleKey: 'languageSelector.languages.pl.nativeTitle',
    descriptionKey: 'languageSelector.languages.pl.description',
  },
  {
    code: 'th',
    titleKey: 'languageSelector.languages.th.title',
    nativeTitleKey: 'languageSelector.languages.th.nativeTitle',
    descriptionKey: 'languageSelector.languages.th.description',
  },
  {
    code: 'id',
    titleKey: 'languageSelector.languages.id.title',
    nativeTitleKey: 'languageSelector.languages.id.nativeTitle',
    descriptionKey: 'languageSelector.languages.id.description',
  },
  {
    code: 'vi',
    titleKey: 'languageSelector.languages.vi.title',
    nativeTitleKey: 'languageSelector.languages.vi.nativeTitle',
    descriptionKey: 'languageSelector.languages.vi.description',
  },
  {
    code: 'hi',
    titleKey: 'languageSelector.languages.hi.title',
    nativeTitleKey: 'languageSelector.languages.hi.nativeTitle',
    descriptionKey: 'languageSelector.languages.hi.description',
  },
];

const SelectLanguageScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  const [updatingCode, setUpdatingCode] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');


  // Handle language selection and persistence
  const handleSelectLanguage = (item: LanguageOption) => {
    if (selectedLanguage === item.code || updatingCode !== null) return;

    const previousLang = selectedLanguage;
    setSelectedLanguage(item.code);
    setUpdatingCode(item.code);

    changeAppLanguage(
      item.code,
      () => {
        setUpdatingCode(null);
      },
      (error: any) => {
        setUpdatingCode(null);
        setSelectedLanguage(previousLang);
        Alert.alert(
          t('languageSelector.alerts.errorTitle'),
          typeof error === 'string'
            ? error
            : error?.message || t('languageSelector.alerts.genericUpdateError')
        );
      }
    );
  };

  const handleContinue = () => {
    navigation.navigate('Dashboard');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />

      {/* Header Bar */}
      <ScreenHeader title={t('languageSelector.screenTitle')} />

        <View style={styles.mainContent}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.topNoticeText}>{t('languageSelector.topNotice')}</Text>

            {/* Cards List */}
            <View style={styles.cardsContainer}>
              {AVAILABLE_LANGUAGES.map((item) => {
                const isSelected = selectedLanguage === item.code;
                const isPending = updatingCode === item.code;

                return (
                  <ScalePressable
                    key={item.code}
                    onPress={() => handleSelectLanguage(item)}
                    disabled={updatingCode !== null}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected, disabled: updatingCode !== null, busy: isPending }}
                    accessibilityLabel={`${t(item.titleKey)}, ${t(item.nativeTitleKey)}`}
                  >
                    <Card tone={isSelected ? 'success' : 'default'}>
                      <View style={styles.cardHeaderRow}>
                        <View
                          style={[
                            styles.globeCircle,
                            { backgroundColor: isSelected ? palette.successSoft : withAlpha(palette.textSecondary, 0.12) },
                          ]}
                        >
                          <Globe
                            size={moderateScale(18)}
                            color={isSelected ? palette.success : palette.textSecondary}
                          />
                        </View>
                        <Text style={styles.cardTitle}>{t(item.titleKey)}</Text>

                        {isPending ? (
                          <ActivityIndicator size="small" color={palette.brandStart} />
                        ) : isSelected ? (
                          <View style={styles.checkBadge}>
                            <Check size={moderateScale(14)} color={palette.bg} strokeWidth={3} />
                          </View>
                        ) : null}
                      </View>

                      <Text style={styles.cardDescription}>{t(item.descriptionKey)}</Text>

                      {isSelected && (
                        <View style={styles.activeContainer}>
                          <View style={styles.divider} />
                          <View style={styles.activeBadgeRow}>
                            <Chip label={t('languageSelector.activeLanguage')} status="success" />
                            <Text style={styles.nativeText}>{t(item.nativeTitleKey)}</Text>
                          </View>
                        </View>
                      )}
                    </Card>
                  </ScalePressable>
                );
              })}
            </View>

            <Text style={styles.bottomNoticeText}>{t('languageSelector.bottomNotice')}</Text>
          </ScrollView>

          {/* Bottom Action Footer */}
          <View style={styles.bottomFooter}>
            <View style={[styles.continueGlow, updatingCode !== null && styles.noGlow]}>
              <AppButton
                title={t('common.continue', { defaultValue: 'Continue' })}
                onPress={handleContinue}
                disabled={updatingCode !== null}
                style={styles.continueButton}
              />
            </View>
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
  mainContent: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.sm),
    paddingBottom: scaleHeight(spacing.xxl),
  },
  topNoticeText: {
    ...text(typography.secondary, palette.textSecondary),
    lineHeight: moderateScale(17),
    marginBottom: scaleHeight(spacing.lg),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  bottomNoticeText: {
    ...text(typography.secondary, palette.textMuted),
    marginTop: scaleHeight(spacing.xl),
    paddingHorizontal: scaleWidth(spacing.xxs),
    lineHeight: moderateScale(17),
  },
  cardsContainer: {
    gap: scaleHeight(spacing.md),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleHeight(spacing.sm),
  },
  globeCircle: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: moderateScale(17),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  cardTitle: {
    ...text(typography.cardTitle),
    flex: 1,
    marginRight: scaleWidth(spacing.md),
  },
  cardDescription: {
    ...text(typography.body, palette.textSecondary),
    fontWeight: '500',
    lineHeight: moderateScale(19),
  },
  checkBadge: {
    width: moderateScale(24),
    height: moderateScale(24),
    borderRadius: moderateScale(12),
    backgroundColor: palette.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeContainer: {
    marginTop: scaleHeight(spacing.md),
  },
  divider: {
    height: 1,
    backgroundColor: palette.border,
    marginBottom: scaleHeight(spacing.md),
  },
  activeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scaleWidth(spacing.md),
  },
  nativeText: {
    ...text(typography.bodyStrong),
    flexShrink: 1,
    textAlign: 'right',
  },
  bottomFooter: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingVertical: scaleHeight(spacing.md),
    backgroundColor: palette.bg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  continueGlow: {
    borderRadius: moderateScale(radius.lg),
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
});

export default SelectLanguageScreen;
