import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services/auth';
import { AppHeader } from '@/components/ui/AppHeader';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { colors, spacing, radius, typography } from '@/constants/colors';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const { showToast } = useToast();

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of FoodTech?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/Login');
        },
      },
    ]);
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      Alert.alert('Invalid Password', 'Enter your current password and a new password (8+ characters).');
      return;
    }
    setChangingPwd(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully', 'success');
    } catch (error: any) {
      const msg =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Could not update password.';
      Alert.alert('Error', msg);
    } finally {
      setChangingPwd(false);
    }
  };

  const role = user?.role?.toLowerCase() || 'employee';
  const roleLabel =
    role === 'superadmin' ? 'SuperAdmin' : role === 'vendor' ? 'Vendor' : 'Employee';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="Account" subtitle="Profile & Preferences" showBack={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Identity Card */}
        <Card padding="lg" elevation={1} style={styles.identityCard}>
          <View style={styles.avatarCircle}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person-outline" size={28} color={colors.primary.DEFAULT} />
            )}
          </View>
          <View style={styles.identityInfo}>
            <Text style={styles.name}>{user?.name || 'Employee'}</Text>
            <Text style={styles.email}>{user?.email || ''}</Text>
            <View style={styles.rolePill}>
              <Ionicons name="shield-checkmark-outline" size={12} color={colors.primary.DEFAULT} />
              <Text style={styles.roleText}>{roleLabel} Workspace</Text>
            </View>
          </View>
        </Card>

        {/* Quick Navigation */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>DINING & ORDERS</Text>
          <Card padding="none" elevation={1}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => router.push('/employee/(tabs)/orders')}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBox}>
                  <Ionicons name="receipt-outline" size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.menuTitle}>Order History & QR Passes</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>

            <View style={styles.rowDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => router.push('/employee/(tabs)/cart')}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBox}>
                  <Ionicons name="bag-handle-outline" size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.menuTitle}>Current Meal Bag</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>
          </Card>
        </View>

        {/* Security & Workspace */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SECURITY & WORKSPACE</Text>
          <Card padding="none" elevation={1}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => setShowPasswordModal(true)}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBox}>
                  <Ionicons name="key-outline" size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.menuTitle}>Change Password</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>

            <View style={styles.rowDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => router.push('/(auth)/RoleSelect')}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBox}>
                  <Ionicons name="swap-horizontal-outline" size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.menuTitle}>Switch Workspace</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>

            <View style={styles.rowDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() =>
                Alert.alert(
                  'FoodTech Workplace Dining',
                  'Version 1.0.0\nNeed help with an order? Visit the cafeteria help desk with your Order Number.'
                )
              }
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBox}>
                  <Ionicons name="help-circle-outline" size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.menuTitle}>Campus Dining Support</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>
          </Card>
        </View>

        <Button
          variant="danger"
          size="md"
          fullWidth
          onPress={handleLogout}
          leftIcon={<Ionicons name="log-out-outline" size={18} color={colors.error.DEFAULT} />}
        >
          Sign Out
        </Button>
      </ScrollView>

      <Modal visible={showPasswordModal} onClose={() => setShowPasswordModal(false)} size="md">
        <View style={styles.modalBody}>
          <Text style={styles.modalTitle}>Change Password</Text>
          <Input
            label="Current Password"
            placeholder="Enter current password"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <Input
            label="New Password"
            placeholder="Minimum 8 characters"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <View style={styles.modalActions}>
            <Button
              variant="secondary"
              size="md"
              onPress={() => setShowPasswordModal(false)}
              style={{ flex: 1 }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={changingPwd}
              onPress={handleChangePassword}
              style={{ flex: 1 }}
            >
              Update
            </Button>
          </View>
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
    gap: spacing.lg,
    paddingBottom: spacing['2xl'],
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 60,
    height: 60,
  },
  identityInfo: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  email: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
  },
  roleText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    color: colors.primary.DEFAULT,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.text.tertiary,
    paddingHorizontal: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.border.subtle,
    marginHorizontal: spacing.md,
  },
  modalBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
});
