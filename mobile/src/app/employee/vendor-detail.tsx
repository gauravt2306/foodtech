import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  SectionList,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { employeeApi, MenuItem, VendorListItemDto } from '@/services/employee';
import { useCartStore } from '@/store/cartStore';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { formatPrice, formatCurrency } from '@/utils/formatters';
import { AppHeader } from '@/components/ui/AppHeader';
import { DietaryIndicator } from '@/components/ui/DietaryIndicator';
import { QuantitySelector } from '@/components/ui/QuantitySelector';
import { EmptyState } from '@/components/ui/EmptyState';
import { isVendorOpenNow } from '@/components/vendor/RestaurantCard';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'snacks', label: 'Snacks' },
  { key: 'beverages', label: 'Beverages' },
  { key: 'dinner', label: 'Dinner' },
] as const;

const DIET_FILTERS = [
  { key: 'all', label: 'All Diets' },
  { key: 'veg', label: 'Veg' },
  { key: 'non-veg', label: 'Non-Veg' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'gluten-free', label: 'Gluten-Free' },
] as const;

type CategoryFilter = (typeof CATEGORIES)[number]['key'];
type DietFilter = (typeof DIET_FILTERS)[number]['key'];

interface SectionData {
  title: string;
  data: MenuItem[];
  key: string;
}

