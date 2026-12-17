import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { employeeApi, Order } from '@/services/employee';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppHeader } from '@/components/ui/AppHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency, getRelativeTime } from '@/utils/formatters';
import { getStatusConfig } from '@/constants/orderStatus';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

type OrderTab = 'active' | 'past';
const ACTIVE_STATUSES = new Set(['pending', 'confirmed', 'preparing', 'ready']);

export default function EmployeeOrdersScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<OrderTab>('active');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['orders'],
    queryFn: () => employeeApi.listOrders(),
    staleTime: 15 * 1000,
    refetchInterval: 15 * 1000,
  });

  const orders = useMemo(() => (data as Order[]) || [], [data]);

  const activeOrders = useMemo(
    () => orders.filter((o) => ACTIVE_STATUSES.has(o.status?.toLowerCase())),
    [orders]
  );
  const pastOrders = useMemo(
    () => orders.filter((o) => !ACTIVE_STATUSES.has(o.status?.toLowerCase())),
    [orders]
  );
  const readyCount = useMemo(
    () => activeOrders.filter((o) => o.status?.toLowerCase() === 'ready').length,
    [activeOrders]
  );

  const displayedOrders = tab === 'active' ? activeOrders : pastOrders;

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderOrderCard = ({ item }: { item: Order }) => {
    const statusConfig = getStatusConfig(item.status);
    const isReady = item.status?.toLowerCase() === 'ready';

    return (
      <TouchableOpacity
        style={[styles.orderCard, isReady && styles.orderCardReady]}
        onPress={() => router.push(`/employee/order-detail?id=${item.id}`)}
        activeOpacity={0.85}
      >
        <View style={styles.cardTop}>
          <View style={styles.vendorBlock}>
            <Text style={styles.vendorName} numberOfLines={1}>
              {item.vendorName || 'Campus Kitchen'}
            </Text>
            <Text style={styles.orderNumber}>
              {item.orderNumber} • {getRelativeTime(item.createdAt)}
            </Text>
          </View>
          <Badge variant={statusConfig.variant} size="sm">
            {statusConfig.label}
          </Badge>
        </View>

        <Text style={styles.itemsSummary} numberOfLines={2}>
          {item.items?.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
        </Text>

        <View style={styles.cardFooter}>
          <View style={styles.priceBlock}>
            <Text style={styles.totalValue}>{formatCurrency(item.total)}</Text>
            <Text style={styles.payStatus}>
              {item.paymentMethod} • {item.paymentStatus}
            </Text>
          </View>

          {isReady ? (
            <View style={styles.qrCta}>
              <Ionicons name="qr-code-outline" size={15} color={colors.primary.foreground} />
              <Text style={styles.qrCtaText}>Pickup QR</Text>
            </View>
          ) : (
            <View style={styles.detailsLink}>
              <Text style={styles.detailsLinkText}>Details</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.primary.DEFAULT} />
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      {/* Summary Strip */}
      <View style={styles.statsCard}>
        <View style={styles.statCell}>
          <Text style={styles.statVal}>{activeOrders.length}</Text>
          <Text style={styles.statLbl}>Active</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={[styles.statVal, readyCount > 0 && { color: colors.success.DEFAULT }]}>
            {readyCount}
          </Text>
          <Text style={styles.statLbl}>Ready</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={styles.statVal}>{pastOrders.length}</Text>
          <Text style={styles.statLbl}>Past</Text>
        </View>
      </View>

      {/* Segmented Tabs */}
      <View style={styles.segmented}>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'active' && styles.segmentBtnActive]}
          onPress={() => setTab('active')}
        >
          <Text style={[styles.segmentText, tab === 'active' && styles.segmentTextActive]}>
            Active ({activeOrders.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'past' && styles.segmentBtnActive]}
          onPress={() => setTab('past')}
        >
          <Text style={[styles.segmentText, tab === 'past' && styles.segmentTextActive]}>
            History ({pastOrders.length})
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="Orders" subtitle="Track & Pickup" showBack={false} showProfile={true} />

      {isLoading ? (
        <View style={styles.skeletonList}>
          <Skeleton variant="card" height={72} />
          <Skeleton variant="card" height={124} />
          <Skeleton variant="card" height={124} />
        </View>
      ) : (
        <FlatList
          data={displayedOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderCard}
          ListHeaderComponent={renderHeader}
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
                subtitle="Pull down to refresh your order list."
                actionLabel="Retry"
                onAction={() => refetch()}
              />
            ) : (
              <EmptyState
                icon={tab === 'active' ? 'receipt-outline' : 'time-outline'}
                title={tab === 'active' ? 'No active orders' : 'No order history yet'}
                subtitle={
                  tab === 'active'
                    ? 'Orders you place will show live kitchen progress and your pickup QR here.'
                    : 'Completed and cancelled orders will appear here.'
                }
                actionLabel={tab === 'active' ? 'Browse Kitchens' : undefined}
                onAction={tab === 'active' ? () => router.replace('/employee/(tabs)/home') : undefined}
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
  skeletonList: {
    padding: spacing.md,
    gap: spacing.md,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
    gap: spacing.sm + 2,
  },
  headerBlock: {
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    paddingVertical: 14,
    ...shadows.xs,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontFamily: typography.sansBold,
    fontSize: 20,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.text.tertiary,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border.default,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.background.secondary,
    borderRadius: radius.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.surface.DEFAULT,
    ...shadows.xs,
  },
  segmentText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  segmentTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.DEFAULT,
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
  orderCardReady: {
    borderColor: colors.success.border,
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  vendorBlock: {
    flex: 1,
    gap: 2,
  },
  vendorName: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  orderNumber: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
    fontVariant: ['tabular-nums'],
  },
  itemsSummary: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 19,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  priceBlock: {
    gap: 1,
  },
  totalValue: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  payStatus: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  qrCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  qrCtaText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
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
