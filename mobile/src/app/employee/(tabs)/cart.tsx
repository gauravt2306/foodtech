import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCartStore } from '@/store/cartStore';
import { formatCurrency } from '@/utils/formatters';
import { AppHeader } from '@/components/ui/AppHeader';
import { QuantitySelector } from '@/components/ui/QuantitySelector';
import { CTAButton } from '@/components/ui/CTAButton';
import { DietaryIndicator } from '@/components/ui/DietaryIndicator';
import { EmptyState } from '@/components/ui/EmptyState';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

export default function CartScreen() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.subtotal);
  const tax = useCartStore((state) => state.tax);
  const total = useCartStore((state) => state.total);
  const clearCart = useCartStore((state) => state.clearCart);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);

  const handleClearBag = () => {
    Alert.alert('Clear Bag', 'Remove all items from your bag?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearCart },
    ]);
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Your Bag" subtitle="Order Review" showBack={false} />
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="bag-handle-outline"
            title="Your bag is empty"
            subtitle="Explore campus kitchens and add meals for quick counter pickup."
            actionLabel="Browse Kitchens"
            onAction={() => router.replace('/employee/(tabs)/home')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="Your Bag"
        subtitle={`${items.reduce((sum, i) => sum + i.quantity, 0)} items`}
        showBack={false}
        rightElement={
          <TouchableOpacity onPress={handleClearBag} style={styles.clearAction}>
            <Text style={styles.clearActionText}>Clear</Text>
          </TouchableOpacity>
        }
      />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.cartItem}>
            {item.imageUrl ? (
              <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
            ) : (
              <View style={styles.placeholderImage}>
                <Ionicons name="fast-food-outline" size={20} color={colors.primary.DEFAULT} />
              </View>
            )}

            <View style={styles.itemDetails}>
              <DietaryIndicator dietType={item.dietType} showLabel={false} />
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.itemPrice}>
                {formatCurrency(item.price)} × {item.quantity} ={' '}
                <Text style={styles.itemLineTotal}>{formatCurrency(item.price * item.quantity)}</Text>
              </Text>
            </View>

            <View style={styles.itemControls}>
              <QuantitySelector
                size="sm"
                value={item.quantity}
                min={0}
                onIncrement={() => updateQuantity(item.id, item.quantity + 1)}
                onDecrement={() => updateQuantity(item.id, item.quantity - 1)}
              />
              <TouchableOpacity
                onPress={() => removeItem(item.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={16} color={colors.error.DEFAULT} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Bill Summary</Text>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Item Subtotal</Text>
              <Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>GST (5%)</Text>
              <Text style={styles.summaryValue}>{formatCurrency(tax)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Counter Pickup Fee</Text>
              <Text style={styles.freeValue}>FREE</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
            </View>

            <View style={styles.pickupNotice}>
              <Ionicons name="shield-checkmark-outline" size={15} color={colors.primary.DEFAULT} />
              <Text style={styles.pickupNoticeText}>
                You will receive a counter QR pickup pass after placing the order
              </Text>
            </View>

            <CTAButton
              size="lg"
              fullWidth
              onPress={() => router.push('/employee/checkout')}
              rightIcon={<Ionicons name="arrow-forward" size={18} color={colors.primary.foreground} />}
              style={styles.checkoutBtn}
            >
              Proceed to Checkout • {formatCurrency(total)}
            </CTAButton>
          </View>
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
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  clearAction: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.error.bg,
  },
  clearActionText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
    color: colors.error.DEFAULT,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
    gap: spacing.sm + 2,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm + 4,
    ...shadows.xs,
  },
  itemImage: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
  },
  placeholderImage: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontFamily: typography.sansSemiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  itemPrice: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
    fontVariant: ['tabular-nums'],
  },
  itemLineTotal: {
    fontFamily: typography.sansSemiBold,
    color: colors.text.primary,
  },
  itemControls: {
    alignItems: 'flex-end',
    gap: 8,
  },
  summaryCard: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: 10,
    ...shadows.xs,
  },
  summaryTitle: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.secondary,
  },
  summaryValue: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  freeValue: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.success.DEFAULT,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.default,
    marginVertical: 4,
  },
  totalLabel: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  totalValue: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.primary.DEFAULT,
    fontVariant: ['tabular-nums'],
  },
  pickupNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: 10,
    marginTop: 4,
  },
  pickupNoticeText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.primary.dark,
  },
  checkoutBtn: {
    marginTop: 6,
  },
});
