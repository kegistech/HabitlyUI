// src/components/AppLayout.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Calendar,
  BarChart3,
  User as UserIcon,
  ArrowLeft,
  Crown,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

export type RouteType = 'Dashboard' | 'Stats' | 'Profile';

interface AppLayoutProps {
  children: React.ReactNode;
  navigation: any;
  currentRoute: RouteType;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  /** Hides the header "TRY PRO" button (Stats). Default false: the button shows as before. */
  hideProButton?: boolean;
}

const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  navigation,
  currentRoute,
  title,
  showBack,
  onBack,
  hideProButton = false,
}) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const handleBackAction = () => {
    if (onBack) {
      onBack();
    } else {
      navigation.goBack();
    }
  };

  const handleProPress = () => {
    navigation.navigate('Subscription');
  };

  // Helper function to resolve translated route names for the header
  const getHeaderTitle = () => {
    if (title) return title;

    switch (currentRoute) {
      case 'Dashboard':
        return t('appLayout.routes.dashboard');
      case 'Stats':
        return t('appLayout.routes.stats');
      case 'Profile':
        return t('appLayout.routes.profile');
      default:
        return currentRoute;
    }
  };

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top SafeArea Spacer */}
      <View style={{ height: insets.top, backgroundColor: '#0F172A' }} />

      {/* PERSISTENT HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {showBack && (
            <TouchableOpacity onPress={handleBackAction} style={styles.backBtn} activeOpacity={0.7}>
              <ArrowLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <Text style={styles.headerTitle} numberOfLines={1}>
            {getHeaderTitle()}
          </Text>
        </View>

        {/* PRO Yellow Button (Right Side) */}
        {!hideProButton && (
        <TouchableOpacity
          style={styles.proBadgeBtn}
          activeOpacity={0.8}
          onPress={handleProPress}
        >
          <Crown size={15} color="#FFD700" style={styles.crownIcon} />
          <Text style={styles.proText}>{t('appLayout.tryPro')}</Text>
        </TouchableOpacity>
        )}
      </View>

      {/* MAIN CONTENT AREA */}
      <View style={styles.content}>{children}</View>

      {/* PERSISTENT BOTTOM TAB BAR */}
      <View
        style={[
          styles.bottomNav,
          {
            paddingBottom: insets.bottom > 0 ? insets.bottom : 12,
            paddingTop: 10,
          },
        ]}
      >
        {/* 1. Today / Dashboard */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('Dashboard')}
        >
          <View style={[styles.iconWrapper, currentRoute === 'Dashboard' && styles.activeIconWrapper]}>
            <Calendar
              size={22}
              color={currentRoute === 'Dashboard' ? '#4ADE80' : '#94A3B8'}
            />
          </View>
          <Text style={[styles.navText, currentRoute === 'Dashboard' && styles.activeNavText]}>
            {t('appLayout.routes.dashboard')}
          </Text>
        </TouchableOpacity>

        {/* 2. Stats */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('Stats')}
        >
          <View style={[styles.iconWrapper, currentRoute === 'Stats' && styles.activeIconWrapper]}>
            <BarChart3
              size={22}
              color={currentRoute === 'Stats' ? '#4ADE80' : '#94A3B8'}
            />
          </View>
          <Text style={[styles.navText, currentRoute === 'Stats' && styles.activeNavText]}>
            {t('appLayout.routes.stats')}
          </Text>
        </TouchableOpacity>

        {/* 3. Profile */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('Profile')}
        >
          <View style={[styles.iconWrapper, currentRoute === 'Profile' && styles.activeIconWrapper]}>
            <UserIcon
              size={22}
              color={currentRoute === 'Profile' ? '#4ADE80' : '#94A3B8'}
            />
          </View>
          <Text style={[styles.navText, currentRoute === 'Profile' && styles.activeNavText]}>
            {t('appLayout.routes.profile')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },

  // Header Styles
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.12)',
    backgroundColor: '#0F172A',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  backBtn: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },

  // PRO Badge
  proBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.4)',
  },
  crownIcon: {
    marginRight: 5,
  },
  proText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  // Content Area
  content: {
    flex: 1,
    backgroundColor: '#0F172A',
  },

  // Bottom Navigation
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#0B1222',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.12)',
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 3,
  },
  activeIconWrapper: {
    backgroundColor: 'rgba(74, 222, 128, 0.14)',
  },
  navText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.4,
  },
  activeNavText: {
    color: '#4ADE80',
    fontWeight: '900',
  },
});

export default AppLayout;