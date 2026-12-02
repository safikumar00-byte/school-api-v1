import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';

interface TopBarProps {
  title: string;
  showNotifications?: boolean;
  showSettings?: boolean;
  showDrawer?: boolean;
  showBack?: boolean;
  fallbackUrl?: string;
  rightAction?: React.ReactNode;
  onBackPress?: () => void;
  onMenuPress?: () => void;
  onNotificationsPress?: () => void;
  onSettingsPress?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  showNotifications = true,
  showSettings = true,
  showDrawer,
  showBack = false,
  fallbackUrl,
  rightAction,
  onBackPress,
  onMenuPress,
  onNotificationsPress,
  onSettingsPress,
}) => {
  const { colors } = useTheme();
  const router = useRouter();

  const shouldShowBack = showBack || !!onBackPress;
  const shouldShowDrawer = showDrawer !== undefined ? showDrawer : !shouldShowBack;

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else if (fallbackUrl) {
      router.replace(fallbackUrl as any);
    } else {
      router.replace('/(tabs)' as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <View style={styles.leftContainer}>
        {shouldShowBack && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBackPress}
            testID="topbar-back-button"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={[styles.backIcon, { color: colors.textPrimary }]}>←</Text>
          </TouchableOpacity>
        )}

        {shouldShowDrawer && (
          <TouchableOpacity
            style={styles.menuButton}
            onPress={onMenuPress}
            testID="topbar-menu-button"
            accessibilityRole="button"
            accessibilityLabel="Open Navigation Menu"
          >
            <Text style={[styles.menuIcon, { color: colors.textPrimary }]}>☰</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.actions}>
        {rightAction}
        {showNotifications && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onNotificationsPress}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Text style={[styles.actionIcon, { color: colors.textPrimary }]}>🔔</Text>
          </TouchableOpacity>
        )}
        {showSettings && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onSettingsPress}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <Text style={[styles.actionIcon, { color: colors.textPrimary }]}>⚙️</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    position: 'relative',
    minHeight: 56,
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  menuButton: {
    padding: 8,
    marginRight: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  backButton: {
    padding: 8,
    marginRight: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  actionIcon: {
    fontSize: 18,
  },
});