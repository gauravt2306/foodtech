import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { superadminApi, Vendor } from '@/services/superadmin';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AppHeader } from '@/components/ui/AppHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate, formatNumber } from '@/utils/formatters';
import { colors, spacing, radius, typography } from '@/constants/colors';

interface VendorDetail extends Omit<Vendor, 'userId'> {
  userId?:
    | string
    | {
        id: string;
        name: string;
        email: string;
        phone?: string;
        isActive: boolean;
      };
  operatingHours?: {
    open: string;
    close: string;
  };
}

export default function SuperAdminVendorDetailScreen() {
  const { id: vendorId } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const router = useRouter();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['superadmin-vendor', vendorId],
    queryFn: () => superadminApi.getVendor(vendorId!),
    enabled: !!vendorId,
  });

  const approveMutation = useMutation({
    mutationFn: (approve: boolean) => superadminApi.approveVendor(vendorId!, approve),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin-vendor', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['superadmin-vendors'] });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update vendor status';
      Alert.alert('Error', message);
    },
  });

  const vendor = data as VendorDetail | undefined;

  const toggleUserStatusMutation = useMutation({
    mutationFn: (isActive: boolean) => {
      if (!vendor) throw new Error('Vendor not loaded');
      const userId = typeof vendor.userId === 'object' ? vendor.userId?.id : vendor.userId;
      return superadminApi.updateUserStatus(userId!, isActive);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin-vendor', vendorId] });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update user status';
      Alert.alert('Error', message);
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Vendor Details" showBack={true} />
        <View style={styles.skeletonWrap}>
          <Skeleton variant="card" height={110} />
          <Skeleton variant="card" height={180} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !vendor) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Vendor Details" showBack={true} />
        <EmptyState
          tone="error"
          icon="alert-circle-outline"
          title="Vendor not found"
          subtitle="Unable to load vendor details."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const owner = typeof vendor.userId === 'object' ? vendor.userId : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title={vendor.businessName} subtitle="Vendor Audit" showBack={true} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              void refetch();
            }}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        <Card padding="lg" elevation={1}>
          <View style={styles.headerRow}>
            <View style={styles.iconBox}>
              <Ionicons name="storefront-outline" size={26} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.businessName}>{vendor.businessName}</Text>
              <Badge variant={vendor.isApproved ? 'ready' : 'pending'} size="sm">
                {vendor.isApproved ? 'APPROVED PARTNER' : 'PENDING APPROVAL'}
              </Badge>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCell}>
              <Text style={styles.statVal}>{vendor.rating?.toFixed(1) || '0.0'}</Text>
              <Text style={styles.statLbl}>Rating</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statVal}>{formatNumber(vendor.totalOrders || 0)}</Text>
              <Text style={styles.statLbl}>Orders</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statVal}>
                {vendor.createdAt ? formatDate(vendor.createdAt) : '—'}
              </Text>
              <Text style={styles.statLbl}>Joined</Text>
            </View>
          </View>
        </Card>

        <Card padding="lg" elevation={1} style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Business Profile</Text>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>GST NUMBER</Text>
            <Text style={styles.infoValue}>{vendor.gstNumber || '—'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>CAMPUS ADDRESS</Text>
            <Text style={styles.infoValue}>
              {[vendor.address?.street, vendor.address?.city, vendor.address?.state]
                .filter(Boolean)
                .join(', ') || '—'}
            </Text>
          </View>
          {vendor.operatingHours && (
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>OPERATING HOURS</Text>
              <Text style={styles.infoValue}>
                {vendor.operatingHours.open} – {vendor.operatingHours.close}
              </Text>
            </View>
          )}
        </Card>

        {owner && (
          <Card padding="lg" elevation={1} style={styles.detailCard}>
            <View style={styles.ownerTop}>
              <Text style={styles.sectionTitle}>Account Owner</Text>
              <Badge variant={owner.isActive ? 'ready' : 'cancelled'} size="sm">
                {owner.isActive ? 'ACTIVE' : 'SUSPENDED'}
              </Badge>
            </View>
            <Text style={styles.infoValue}>{owner.name}</Text>
            <Text style={styles.ownerEmail}>{owner.email}</Text>
            <Button
              variant={owner.isActive ? 'danger' : 'secondary'}
              size="sm"
              onPress={() =>
                Alert.alert(
                  owner.isActive ? 'Suspend Owner' : 'Activate Owner',
                  `${owner.isActive ? 'Suspend' : 'Activate'} ${owner.name}?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: owner.isActive ? 'Suspend' : 'Activate',
                      style: owner.isActive ? 'destructive' : 'default',
                      onPress: () => toggleUserStatusMutation.mutate(!owner.isActive),
                    },
                  ]
                )
              }
            >
              {owner.isActive ? 'Suspend Owner Account' : 'Activate Owner Account'}
            </Button>
          </Card>
        )}

        <View style={styles.actionRow}>
          {!vendor.isApproved ? (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={approveMutation.isPending}
              onPress={() =>
                Alert.alert('Approve Vendor', `Approve "${vendor.businessName}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Approve', onPress: () => approveMutation.mutate(true) },
                ])
              }
            >
              Approve Vendor
            </Button>
          ) : (
            <Button
              variant="danger"
              size="md"
              fullWidth
              loading={approveMutation.isPending}
              onPress={() =>
                Alert.alert('Revoke Approval', `Revoke approval for "${vendor.businessName}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Revoke',
                    style: 'destructive',
                    onPress: () => approveMutation.mutate(false),
                  },
                ])
              }
            >
              Revoke Vendor Approval
            </Button>
          )}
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
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 6,
  },
  businessName: {
    fontFamily: typography.sansBold,
    fontSize: 19,
    color: colors.text.primary,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md,
    paddingVertical: 12,
    marginTop: spacing.md,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border.default,
  },
  detailCard: {
    gap: spacing.sm + 4,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  infoItem: {
    gap: 2,
  },
  infoLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.text.tertiary,
  },
  infoValue: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.text.primary,
  },
  ownerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ownerEmail: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: 6,
  },
  actionRow: {
    marginTop: 4,
  },
});
