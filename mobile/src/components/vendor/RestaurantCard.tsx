import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/constants/colors';
import { VendorListItemDto } from '@/services/employee';

interface RestaurantCardProps {
  vendor: VendorListItemDto;
  onPress: () => void;
  style?: any;
}

export function isVendorOpenNow(operatingHours?: { open: string; close: string }): boolean {
  if (!operatingHours?.open || !operatingHours?.close) return true;
  const [openH, openM] = operatingHours.open.split(':').map(Number);
  const [closeH, closeM] = operatingHours.close.split(':').map(Number);
  if (Number.isNaN(openH) || Number.isNaN(closeH)) return true;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = openH * 60 + (openM || 0);
  const closeMinutes = closeH * 60 + (closeM || 0);
  return nowMinutes >= openMinutes && nowMinutes <= closeMinutes;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'FT';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export const RestaurantCard = ({ vendor, onPress, style }: RestaurantCardProps) => {
  const rating = vendor.rating || 0;
  const menuItemCount = vendor.menuItemCount || 0;
  const openTime = vendor.operatingHours?.open || '08:00';
  const closeTime = vendor.operatingHours?.close || '22:00';
  const isOpen = isVendorOpenNow(vendor.operatingHours);
  const locationParts = [vendor.address?.street, vendor.address?.city].filter(Boolean);
  const locationLabel = locationParts.length > 0 ? locationParts.join(', ') : 'Campus Dining Hall';

  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityLabel={`${vendor.businessName}, ${isOpen ? 'Open' : 'Closed'}, ${menuItemCount} items`}
    >
      <View style={[styles.monogramBox, !isOpen && styles.monogramBoxClosed]}>
        <Text style={[styles.monogramText, !isOpen && styles.monogramTextClosed]}>
          {getInitials(vendor.businessName)}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            {vendor.businessName}
          </Text>
          <View style={[styles.statusPill, isOpen ? styles.statusOpen : styles.statusClosed]}>
            <View style={[styles.statusDot, { backgroundColor: isOpen ? colors.success.DEFAULT : colors.text.muted }]} />
            <Text style={[styles.statusText, { color: isOpen ? colors.success.dark : colors.text.tertiary }]}>
              {isOpen ? 'Open' : 'Closed'}
            </Text>
          </View>
        </View>

        <Text style={styles.location} numberOfLines={1}>
          {locationLabel}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="star" size={12} color={colors.warning.light} />
            <Text style={styles.metaStrong}>{rating > 0 ? rating.toFixed(1) : 'New'}</Text>
          </View>
          <Text style={styles.metaDot}>•</Text>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={12} color={colors.text.tertiary} />
            <Text style={styles.metaText}>{openTime} – {closeTime}</Text>
          </View>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.metaText}>
            {menuItemCount} {menuItemCount === 1 ? 'item' : 'items'}
          </Text>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    ...shadows.xs,
  },
  monogramBox: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  monogramBoxClosed: {
    backgroundColor: colors.background.secondary,
    borderColor: colors.border.default,
  },
  monogramText: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.primary.DEFAULT,
  },
  monogramTextClosed: {
    color: colors.text.muted,
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    flex: 1,
    fontFamily: typography.sansSemiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  statusOpen: {
    backgroundColor: colors.success.bg,
    borderColor: colors.success.border,
  },
  statusClosed: {
    backgroundColor: colors.background.secondary,
    borderColor: colors.border.default,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
  },
  location: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaStrong: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  metaText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.tertiary,
    fontVariant: ['tabular-nums'],
  },
  metaDot: {
    fontSize: 12,
    color: colors.text.muted,
  },
});
