import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadows, typography } from '@/constants/colors';
import { useCartStore } from '@/store/cartStore';
import { CartItem } from '@/types/models';

type TabKey = 'home' | 'orders' | 'cart' | 'profile';

interface TabConfig {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  route: string;
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home', route: '/employee/(tabs)/home' },
  { key: 'orders', label: 'Orders', icon: 'receipt-outline', activeIcon: 'receipt', route: '/employee/(tabs)/orders' },
  { key: 'cart', label: 'Bag', icon: 'bag-handle-outline', activeIcon: 'bag-handle', route: '/employee/(tabs)/cart' },
  { key: 'profile', label: 'Account', icon: 'person-outline', activeIcon: 'person', route: '/employee/(tabs)/profile' },
];

export const BottomNavigation = () => {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const itemCount = useCartStore((state: { items: CartItem[] }) =>
    state.items.reduce((sum: number, item: CartItem) => sum + item.quantity, 0)
  );

  const getActiveTab = (path: string): TabKey => {
    if (path.includes('/orders')) return 'orders';
    if (path.includes('/cart')) return 'cart';
    if (path.includes('/profile')) return 'profile';
    return 'home';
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
                {tab.key === 'cart' && itemCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{itemCount > 9 ? '9+' : itemCount}</Text>
                  </View>
                )}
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
    position: 'relative',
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
  badge: {
    position: 'absolute',
    top: -3,
    right: 2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.accent.DEFAULT,
    borderWidth: 1.5,
    borderColor: colors.surface.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontFamily: typography.sansBold,
    fontSize: 9,
    color: colors.accent.foreground,
  },
});
