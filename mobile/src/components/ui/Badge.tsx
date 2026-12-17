import { View, Text, ViewStyle, TextStyle } from 'react-native';
import { colors, typography } from '@/constants/colors';

type BadgeVariant =
  | 'veg'
  | 'nonveg'
  | 'vegan'
  | 'gf'
  | 'default'
  | 'status'
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

interface BadgeProps {
  variant: BadgeVariant;
  label?: string;
  children?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  className?: string;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string; border?: string; dotColor?: string }> = {
  veg: { bg: colors.success.bg, text: colors.success.dark, border: colors.success.border, dotColor: colors.success.DEFAULT },
  nonveg: { bg: colors.error.bg, text: colors.error.dark, border: colors.error.border, dotColor: colors.error.DEFAULT },
  vegan: { bg: colors.info.bg, text: colors.info.dark, border: colors.info.border, dotColor: colors.info.DEFAULT },
  gf: { bg: colors.warning.bg, text: colors.warning.dark, border: colors.warning.border, dotColor: colors.warning.DEFAULT },
  default: { bg: colors.background.secondary, text: colors.text.secondary, border: colors.border.default },
  status: { bg: colors.background.secondary, text: colors.text.secondary, border: colors.border.default },
  pending: { bg: colors.warning.bgMedium, text: colors.warning.dark, border: colors.warning.border },
  confirmed: { bg: colors.info.bgMedium, text: colors.info.dark, border: colors.info.border },
  preparing: { bg: '#F3E8FF', text: '#6D28D9', border: '#DDD6FE' },
  ready: { bg: colors.success.bgMedium, text: colors.success.dark, border: colors.success.border },
  completed: { bg: colors.gray[100], text: colors.gray[600], border: colors.gray[200] },
  cancelled: { bg: colors.error.bgMedium, text: colors.error.dark, border: colors.error.border },
};

const sizeStyles: Record<string, ViewStyle> = {
  sm: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, gap: 4 },
  md: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, gap: 5 },
  lg: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 10, gap: 6 },
};

const textSizeStyles: Record<string, TextStyle> = {
  sm: { fontSize: 11, fontFamily: typography.sansSemiBold },
  md: { fontSize: 12, fontFamily: typography.sansSemiBold },
  lg: { fontSize: 13, fontFamily: typography.sansSemiBold },
};

export function Badge({ variant = 'default', label, children, size = 'md', style }: BadgeProps) {
  const { bg, text, border, dotColor } = variantStyles[variant];
  const content = children ?? label ?? variant.charAt(0).toUpperCase() + variant.slice(1);

  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderWidth: border ? 1 : 0,
          borderColor: border,
          flexDirection: 'row',
          alignItems: 'center',
        },
        sizeStyles[size],
        style,
      ] as ViewStyle[]}
    >
      {(variant === 'veg' || variant === 'nonveg' || variant === 'vegan' || variant === 'gf') && dotColor && (
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dotColor }} />
      )}
      <Text style={[{ color: text }, textSizeStyles[size]] as TextStyle[]}>
        {content}
      </Text>
    </View>
  );
}
