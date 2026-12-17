import React from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { vendorApi } from '@/services/vendor';
import { AppHeader } from '@/components/ui/AppHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { colors, spacing, radius, typography } from '@/constants/colors';

interface MenuItemForm {
  name: string;
  description: string;
  price: string;
  category: 'breakfast' | 'lunch' | 'snacks' | 'beverages' | 'dinner';
  dietType: 'veg' | 'non-veg' | 'vegan' | 'gluten-free';
  prepTimeMinutes: string;
  imageUrl: string;
  tags: string;
  isAvailable: boolean;
}

const CATEGORIES: { key: MenuItemForm['category']; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'snacks', label: 'Snacks' },
  { key: 'beverages', label: 'Beverages' },
  { key: 'dinner', label: 'Dinner' },
];

const DIET_TYPES: { key: MenuItemForm['dietType']; label: string }[] = [
  { key: 'veg', label: 'Veg' },
  { key: 'non-veg', label: 'Non-Veg' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'gluten-free', label: 'Gluten-Free' },
];

const toApiDietType = (diet: MenuItemForm['dietType']): any => {
  switch (diet) {
    case 'non-veg':
      return 'NonVeg';
    case 'gluten-free':
      return 'GlutenFree';
    case 'vegan':
      return 'Vegan';
    default:
      return 'Veg';
  }
};

const fromApiDietType = (diet?: string): MenuItemForm['dietType'] => {
  const norm = (diet || '').toLowerCase().replace(/-/g, '');
  if (norm === 'nonveg') return 'non-veg';
  if (norm === 'glutenfree') return 'gluten-free';
  if (norm === 'vegan') return 'vegan';
  return 'veg';
};

