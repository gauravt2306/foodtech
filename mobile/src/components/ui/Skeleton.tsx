import React, { useEffect } from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  withRepeat,
  Easing,
  useAnimatedStyle,
  interpolate,
} from 'react-native-reanimated';
import { colors, radius } from '@/constants/colors';

interface SkeletonProps {
  style?: ViewStyle;
  className?: string;
  width?: number | string;
  height?: number;
  borderRadius?: number;
  variant?: 'rect' | 'circle' | 'text' | 'card';
}

export function Skeleton({ style, width = '100%', height, borderRadius, variant = 'rect' }: SkeletonProps) {
  const animation = useSharedValue(0);

  useEffect(() => {
    animation.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [animation]);

  const baseColor = colors.background.tertiary;
  const highlightColor = colors.background.secondary;

  const getStyle = (): ViewStyle => {
    const base: ViewStyle = {
      backgroundColor: baseColor,
      overflow: 'hidden',
    };

    switch (variant) {
      case 'circle':
        return { ...base, borderRadius: 9999, aspectRatio: 1, height: height || 40 };
      case 'text':
        return { ...base, borderRadius: radius.xs, height: height || 14 };
      case 'card':
        return { ...base, borderRadius: radius.xl, height: height || 160 };
      default:
        return { ...base, borderRadius: borderRadius ?? radius.md, height: height || 24 };
    }
  };

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animation.value, [0, 1], [0.45, 0.95]),
  }));

  return (
    <View style={[{ width: width as any }, getStyle(), style] as ViewStyle[]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: highlightColor }, shimmerStyle]} />
    </View>
  );
}
