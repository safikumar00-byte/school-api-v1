import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SkeletonBase } from './SkeletonBase';

export interface SkeletonTableProps {
  rows?: number;
  columns?: number;
  style?: ViewStyle;
}

export const SkeletonTable: React.FC<SkeletonTableProps> = ({
  rows = 5,
  columns = 4,
  style,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.table,
        {
          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {/* Table Header */}
      <View style={[styles.row, styles.headerRow, { borderBottomColor: colors.border }]}>
        {Array.from({ length: columns }).map((_, cIndex) => (
          <SkeletonBase
            key={`th-${cIndex}`}
            width={`${Math.floor(85 / columns)}%`}
            height={16}
            borderRadius={4}
          />
        ))}
      </View>

      {/* Table Rows */}
      {Array.from({ length: rows }).map((_, rIndex) => (
        <View
          key={`tr-${rIndex}`}
          style={[
            styles.row,
            rIndex < rows - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
          ]}
        >
          {Array.from({ length: columns }).map((_, cIndex) => (
            <SkeletonBase
              key={`td-${rIndex}-${cIndex}`}
              width={`${Math.floor((cIndex === 0 ? 60 : 75) / columns)}%`}
              height={14}
              borderRadius={4}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  table: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginVertical: 8,
  },
  headerRow: {
    borderBottomWidth: 1,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
