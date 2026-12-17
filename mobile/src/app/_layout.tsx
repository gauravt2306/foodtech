import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Providers } from '@/providers';
import { useAuthStore } from '@/store/authStore';
import { useEffect, useRef } from 'react';
import { RootNavigator } from '@/navigation/RootNavigator';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, typography } from '@/constants/colors';

export default function RootLayout() {
  const { initialize, isInitialized } = useAuthStore();
  const initCalledRef = useRef(false);

  useEffect(() => {
    if (!initCalledRef.current) {
      initCalledRef.current = true;
      setTimeout(() => initialize(), 0);
    }
  }, [initialize]);

  if (!isInitialized) {
    return (
      <Providers>
        <StatusBar style="dark" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          <Text style={styles.loadingText}>Loading FoodTech...</Text>
        </View>
      </Providers>
    );
  }

  return (
    <Providers>
      <StatusBar style="dark" />
      <RootNavigator />
      <Slot />
    </Providers>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    gap: 14,
  },
  loadingText: {
    fontFamily: typography.sansMedium,
    fontSize: 15,
    color: colors.text.secondary,
  },
});
