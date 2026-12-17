import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { superadminApi } from '@/services/superadmin';
import { useAuthStore } from '@/store/authStore';
import { AppHeader } from '@/components/ui/AppHeader';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatRupees, formatNumber } from '@/utils/formatters';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

export default function SuperAdminDashboardScreen() {
  const router = useRouter();
  const { logout } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);

  const { data: analytics, isLoading, isError, refetch } = useQuery({
    queryKey: ['superadmin-analytics'],
    queryFn: () => superadminApi.getAnalytics(),
    staleTime: 60 * 1000,
  });

  const { data: vendors, refetch: refetchVendors } = useQuery({
    queryKey: ['superadmin-vendors'],
    queryFn: () => superadminApi.listVendors(),
    staleTime: 30 * 1000,
  });

  const pendingVendors = useMemo(
    () => (vendors || []).filter((v) => !v.isApproved),
    [vendors]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchVendors()]);
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Sign out from SuperAdmin console?', [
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

  const KPI_CARDS = [
    {
      key: 'totalRevenue',
      label: 'Total Revenue',
      value: formatRupees(analytics?.totalRevenue || 0),
      icon: 'cash-outline' as const,
      tint: colors.primaryLight,
      color: colors.primary.DEFAULT,
    },
    {
      key: 'totalOrders',
      label: 'Total Orders',
      value: formatNumber(analytics?.totalOrders || 0),
      icon: 'receipt-outline' as const,
      tint: colors.info.bg,
      color: colors.info.DEFAULT,
    },
    {
      key: 'paidOrders',
      label: 'Paid Orders',
      value: formatNumber(analytics?.paidOrders || 0),
      icon: 'checkmark-circle-outline' as const,
      tint: colors.success.bg,
      color: colors.success.DEFAULT,
    },
    {
      key: 'totalVendors',
      label: 'Campus Vendors',
      value: formatNumber(analytics?.totalVendors || 0),
      icon: 'storefront-outline' as const,
      tint: colors.warning.bg,
      color: colors.warning.DEFAULT,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="Operations Console"
        subtitle="SuperAdmin"
        showBack={false}
        rightElement={
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color={colors.error.DEFAULT} />
          </TouchableOpacity>
        }
      />

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <View style={styles.kpiGrid}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={styles.kpiCard}>
                <Skeleton variant="rect" height={36} width={36} />
                <Skeleton variant="text" height={12} width="60%" />
                <Skeleton variant="text" height={24} width="75%" />
              </View>
            ))}
          </View>
          <Skeleton variant="card" height={120} />
        </View>
      ) : isError ? (
        <EmptyState
          tone="error"
          icon="alert-circle-outline"
          title="Could not load operations data"
          subtitle="Check your connection and pull down to retry."
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary.DEFAULT]}
            />
          }
        >
          {/* Pending Approvals Alert */}
          {pendingVendors.length > 0 && (
            <TouchableOpacity
              style={styles.pendingBanner}
              onPress={() => router.push('/superadmin/vendors')}
              activeOpacity={0.85}
            >
              <View style={styles.pendingLeft}>
                <View style={styles.pendingIcon}>
                  <Ionicons name="shield-half-outline" size={20} color={colors.warning.dark} />
                </View>
                <View style={styles.pendingTextBlock}>
                  <Text style={styles.pendingTitle}>
                    {pendingVendors.length} Vendor Approval{pendingVendors.length === 1 ? '' : 's'} Pending
                  </Text>
                  <Text style={styles.pendingSub}>Review and approve onboarding kitchens</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.warning.dark} />
            </TouchableOpacity>
          )}

          {/* KPI 2x2 Grid */}
          <View style={styles.kpiGrid}>
            {KPI_CARDS.map((card) => (
              <View key={card.key} style={styles.kpiCard}>
                <View style={[styles.kpiIcon, { backgroundColor: card.tint }]}>
                  <Ionicons name={card.icon} size={20} color={card.color} />
                </View>
                <Text style={styles.kpiLabel}>{card.label}</Text>
                <Text style={styles.kpiValue}>{card.value}</Text>
              </View>
            ))}
          </View>

          {/* Quick Operations */}
          <Card padding="lg" elevation={1}>
            <Text style={styles.sectionTitle}>Console Actions</Text>
            <View style={styles.actionsGrid}>
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => router.push('/superadmin/vendors')}
              >
                <View style={[styles.actionIcon, { backgroundColor: colors.primaryLight }]}>
                  <Ionicons name="storefront-outline" size={20} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.actionTitle}>Vendors</Text>
                <Text style={styles.actionSub}>Approve & audit kitchens</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => router.push('/superadmin/users')}
              >
                <View style={[styles.actionIcon, { backgroundColor: colors.info.bg }]}>
                  <Ionicons name="people-outline" size={20} color={colors.info.DEFAULT} />
                </View>
                <Text style={styles.actionTitle}>Users</Text>
                <Text style={styles.actionSub}>Access & account status</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => router.push('/superadmin/analytics')}
              >
                <View style={[styles.actionIcon, { backgroundColor: colors.success.bg }]}>
                  <Ionicons name="bar-chart-outline" size={20} color={colors.success.DEFAULT} />
                </View>
                <Text style={styles.actionTitle}>Analytics</Text>
                <Text style={styles.actionSub}>Revenue & order trends</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => router.push('/(auth)/RoleSelect')}
              >
                <View style={[styles.actionIcon, { backgroundColor: colors.background.secondary }]}>
                  <Ionicons name="swap-horizontal-outline" size={20} color={colors.text.primary} />
                </View>
                <Text style={styles.actionTitle}>Workspace</Text>
                <Text style={styles.actionSub}>Switch active role view</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.error.bg,
    borderWidth: 1,
    borderColor: colors.error.border,
    justifyContent: 'center',
    alignItems: 'center',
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
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.warning.bg,
    borderWidth: 1,
    borderColor: colors.warning.border,
    borderRadius: radius.xl,
    padding: spacing.md,
  },
  pendingLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pendingIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.warning.bgMedium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingTextBlock: {
    flex: 1,
    gap: 2,
  },
  pendingTitle: {
    fontFamily: typography.sansBold,
    fontSize: 14,
    color: colors.warning.dark,
  },
  pendingSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm + 2,
  },
  kpiCard: {
    width: '48.2%',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: 6,
    ...shadows.xs,
  },
  kpiIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  kpiLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.text.tertiary,
  },
  kpiValue: {
    fontFamily: typography.sansBold,
    fontSize: 21,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm + 2,
  },
  actionTile: {
    width: '48.2%',
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionTitle: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  actionSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
});
