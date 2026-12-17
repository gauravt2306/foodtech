import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '@/constants/colors';
import { normalizeOrderStatus, type OrderStatus } from '@/constants/orderStatus';

const STEPS: { key: OrderStatus; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'pending', label: 'Placed', icon: 'receipt-outline' },
  { key: 'confirmed', label: 'Confirmed', icon: 'checkmark-outline' },
  { key: 'preparing', label: 'Preparing', icon: 'flame-outline' },
  { key: 'ready', label: 'Ready', icon: 'bag-check-outline' },
];

const STATUS_INDEX: Record<OrderStatus, number> = {
  pending: 0,
  confirmed: 1,
  preparing: 2,
  ready: 3,
  completed: 4,
  cancelled: -1,
};

export function StatusStepper({ status }: { status: OrderStatus | string }) {
  const normalizedStatus = normalizeOrderStatus(status);
  if (normalizedStatus === 'cancelled') {
    return (
      <View style={styles.cancelledBanner}>
        <Ionicons name="close-circle" size={20} color={colors.error.DEFAULT} />
        <Text style={styles.cancelledText}>This order was cancelled</Text>
      </View>
    );
  }

  const currentIdx = STATUS_INDEX[normalizedStatus] ?? 0;

  return (
    <View style={styles.container}>
      {STEPS.map((step, index) => {
        const isDone = currentIdx > index || normalizedStatus === 'completed';
        const isActive = currentIdx === index && normalizedStatus !== 'completed';
        const circleColor = isDone
          ? colors.primary.DEFAULT
          : isActive
          ? colors.primary.DEFAULT
          : colors.background.tertiary;
        const iconColor = isDone || isActive ? colors.primary.foreground : colors.text.muted;

        return (
          <React.Fragment key={step.key}>
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.circle,
                  { backgroundColor: circleColor },
                  isActive && styles.activeRing,
                ]}
              >
                <Ionicons
                  name={isDone ? 'checkmark' : step.icon}
                  size={14}
                  color={iconColor}
                />
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  (isDone || isActive) && styles.stepLabelActive,
                ]}
                numberOfLines={1}
              >
                {step.label}
              </Text>
            </View>
            {index < STEPS.length - 1 && (
              <View
                style={[
                  styles.connector,
                  { backgroundColor: currentIdx > index ? colors.primary.DEFAULT : colors.border.strong },
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  stepItem: {
    alignItems: 'center',
    width: 62,
    gap: 6,
  },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeRing: {
    borderWidth: 3,
    borderColor: colors.primaryBorder,
    width: 32,
    height: 32,
    borderRadius: 16,
    marginTop: -2,
  },
  stepLabel: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.text.muted,
    textAlign: 'center',
  },
  stepLabelActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.text.primary,
  },
  connector: {
    flex: 1,
    height: 2,
    marginTop: 13,
    borderRadius: 1,
  },
  cancelledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.error.bg,
    borderWidth: 1,
    borderColor: colors.error.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cancelledText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.error.dark,
  },
});

