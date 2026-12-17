import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { colors, spacing, radius, typography } from '@/constants/colors';
import { validatePassword } from '@/utils/validation';

interface RegisterForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export default function RegisterScreen() {
  const { register: registerUser, isLoading } = useAuthStore();
  const [error, setError] = React.useState<string | null>(null);
  const [selectedRole, setSelectedRole] = React.useState<'employee' | 'vendor'>('employee');

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
    setError: setFieldError,
    clearErrors,
  } = useForm<RegisterForm>({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: RegisterForm) => {
    setError(null);
    clearErrors('confirmPassword');

    if (data.password !== data.confirmPassword) {
      setFieldError('confirmPassword', { message: 'Passwords do not match' });
      return;
    }

    try {
      await registerUser(data.email.trim(), data.password, selectedRole, data.name.trim());
    } catch (err: any) {
      const message =
        err?.response?.data?.error?.Message ||
        err?.response?.data?.errorInfo?.Message ||
        err?.message ||
        'Registration failed. Please try again.';
      setError(message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Ionicons name="restaurant" size={28} color={colors.primary.foreground} />
            </View>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join your workplace dining network</Text>
          </View>

          <Card style={styles.formCard} padding="lg" elevation={2}>
            <Text style={styles.sectionLabel}>ACCOUNT TYPE</Text>
            <View style={styles.roleSelector}>
              <TouchableOpacity
                style={[styles.roleOption, selectedRole === 'employee' && styles.roleOptionSelected]}
                onPress={() => setSelectedRole('employee')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={selectedRole === 'employee' ? colors.primary.DEFAULT : colors.text.secondary}
                />
                <Text
                  style={[
                    styles.roleOptionText,
                    selectedRole === 'employee' && styles.roleOptionTextSelected,
                  ]}
                >
                  Employee
                </Text>
                <Text style={styles.roleOptionDesc}>Order campus meals</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.roleOption, selectedRole === 'vendor' && styles.roleOptionSelected]}
                onPress={() => setSelectedRole('vendor')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="storefront-outline"
                  size={20}
                  color={selectedRole === 'vendor' ? colors.primary.DEFAULT : colors.text.secondary}
                />
                <Text
                  style={[
                    styles.roleOptionText,
                    selectedRole === 'vendor' && styles.roleOptionTextSelected,
                  ]}
                >
                  Cafeteria Vendor
                </Text>
                <Text style={styles.roleOptionDesc}>Manage kitchen & menu</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formFields}>
              <Controller
                control={control}
                name="name"
                rules={{
                  required: 'Full name is required',
                  minLength: { value: 2, message: 'Name must be at least 2 characters' },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Full Name"
                    placeholder="Alex Morgan"
                    autoCapitalize="words"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.name?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="email"
                rules={{
                  required: 'Work email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address',
                  },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Work Email"
                    placeholder="alex@company.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.email?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="phone"
                rules={{
                  pattern: {
                    value: /^\+?[1-9]\d{9,14}$/,
                    message: 'Enter a valid phone number',
                  },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Phone (Optional)"
                    placeholder="+91 98765 43210"
                    keyboardType="phone-pad"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.phone?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                rules={{
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' },
                  validate: (value) => {
                    const { valid, errors: pwdErrors } = validatePassword(value);
                    return valid || pwdErrors.join(', ');
                  },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Password"
                    placeholder="Minimum 8 characters"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="confirmPassword"
                rules={{
                  required: 'Please confirm your password',
                  validate: (value) => value === getValues('password') || 'Passwords do not match',
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Confirm Password"
                    placeholder="Re-enter password"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.confirmPassword?.message}
                  />
                )}
              />

              {error && (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.error.DEFAULT} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={isLoading}
                onPress={() => handleSubmit(onSubmit)()}
                style={styles.submitBtn}
              >
                Create Account
              </Button>
            </View>
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/Login" style={styles.linkText}>
              Sign In
            </Link>
          </View>
        </ScrollView>

        <LoadingOverlay visible={isLoading} message="Creating account..." />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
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
  },
  formCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  sectionLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
  },
  roleSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  roleOption: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.background.secondary,
    alignItems: 'center',
    gap: 4,
  },
  roleOptionSelected: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primaryLight,
  },
  roleOptionText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
    marginTop: 2,
  },
  roleOptionTextSelected: {
    color: colors.primary.DEFAULT,
  },
  roleOptionDesc: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  formFields: {
    gap: spacing.md,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.error.bg,
    borderWidth: 1,
    borderColor: colors.error.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.error.dark,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  footerText: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.secondary,
  },
  linkText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.primary.DEFAULT,
  },
});
