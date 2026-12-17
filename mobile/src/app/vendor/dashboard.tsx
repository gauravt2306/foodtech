import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { vendorApi, Order } from '@/services/vendor';
import { AppHeader } from '@/components/ui/AppHeader';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatCurrency, formatTimeAgo } from '@/utils/formatters';
import {
  getStatusConfig,
  getNextStatus,
  getNextStatusLabel,
  OrderStatus,
} from '@/constants/orderStatus';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

const QUEUE_TABS: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'New' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
];

export default function VendorDashboardScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<OrderStatus>('pending');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendor-orders'],
    queryFn: () => vendorApi.listOrders(),
    staleTime: 15 * 1000,
    refetchInterval: 15 * 1000,
  });

  // apiClient.getVendorOrders() returns a flattened array of orders with status
  const orders: Order[] = useMemo(() => {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      const grouped = data as Record<string, Order[]>;
      return Object.entries(grouped).flatMap(([status, list]) =>
        Array.isArray(list) ? list.map((o) => ({ ...o, status: (o.status || status) as Order['status'] })) : []
      );
    }
    return [];
  }, [data]);

  const countsByStatus = useMemo(() => {
    const counts: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      const key = o.status?.toLowerCase();
      if (key in counts) counts[key] += 1;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => o.status?.toLowerCase() === activeTab),
    [orders, activeTab]
  );

  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: Order['status'] }) =>
      vendorApi.updateOrderStatus(orderId, status),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['vendor-orders'] });
      showToast(`Order moved to ${getStatusConfig(vars.status).shortLabel}`, 'success');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update order status';
      Alert.alert('Update Failed', message);
    },
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderOrderCard = ({ item }: { item: Order }) => {
    const nextStatus = getNextStatus(item.status);
    const nextLabel = getNextStatusLabel(item.status);
    const isReady = item.status?.toLowerCase() === 'ready';
    const itemCount = item.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;

    return (
      <TouchableOpacity
        style={styles.orderCard}
        onPress={() => router.push(`/vendor/order-detail?id=${item.id}`)}
        activeOpacity={0.85}
      >
        <View style={styles.cardTop}>
          <View style={styles.orderIdBlock}>
            <Text style={styles.orderNumber}>{item.orderNumber}</Text>
            <Text style={styles.orderTime}>{formatTimeAgo(item.createdAt)}</Text>
          </View>
          <View style={styles.topBadges}>
            <Badge
              variant={item.paymentStatus?.toLowerCase() === 'paid' ? 'ready' : 'pending'}
              size="sm"
            >
              {item.paymentMethod} • {item.paymentStatus.toUpperCase()}
            </Badge>
          </View>
        </View>

        <View style={styles.itemsBox}>
          {item.items?.slice(0, 3).map((oi, idx) => (
            <Text key={`${oi.menuItemId}-${idx}`} style={styles.itemLine} numberOfLines={1}>
              {oi.quantity}× {oi.name}
            </Text>
          ))}
          {(item.items?.length || 0) > 3 && (
            <Text style={styles.moreItems}>+{(item.items?.length || 0) - 3} more items</Text>
          )}
        </View>

        {item.specialInstructions ? (
          <View style={styles.noteBanner}>
            <Ionicons name="alert-circle-outline" size={14} color={colors.warning.dark} />
            <Text style={styles.noteText} numberOfLines={2}>
              {item.specialInstructions}
            </Text>
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.totalValue}>{formatCurrency(item.total)}</Text>
            <Text style={styles.itemCountText}>{itemCount} items</Text>
          </View>

          <View style={styles.actionRow}>
            {isReady ? (
              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={() => router.push(`/vendor/qr-scanner?orderId=${item.id}`)}
              >
                <Ionicons name="qr-code-outline" size={15} color={colors.primary.foreground} />
                <Text style={styles.primaryActionText}>Scan QR Handoff</Text>
              </TouchableOpacity>
            ) : nextStatus ? (
              <TouchableOpacity
                style={styles.primaryActionBtn}
                disabled={updateStatusMutation.isPending}
                onPress={() =>
                  updateStatusMutation.mutate({ orderId: item.id, status: nextStatus })
                }
              >
                <Text style={styles.primaryActionText}>{nextLabel}</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.primary.foreground} />
              </TouchableOpacity>
            ) : (
              <View style={styles.detailsLink}>
                <Text style={styles.detailsLinkText}>View Receipt</Text>
                <Ionicons name="chevron-forward" size={15} color={colors.primary.DEFAULT} />
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="Kitchen Queue"
        subtitle="Live Counter Orders"
        showBack={false}
        rightElement={
          <TouchableOpacity
            style={styles.scanHeaderBtn}
            onPress={() => router.push('/vendor/qr-scanner')}
            activeOpacity={0.8}
          >
            <Ionicons name="qr-code-outline" size={17} color={colors.primary.foreground} />
            <Text style={styles.scanHeaderText}>Scan QR</Text>
          </TouchableOpacity>
        }
      />

      {/* Segmented Status Tabs */}
      <View style={styles.tabsWrapper}>
        <FlatList
          horizontal
          data={QUEUE_TABS}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
          renderItem={({ item: tab }) => {
            const active = activeTab === tab.key;
            const count = countsByStatus[tab.key] || 0;
            return (
              <TouchableOpacity
                style={[styles.queueTab, active && styles.queueTabActive]}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.queueTabText, active && styles.queueTabTextActive]}>
                  {tab.label}
                </Text>
                <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                  <Text style={[styles.countText, active && styles.countTextActive]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {isLoading ? (
        <View style={styles.skeletonList}>
          <Skeleton variant="card" height={140} />
          <Skeleton variant="card" height={140} />
          <Skeleton variant="card" height={140} />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderCard}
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
                title="Could not load orders"
                subtitle="Pull down to refresh the kitchen queue."
                actionLabel="Retry"
                onAction={() => refetch()}
              />
            ) : (
              <EmptyState
                icon="checkmark-done-circle-outline"
                title={`No ${getStatusConfig(activeTab).shortLabel.toLowerCase()} orders`}
                subtitle="New orders from employees will appear here automatically every 15 seconds."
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
  scanHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  scanHeaderText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.primary.foreground,
  },
  tabsWrapper: {
    backgroundColor: colors.surface.DEFAULT,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    paddingVertical: 10,
  },
  tabsContent: {
    paddingHorizontal: spacing.md,
    gap: 8,
  },
  queueTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  queueTabActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  queueTabText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.secondary,
  },
  queueTabTextActive: {
    color: colors.primary.foreground,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surface.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  countText: {
    fontFamily: typography.sansBold,
    fontSize: 11,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  countTextActive: {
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
  orderCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: 10,
    ...shadows.xs,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  orderIdBlock: {
    gap: 2,
  },
  orderNumber: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  orderTime: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  topBadges: {
    alignItems: 'flex-end',
  },
  itemsBox: {
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md,
    padding: 10,
    gap: 3,
  },
  itemLine: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.primary,
  },
  moreItems: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  noteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.warning.bg,
    borderWidth: 1,
    borderColor: colors.warning.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  noteText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.warning.dark,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  totalValue: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  itemCountText: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  primaryActionText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.primary.foreground,
  },
  detailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  detailsLinkText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.primary.DEFAULT,
  },
});
