import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SkeletonBase } from './SkeletonBase';
import { SkeletonText } from './SkeletonText';

export interface SkeletonCardProps {
  height?: number;
  style?: ViewStyle;
  hasHeader?: boolean;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  height = 140,
  style,
  hasHeader = true,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
          borderColor: colors.border,
          minHeight: height,
        },
        style,
      ]}
    >
      {hasHeader && (
        <View style={styles.header}>
          <SkeletonBase width="45%" height={18} borderRadius={6} />
          <SkeletonBase width={32} height={32} borderRadius={16} />
        </View>
      )}
      <View style={styles.body}>
        <SkeletonBase width="70%" height={26} borderRadius={6} style={{ marginBottom: 10 }} />
        <SkeletonText lines={2} lineHeight={12} spacing={6} lastLineWidth="40%" />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  body: {
    marginTop: 4,
  },
});
