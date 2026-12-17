import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { superadminApi, Vendor as ApiVendor } from '@/services/superadmin';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppHeader } from '@/components/ui/AppHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { formatDate, formatNumber } from '@/utils/formatters';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

interface Vendor extends Omit<ApiVendor, 'userId'> {
  userId?:
    | string
    | {
        _id?: string;
        id?: string;
        name: string;
        email: string;
        phone?: string;
        isActive?: boolean;
      };
}

type StatusFilter = 'all' | 'pending' | 'approved';

export default function SuperAdminVendorsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['superadmin-vendors'],
    queryFn: () => superadminApi.listVendors(),
    staleTime: 30 * 1000,
  });

  const vendors = useMemo(() => (data as Vendor[]) || [], [data]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        v.businessName.toLowerCase().includes(q) ||
        v.address?.city?.toLowerCase().includes(q) ||
        v.email?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (statusFilter === 'pending') return !v.isApproved;
      if (statusFilter === 'approved') return v.isApproved;
      return true;
    });
  }, [vendors, searchQuery, statusFilter]);

  const approveMutation = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      superadminApi.approveVendor(id, approve),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin-vendors'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin-analytics'] });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update vendor status';
      Alert.alert('Error', message);
    },
  });

  const handleApprove = (vendor: Vendor) => {
    Alert.alert('Approve Vendor', `Approve "${vendor.businessName}" to accept campus orders?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: () => approveMutation.mutate({ id: vendor.id, approve: true }) },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderVendor = ({ item }: { item: Vendor }) => {
    const owner = typeof item.userId === 'object' ? item.userId : null;
    const ownerText = owner
      ? `${owner.name} • ${owner.email}`
      : item.name
      ? `${item.name} • ${item.email}`
      : item.email;

    return (
      <TouchableOpacity
        style={styles.vendorCard}
        onPress={() => router.push(`/superadmin/vendor-detail?id=${item.id}`)}
        activeOpacity={0.85}
      >
        <View style={styles.vendorHeader}>
          <View style={styles.vendorInfo}>
            <Text style={styles.businessName}>{item.businessName}</Text>
            {ownerText ? <Text style={styles.ownerInfo}>{ownerText}</Text> : null}
            <View style={styles.locRow}>
              <Ionicons name="location-outline" size={13} color={colors.text.tertiary} />
              <Text style={styles.locationInfo}>
                {[item.address?.city, item.address?.state].filter(Boolean).join(', ') || 'Campus'}
              </Text>
            </View>
          </View>
          <Badge variant={item.isApproved ? 'ready' : 'pending'} size="sm">
            {item.isApproved ? 'APPROVED' : 'PENDING'}
          </Badge>
        </View>

        <View style={styles.vendorStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>RATING</Text>
            <Text style={styles.statValue}>{item.rating?.toFixed(1) || '0.0'}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>ORDERS</Text>
            <Text style={styles.statValue}>{formatNumber(item.totalOrders || 0)}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>JOINED</Text>
            <Text style={styles.statValue}>
              {item.createdAt ? formatDate(item.createdAt) : '—'}
            </Text>
          </View>
        </View>

        {!item.isApproved && (
          <Button
            variant="primary"
            size="sm"
            fullWidth
            onPress={() => handleApprove(item)}
            style={styles.approveBtn}
          >
            Approve Vendor
          </Button>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="Vendors"
        subtitle={`${vendors.length} registered kitchens`}
        showBack={false}
      />

      <View style={styles.controlsBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={colors.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search vendor name, city, or email..."
            placeholderTextColor={colors.text.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: `All (${vendors.length})` },
              { key: 'pending', label: `Pending (${vendors.filter((v) => !v.isApproved).length})` },
              { key: 'approved', label: `Approved (${vendors.filter((v) => v.isApproved).length})` },
            ] as const
          ).map((f) => {
            const active = statusFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setStatusFilter(f.key)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.skeletonList}>
          <Skeleton variant="card" height={140} />
          <Skeleton variant="card" height={140} />
        </View>
      ) : (
        <FlatList
          data={filteredVendors}
          renderItem={renderVendor}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary.DEFAULT]}
            />
          }
          ListEmptyComponent={
            isError ? (
              <EmptyState
                tone="error"
                icon="alert-circle-outline"
                title="Failed to load vendors"
                subtitle="Pull down to refresh."
                actionLabel="Retry"
                onAction={() => refetch()}
              />
            ) : (
              <EmptyState
                icon="storefront-outline"
                title="No matching vendors"
                subtitle="Try adjusting your filter or search query."
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  controlsBar: {
    backgroundColor: colors.surface.DEFAULT,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    padding: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.primary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  filterChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  filterText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  filterTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.foreground,
  },
  skeletonList: {
    padding: spacing.md,
    gap: spacing.md,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
    gap: spacing.sm + 4,
  },
  vendorCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing.md,
    gap: spacing.sm + 4,
    ...shadows.xs,
  },
  vendorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  vendorInfo: {
    flex: 1,
    gap: 3,
  },
  businessName: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  ownerInfo: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationInfo: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  vendorStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.5,
    color: colors.text.tertiary,
  },
  statValue: {
    fontFamily: typography.sansBold,
    fontSize: 13,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border.default,
  },
  approveBtn: {
    marginTop: 2,
  },
});
