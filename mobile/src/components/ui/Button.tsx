import { TouchableOpacity, Text, TextStyle, ViewStyle, ActivityIndicator } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/colors';

interface ButtonProps extends React.ComponentPropsWithoutRef<typeof TouchableOpacity> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  children,
  fullWidth = false,
  disabled,
  style,
  className,
  ...props
}: ButtonProps) {
  const baseStyles: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
  };

  const variantStyles: Record<string, ViewStyle> = {
    primary: {
      backgroundColor: colors.primary.DEFAULT,
    },
    secondary: {
      backgroundColor: colors.background.secondary,
      borderWidth: 1,
      borderColor: colors.border.strong,
    },
    outline: {
      backgroundColor: colors.surface.DEFAULT,
      borderWidth: 1.5,
      borderColor: colors.primary.DEFAULT,
    },
    ghost: {
      backgroundColor: 'transparent',
    },
    danger: {
      backgroundColor: colors.error.bg,
      borderWidth: 1,
      borderColor: colors.error.border,
    },
  };

  const sizeStyles: Record<string, ViewStyle> = {
    sm: { paddingHorizontal: 14, paddingVertical: 8, minHeight: 36 },
    md: { paddingHorizontal: 18, paddingVertical: 12, minHeight: 46 },
    lg: { paddingHorizontal: 24, paddingVertical: 14, minHeight: 52 },
  };

  const textStyles: Record<string, TextStyle> = {
    primary: { color: colors.primary.foreground, fontFamily: typography.sansSemiBold },
    secondary: { color: colors.text.primary, fontFamily: typography.sansSemiBold },
    outline: { color: colors.primary.DEFAULT, fontFamily: typography.sansSemiBold },
    ghost: { color: colors.primary.DEFAULT, fontFamily: typography.sansMedium },
    danger: { color: colors.error.DEFAULT, fontFamily: typography.sansSemiBold },
  };

  const textSizeStyles: Record<string, TextStyle> = {
    sm: { fontSize: typography.sm },
    md: { fontSize: 15 },
    lg: { fontSize: typography.md },
  };

  const isDisabled = disabled || loading;
  const spinnerColor =
    variant === 'primary' ? colors.primary.foreground : variant === 'danger' ? colors.error.DEFAULT : colors.primary.DEFAULT;

  return (
    <TouchableOpacity
      {...props}
      disabled={isDisabled}
      style={[
        baseStyles,
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && { width: '100%' },
        isDisabled && { opacity: 0.55 },
        style,
      ] as ViewStyle[]}
      activeOpacity={0.82}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[textStyles[variant], textSizeStyles[size]] as TextStyle[]}>
            {children}
          </Text>
          {rightIcon}
        </>
      )}
    </TouchableOpacity>
  );
}
