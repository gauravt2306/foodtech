import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { vendorApi, Order } from '@/services/vendor';
import { AppHeader } from '@/components/ui/AppHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StatusStepper } from '@/components/ui/StatusStepper';
import { DietaryIndicator } from '@/components/ui/DietaryIndicator';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { getStatusConfig, getNextStatus, getNextStatusLabel, OrderStatus } from '@/constants/orderStatus';
import { colors, spacing, typography } from '@/constants/colors';

export default function VendorOrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();

  const { data: order, isLoading, isError, refetch } = useQuery<Order>({
    queryKey: ['vendor-order', id],
    queryFn: () => vendorApi.getOrder(id!),
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: Order['status']) => vendorApi.updateOrderStatus(id!, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-order', id] });
      queryClient.invalidateQueries({ queryKey: ['vendor-orders'] });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update status';
      Alert.alert('Error', message);
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Order Details" showBack={true} />
        <View style={styles.skeletonWrap}>
          <Skeleton variant="card" height={120} />
          <Skeleton variant="card" height={180} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !order) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Order Details" showBack={true} />
        <EmptyState
          tone="error"
          icon="alert-circle-outline"
          title="Order not found"
          subtitle="Could not load order details."
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  const statusConfig = getStatusConfig(order.status as OrderStatus);
  const nextStatus = getNextStatus(order.status as OrderStatus);
  const nextLabel = getNextStatusLabel(order.status as OrderStatus);
  const normalizedStatus = order.status?.toLowerCase();
  const isReady = normalizedStatus === 'ready';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title={order.orderNumber} subtitle="Kitchen Ticket" showBack={true} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Card padding="md" elevation={1}>
          <View style={styles.topRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.orderNum}>{order.orderNumber}</Text>
              <Text style={styles.orderTime}>{formatDateTime(order.createdAt)}</Text>
            </View>
            <Badge variant={statusConfig.variant} size="md">
              {statusConfig.label}
            </Badge>
          </View>

          <View style={styles.stepperWrap}>
            <StatusStepper status={order.status as OrderStatus} />
          </View>
        </Card>

        {order.specialInstructions ? (
          <Card padding="md" elevation={1} style={styles.noteCard}>
            <View style={styles.noteHeader}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.warning.dark} />
              <Text style={styles.noteTitle}>Special Instructions</Text>
            </View>
            <Text style={styles.noteBody}>{order.specialInstructions}</Text>
          </Card>
        ) : null}

        <Card padding="md" elevation={1}>
          <Text style={styles.sectionTitle}>Items ({order.items?.length || 0})</Text>
          <View style={styles.itemsList}>
            {order.items?.map((item, idx) => (
              <View key={`${item.menuItemId}-${idx}`} style={styles.itemRow}>
                <DietaryIndicator dietType={item.dietType || 'veg'} showLabel={false} />
                <Text style={styles.itemQty}>{item.quantity}×</Text>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemPrice}>
                  {formatCurrency(item.price * item.quantity)}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Payment</Text>
            <Text style={styles.billVal}>
              {order.paymentMethod} • {order.paymentStatus.toUpperCase()}
            </Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal}>{formatCurrency(order.total)}</Text>
          </View>
        </Card>

        <View style={styles.actionsBlock}>
          {isReady ? (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              leftIcon={<Ionicons name="qr-code-outline" size={18} color={colors.primary.foreground} />}
              onPress={() => router.push(`/vendor/qr-scanner?orderId=${order.id}`)}
            >
              Scan Customer QR for Handoff
            </Button>
          ) : nextStatus ? (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={updateStatusMutation.isPending}
              onPress={() => updateStatusMutation.mutate(nextStatus)}
            >
              {nextLabel}
            </Button>
          ) : null}

          {['pending', 'confirmed', 'preparing'].includes(normalizedStatus) && (
            <Button
              variant="danger"
              size="md"
              fullWidth
              onPress={() =>
                Alert.alert('Cancel Order', 'Cancel this order?', [
                  { text: 'Keep Order', style: 'cancel' },
                  {
                    text: 'Cancel Order',
                    style: 'destructive',
                    onPress: () => updateStatusMutation.mutate('cancelled'),
                  },
                ])
              }
            >
              Cancel Order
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNum: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  orderTime: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  stepperWrap: {
    marginTop: spacing.md,
  },
  noteCard: {
    backgroundColor: colors.warning.bg,
    borderColor: colors.warning.border,
    gap: 6,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteTitle: {
    fontFamily: typography.sansBold,
    fontSize: 13,
    color: colors.warning.dark,
  },
  noteBody: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.primary,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: spacing.sm + 2,
  },
  itemsList: {
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemQty: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.secondary,
    minWidth: 24,
  },
  itemName: {
    flex: 1,
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.text.primary,
  },
  itemPrice: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.default,
    marginVertical: 12,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  billLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
  },
  billVal: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.primary,
  },
  totalLabel: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  totalVal: {
    fontFamily: typography.sansBold,
    fontSize: 17,
    color: colors.primary.DEFAULT,
    fontVariant: ['tabular-nums'],
  },
  actionsBlock: {
    gap: spacing.sm,
  },
});
