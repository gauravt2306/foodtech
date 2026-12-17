import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Linking,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { employeeApi } from '@/services/employee';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { CTAButton } from '@/components/ui/CTAButton';
import { AppHeader } from '@/components/ui/AppHeader';
import { formatCurrency } from '@/utils/formatters';
import { colors, spacing, radius, typography } from '@/constants/colors';

const VPA_SUFFIXES = ['@okicici', '@ybl', '@paytm', '@oksbi'];

export default function PaymentScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { orderId, amount, orderNumber } = useLocalSearchParams<{
    orderId: string;
    amount: string;
    orderNumber: string;
  }>();

  const [upiVpa, setUpiVpa] = React.useState('');
  const [initiated, setInitiated] = React.useState(false);

  const totalAmount = parseInt(amount || '0', 10);

  const paymentMutation = useMutation({
    mutationFn: (vpa: string) => employeeApi.initiateUpiPayment(orderId!, vpa),
    onSuccess: async (response) => {
      setInitiated(true);
      queryClient.invalidateQueries({ queryKey: ['orderDetail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });

      try {
        const canOpen = await Linking.canOpenURL(response.upiDeepLink);
        if (canOpen) {
          await Linking.openURL(response.upiDeepLink);
        }
      } catch {
        // On web/emulator without a UPI app installed, user proceeds to Order Detail
      }
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        error?.message ||
        'Failed to initiate UPI payment.';
      Alert.alert('Payment Error', message);
    },
  });

  const handlePay = () => {
    const trimmed = upiVpa.trim();
    if (!trimmed || !trimmed.includes('@')) {
      Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID (e.g., alex@okicici).');
      return;
    }
    if (!orderId) return;
    paymentMutation.mutate(trimmed);
  };

  const appendSuffix = (suffix: string) => {
    const localPart = upiVpa.split('@')[0].trim() || 'employee';
    setUpiVpa(`${localPart}${suffix}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="UPI Payment" subtitle={`Order ${orderNumber || ''}`} showBack={true} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Card padding="lg" elevation={2} style={styles.amountCard}>
          <Text style={styles.amountLabel}>AMOUNT DUE</Text>
          <Text style={styles.amountValue}>{formatCurrency(totalAmount)}</Text>
          <View style={styles.secureRow}>
            <Ionicons name="lock-closed-outline" size={14} color={colors.primary.DEFAULT} />
            <Text style={styles.secureText}>256-bit Encrypted UPI Intent</Text>
          </View>
        </Card>

        {initiated ? (
          <Card padding="lg" elevation={1} style={styles.initiatedCard}>
            <View style={styles.initiatedIcon}>
              <Ionicons name="checkmark-circle" size={42} color={colors.success.DEFAULT} />
            </View>
            <Text style={styles.initiatedTitle}>Payment Request Sent</Text>
            <Text style={styles.initiatedSub}>
              Complete the approval in your UPI app, then track your order status and pickup QR pass.
            </Text>
            <CTAButton
              size="lg"
              fullWidth
              onPress={() => router.replace(`/employee/order-detail?id=${orderId}`)}
            >
              View Order & Pickup Pass
            </CTAButton>
          </Card>
        ) : (
          <Card padding="lg" elevation={1} style={styles.formCard}>
            <Text style={styles.sectionTitle}>Enter Your UPI ID</Text>
            <Input
              label="UPI VPA"
              placeholder="name@okicici"
              autoCapitalize="none"
              autoCorrect={false}
              value={upiVpa}
              onChangeText={setUpiVpa}
              leftIcon={<Ionicons name="at-outline" size={18} color={colors.text.tertiary} />}
            />

            <View style={styles.suffixRow}>
              {VPA_SUFFIXES.map((suffix) => (
                <TouchableOpacity
                  key={suffix}
                  style={styles.suffixChip}
                  onPress={() => appendSuffix(suffix)}
                >
                  <Text style={styles.suffixText}>{suffix}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.appsNote}>
              <Ionicons name="information-circle-outline" size={16} color={colors.text.tertiary} />
              <Text style={styles.appsNoteText}>
                Supports Google Pay, PhonePe, Paytm, BHIM, and corporate UPI handles.
              </Text>
            </View>

            <CTAButton
              size="lg"
              fullWidth
              loading={paymentMutation.isPending}
              onPress={handlePay}
            >
              Pay {formatCurrency(totalAmount)} via UPI
            </CTAButton>

            <TouchableOpacity
              style={styles.laterBtn}
              onPress={() => router.replace(`/employee/order-detail?id=${orderId}`)}
            >
              <Text style={styles.laterBtnText}>View Order Status Instead</Text>
            </TouchableOpacity>
          </Card>
        )}
      </ScrollView>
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
  },
  amountCard: {
    alignItems: 'center',
    gap: 6,
  },
  amountLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.text.tertiary,
  },
  amountValue: {
    fontFamily: typography.sansBold,
    fontSize: 32,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    marginTop: 4,
  },
  secureText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.primary.DEFAULT,
  },
  formCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  suffixRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suffixChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  suffixText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  appsNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background.secondary,
    padding: 10,
    borderRadius: radius.md,
  },
  appsNoteText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  laterBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  laterBtnText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.secondary,
  },
  initiatedCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  initiatedIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.success.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initiatedTitle: {
    fontFamily: typography.sansBold,
    fontSize: 19,
    color: colors.text.primary,
  },
  initiatedSub: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