export default function MenuFormScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const isEditing = !!params.id;
  const itemId = params.id;

  const { data: existingItem, isLoading: isLoadingItem } = useQuery({
    queryKey: ['vendor-menu-item', itemId],
    queryFn: () => vendorApi.getMenuItem(itemId!),
    enabled: isEditing,
  });

  const [error, setError] = React.useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<MenuItemForm>({
    defaultValues: {
      name: '',
      description: '',
      price: '',
      category: 'lunch',
      dietType: 'veg',
      prepTimeMinutes: '15',
      imageUrl: '',
      tags: '',
      isAvailable: true,
    },
  });

  React.useEffect(() => {
    const raw = (existingItem as any)?.data?.data ?? (existingItem as any)?.data ?? existingItem;
    if (isEditing && raw && raw.name) {
      reset({
        name: raw.name,
        description: raw.description || '',
        price: String((raw.price || 0) / 100),
        category: (raw.category?.toLowerCase() || 'lunch') as MenuItemForm['category'],
        dietType: fromApiDietType(raw.dietType),
        prepTimeMinutes: String(raw.prepTimeMinutes || 15),
        imageUrl: raw.imageUrl || '',
        tags: Array.isArray(raw.tags) ? raw.tags.join(', ') : '',
        isAvailable: raw.isAvailable ?? true,
      });
    }
  }, [existingItem, isEditing, reset]);

  const createMutation = useMutation({
    mutationFn: (form: MenuItemForm) =>
      vendorApi.createMenuItem({
        name: form.name.trim(),
        description: form.description.trim(),
        price: Math.round(parseFloat(form.price) * 100),
        category: form.category,
        dietType: toApiDietType(form.dietType),
        prepTimeMinutes: parseInt(form.prepTimeMinutes, 10),
        imageUrl: form.imageUrl.trim() || undefined,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      router.back();
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.error?.Message ||
        err?.response?.data?.errorInfo?.Message ||
        'Failed to create menu item';
      setError(message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (form: MenuItemForm) =>
      vendorApi.updateMenuItem(itemId!, {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Math.round(parseFloat(form.price) * 100),
        category: form.category,
        dietType: toApiDietType(form.dietType),
        prepTimeMinutes: parseInt(form.prepTimeMinutes, 10),
        imageUrl: form.imageUrl.trim() || undefined,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isAvailable: form.isAvailable,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-menu-item', itemId] });
      router.back();
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.error?.Message ||
        err?.response?.data?.errorInfo?.Message ||
        'Failed to update menu item';
      setError(message);
    },
  });

  const onSubmit = (form: MenuItemForm) => {
    setError(null);
    if (isEditing) {
      updateMutation.mutate(form);
    } else {
      createMutation.mutate(form);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title={isEditing ? 'Edit Dish' : 'Add New Dish'}
        subtitle="Menu Catalog"
        showBack={true}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Card padding="lg" elevation={1}>
            <View style={styles.formFields}>
              <Controller
                control={control}
                name="name"
                rules={{
                  required: 'Dish name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Dish Name"
                    placeholder="e.g., Paneer Tikka Bowl"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.name?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="description"
                rules={{ required: 'Description is required' }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Description"
                    placeholder="Ingredients, portion size, accompaniments"
                    multiline
                    numberOfLines={3}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.description?.message}
                  />
                )}
              />

              <View style={styles.row}>
                <View style={styles.half}>
                  <Controller
                    control={control}
                    name="price"
                    rules={{
                      required: 'Price is required',
                      validate: (v) => {
                        const num = parseFloat(v);
                        return (!isNaN(num) && num > 0) || 'Enter valid ₹ price';
                      },
                    }}
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label="Price (₹)"
                        placeholder="150"
                        keyboardType="decimal-pad"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.price?.message}
                      />
                    )}
                  />
                </View>

                <View style={styles.half}>
                  <Controller
                    control={control}
                    name="prepTimeMinutes"
                    rules={{
                      required: 'Prep time is required',
                      validate: (v) => {
                        const num = parseInt(v, 10);
                        return (!isNaN(num) && num > 0 && num <= 120) || '1–120 mins';
                      },
                    }}
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label="Prep Time (min)"
                        placeholder="15"
                        keyboardType="numeric"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.prepTimeMinutes?.message}
                      />
                    )}
                  />
                </View>
              </View>

              {/* Category Chips */}
              <View style={styles.selectorGroup}>
                <Text style={styles.selectorLabel}>Meal Category</Text>
                <Controller
                  control={control}
                  name="category"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.chipWrap}>
                      {CATEGORIES.map((cat) => {
                        const active = value === cat.key;
                        return (
                          <TouchableOpacity
                            key={cat.key}
                            style={[styles.chip, active && styles.chipActive]}
                            onPress={() => onChange(cat.key)}
                          >
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                              {cat.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                />
              </View>

              {/* Diet Type Chips */}
              <View style={styles.selectorGroup}>
                <Text style={styles.selectorLabel}>Dietary Classification</Text>
                <Controller
                  control={control}
                  name="dietType"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.chipWrap}>
                      {DIET_TYPES.map((dt) => {
                        const active = value === dt.key;
                        return (
                          <TouchableOpacity
                            key={dt.key}
                            style={[styles.chip, active && styles.chipActive]}
                            onPress={() => onChange(dt.key)}
                          >
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                              {dt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                />
              </View>

              <Controller
                control={control}
                name="imageUrl"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Image URL (Optional)"
                    placeholder="https://..."
                    keyboardType="url"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                  />
                )}
              />

              <Controller
                control={control}
                name="tags"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Tags (Optional)"
                    placeholder="high-protein, chef-special"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                  />
                )}
              />

              <Controller
                control={control}
                name="isAvailable"
                render={({ field: { value, onChange } }) => (
                  <View style={styles.switchRow}>
                    <View style={styles.switchTextWrap}>
                      <Text style={styles.switchTitle}>Available for Ordering</Text>
                      <Text style={styles.switchSub}>Show this dish on the live menu</Text>
                    </View>
                    <Switch
                      value={value}
                      onValueChange={onChange}
                      trackColor={{ false: colors.border.strong, true: colors.primaryBorder }}
                      thumbColor={value ? colors.primary.DEFAULT : colors.text.muted}
                    />
                  </View>
                )}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={isSaving}
                onPress={() => handleSubmit(onSubmit)()}
              >
                {isEditing ? 'Save Changes' : 'Add Dish to Menu'}
              </Button>
            </View>
          </Card>
        </ScrollView>

        <LoadingOverlay visible={isLoadingItem && isEditing} message="Loading dish..." />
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
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  formFields: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  half: {
    flex: 1,
  },
  selectorGroup: {
    gap: 8,
  },
  selectorLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.primary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  chipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  chipTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.foreground,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchTextWrap: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  switchSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  errorText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.error.DEFAULT,
  },
});
