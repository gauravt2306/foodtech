import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { employeeApi, VendorListItemDto, Order } from '@/services/employee';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { Skeleton } from '@/components/ui/Skeleton';
import { RestaurantCard, isVendorOpenNow } from '@/components/vendor/RestaurantCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { getStatusConfig } from '@/constants/orderStatus';
import { formatCurrency } from '@/utils/formatters';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

type VendorFilter = 'all' | 'open' | 'top';

function getMealPeriodContext(): { greeting: string; windowLabel: string } {
  const hour = new Date().getHours();
  if (hour < 11) {
    return { greeting: 'Good morning', windowLabel: 'Breakfast & Coffee Window' };
  }
  if (hour < 15) {
    return { greeting: 'Good afternoon', windowLabel: 'Lunch Rush — Pre-order to skip queues' };
  }
  if (hour < 18) {
    return { greeting: 'Afternoon break', windowLabel: 'Snacks & Beverages' };
  }
  return { greeting: 'Good evening', windowLabel: 'Dinner Service' };
}

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { addItem, clearCart } = useCartStore();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<VendorFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: vendorsData,
    isLoading,
    isError,
    refetch: refetchVendors,
  } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => employeeApi.listVendors(),
    staleTime: 3 * 60 * 1000,
  });

  const { data: ordersData, refetch: refetchOrders } = useQuery({
    queryKey: ['orders'],
    queryFn: () => employeeApi.listOrders(),
    staleTime: 20 * 1000,
  });

  const vendors: VendorListItemDto[] = useMemo(() => (vendorsData as VendorListItemDto[]) || [], [vendorsData]);
  const orders: Order[] = useMemo(() => (ordersData as Order[]) || [], [ordersData]);

  const activeOrder = useMemo(() => {
    const activeStatuses = new Set(['ready', 'preparing', 'confirmed', 'pending']);
    const active = orders.filter((o) => activeStatuses.has(o.status?.toLowerCase()));
    const readyFirst = active.find((o) => o.status?.toLowerCase() === 'ready');
    return readyFirst || active[0] || null;
  }, [orders]);

  const recentCompletedOrders = useMemo(() => {
    const seenVendors = new Set<string>();
    return orders
      .filter((o) => o.status?.toLowerCase() === 'completed' && o.items?.length > 0)
      .filter((o) => {
        if (seenVendors.has(o.vendorId)) return false;
        seenVendors.add(o.vendorId);
        return true;
      })
      .slice(0, 4);
  }, [orders]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const matchesQuery =
        !searchQuery.trim() ||
        v.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.address?.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.address?.street?.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesQuery) return false;
      if (filter === 'open') return isVendorOpenNow(v.operatingHours);
      if (filter === 'top') return (v.rating || 0) >= 4.0;
      return true;
    });
  }, [vendors, searchQuery, filter]);

  const { greeting, windowLabel } = getMealPeriodContext();
  const firstName = user?.name?.split(' ')[0] || 'there';

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchVendors(), refetchOrders()]);
    setRefreshing(false);
  }, [refetchVendors, refetchOrders]);

  const handleQuickReorder = (order: Order) => {
    clearCart();
    order.items.forEach((item, index) => {
      addItem({
        id: `${item.menuItemId}-reorder-${Date.now()}-${index}`,
        menuItemId: item.menuItemId,
        vendorId: order.vendorId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        dietType: item.dietType || 'veg',
      });
    });
    showToast(`Added ${order.items.length} item(s) from ${order.vendorName}`, 'success');
    router.push('/employee/(tabs)/cart');
  };

  const renderSkeleton = () => (
    <View style={styles.skeletonCard}>
      <Skeleton variant="rect" height={54} width={54} borderRadius={14} />
      <View style={styles.skeletonContent}>
        <Skeleton variant="text" height={16} width="60%" />
        <Skeleton variant="text" height={12} width="45%" />
        <Skeleton variant="text" height={12} width="75%" />
      </View>
    </View>
  );

  const headerComponent = () => (
    <View style={styles.headerBlock}>
      {/* Meal-period Greeting */}
      <View style={styles.welcomeCard}>
        <View style={styles.windowBadge}>
          <Ionicons name="time-outline" size={13} color={colors.primary.DEFAULT} />
          <Text style={styles.windowBadgeText}>{windowLabel}</Text>
        </View>
        <Text style={styles.greetingText}>
          {greeting}, {firstName}
        </Text>
        <Text style={styles.welcomeSubtitle}>
          {vendors.length} campus kitchen{vendors.length === 1 ? '' : 's'} ready for pickup orders
        </Text>
      </View>

      {/* Live Active Order Express Banner */}
      {activeOrder && (
        <TouchableOpacity
          style={[
            styles.activeOrderBanner,
            activeOrder.status?.toLowerCase() === 'ready' && styles.activeOrderBannerReady,
          ]}
          onPress={() => router.push(`/employee/order-detail?id=${activeOrder.id}`)}
          activeOpacity={0.85}
        >
          <View style={styles.activeOrderLeft}>
            <View style={styles.activeOrderTopRow}>
              <Badge
                variant={getStatusConfig(activeOrder.status).variant}
                size="sm"
              >
                {getStatusConfig(activeOrder.status).label}
              </Badge>
              <Text style={styles.activeOrderNum}>{activeOrder.orderNumber}</Text>
            </View>
            <Text style={styles.activeOrderVendor} numberOfLines={1}>
              {activeOrder.vendorName}
            </Text>
          </View>
          <View style={styles.activeOrderAction}>
            <Ionicons
              name={activeOrder.status?.toLowerCase() === 'ready' ? 'qr-code' : 'arrow-forward'}
              size={18}
              color={colors.primary.foreground}
            />
            <Text
              style={[
                styles.activeOrderActionText,
                activeOrder.status?.toLowerCase() === 'ready' && styles.activeOrderActionTextReady,
              ]}
            >
              {activeOrder.status?.toLowerCase() === 'ready' ? 'QR Pass' : 'Track'}
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={18} color={colors.text.tertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search campus kitchens or locations..."
          placeholderTextColor={colors.text.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.text.muted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {(
          [
            { key: 'all', label: 'All Kitchens', icon: 'grid-outline' },
            { key: 'open', label: 'Open Now', icon: 'checkmark-circle-outline' },
            { key: 'top', label: 'Top Rated', icon: 'star-outline' },
          ] as const
        ).map((item) => {
          const active = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFilter(item.key)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={item.icon}
                size={14}
                color={active ? colors.primary.foreground : colors.text.secondary}
              />
              <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Quick Reorder Strip */}
      {recentCompletedOrders.length > 0 && (
        <View style={styles.reorderSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Order Again</Text>
            <Text style={styles.sectionHint}>1-tap fast lane</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.reorderList}
          >
            {recentCompletedOrders.map((order) => (
              <TouchableOpacity
                key={order.id}
                style={styles.reorderCard}
                onPress={() => handleQuickReorder(order)}
                activeOpacity={0.85}
              >
                <View style={styles.reorderHeader}>
                  <Text style={styles.reorderVendor} numberOfLines={1}>
                    {order.vendorName}
                  </Text>
                  <Ionicons name="refresh-circle" size={20} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.reorderItems} numberOfLines={1}>
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </Text>
                <Text style={styles.reorderPrice}>{formatCurrency(order.total)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Campus Kitchens Section Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Campus Kitchens</Text>
        <Text style={styles.sectionHint}>
          {filteredVendors.length} available
        </Text>
      </View>
    </View>
  );

  const dataToRender: (VendorListItemDto | null)[] = isLoading
    ? [null, null, null]
    : filteredVendors;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="FoodTech"
        subtitle="Workplace Dining"
        showBack={false}
        showProfile={true}
      />

      <FlatList
        data={dataToRender}
        renderItem={({ item }) =>
          item ? (
            <RestaurantCard
              vendor={item}
              onPress={() => router.push(`/employee/vendor-detail?id=${item.id}`)}
            />
          ) : (
            renderSkeleton()
          )
        }
        keyExtractor={(item, index) => (item ? item.id : `skeleton-${index}`)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary.DEFAULT]}
            tintColor={colors.primary.DEFAULT}
          />
        }
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={headerComponent}
        ListEmptyComponent={
          isError ? (
            <EmptyState
              tone="error"
              icon="alert-circle-outline"
              title="Could not load kitchens"
              subtitle="Pull down to refresh or check your network connection."
              actionLabel="Retry"
              onAction={() => refetchVendors()}
            />
          ) : !isLoading ? (
            <EmptyState
              icon="restaurant-outline"
              title={searchQuery ? 'No matching kitchens' : 'No kitchens available'}
              subtitle={
                searchQuery
                  ? 'Try clearing your search or switching filters.'
                  : 'Check back soon for active cafeteria counters.'
              }
              actionLabel={searchQuery || filter !== 'all' ? 'Reset Filters' : undefined}
              onAction={
                searchQuery || filter !== 'all'
                  ? () => {
                    setSearchQuery('');
                    setFilter('all');
                  }
                  : undefined
              }
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing['2xl'],
    gap: spacing.sm + 2,
  },
  headerBlock: {
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  welcomeCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: 6,
    ...shadows.xs,
  },
  windowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  windowBadgeText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    color: colors.primary.DEFAULT,
  },
  greetingText: {
    fontFamily: typography.sansBold,
    fontSize: 22,
    color: colors.text.primary,
    marginTop: 2,
  },
  welcomeSubtitle: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
  },
  activeOrderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.sm,
  },
  activeOrderBannerReady: {
    backgroundColor: colors.primaryLight,
  },
  activeOrderLeft: {
    flex: 1,
    gap: 4,
  },
  activeOrderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeOrderNum: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
    color: colors.text.secondary,
    fontVariant: ['tabular-nums'],
  },
  activeOrderVendor: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  activeOrderAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.primary.DEFAULT,
  },
  activeOrderActionText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
    color: colors.primary.foreground,
  },
  activeOrderActionTextReady: {
    color: colors.primary.foreground,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.strong,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.primary,
  },
  filterRow: {
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  filterPillActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  filterPillText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  filterPillTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.foreground,
  },
  reorderSection: {
    gap: 8,
  },
  reorderList: {
    gap: spacing.sm,
  },
  reorderCard: {
    width: 210,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: 12,
    gap: 4,
    ...shadows.xs,
  },
  reorderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  reorderVendor: {
    flex: 1,
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  reorderItems: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  reorderPrice: {
    fontFamily: typography.sansBold,
    fontSize: 13,
    color: colors.primary.DEFAULT,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 17,
    color: colors.text.primary,
  },
  sectionHint: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  skeletonCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  skeletonContent: {
    flex: 1,
    gap: 8,
  },
});
