import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/constants/colors';
import { CTAButton } from './CTAButton';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'default' | 'error';
}

export function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  tone = 'default',
}: EmptyStateProps) {
  const isError = tone === 'error';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconCircle,
          isError && { backgroundColor: colors.error.bg, borderColor: colors.error.border },
        ]}
      >
        <Ionicons
          name={icon}
          size={30}
          color={isError ? colors.error.DEFAULT : colors.primary.DEFAULT}
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <CTAButton size="sm" onPress={onAction} style={styles.button}>
          {actionLabel}
        </CTAButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing.xl,
    gap: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: typography.sansBold,
    fontSize: 17,
    color: colors.text.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  button: {
    marginTop: 8,
  },
});

