import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { ROLES, UserRole } from '@/constants/roles';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

const ROLE_ICONS: Record<UserRole, keyof typeof Ionicons.glyphMap> = {
  employee: 'person-outline',
  vendor: 'storefront-outline',
  superadmin: 'shield-checkmark-outline',
};

export default function RoleSelectScreen() {
  const router = useRouter();
  const { user } = useAuthStore();

  const handleRoleSelect = (role: UserRole) => {
    switch (role) {
      case 'employee':
        router.replace('/employee/(tabs)/home');
        break;
      case 'vendor':
        router.replace('/vendor/dashboard');
        break;
      case 'superadmin':
        router.replace('/superadmin/dashboard');
        break;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Ionicons name="restaurant" size={28} color={colors.primary.foreground} />
        </View>
        <Text style={styles.title}>Select Workspace</Text>
        <Text style={styles.subtitle}>
          Signed in as {user?.name || 'User'}
        </Text>

        <View style={styles.roleGrid}>
          {ROLES.filter(r => r.value !== 'superadmin' || user?.role === 'superadmin').map((role) => (
            <TouchableOpacity
              key={role.value}
              style={styles.roleCard}
              onPress={() => handleRoleSelect(role.value)}
              activeOpacity={0.85}
            >
              <View style={styles.roleIcon}>
                <Ionicons name={ROLE_ICONS[role.value]} size={22} color={colors.primary.DEFAULT} />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleName}>{role.label}</Text>
                <Text style={styles.roleDesc}>{role.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  logoContainer: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    backgroundColor: colors.primary.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontFamily: typography.sansBold,
    fontSize: 24,
    color: colors.text.primary,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.xl,
  },
  roleGrid: {
    width: '100%',
    gap: spacing.md,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    ...shadows.sm,
  },
  roleIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleInfo: {
    flex: 1,
    gap: 2,
  },
  roleName: {
    fontFamily: typography.sansSemiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  roleDesc: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.tertiary,
  },
});
