import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  TextInput,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { superadminApi, User } from '@/services/superadmin';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppHeader } from '@/components/ui/AppHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatDate, formatDateTime } from '@/utils/formatters';
import { ROLES } from '@/constants/roles';
import { colors, spacing, radius, shadows, typography } from '@/constants/colors';

type RoleFilter = 'all' | 'employee' | 'vendor' | 'superadmin';

export default function SuperAdminUsersScreen() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['superadmin-users'],
    queryFn: () => superadminApi.listUsers(),
    staleTime: 30 * 1000,
  });

  const users = useMemo(() => data || [], [data]);

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      superadminApi.updateUserStatus(id, isActive),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['superadmin-users'] });
      showToast(vars.isActive ? 'User activated' : 'User deactivated', 'info');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.Message ||
        error?.response?.data?.errorInfo?.Message ||
        'Failed to update user status';
      Alert.alert('Error', message);
    },
  });

  const filteredUsers = useMemo(() => {
    return users.filter((u: User) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'all' || u.role?.toLowerCase() === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderUser = ({ item }: { item: User }) => {
    const roleInfo = ROLES.find((r) => r.value === item.role) || {
      label: item.role,
    };
    const roleVariant =
      item.role === 'superadmin' ? 'preparing' : item.role === 'vendor' ? 'confirmed' : 'default';

    return (
      <View style={styles.userCard}>
        <View style={styles.userHeader}>
          <View style={styles.userInfo}>
            <View style={styles.userNameRow}>
              <Text style={styles.userName} numberOfLines={1}>
                {item.name}
              </Text>
              <Badge variant={roleVariant} size="sm">
                {roleInfo.label}
              </Badge>
            </View>
            <Text style={styles.userEmail} numberOfLines={1}>
              {item.email}
            </Text>
          </View>

          <Switch
            value={item.isActive}
            onValueChange={(val) => toggleStatusMutation.mutate({ id: item.id, isActive: val })}
            trackColor={{ false: colors.border.strong, true: colors.primaryBorder }}
            thumbColor={item.isActive ? colors.primary.DEFAULT : colors.text.muted}
          />
        </View>

        <View style={styles.userStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>STATUS</Text>
            <Text
              style={[
                styles.statValue,
                { color: item.isActive ? colors.success.DEFAULT : colors.error.DEFAULT },
              ]}
            >
              {item.isActive ? 'Active' : 'Suspended'}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>JOINED</Text>
            <Text style={styles.statValue}>{formatDate(item.createdAt)}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>LAST LOGIN</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {item.lastLoginAt ? formatDateTime(item.lastLoginAt) : 'Never'}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        title="Users"
        subtitle={`${users.length} workspace accounts`}
        showBack={false}
      />

      <View style={styles.controlsBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={colors.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or email..."
            placeholderTextColor={colors.text.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'employee', label: 'Employees' },
              { key: 'vendor', label: 'Vendors' },
              { key: 'superadmin', label: 'Admins' },
            ] as const
          ).map((f) => {
            const active = roleFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setRoleFilter(f.key)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.skeletonList}>
          <Skeleton variant="card" height={120} />
          <Skeleton variant="card" height={120} />
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUser}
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
                title="Failed to load users"
                subtitle="Pull down to refresh."
                actionLabel="Retry"
                onAction={() => refetch()}
              />
            ) : (
              <EmptyState
                icon="people-outline"
                title="No matching users"
                subtitle="Try clearing your search or switching role filter."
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
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  filterChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  filterText: {
    fontFamily: typography.sansMedium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  filterTextActive: {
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
    gap: spacing.sm + 4,
  },
  userCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing.md,
    gap: spacing.sm + 2,
    ...shadows.xs,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  userInfo: {
    flex: 1,
    gap: 3,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    flexShrink: 1,
  },
  userEmail: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.secondary,
  },
  userStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md,
    paddingVertical: 9,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  statLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 10,
    color: colors.text.tertiary,
  },
  statValue: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
    color: colors.text.primary,
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border.default,
  },
});
