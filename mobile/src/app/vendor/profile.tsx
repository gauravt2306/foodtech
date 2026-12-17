import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { vendorApi, VendorProfileDto } from '@/services/vendor';
import { useAuthStore } from '@/store/authStore';
import { AppHeader } from '@/components/ui/AppHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { colors, spacing, radius, typography } from '@/constants/colors';

export default function VendorProfileScreen() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendor-profile'],
    queryFn: () => vendorApi.getProfile(),
  });

  const profile: VendorProfileDto | undefined = (data as any)?.data?.data ?? (data as any)?.data ?? data;

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Sign out from this vendor kitchen account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/Login');
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Store Profile" showBack={false} />
        <View style={styles.skeletonWrap}>
          <Skeleton variant="card" height={110} />
          <Skeleton variant="card" height={180} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Store Profile" showBack={false} />
        <EmptyState
          tone="error"
          icon="alert-circle-outline"
          title="Could not load store profile"
          subtitle="Check your connection or ensure your vendor profile is configured."
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="Store Profile" subtitle="Kitchen Operations" showBack={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Card padding="lg" elevation={1}>
          <View style={styles.headerRow}>
            <View style={styles.storeIcon}>
              <Ionicons name="storefront-outline" size={26} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.businessName}>{profile.businessName}</Text>
              <View style={styles.badgeRow}>
                <Badge variant={profile.isApproved ? 'ready' : 'pending'} size="sm">
                  {profile.isApproved ? 'APPROVED PARTNER' : 'PENDING APPROVAL'}
                </Badge>
              </View>
            </View>
          </View>
        </Card>

        <View style={styles.statsCard}>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{profile.rating?.toFixed(1) || '0.0'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{profile.totalOrders || 0}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{profile.isApproved ? 'Active' : 'Pending'}</Text>
            <Text style={styles.statLabel}>Status</Text>
          </View>
        </View>

        <Card padding="lg" elevation={1} style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Business Details</Text>

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>GSTIN / TAX ID</Text>
            <Text style={styles.infoValue}>{profile.gstNumber}</Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>CAMPUS LOCATION</Text>
            <Text style={styles.infoValue}>
              {[profile.address?.street, profile.address?.city, profile.address?.state, profile.address?.pincode]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>OPERATING HOURS</Text>
            <Text style={styles.infoValue}>
              {profile.operatingHours?.open || '08:00'} – {profile.operatingHours?.close || '22:00'}
            </Text>
          </View>
        </Card>

        <View style={styles.actionsBlock}>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onPress={() => router.push('/(auth)/RoleSelect')}
            leftIcon={<Ionicons name="swap-horizontal-outline" size={18} color={colors.text.primary} />}
          >
            Switch Workspace
          </Button>
          <Button
            variant="danger"
            size="md"
            fullWidth
            onPress={handleLogout}
            leftIcon={<Ionicons name="log-out-outline" size={18} color={colors.error.DEFAULT} />}
          >
            Sign Out
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  skeletonWrap: {
    padding: spacing.md,
    gap: spacing.md,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  storeIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    gap: 6,
  },
  businessName: {
    fontFamily: typography.sansBold,
    fontSize: 19,
    color: colors.text.primary,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    paddingVertical: 14,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    textTransform: 'uppercase',
    color: colors.text.tertiary,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border.default,
  },
  infoCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  infoItem: {
    gap: 3,
  },
  infoLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.6,
    color: colors.text.tertiary,
  },
  infoValue: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.text.primary,
  },
  actionsBlock: {
    gap: spacing.sm,
  },
});
