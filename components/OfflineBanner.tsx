import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetwork } from '@/contexts/NetworkContext';
import { useTheme } from '@/contexts/ThemeContext';

export const OfflineBanner: React.FC = () => {
  const { isOffline, isReconnecting, retryConnection } = useNetwork();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (!isOffline && !isReconnecting) {
    return null;
  }

  return (
    <View
      testID="offline-network-banner"
      style={[
        styles.banner,
        {
          backgroundColor: isReconnecting ? colors.warning : colors.error,
          paddingTop: Math.max(insets.top > 0 ? 4 : 8, 8),
        },
      ]}
    >
      <Text style={[styles.text, { color: colors.onPrimary }]} numberOfLines={2}>
        {isReconnecting
          ? 'Reconnecting to server...'
          : 'Offline mode — showing saved read-only data where available'}
      </Text>
      <TouchableOpacity
        onPress={retryConnection}
        disabled={isReconnecting}
        style={[styles.retryBtn, { borderColor: colors.onPrimary }]}
        accessibilityRole="button"
        accessibilityLabel="Retry network connection"
      >
        {isReconnecting ? (
          <ActivityIndicator size="small" color={colors.onPrimary} />
        ) : (
          <Text style={[styles.retryText, { color: colors.onPrimary }]}>Retry</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    paddingHorizontal: 14,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  retryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    minWidth: 56,
    alignItems: 'center',
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
