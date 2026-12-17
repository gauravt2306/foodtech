import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Image,
  Switch,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { vendorApi, MenuItem } from '@/services/vendor';
import { AppHeader } from '@/components/ui/AppHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { DietaryIndicator } from '@/components/ui/DietaryIndicator';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatCurrency } from '@/utils/formatters';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

const CATEGORIES = ['all', 'breakfast', 'lunch', 'snacks', 'beverages', 'dinner'] as const;

export default function VendorMenuScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendor-menu'],
    queryFn: () => vendorApi.listMenuItems(),
    staleTime: 30 * 1000,
  });

  const menuItems: MenuItem[] = useMemo(() => {
    const raw = (data as any)?.data?.data ?? (data as any)?.data ?? data;
    return Array.isArray(raw) ? raw : [];
  }, [data]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const catMatch =
        categoryFilter === 'all' || item.category?.toLowerCase() === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [menuItems, categoryFilter, searchQuery]);

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      vendorApi.toggleAvailability(id, isAvailable),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      showToast(vars.isAvailable ? 'Dish marked available' : 'Dish marked sold out', 'info');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update availability';
      Alert.alert('Error', message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => vendorApi.deleteMenuItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      showToast('Menu item deleted', 'success');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to delete item';
      Alert.alert('Error', message);
    },
  });

  const handleDelete = (item: MenuItem) => {
    Alert.alert('Delete Dish', `Remove "${item.name}" from your menu?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: MenuItem }) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={() => router.push({ pathname: '/vendor/menu-form', params: { id: item.id } })}
      activeOpacity={0.85}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
      ) : (
        <View style={styles.placeholderImage}>
          <Ionicons name="fast-food-outline" size={22} color={colors.primary.DEFAULT} />
        </View>
      )}

      <View style={styles.itemContent}>
        <View style={styles.itemTop}>
          <View style={styles.titleWrap}>
            <DietaryIndicator dietType={item.dietType} showLabel={false} />
            <Text style={styles.itemName} numberOfLines={1}>
              {item.name}
            </Text>
          </View>
          <Switch
            value={item.isAvailable}
            onValueChange={(val) =>
              toggleAvailabilityMutation.mutate({ id: item.id, isAvailable: val })
            }
            trackColor={{ false: colors.border.strong, true: colors.primaryBorder }}
            thumbColor={item.isAvailable ? colors.primary.DEFAULT : colors.text.muted}
          />
        </View>

        <Text style={styles.itemDescription} numberOfLines={1}>
          {item.description}
        </Text>

        <View style={styles.itemFooter}>
          <View style={styles.metaGroup}>
            <Text style={styles.priceText}>{formatCurrency(item.price)}</Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={styles.metaText}>{item.category}</Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={styles.metaText}>{item.prepTimeMinutes}m</Text>
          </View>

          <TouchableOpacity
            onPress={() => handleDelete(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="trash-outline" size={17} color={colors.error.DEFAULT} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="Menu Catalog"
        subtitle={`${menuItems.length} dishes`}
        showBack={false}
        rightElement={
          <TouchableOpacity
            style={styles.addHeaderBtn}
            onPress={() => router.push('/vendor/menu-form')}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color={colors.primary.foreground} />
            <Text style={styles.addHeaderText}>Add Dish</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.controlsBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={colors.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search menu items..."
            placeholderTextColor={colors.text.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setCategoryFilter(cat)}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.skeletonList}>
          <Skeleton variant="card" height={96} />
          <Skeleton variant="card" height={96} />
          <Skeleton variant="card" height={96} />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary.DEFAULT]}
            />
          }
          ListEmptyComponent={
            isError ? (
              <EmptyState
                tone="error"
                icon="alert-circle-outline"
                title="Failed to load menu"
                subtitle="Pull down to refresh your menu catalog."
                actionLabel="Retry"
                onAction={() => refetch()}
              />
            ) : (
              <EmptyState
                icon="restaurant-outline"
                title="No dishes found"
                subtitle="Add your first dish to start receiving campus orders."
                actionLabel="Add Dish"
                onAction={() => router.push('/vendor/menu-form')}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  addHeaderText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.primary.foreground,
  },
  controlsBar: {
    backgroundColor: colors.surface.DEFAULT,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    padding: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.primary,
  },
  catScroll: {
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  catChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  catChipText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  catChipTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.foreground,
  },
  skeletonList: {
    padding: spacing.md,
    gap: spacing.md,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
    gap: spacing.sm + 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.xs,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
  },
  placeholderImage: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 4,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemName: {
    flex: 1,
    fontFamily: typography.sansSemiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  itemDescription: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priceText: {
    fontFamily: typography.sansBold,
    fontSize: 14,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  metaDot: {
    fontSize: 12,
    color: colors.text.muted,
  },
  metaText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
    textTransform: 'capitalize',
  },
});
