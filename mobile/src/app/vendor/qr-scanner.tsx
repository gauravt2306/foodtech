import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  PermissionsAndroid,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { vendorApi } from '@/services/vendor';
import { AppHeader } from '@/components/ui/AppHeader';
import { CTAButton } from '@/components/ui/CTAButton';
import { colors, spacing, radius, typography } from '@/constants/colors';

export default function QRScannerScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ orderId?: string }>();
  const orderId = params.orderId;

  const [manualPermission, setManualPermission] = useState<boolean | null>(null);
  const [scanning, setScanning] = useState(true);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [permissionStatus, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const hasPermission =
    manualPermission !== null
      ? manualPermission
      : permissionStatus?.status === 'granted'
      ? true
      : permissionStatus?.status === 'denied'
      ? false
      : null;

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera Permission',
          message: 'FoodTech needs camera access to scan customer QR pickup passes.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      setManualPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
    } else {
      const { status } = await requestPermission();
      setManualPermission(status === 'granted');
    }
  };

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (!scanning || processing || !result?.data) return;

    const qrToken = result.data.trim();
    if (!qrToken || qrToken === lastScanned) return;

    setProcessing(true);
    setLastScanned(qrToken);
    setScanning(false);

    try {
      if (orderId) {
        await vendorApi.handoffOrder(orderId, qrToken);
        queryClient.invalidateQueries({ queryKey: ['vendor-orders'] });
        queryClient.invalidateQueries({ queryKey: ['vendor-order', orderId] });
        Alert.alert('Handoff Complete', 'Order verified and marked completed.', [
          { text: 'Done', onPress: () => router.back() },
        ]);
      } else {
        Alert.alert('QR Token Scanned', 'Open the matching ready order to verify handoff.', [
          {
            text: 'Scan Another',
            onPress: () => {
              setScanning(true);
              setProcessing(false);
              setLastScanned(null);
            },
          },
          { text: 'Back to Queue', onPress: () => router.back() },
        ]);
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Invalid or expired QR pickup pass.';
      Alert.alert('Verification Failed', message, [
        {
          text: 'Try Again',
          onPress: () => {
            setScanning(true);
            setProcessing(false);
            setLastScanned(null);
          },
        },
      ]);
    }
  };

  const openSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };

  if (hasPermission === null || hasPermission === false) {
    const denied = hasPermission === false;
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="QR Pickup Scanner" subtitle="Order Handoff" showBack={true} />
        <View style={styles.permissionContainer}>
          <View style={styles.permissionIcon}>
            <Ionicons
              name="camera-outline"
              size={34}
              color={denied ? colors.error.DEFAULT : colors.primary.DEFAULT}
            />
          </View>
          <Text style={styles.permissionTitle}>
            {denied ? 'Camera Access Denied' : 'Camera Permission Required'}
          </Text>
          <Text style={styles.permissionText}>
            {denied
              ? 'Enable camera access in system settings to verify customer pickup QR passes.'
              : 'Allow camera access to scan customer QR pickup passes at the counter.'}
          </Text>
          <CTAButton onPress={denied ? openSettings : requestCameraPermission}>
            {denied ? 'Open Settings' : 'Grant Camera Access'}
          </CTAButton>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="QR Pickup Scanner"
        subtitle={orderId ? 'Verify Counter Handoff' : 'Quick Scan'}
        showBack={true}
      />

      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          flash={torchOn ? 'on' : 'off'}
          onBarcodeScanned={handleBarcodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        />

        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>Align the employee’s pickup QR inside the frame</Text>
        </View>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlBtn, torchOn && styles.controlBtnActive]}
          onPress={() => setTorchOn((prev) => !prev)}
          disabled={processing}
        >
          <Ionicons
            name={torchOn ? 'flash' : 'flash-off-outline'}
            size={18}
            color={torchOn ? colors.primary.foreground : colors.primary.DEFAULT}
          />
          <Text style={[styles.controlBtnText, torchOn && styles.controlBtnTextActive]}>
            {torchOn ? 'Flash On' : 'Flash'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlBtn}
          onPress={() => {
            setScanning(true);
            setLastScanned(null);
            setProcessing(false);
          }}
          disabled={processing}
        >
          <Ionicons name="refresh" size={18} color={colors.primary.DEFAULT} />
          <Text style={styles.controlBtnText}>Rescan</Text>
        </TouchableOpacity>
      </View>

      {processing && (
        <View style={styles.processingOverlay}>
          <View style={styles.processingCard}>
            <Ionicons name="hourglass-outline" size={28} color={colors.primary.DEFAULT} />
            <Text style={styles.processingText}>Verifying pickup pass...</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  permissionIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 19,
    color: colors.text.primary,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: colors.background.inverse,
    position: 'relative',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  scanFrame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: colors.primary.light,
    borderRadius: radius.xl,
    marginBottom: spacing.lg,
    backgroundColor: 'transparent',
  },
  scanText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.inverse,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface.DEFAULT,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  controlBtnActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  controlBtnText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.primary.DEFAULT,
  },
  controlBtnTextActive: {
    color: colors.primary.foreground,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.surface.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  processingCard: {
    backgroundColor: colors.surface.DEFAULT,
    padding: spacing.xl,
    borderRadius: radius.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  processingText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
});
