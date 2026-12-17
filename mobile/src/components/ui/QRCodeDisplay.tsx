import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/constants/colors';

interface QRCodeDisplayProps {
  data: string;
  size?: number;
  orderNumber?: string;
  showLabel?: boolean;
  onRefresh?: () => void;
  className?: string;
}

export function QRCodeDisplay({
  data,
  size = 220,
  orderNumber,
  showLabel = true,
  onRefresh,
}: QRCodeDisplayProps) {
  return (
    <View style={styles.container}>
      <View style={styles.passCard}>
        <View style={styles.passHeader}>
          <Ionicons name="qr-code-outline" size={16} color={colors.primary.DEFAULT} />
          <Text style={styles.passHeaderText}>COUNTER PICKUP PASS</Text>
        </View>

        <View style={styles.qrFrame}>
          <QRCode
            value={data || 'NO_TOKEN'}
            size={size}
            color={colors.text.primary}
            backgroundColor={colors.surface.DEFAULT}
          />
        </View>

        {orderNumber && showLabel && (
          <View style={styles.orderMeta}>
            <Text style={styles.orderNumber}>{orderNumber}</Text>
            <Text style={styles.pickupHint}>Show this pass at the counter for instant handoff</Text>
          </View>
        )}
      </View>

      {onRefresh && (
        <View style={styles.refreshNote}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary.DEFAULT} />
          <Text style={styles.refreshText}>Encrypted single-use handoff token</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  passCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.md,
  },
  passHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  passHeaderText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.primary.DEFAULT,
  },
  qrFrame: {
    padding: spacing.md,
    backgroundColor: colors.surface.DEFAULT,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  orderMeta: {
    alignItems: 'center',
    gap: 4,
  },
  orderNumber: {
    fontFamily: typography.sansBold,
    fontSize: 17,
    color: colors.text.primary,
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
  },
  pickupHint: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  refreshNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  refreshText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
});
