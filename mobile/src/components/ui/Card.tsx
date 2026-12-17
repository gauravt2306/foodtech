import { View, ViewStyle, TouchableOpacity } from 'react-native';
import { forwardRef, ForwardedRef } from 'react';
import { colors, radius, shadows, spacing } from '@/constants/colors';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  className?: string;
  onPress?: () => void;
  elevation?: 0 | 1 | 2 | 3;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'elevated' | 'outlined';
}

const elevationStyles: Record<number, ViewStyle> = {
  0: {},
  1: shadows.xs,
  2: shadows.sm,
  3: shadows.md,
};

export const Card = forwardRef<any, CardProps>(({
  children,
  style,
  className,
  onPress,
  elevation = 1,
  padding = 'md',
  variant = 'default',
  ...props
}, ref: ForwardedRef<any>) => {
  const paddingStyles: Record<string, ViewStyle> = {
    none: {},
    sm: { padding: spacing.sm },
    md: { padding: spacing.md },
    lg: { padding: spacing.lg },
  };

  const variantStyles: Record<string, ViewStyle> = {
    default: {
      backgroundColor: colors.surface.DEFAULT,
      borderWidth: 1,
      borderColor: colors.border.default,
    },
    elevated: {
      backgroundColor: colors.surface.elevated,
      borderWidth: 1,
      borderColor: colors.border.subtle,
    },
    outlined: {
      backgroundColor: colors.surface.DEFAULT,
      borderWidth: 1,
      borderColor: colors.border.strong,
    },
  };

  const Component = onPress ? TouchableOpacity : View;

  return (
    <Component
      ref={ref}
      {...props}
      onPress={onPress}
      style={[
        { borderRadius: radius.xl },
        variantStyles[variant],
        elevationStyles[elevation],
        paddingStyles[padding],
        style,
      ] as ViewStyle[]}
      activeOpacity={0.88}
    >
      {children}
    </Component>
  );
});

Card.displayName = 'Card';
