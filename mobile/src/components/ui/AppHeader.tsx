import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, typography } from '@/constants/colors';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightElement?: React.ReactNode;
  showSearch?: boolean;
  onSearchPress?: () => void;
  showProfile?: boolean;
  profileRoute?: string;
  profileImage?: string;
  isOnline?: boolean;
  style?: any;
}

export const AppHeader = ({
  title = 'FoodTech',
  subtitle = 'Corporate Dining',
  showBack = false,
  onBack,
  rightElement,
  showSearch = false,
  onSearchPress,
  showProfile = false,
  profileRoute = '/employee/(tabs)/profile',
  profileImage,
  isOnline = true,
  style,
}: AppHeaderProps) => {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    }
  };

  const handleProfile = () => {
    router.push(profileRoute as any);
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.leftSection}>
        {showBack ? (
          <View style={styles.backTitleRow}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBack}
              activeOpacity={0.7}
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={22} color={colors.text.primary} />
            </TouchableOpacity>
            <View style={styles.titleBlock}>
              {subtitle ? <Text style={styles.subtitleText} numberOfLines={1}>{subtitle}</Text> : null}
              <Text style={styles.backTitleText} numberOfLines={1}>{title}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Ionicons name="restaurant" size={18} color={colors.primary.foreground} />
            </View>
            <View style={styles.brandContainer}>
              {subtitle ? <Text style={styles.subtitleText} numberOfLines={1}>{subtitle}</Text> : null}
              <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.rightSection}>
        {showSearch && onSearchPress && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onSearchPress}
            activeOpacity={0.7}
            accessibilityLabel="Search"
          >
            <Ionicons name="search-outline" size={20} color={colors.text.primary} />
          </TouchableOpacity>
        )}

        {showProfile && (
          <TouchableOpacity
            style={styles.profileButton}
            onPress={handleProfile}
            activeOpacity={0.7}
            accessibilityLabel="Account"
          >
            <View style={styles.avatarWrapper}>
              {profileImage ? (
                <Image
                  source={{ uri: profileImage }}
                  style={styles.avatar}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons name="person-outline" size={18} color={colors.primary.DEFAULT} />
              )}
              {isOnline && <View style={styles.onlineIndicator} />}
            </View>
          </TouchableOpacity>
        )}

        {rightElement}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface.DEFAULT,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    minHeight: 60,
  },
  leftSection: {
    flex: 1,
    minWidth: 0,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primary.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
  },
  brandContainer: {
    flex: 1,
    minWidth: 0,
  },
  subtitleText: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.text.tertiary,
  },
  titleText: {
    fontFamily: typography.sansBold,
    fontSize: 19,
    color: colors.text.primary,
    lineHeight: 24,
  },
  backTitleText: {
    fontFamily: typography.sansBold,
    fontSize: 17,
    color: colors.text.primary,
  },
  actionButton: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  profileButton: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarWrapper: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success.DEFAULT,
    borderWidth: 2,
    borderColor: colors.surface.DEFAULT,
  },
});
