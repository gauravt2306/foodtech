import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { employeeApi, OrderItem } from '@/services/employee';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { QRCodeDisplay } from '@/components/ui/QRCodeDisplay';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppHeader } from '@/components/ui/AppHeader';
import { CTAButton } from '@/components/ui/CTAButton';
import { StatusStepper } from '@/components/ui/StatusStepper';
import { DietaryIndicator } from '@/components/ui/DietaryIndicator';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency, formatDateTime, formatTime } from '@/utils/formatters';
import { getStatusConfig, getStatusInfo, OrderStatus } from '@/constants/orderStatus';
import { colors, spacing, radius, typography } from '@/constants/colors';

export default function OrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['orderDetail', id],
    queryFn: () => employeeApi.getOrder(id!),
    enabled: !!id,
    staleTime: 10 * 1000,
    refetchInterval: (query) => {
      const o = query.state.data;
      if (o && ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status?.toLowerCase())) {
        return 10 * 1000;
      }
      return false;
    },
  });

  const [showQRModal, setShowQRModal] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Order Details" showBack={true} />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Skeleton variant="card" height={120} />
          <Skeleton variant="card" height={100} />
          <Skeleton variant="card" height={200} />
        </ScrollView>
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
          subtitle="Pull to refresh or return to your orders."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const statusConfig = getStatusConfig(order.status as OrderStatus);
  const statusInfo = getStatusInfo(order.status as OrderStatus);
  const normalizedStatus = order.status?.toLowerCase();
  const isReady = normalizedStatus === 'ready';
  const canPay =
    order.paymentMethod?.toLowerCase() === 'upi' && order.paymentStatus?.toLowerCase() === 'pending';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title={order.orderNumber}
        subtitle={order.vendorName || 'Order Details'}
        showBack={true}
      />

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
        {/* Live Status & Stepper Card */}
        <Card padding="md" elevation={1}>
          <View style={styles.statusTopRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.vendorHeading} numberOfLines={2}>{order.vendorName}</Text>
              <Text style={styles.placedAt}>Placed {formatDateTime(order.createdAt)}</Text>
            </View>
            <Badge variant={statusConfig.variant} size="md">
              {statusConfig.label}
            </Badge>
          </View>

          <Text style={styles.statusDesc}>{statusInfo.description}</Text>

          <View style={styles.stepperWrap}>
            <StatusStepper status={order.status as OrderStatus} />
          </View>
        </Card>

        {/* Inline Express Pickup QR Pass when Ready */}
        {isReady && order.qrCodeData ? (
          <View style={styles.inlineQrSection}>
            <QRCodeDisplay
              data={order.qrCodeData}
              size={200}
              orderNumber={order.orderNumber}
              onRefresh={refetch}
            />
          </View>
        ) : null}

        {/* Pending UPI Payment Prompt */}
        {canPay && (
          <Card padding="md" elevation={1} style={styles.payPromptCard}>
            <View style={styles.payPromptRow}>
              <Ionicons name="card-outline" size={22} color={colors.warning.DEFAULT} />
              <View style={styles.payPromptText}>
                <Text style={styles.payPromptTitle}>UPI Payment Pending</Text>
                <Text style={styles.payPromptSub}>
                  Complete payment of {formatCurrency(order.total)} before pickup
                </Text>
              </View>
            </View>
            <CTAButton
              size="md"
              fullWidth
              onPress={() =>
                router.push(
                  `/employee/payment?orderId=${order.id}&amount=${order.total}&orderNumber=${order.orderNumber}`
                )
              }
            >
              Pay Now via UPI
            </CTAButton>
          </Card>
        )}

        {/* Pickup & Notes */}
        {(order.pickupTime || order.specialInstructions) && (
          <Card padding="md" elevation={1} style={styles.metaCard}>
            {order.pickupTime && (
              <View style={styles.metaRow}>
                <Ionicons name="time-outline" size={18} color={colors.primary.DEFAULT} />
                <View>
                  <Text style={styles.metaLabel}>Scheduled Pickup</Text>
                  <Text style={styles.metaValue}>{formatTime(order.pickupTime)}</Text>
                </View>
              </View>
            )}
            {order.specialInstructions ? (
              <View style={styles.metaRow}>
                <Ionicons name="chatbox-ellipses-outline" size={18} color={colors.primary.DEFAULT} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.metaLabel}>Kitchen Note</Text>
                  <Text style={styles.metaValue}>{order.specialInstructions}</Text>
                </View>
              </View>
            ) : null}
          </Card>
        )}

        {/* Items & Receipt */}
        <Card padding="md" elevation={1}>
          <Text style={styles.sectionTitle}>Items</Text>
          <View style={styles.itemsList}>
            {order.items?.map((item: OrderItem, idx: number) => (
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
            <Text style={styles.billLabel}>Subtotal</Text>
            <Text style={styles.billVal}>{formatCurrency(order.subtotal)}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>GST (5%)</Text>
            <Text style={styles.billVal}>{formatCurrency(order.taxAmount)}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Payment ({order.paymentMethod})</Text>
            <Text style={styles.billVal}>{order.paymentStatus.toUpperCase()}</Text>
          </View>
          <View style={[styles.billRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal}>{formatCurrency(order.total)}</Text>
          </View>
        </Card>

        {order.qrCodeData && !isReady && (
          <TouchableOpacity
            style={styles.qrPreviewBtn}
            onPress={() => {
              if (normalizedStatus === 'cancelled') {
                Alert.alert('Cancelled', 'QR pickup pass is unavailable for cancelled orders.');
                return;
              }
              setShowQRModal(true);
            }}
          >
            <Ionicons name="qr-code-outline" size={18} color={colors.primary.DEFAULT} />
            <Text style={styles.qrPreviewText}>Preview Counter Pickup QR</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <Modal visible={showQRModal} onClose={() => setShowQRModal(false)} size="md">
        <View style={styles.modalContent}>
          <QRCodeDisplay
            data={order.qrCodeData || ''}
            size={210}
            orderNumber={order.orderNumber}
          />
          <CTAButton variant="outline" size="sm" onPress={() => setShowQRModal(false)}>
            Close
          </CTAButton>
        </View>
      </Modal>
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
  statusTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  vendorHeading: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  placedAt: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  statusDesc: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  stepperWrap: {
    marginTop: spacing.md,
  },
  inlineQrSection: {
    alignItems: 'center',
  },
  payPromptCard: {
    borderColor: colors.warning.border,
    backgroundColor: colors.warning.bg,
    gap: spacing.sm + 4,
  },
  payPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  payPromptText: {
    flex: 1,
    gap: 2,
  },
  payPromptTitle: {
    fontFamily: typography.sansBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  payPromptSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  metaCard: {
    gap: spacing.sm + 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaLabel: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    textTransform: 'uppercase',
    color: colors.text.tertiary,
  },
  metaValue: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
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
    minWidth: 22,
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
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    marginTop: 4,
    marginBottom: 0,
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
  qrPreviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  qrPreviewText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.primary.DEFAULT,
  },
  modalContent: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
});
