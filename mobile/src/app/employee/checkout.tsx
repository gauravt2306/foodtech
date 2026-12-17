import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useCartStore } from '@/store/cartStore';
import { employeeApi, CreateOrderInput } from '@/services/employee';
import { AppHeader } from '@/components/ui/AppHeader';
import { Card } from '@/components/ui/Card';
import { CTAButton } from '@/components/ui/CTAButton';
import { DietaryIndicator } from '@/components/ui/DietaryIndicator';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/utils/formatters';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

const PICKUP_SLOTS = [
  { key: 'asap', label: 'ASAP', sublabel: '~15 mins', minutes: 15 },
  { key: '30m', label: 'In 30 min', sublabel: 'Express slot', minutes: 30 },
  { key: '45m', label: 'In 45 min', sublabel: 'Scheduled', minutes: 45 },
  { key: '60m', label: 'In 1 hour', sublabel: 'Scheduled', minutes: 60 },
] as const;

const PAYMENT_METHODS = [
  {
    value: 'Upi' as const,
    label: 'UPI Instant Pay',
    sublabel: 'Google Pay, PhonePe, BHIM or any UPI ID',
    icon: 'phone-portrait-outline' as const,
  },
  {
    value: 'Cash' as const,
    label: 'Pay at Counter',
    sublabel: 'Settle with cash or card at pickup',
    icon: 'wallet-outline' as const,
  },
] as const;

