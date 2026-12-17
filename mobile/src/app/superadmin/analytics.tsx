import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { superadminApi, Analytics, OrderAnalytics, RevenueAnalytics, VendorPerformance } from '@/services/superadmin';
import { Card } from '@/components/ui/Card';
import { AppHeader } from '@/components/ui/AppHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { BarChart, LineChart, StatCard } from '@/components/superadmin/AnalyticsCharts';
import { formatRupees, formatNumber, formatDate } from '@/utils/formatters';
import { getStatusColor } from '@/constants/orderStatus';
import { colors, spacing, radius, typography } from '@/constants/colors';

interface CombinedAnalytics {
  overview: Analytics;
  orders: OrderAnalytics;
  revenue: RevenueAnalytics;
  vendorPerformance: VendorPerformance;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 64;

export default function SuperAdminAnalyticsScreen() {
  const [dateRange, setDateRange] = React.useState<'7d' | '30d' | '90d'>('7d');
  const [refreshing, setRefreshing] = React.useState(false);
  const [anchorNow] = React.useState(() => Date.now());

  const rangeFrom = React.useMemo(() => {
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
    return new Date(anchorNow - days * 24 * 60 * 60 * 1000).toISOString();
  }, [dateRange, anchorNow]);

  const rangeTo = React.useMemo(() => new Date(anchorNow).toISOString(), [anchorNow]);

  const { data: overviewData, isLoading: overviewLoading, isError: overviewError, refetch: refetchOverview } = useQuery({
    queryKey: ['superadmin-analytics-overview'],
    queryFn: () => superadminApi.getAnalytics(),
    staleTime: 60 * 1000,
  });

  const { data: ordersData, isLoading: ordersLoading, isError: ordersError, refetch: refetchOrders } = useQuery({
    queryKey: ['superadmin-analytics-orders', dateRange],
    queryFn: () => superadminApi.getOrderAnalytics({ from: rangeFrom, to: rangeTo }),
    staleTime: 60 * 1000,
  });

  const { data: revenueData, isLoading: revenueLoading, isError: revenueError, refetch: refetchRevenue } = useQuery({
    queryKey: ['superadmin-analytics-revenue', dateRange],
    queryFn: () => superadminApi.getRevenueAnalytics({ from: rangeFrom, to: rangeTo }),
    staleTime: 60 * 1000,
  });

  const { data: vendorPerformanceData, isLoading: vendorPerfLoading, isError: vendorPerfError, refetch: refetchVendorPerf } = useQuery({
    queryKey: ['superadmin-analytics-vendor-performance'],
    queryFn: () => superadminApi.getVendorPerformance(),
    staleTime: 60 * 1000,
  });

  const isLoading = overviewLoading || ordersLoading || revenueLoading || vendorPerfLoading;
  const isError = overviewError || ordersError || revenueError || vendorPerfError;

  const analytics: CombinedAnalytics | null =
    overviewData && ordersData && revenueData && vendorPerformanceData
      ? {
        overview: overviewData,
        orders: ordersData,
        revenue: revenueData,
        vendorPerformance: vendorPerformanceData,
      }
      : null;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchOverview(),
      refetchOrders(),
      refetchRevenue(),
      refetchVendorPerf(),
    ]);
    setRefreshing(false);
  };

  const DATE_RANGE_OPTIONS = [
    { value: '7d' as const, label: '7 Days' },
    { value: '30d' as const, label: '30 Days' },
    { value: '90d' as const, label: '90 Days' },
  ];

  const revenueByDay =
    analytics?.revenue?.dailyRevenue?.map((d) => ({
      label: formatDate(d.date).split(',')[0],
      value: d.revenue,
    })) || [];

  const ordersByDay =
    analytics?.orders?.dailyStats?.map((d) => ({
      label: formatDate(d.date).split(',')[0],
      value: d.totalOrders,
    })) || [];

  const ordersByStatus =
    analytics?.orders?.dailyStats?.reduce((acc: any[], d) => {
      Object.entries(d.byStatus || {}).forEach(([status, count]) => {
        const existing = acc.find((s) => s.key === status);
        if (existing) {
          existing.value += count;
        } else {
          acc.push({
            key: status,
            label: status.charAt(0).toUpperCase() + status.slice(1),
            value: count,
            color: getStatusColor(status as any),
          });
        }
      });
      return acc;
    }, []) || [];

  const revenueTrend =
    revenueByDay.length >= 2
      ? ((revenueByDay[revenueByDay.length - 1].value - revenueByDay[revenueByDay.length - 2].value) /
        (revenueByDay[revenueByDay.length - 2].value || 1)) *
      100
      : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="Analytics" subtitle="Revenue & Orders" showBack={false} />

      {isLoading ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.statsGrid}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} variant="card" height={100} style={{ width: '48.2%' }} />
            ))}
          </View>
          <Skeleton variant="card" height={240} />
        </ScrollView>
      ) : isError || !analytics ? (
        <EmptyState
          tone="error"
          icon="alert-circle-outline"
          title="Could not load analytics"
          subtitle="Pull down to refresh or retry."
          actionLabel="Retry"
          onAction={handleRefresh}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[colors.primary.DEFAULT]}
            />
          }
        >
          {/* Date Range Filter */}
          <View style={styles.dateRangeRow}>
            {DATE_RANGE_OPTIONS.map((opt) => {
              const active = dateRange === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.rangeChip, active && styles.rangeChipActive]}
                  onPress={() => setDateRange(opt.value)}
                >
                  <Text style={[styles.rangeChipText, active && styles.rangeChipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.statsGrid}>
            <StatCard
              label="Total Revenue"
              value={formatRupees(analytics.overview.totalRevenue || 0)}
              icon="cash-outline"
              color={colors.primary.DEFAULT}
              bgColor={colors.primaryLight}
              trend={{ value: Math.abs(revenueTrend), isPositive: revenueTrend >= 0 }}
            />
            <StatCard
              label="Total Orders"
              value={formatNumber(analytics.overview.totalOrders || 0)}
              icon="receipt-outline"
              color={colors.info.DEFAULT}
              bgColor={colors.info.bg}
            />
            <StatCard
              label="Paid Orders"
              value={formatNumber(analytics.overview.paidOrders || 0)}
              icon="checkmark-circle-outline"
              color={colors.success.DEFAULT}
              bgColor={colors.success.bg}
            />
            <StatCard
              label="Avg Order Value"
              value={formatRupees(analytics.revenue.averageOrderValue || 0)}
              icon="calculator-outline"
              color={colors.warning.DEFAULT}
              bgColor={colors.warning.bg}
            />
          </View>

          {revenueByDay.length > 0 && (
            <Card padding="md" elevation={1}>
              <Text style={styles.sectionTitle}>Revenue by Day</Text>
              <View style={{ width: CHART_WIDTH, alignSelf: 'center' }}>
                <BarChart
                  data={revenueByDay.slice(-7)}
                  title=""
                  color={colors.primary.DEFAULT}
                  formatValue={formatRupees}
                />
              </View>
            </Card>
          )}

          {ordersByDay.length > 0 && (
            <Card padding="md" elevation={1}>
              <Text style={styles.sectionTitle}>Orders by Day</Text>
              <View style={{ width: CHART_WIDTH, alignSelf: 'center' }}>
                <LineChart
                  data={ordersByDay.slice(-7)}
                  title=""
                  color={colors.info.DEFAULT}
                  formatValue={formatNumber}
                  fillColor={colors.info.DEFAULT}
                />
              </View>
            </Card>
          )}

          {ordersByStatus.length > 0 && (
            <Card padding="md" elevation={1}>
              <Text style={styles.sectionTitle}>Orders by Status</Text>
              <View style={{ width: CHART_WIDTH, alignSelf: 'center' }}>
                <BarChart
                  data={ordersByStatus}
                  title=""
                  color={colors.accent.DEFAULT}
                  formatValue={formatNumber}
                />
              </View>
            </Card>
          )}

          <Card padding="lg" elevation={1}>
            <Text style={styles.sectionTitle}>Top Vendors by Revenue</Text>
            <View style={styles.vendorList}>
              {analytics.vendorPerformance.vendors.slice(0, 5).map((vendor, index) => (
                <View key={vendor.vendorId} style={styles.vendorRow}>
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>#{index + 1}</Text>
                  </View>
                  <View style={styles.vendorInfo}>
                    <Text style={styles.vendorName}>{vendor.businessName}</Text>
                    <Text style={styles.vendorMeta}>
                      {formatNumber(vendor.totalOrders)} orders
                    </Text>
                  </View>
                  <Text style={styles.vendorRevenue}>{formatRupees(vendor.totalRevenue)}</Text>
                </View>
              ))}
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
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  dateRangeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rangeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.md,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
  },
  rangeChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  rangeChipText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.secondary,
  },
  rangeChipTextActive: {
    color: colors.primary.foreground,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm + 2,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  vendorList: {
    gap: spacing.sm,
  },
  vendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md,
    padding: 12,
  },
  rankBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontFamily: typography.sansBold,
    fontSize: 12,
    color: colors.primary.DEFAULT,
  },
  vendorInfo: {
    flex: 1,
    gap: 2,
  },
  vendorName: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  vendorMeta: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  vendorRevenue: {
    fontFamily: typography.sansBold,
    fontSize: 14,
    color: colors.primary.DEFAULT,
    fontVariant: ['tabular-nums'],
  },
});
