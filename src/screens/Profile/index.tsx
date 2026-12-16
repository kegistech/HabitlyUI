// src/screens/Profile/ProfileScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import {
  ListTodo,
  Bell,
  Settings,
  Crown,
  LogOut,
  Pencil,
  RefreshCw,
  Trophy,
  BarChart3,
} from 'lucide-react-native';

import AppLayout from '../AppLayout';
import { RootStackParamList } from '../../navigation/navigation';
import { scaleWidth, scaleHeight, moderateScale } from '../../styles/responsive';
import { clearAuthToken } from '../../services/commonAPIs';
import { Card, Chip, MenuRow, ScalePressable } from '../../components/common';
import { accents, palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { useIsAdminStatsUser } from '../../hooks/adminStats/useAdminStats';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const showAdminStats = useIsAdminStatsUser();

  // State for dynamic user profile data
  const [userName, setUserName] = useState('User');
  const [userEmail, setUserEmail] = useState('');

  // Load user data whenever screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadUserData();
    }, [])
  );

  const loadUserData = async () => {
    try {
      const storedUserData = await AsyncStorage.getItem('userData');
      if (storedUserData) {
        const parsedUser = JSON.parse(storedUserData);

        if (parsedUser?.name) setUserName(parsedUser.name);
        if (parsedUser?.email) setUserEmail(parsedUser.email);
      }
    } catch (error) {
      if (__DEV__) {
        console.error('Error loading user data in profile:', error);
      }
    }
  };

  // Sign Out Handler Logic
  const handleSignOut = () => {
    Alert.alert(
      t('profile.signOutAlert.title'),
      t('profile.signOutAlert.message'),
      [
        {
          text: t('profile.signOutAlert.cancel'),
          style: 'cancel',
        },
        {
          text: t('profile.signOutAlert.confirm'),
          style: 'destructive',
          onPress: async () => {
            try {
              // 1. Clear Authorization Token header & storage key
              await clearAuthToken();

              // 2. Clear stored user details
              await AsyncStorage.removeItem('userData');
              await AsyncStorage.removeItem('id');

              // 3. Reset navigation to Login screen
              navigation.reset({
                index: 0,
                routes: [{ name: 'Auth' }],
              });
            } catch (error) {
              if (__DEV__) {
                console.error('Error signing out:', error);
              }
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <AppLayout
      navigation={navigation}
      currentRoute="Profile"
      title={t('profile.screenTitle')}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. User Info Card (Dynamic Name & Email) */}
        <Card style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.userDetails}>
              <Text style={text(typography.cardTitle)}>{userName}</Text>
              {userEmail ? (
                <Text style={[text(typography.secondary, palette.textSecondary), styles.userEmail]}>
                  {userEmail}
                </Text>
              ) : null}
            </View>

            <ScalePressable
              style={styles.editButton}
              onPress={() => navigation.navigate('EditProfile')}
              accessibilityLabel={t('profile.edit')}
            >
              <Pencil size={moderateScale(14)} color={palette.defaultAccent} />
              <Text style={[text(typography.pill, palette.defaultAccent), styles.editButtonText]}>
                {t('profile.edit')}
              </Text>
            </ScalePressable>
          </View>
        </Card>

        {/* Challenges (entry point; AppLayout's tab bar is protected, so no new tab) */}
        <Card padding={0} style={styles.menuCard}>
          <MenuRow
            icon={Trophy}
            iconColor={palette.success}
            title={t('profile.challenges')}
            subtitle={t('profile.challengesSubtitle')}
            onPress={() => navigation.navigate('Challenges')}
          />
        </Card>

        {/* 2. Menu Options List */}
        <Card padding={0} style={styles.menuCard}>
          {/* All Habits */}
          <MenuRow
            icon={ListTodo}
            iconColor={palette.defaultAccent}
            title={t('profile.allHabits')}
            onPress={() => navigation.navigate('AllHabits')}
            divider
          />

          {/* Notifications */}
          <MenuRow
            icon={Bell}
            iconColor={palette.defaultAccent}
            title={t('profile.notifications')}
            onPress={() => navigation.navigate('Notifications')}
            divider
          />

          {/* Change Language */}
          <MenuRow
            icon={RefreshCw}
            iconColor={palette.defaultAccent}
            title={t('profile.changeLanguage')}
            onPress={() => navigation.navigate('LanguageSelector')}
            divider
          />

          {/* Settings */}
          <MenuRow
            icon={Settings}
            iconColor={palette.defaultAccent}
            title={t('profile.settings')}
            onPress={() => navigation.navigate('Settings')}
          />
        </Card>

        {/* Try for free / Pro Banner Link */}
        <Card padding={0} style={[styles.menuCard, styles.proCard]}>
          <MenuRow
            icon={Crown}
            iconColor={palette.gold}
            title={t('profile.tryForFree')}
            onPress={() => navigation.navigate('Subscription')}
            right={<Chip label={t('profile.pro')} color={palette.gold} />}
          />
        </Card>

        {/* Admin Stats (admin ids only; English, like the other admin tools) */}
        {showAdminStats ? (
          <Card padding={0} style={styles.menuCard}>
            <MenuRow
              icon={BarChart3}
              iconColor={accents.learning}
              title="Admin Stats"
              subtitle="Users, activity and platforms (7 days)"
              onPress={() => navigation.navigate('AdminStats')}
            />
          </Card>
        ) : null}

        {/* Sign Out */}
        <Card padding={0}>
          <MenuRow
            icon={LogOut}
            title={t('profile.signOut')}
            onPress={handleSignOut}
            danger
          />
        </Card>
      </ScrollView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(100),
  },
  profileCard: {
    marginBottom: scaleHeight(spacing.lg),
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userDetails: {
    flex: 1,
    marginRight: scaleWidth(spacing.md),
  },
  userEmail: {
    marginTop: scaleHeight(spacing.xxs),
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: moderateScale(34),
    paddingHorizontal: scaleWidth(spacing.md),
    borderRadius: radius.pill,
    backgroundColor: withAlpha(palette.defaultAccent, 0.16),
  },
  editButtonText: {
    marginLeft: scaleWidth(spacing.xs),
  },
  menuCard: {
    marginBottom: scaleHeight(spacing.md),
  },
  proCard: {
    borderColor: palette.goldBorder,
  },
});

export default ProfileScreen;
