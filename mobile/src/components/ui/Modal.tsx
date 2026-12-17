import React, { useEffect } from 'react';
import { Modal as RNModal, View, ViewStyle, TouchableWithoutFeedback, StyleSheet } from 'react-native';
import Animated, { useSharedValue, withTiming, Easing, useAnimatedStyle } from 'react-native-reanimated';
import { colors, radius, shadows, spacing } from '@/constants/colors';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'full';
  closeOnOverlayPress?: boolean;
  showHandle?: boolean;
  className?: string;
}

export function Modal({
  visible,
  onClose,
  children,
  size = 'md',
  closeOnOverlayPress = true,
  showHandle = true,
}: ModalProps) {
  const fadeAnim = useSharedValue(0);
  const slideAnim = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      fadeAnim.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
      slideAnim.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.ease) });
    } else {
      fadeAnim.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.ease) });
      slideAnim.value = withTiming(1, { duration: 180, easing: Easing.in(Easing.ease) });
    }
  }, [visible, fadeAnim, slideAnim]);

  const sizeStyles: Record<string, ViewStyle> = {
    sm: { maxWidth: 360, maxHeight: '70%' },
    md: { maxWidth: 440, maxHeight: '82%' },
    lg: { maxWidth: 540, maxHeight: '90%' },
    full: { width: '100%', height: '100%', maxWidth: '100%', maxHeight: '100%', borderRadius: 0 },
  };

  const fadeAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: colors.surface.overlay,
    opacity: fadeAnim.value,
  }));

  const slideAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideAnim.value * 48 }],
  }));

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback
        onPress={closeOnOverlayPress ? onClose : undefined}
        accessibilityElementsHidden={!closeOnOverlayPress}
      >
        <Animated.View style={[StyleSheet.absoluteFill, fadeAnimatedStyle]} />
      </TouchableWithoutFeedback>
      <View style={styles.modalContainer} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            { borderRadius: size === 'full' ? 0 : radius['2xl'] },
            sizeStyles[size],
            slideAnimatedStyle,
          ]}
        >
          {showHandle && size !== 'full' && (
            <View style={styles.handleWrapper}>
              <View style={styles.handle} />
            </View>
          )}
          {children}
        </Animated.View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    maxHeight: '90%',
    overflow: 'hidden',
    ...shadows.lg,
  },
  handleWrapper: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border.strong,
  },
});
