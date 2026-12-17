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

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginScreen() {
  const { login, isLoading } = useAuthStore();
  const [error, setError] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = React.useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    defaultValues: { email: '', password: '' },
  });

  const handleLoginError = (err: any) => {
    const message =
      err?.response?.data?.error?.Message ||
      err?.response?.data?.errorInfo?.Message ||
      err?.message ||
      'Invalid credentials. Please try again.';
    setError(message);
  };

  const onSubmit = async (data: LoginForm) => {
    setError(null);
    try {
      await login(data.email.trim(), data.password);
    } catch (err: any) {
      handleLoginError(err);
    }
  };

  const handleDemoLogin = async (email: string, password: string) => {
    setError(null);
    try {
      await login(email, password);
    } catch (err: any) {
      handleLoginError(err);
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
              <Ionicons name="restaurant" size={30} color={colors.primary.foreground} />
            </View>
            <Text style={styles.brandBadge}>ENTERPRISE DINING</Text>
            <Text style={styles.title}>FoodTech Workplace</Text>
            <Text style={styles.subtitle}>
              Order campus meals ahead and skip the counter queue
            </Text>
          </View>

          <Card style={styles.formCard} padding="lg" elevation={2}>
            <Text style={styles.formTitle}>Sign in to your account</Text>

            <View style={styles.formFields}>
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
                    placeholder="name@company.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    leftIcon={<Ionicons name="mail-outline" size={18} color={colors.text.tertiary} />}
                    error={errors.email?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                rules={{ required: 'Password is required' }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Password"
                    placeholder="Enter your password"
                    secureTextEntry={!showPassword}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.text.tertiary} />}
                    rightIcon={
                      <TouchableOpacity
                        onPress={() => setShowPassword(prev => !prev)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={18}
                          color={colors.text.tertiary}
                        />
                      </TouchableOpacity>
                    }
                    error={errors.password?.message}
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
                Sign In
              </Button>
            </View>
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to FoodTech? </Text>
            <Link href="/(auth)/Register" style={styles.linkText}>
              Create account
            </Link>
          </View>

          {__DEV__ && (
            <View style={styles.demoSection}>
              <TouchableOpacity
                style={styles.demoToggle}
                onPress={() => setShowDemoAccounts(prev => !prev)}
                activeOpacity={0.7}
              >
                <Ionicons name="code-slash-outline" size={14} color={colors.text.tertiary} />
                <Text style={styles.demoToggleText}>
                  {showDemoAccounts ? 'Hide Developer Demo Accounts' : 'Developer Demo Accounts'}
                </Text>
                <Ionicons
                  name={showDemoAccounts ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={colors.text.tertiary}
                />
              </TouchableOpacity>

              {showDemoAccounts && (
                <View style={styles.demoButtons}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => handleDemoLogin('employee@test.com', 'password123')}
                    style={styles.demoBtn}
                  >
                    Employee
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => handleDemoLogin('vendor@foodtech.com', 'password123')}
                    style={styles.demoBtn}
                  >
                    Vendor
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => handleDemoLogin('admin@test.com', 'Admin@123')}
                    style={styles.demoBtn}
                  >
                    Admin
                  </Button>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        <LoadingOverlay visible={isLoading} message="Signing in..." />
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
    marginBottom: spacing.xl,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: colors.primary.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  brandBadge: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.primary.DEFAULT,
    marginBottom: 4,
  },
  title: {
    fontFamily: typography.sansBold,
    fontSize: 26,
    color: colors.text.primary,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
  formCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  formTitle: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: spacing.md,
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
  demoSection: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  demoToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  demoToggleText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  demoButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    maxWidth: 420,
  },
  demoBtn: {
    flex: 1,
  },
});
