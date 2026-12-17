import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator } from 'react-native';
import { colors, radius, shadows, typography } from '@/constants/colors';

interface CTAButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'outline' | 'secondary';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: any;
}

const sizeStyles = {
  sm: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.sm, minHeight: 36 },
  md: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: radius.md, minHeight: 46 },
  lg: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: radius.lg, minHeight: 52 },
};

const sizeTextStyles = {
  sm: { fontSize: typography.sm },
  md: { fontSize: 15 },
  lg: { fontSize: typography.md },
};

export const CTAButton = React.forwardRef<React.ElementRef<typeof TouchableOpacity>, CTAButtonProps>(
  (
    {
      children,
      onPress,
      disabled = false,
      fullWidth = false,
      size = 'md',
      variant = 'primary',
      loading = false,
      leftIcon,
      rightIcon,
      style,
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    const containerVariantStyle =
      variant === 'outline'
        ? styles.outlineContainer
        : variant === 'secondary'
        ? styles.secondaryContainer
        : styles.primaryContainer;

    const textVariantStyle =
      variant === 'outline'
        ? styles.outlineText
        : variant === 'secondary'
        ? styles.secondaryText
        : styles.primaryText;

    const spinnerColor = variant === 'primary' ? colors.primary.foreground : colors.primary.DEFAULT;

    return (
      <TouchableOpacity
        ref={ref}
        style={[
          styles.baseContainer,
          containerVariantStyle,
          sizeStyles[size],
          fullWidth && styles.fullWidth,
          isDisabled && styles.disabled,
          style,
        ]}
        onPress={isDisabled ? undefined : onPress}
        disabled={isDisabled}
        activeOpacity={0.82}
      >
        {loading ? (
          <ActivityIndicator size="small" color={spinnerColor} />
        ) : (
          <View style={styles.innerRow}>
            {leftIcon}
            <Text style={[textVariantStyle, sizeTextStyles[size]]}>{children}</Text>
            {rightIcon}
          </View>
        )}
      </TouchableOpacity>
    );
  }
);

CTAButton.displayName = 'CTAButton';

const styles = StyleSheet.create({
  baseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryContainer: {
    backgroundColor: colors.primary.DEFAULT,
    ...shadows.sm,
  },
  outlineContainer: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
  },
  secondaryContainer: {
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.strong,
  },
  primaryText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.foreground,
  },
  outlineText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.DEFAULT,
  },
  secondaryText: {
    fontFamily: typography.sansSemiBold,
    color: colors.text.primary,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.55,
  },
});