export default function VendorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const addCounterRef = React.useRef(0);

  const items = useCartStore((s) => s.items);
  const subtotal = useCartStore((s) => s.subtotal);
  const itemCount = useCartStore((s) => s.itemCount);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [selectedDiet, setSelectedDiet] = useState<DietFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendorMenu', id],
    queryFn: () => employeeApi.getVendorMenu(id!),
    enabled: !!id,
    staleTime: 3 * 60 * 1000,
  });

  const { data: vendorsList } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => employeeApi.listVendors(),
    staleTime: 5 * 60 * 1000,
  });

  const vendorMeta: VendorListItemDto | undefined = useMemo(
    () => ((vendorsList as VendorListItemDto[]) || []).find((v: VendorListItemDto) => v.id === id),
    [vendorsList, id]
  );

  const menuItems: MenuItem[] = useMemo(() => (data?.menuItems as MenuItem[]) || [], [data]);
  const businessName = data?.businessName || vendorMeta?.businessName || 'Campus Kitchen';
  const isOpen = isVendorOpenNow(vendorMeta?.operatingHours);

  const cartItemByMenuId = useMemo(() => {
    const map = new Map<string, { id: string; quantity: number }>();
    items.forEach((ci) => {
      if (ci.vendorId === id) {
        map.set(ci.menuItemId, { id: ci.id, quantity: ci.quantity });
      }
    });
    return map;
  }, [items, id]);

  const normalizeDiet = (val?: string) => (val || '').toLowerCase().replace(/-/g, '');

  const sections: SectionData[] = useMemo(() => {
    const filtered = menuItems.filter((item: MenuItem) => {
      const catMatch =
        selectedCategory === 'all' || item.category?.toLowerCase() === selectedCategory;
      const dietMatch =
        selectedDiet === 'all' || normalizeDiet(item.dietType) === normalizeDiet(selectedDiet);
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.tags?.some((t: string) => t.toLowerCase().includes(q));
      return catMatch && dietMatch && searchMatch;
    });

    const catOrder = ['breakfast', 'lunch', 'snacks', 'beverages', 'dinner'];
    return catOrder
      .map((cat) => ({
        key: cat,
        title: cat.charAt(0).toUpperCase() + cat.slice(1),
        data: filtered.filter((i) => i.category?.toLowerCase() === cat),
      }))
      .filter((s) => s.data.length > 0);
  }, [menuItems, selectedCategory, selectedDiet, searchQuery]);

  const handleAdd = (item: MenuItem) => {
    const hadOtherVendor = items.length > 0 && items[0].vendorId !== id;
    addCounterRef.current += 1;
    addItem({
      id: `${item.id}-item-${addCounterRef.current}`,
      menuItemId: item.id,
      vendorId: id!,
      name: item.name,
      price: item.price,
      quantity: 1,
      dietType: item.dietType,
      imageUrl: item.imageUrl,
    });
    showToast(
      hadOtherVendor ? `Started new bag with ${item.name}` : `${item.name} added to bag`,
      'success'
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Menu" showBack={true} />
        <View style={styles.skeletonWrapper}>
          <Skeleton variant="card" height={110} />
          <Skeleton variant="rect" height={42} />
          <Skeleton variant="card" height={104} />
          <Skeleton variant="card" height={104} />
          <Skeleton variant="card" height={104} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !data) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader title="Kitchen Menu" showBack={true} />
        <EmptyState
          tone="error"
          icon="alert-circle-outline"
          title="Unable to load menu"
          subtitle="Check your connection and try again."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const listHeader = (
    <View style={styles.headerContent}>
      {/* Compact Enterprise Kitchen Info Card */}
      <View style={styles.vendorCard}>
        <View style={styles.vendorTopRow}>
          <View style={styles.vendorTitleGroup}>
            <Text style={styles.vendorName}>{businessName}</Text>
            <Text style={styles.vendorAddress} numberOfLines={1}>
              {[vendorMeta?.address?.street, vendorMeta?.address?.city].filter(Boolean).join(', ') ||
                'Corporate Cafeteria Counter'}
            </Text>
          </View>
          <View style={[styles.openBadge, !isOpen && styles.closedBadge]}>
            <Text style={[styles.openBadgeText, !isOpen && styles.closedBadgeText]}>
              {isOpen ? 'OPEN' : 'CLOSED'}
            </Text>
          </View>
        </View>

        <View style={styles.vendorMetaRow}>
          <View style={styles.metaChip}>
            <Ionicons name="star" size={13} color={colors.warning.light} />
            <Text style={styles.metaChipText}>
              {vendorMeta?.rating ? vendorMeta.rating.toFixed(1) : 'New'}
            </Text>
          </View>
          <View style={styles.metaChip}>
            <Ionicons name="time-outline" size={13} color={colors.text.tertiary} />
            <Text style={styles.metaChipText}>
              {vendorMeta?.operatingHours?.open || '08:00'} – {vendorMeta?.operatingHours?.close || '22:00'}
            </Text>
          </View>
          <View style={styles.metaChip}>
            <Ionicons name="restaurant-outline" size={13} color={colors.text.tertiary} />
            <Text style={styles.metaChipText}>
              {menuItems.length} {menuItems.length === 1 ? 'dish' : 'dishes'}
            </Text>
          </View>
        </View>
      </View>

      {/* Menu Search */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={17} color={colors.text.tertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search dishes, ingredients, tags..."
          placeholderTextColor={colors.text.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={17} color={colors.text.muted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Dietary Quick Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
        {DIET_FILTERS.map((df) => {
          const active = selectedDiet === df.key;
          return (
            <TouchableOpacity
              key={df.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedDiet(df.key)}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {df.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Category Jump Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[styles.catTab, active && styles.catTabActive]}
              onPress={() => setSelectedCategory(cat.key)}
            >
              <Text style={[styles.catTabText, active && styles.catTabTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderMenuItem = ({ item }: { item: MenuItem }) => {
    const inCart = cartItemByMenuId.get(item.id);
    const showImage = Boolean(item.imageUrl) && !failedImages[item.id];
    return (
      <View style={[styles.menuCard, !item.isAvailable && styles.menuCardDisabled]}>
        <View style={styles.menuInfo}>
          <View style={styles.menuTopMeta}>
            <DietaryIndicator dietType={item.dietType} />
            <View style={styles.prepBadge}>
              <Ionicons name="time-outline" size={11} color={colors.text.tertiary} />
              <Text style={styles.prepText}>{item.prepTimeMinutes}m</Text>
            </View>
          </View>

          <Text style={styles.menuName}>{item.name}</Text>
          {item.description ? (
            <Text style={styles.menuDesc} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}

          <View style={styles.menuBottomRow}>
            <Text style={styles.menuPrice}>{formatPrice(item.price)}</Text>
            {item.tags?.length > 0 && (
              <View style={styles.tagPill}>
                <Text style={styles.tagText}>{item.tags[0]}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.menuRightCol}>
          {showImage ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.itemImage}
              resizeMode="cover"
              onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
            />
          ) : (
            <View style={styles.itemImagePlaceholder}>
              <Ionicons name="fast-food-outline" size={24} color={colors.primary.DEFAULT} />
            </View>
          )}

          {!item.isAvailable ? (
            <View style={styles.soldOutBtn}>
              <Text style={styles.soldOutText}>Unavailable</Text>
            </View>
          ) : inCart ? (
            <QuantitySelector
              size="sm"
              value={inCart.quantity}
              min={0}
              onIncrement={() => updateQuantity(inCart.id, inCart.quantity + 1)}
              onDecrement={() => updateQuantity(inCart.id, inCart.quantity - 1)}
            />
          ) : (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => handleAdd(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={16} color={colors.primary.foreground} />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title={businessName}
        subtitle="Kitchen Menu"
        showBack={true}
        rightElement={
          itemCount > 0 ? (
            <TouchableOpacity
              style={styles.headerBagBtn}
              onPress={() => router.push('/employee/(tabs)/cart')}
            >
              <Ionicons name="bag-handle-outline" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.headerBagCount}>{itemCount}</Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderMenuItem}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionCount}>{section.data.length}</Text>
          </View>
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No matching dishes"
            subtitle="Try adjusting your category or dietary filter."
            actionLabel="Clear Filters"
            onAction={() => {
              setSelectedCategory('all');
              setSelectedDiet('all');
              setSearchQuery('');
            }}
          />
        }
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: itemCount > 0 ? 110 + insets.bottom : 40 },
        ]}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary.DEFAULT]}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      {/* Floating Sticky Bag Bar */}
      {itemCount > 0 && (
        <View style={[styles.stickyBarWrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TouchableOpacity
            style={styles.stickyBar}
            onPress={() => router.push('/employee/checkout')}
            activeOpacity={0.9}
          >
            <View>
              <Text style={styles.stickyCount}>
                {itemCount} {itemCount === 1 ? 'item' : 'items'} in bag
              </Text>
              <Text style={styles.stickyTotal}>{formatCurrency(subtotal)} + GST</Text>
            </View>
            <View style={styles.stickyAction}>
              <Text style={styles.stickyActionText}>Checkout</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary.foreground} />
            </View>
          </TouchableOpacity>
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
  skeletonWrapper: {
    padding: spacing.md,
    gap: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  headerContent: {
    paddingTop: spacing.md,
    gap: spacing.sm + 2,
    marginBottom: spacing.xs,
  },
  vendorCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.xs,
  },
  vendorTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  vendorTitleGroup: {
    flex: 1,
    gap: 2,
  },
  vendorName: {
    fontFamily: typography.sansBold,
    fontSize: 19,
    color: colors.text.primary,
  },
  vendorAddress: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
  },
  openBadge: {
    backgroundColor: colors.success.bg,
    borderWidth: 1,
    borderColor: colors.success.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  closedBadge: {
    backgroundColor: colors.background.secondary,
    borderColor: colors.border.default,
  },
  openBadgeText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    color: colors.success.dark,
  },
  closedBadgeText: {
    color: colors.text.tertiary,
  },
  vendorMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background.secondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  metaChipText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.secondary,
    fontVariant: ['tabular-nums'],
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.strong,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.text.primary,
  },
  chipScroll: {
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  filterChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary.DEFAULT,
  },
  filterChipText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  filterChipTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.DEFAULT,
  },
  catTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.background.secondary,
  },
  catTabActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  catTabText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  catTabTextActive: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary.foreground,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  sectionCount: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  menuCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.xs,
  },
  menuCardDisabled: {
    opacity: 0.6,
  },
  menuInfo: {
    flex: 1,
    gap: 5,
  },
  menuTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  prepText: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  menuName: {
    fontFamily: typography.sansSemiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  menuDesc: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  menuBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  menuPrice: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  tagPill: {
    backgroundColor: colors.background.secondary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  tagText: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.text.secondary,
  },
  menuRightCol: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    width: 96,
  },
  itemImage: {
    width: 84,
    height: 68,
    borderRadius: radius.md,
  },
  itemImagePlaceholder: {
    width: 84,
    height: 68,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    minWidth: 84,
  },
  addBtnText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.primary.foreground,
  },
  soldOutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
  },
  soldOutText: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.text.muted,
  },
  headerBagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  headerBagCount: {
    fontFamily: typography.sansBold,
    fontSize: 13,
    color: colors.primary.DEFAULT,
  },
  stickyBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: 'rgba(248, 250, 252, 0.94)',
  },
  stickyBar: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.lg,
  },
  stickyCount: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  stickyTotal: {
    fontFamily: typography.sansBold,
    fontSize: 16,
    color: colors.primary.foreground,
    fontVariant: ['tabular-nums'],
  },
  stickyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  stickyActionText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 14,
    color: colors.primary.foreground,
  },
});