export default function CheckoutScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { items, subtotal, tax, total, clearCart } = useCartStore();

  const [selectedSlot, setSelectedSlot] = React.useState<(typeof PICKUP_SLOTS)[number]['key']>('asap');
  const [paymentMethod, setPaymentMethod] = React.useState<'Upi' | 'Cash'>('Upi');
  const [specialInstructions, setSpecialInstructions] = React.useState('');

  const vendorId = items[0]?.vendorId || '';

  const checkoutMutation = useMutation({
    mutationFn: (payload: CreateOrderInput) => employeeApi.createOrder(payload),
    onSuccess: (order) => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (paymentMethod === 'Upi') {
        router.replace(
          `/employee/payment?orderId=${order.orderId}&amount=${order.total}&orderNumber=${order.orderNumber}`
        );
      } else {
        router.replace(`/employee/order-detail?id=${order.orderId}`);
      }
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        error?.message ||
        'Failed to place order. Please try again.';
      Alert.alert('Checkout Failed', message);
    },
  });

  const handlePlaceOrder = () => {
    if (items.length === 0 || !vendorId) return;
    const slot = PICKUP_SLOTS.find((s) => s.key === selectedSlot) || PICKUP_SLOTS[0];
    const pickupIso = new Date(Date.now() + slot.minutes * 60 * 1000).toISOString();

    checkoutMutation.mutate({
      vendorId,
      items: items.map((item) => ({ menuItemId: item.menuItemId, quantity: item.quantity })),
      paymentMethod,
      pickupTime: pickupIso,
      specialInstructions: specialInstructions.trim() || undefined,
    });
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Checkout" showBack={true} />
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="bag-handle-outline"
            title="Your bag is empty"
            subtitle="Add meals from a campus kitchen before checking out."
            actionLabel="Browse Kitchens"
            onAction={() => router.replace('/employee/(tabs)/home')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="Checkout" subtitle="Confirm Pickup & Payment" showBack={true} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Pickup Time Selection */}
          <Card padding="md" elevation={1}>
            <View style={styles.sectionHeader}>
              <Ionicons name="time-outline" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.sectionTitle}>Pickup Window</Text>
            </View>
            <View style={styles.slotGrid}>
              {PICKUP_SLOTS.map((slot) => {
                const active = selectedSlot === slot.key;
                return (
                  <TouchableOpacity
                    key={slot.key}
                    style={[styles.slotCard, active && styles.slotCardActive]}
                    onPress={() => setSelectedSlot(slot.key)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.slotLabel, active && styles.slotLabelActive]}>
                      {slot.label}
                    </Text>
                    <Text style={[styles.slotSub, active && styles.slotSubActive]}>
                      {slot.sublabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* Payment Method */}
          <Card padding="md" elevation={1}>
            <View style={styles.sectionHeader}>
              <Ionicons name="card-outline" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.sectionTitle}>Payment Method</Text>
            </View>
            <View style={styles.paymentList}>
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm.value;
                return (
                  <TouchableOpacity
                    key={pm.value}
                    style={[styles.paymentOption, active && styles.paymentOptionActive]}
                    onPress={() => setPaymentMethod(pm.value)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.paymentIcon, active && styles.paymentIconActive]}>
                      <Ionicons
                        name={pm.icon}
                        size={20}
                        color={active ? colors.primary.DEFAULT : colors.text.secondary}
                      />
                    </View>
                    <View style={styles.paymentInfo}>
                      <Text style={styles.paymentLabel}>{pm.label}</Text>
                      <Text style={styles.paymentSub}>{pm.sublabel}</Text>
                    </View>
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active && <View style={styles.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* Kitchen Instructions */}
          <Card padding="md" elevation={1}>
            <View style={styles.sectionHeader}>
              <Ionicons name="chatbox-ellipses-outline" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.sectionTitle}>Kitchen & Allergy Notes</Text>
            </View>
            <TextInput
              style={styles.notesInput}
              placeholder="e.g., No peanuts, pack cutlery, less spicy..."
              placeholderTextColor={colors.text.muted}
              value={specialInstructions}
              onChangeText={setSpecialInstructions}
              multiline
              maxLength={240}
            />
          </Card>

          {/* Order Items & Receipt */}
          <Card padding="md" elevation={1}>
            <View style={styles.sectionHeader}>
              <Ionicons name="receipt-outline" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.sectionTitle}>Order Summary ({items.length})</Text>
            </View>

            <View style={styles.itemsList}>
              {items.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  <DietaryIndicator dietType={item.dietType} showLabel={false} />
                  <Text style={styles.itemQty}>{item.quantity}×</Text>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemPrice}>
                    {formatCurrency(item.price * item.quantity)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.divider} />

            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Subtotal</Text>
              <Text style={styles.billVal}>{formatCurrency(subtotal)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>GST (5%)</Text>
              <Text style={styles.billVal}>{formatCurrency(tax)}</Text>
            </View>
            <View style={[styles.billRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalVal}>{formatCurrency(total)}</Text>
            </View>
          </Card>
        </ScrollView>

        {/* Bottom Sticky Submit */}
        <View style={styles.footer}>
          <CTAButton
            size="lg"
            fullWidth
            loading={checkoutMutation.isPending}
            onPress={handlePlaceOrder}
          >
            {paymentMethod === 'Upi'
              ? `Place Order & Pay • ${formatCurrency(total)}`
              : `Confirm Counter Order • ${formatCurrency(total)}`}
          </CTAButton>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  flex: {
    flex: 1,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm + 4,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  slotCard: {
    width: '48%',
    backgroundColor: colors.background.secondary,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    padding: 12,
    gap: 2,
  },
  slotCardActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary.DEFAULT,
  },
  slotLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  slotLabelActive: {
    color: colors.primary.DEFAULT,
  },
  slotSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  slotSubActive: {
    color: colors.primary.dark,
  },
  paymentList: {
    gap: spacing.sm,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.background.secondary,
  },
  paymentOptionActive: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primaryLight,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surface.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentIconActive: {
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  paymentInfo: {
    flex: 1,
    gap: 2,
  },
  paymentLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  paymentSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border.strong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioActive: {
    borderColor: colors.primary.DEFAULT,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary.DEFAULT,
  },
  notesInput: {
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.strong,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 74,
    textAlignVertical: 'top',
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.primary,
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
  footer: {
    backgroundColor: colors.surface.DEFAULT,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    padding: spacing.md,
    ...shadows.sm,
  },
});
