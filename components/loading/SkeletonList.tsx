import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SkeletonBase } from './SkeletonBase';
import { SkeletonAvatar } from './SkeletonAvatar';
import { SkeletonText } from './SkeletonText';

export interface SkeletonListProps {
  items?: number;
  hasAvatar?: boolean;
  avatarSize?: number;
  style?: ViewStyle;
}

export const SkeletonList: React.FC<SkeletonListProps> = ({
  items = 4,
  hasAvatar = true,
  avatarSize = 42,
  style,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: items }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.item,
            {
              backgroundColor: isDark ? '#18181B' : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          {hasAvatar && (
            <SkeletonAvatar size={avatarSize} style={{ marginRight: 12 }} />
          )}
          <View style={styles.textContainer}>
            <SkeletonBase width="65%" height={16} borderRadius={4} style={{ marginBottom: 6 }} />
            <SkeletonBase width="40%" height={12} borderRadius={4} />
          </View>
          <SkeletonBase width={24} height={24} borderRadius={12} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  textContainer: {
    flex: 1,
  },
});
