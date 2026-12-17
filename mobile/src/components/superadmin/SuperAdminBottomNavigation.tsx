import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadows, typography } from '@/constants/colors';

type TabKey = 'dashboard' | 'vendors' | 'users' | 'analytics';

interface TabConfig {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  route: string;
}

const TABS: TabConfig[] = [
  { key: 'dashboard', label: 'Overview', icon: 'grid-outline', activeIcon: 'grid', route: '/superadmin/dashboard' },
  { key: 'vendors', label: 'Vendors', icon: 'storefront-outline', activeIcon: 'storefront', route: '/superadmin/vendors' },
  { key: 'users', label: 'Users', icon: 'people-outline', activeIcon: 'people', route: '/superadmin/users' },
  { key: 'analytics', label: 'Analytics', icon: 'bar-chart-outline', activeIcon: 'bar-chart', route: '/superadmin/analytics' },
];

export const SuperAdminBottomNavigation = () => {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  // Hide bottom tab bar on detail screens
  if (pathname?.includes('/vendor-detail')) {
    return null;
  }

  const getActiveTab = (path: string): TabKey => {
    if (path.includes('/vendors') || path.includes('/vendor-detail')) return 'vendors';
    if (path.includes('/users')) return 'users';
    if (path.includes('/analytics')) return 'analytics';
    return 'dashboard';
  };

  const activeTab = getActiveTab(pathname || '');

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => router.replace(tab.route as any)}
              activeOpacity={0.7}
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <View style={[styles.iconWrapper, isActive && styles.iconWrapperActive]}>
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={21}
                  color={isActive ? colors.primary.DEFAULT : colors.text.tertiary}
                />
              </View>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface.DEFAULT,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: 6,
    ...shadows.sm,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  iconWrapper: {
    width: 44,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapperActive: {
    backgroundColor: colors.primaryLight,
  },
  tabLabel: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  tabLabelActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.DEFAULT,
  },
});
