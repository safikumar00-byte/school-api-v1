import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SkeletonBase } from './SkeletonBase';

export interface SkeletonChartProps {
  height?: number;
  style?: ViewStyle;
}

export const SkeletonChart: React.FC<SkeletonChartProps> = ({
  height = 200,
  style,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.chartCard,
        {
          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
          borderColor: colors.border,
          height,
        },
        style,
      ]}
    >
      <View style={styles.chartHeader}>
        <SkeletonBase width="40%" height={18} borderRadius={4} />
        <SkeletonBase width={60} height={18} borderRadius={4} />
      </View>

      {/* Simulated Bars */}
      <View style={styles.barsContainer}>
        {[40, 75, 55, 90, 65, 80, 50].map((h, i) => (
          <View key={i} style={styles.barCol}>
            <SkeletonBase
              width={22}
              height={`${h}%`}
              borderRadius={4}
              style={{ alignSelf: 'center' }}
            />
          </View>
        ))}
      </View>

      {/* Horizontal Axis */}
      <View style={[styles.axis, { borderTopColor: colors.border }]}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((_, i) => (
          <SkeletonBase key={i} width={18} height={10} borderRadius={2} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chartCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginVertical: 10,
    justifyContent: 'space-between',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  barsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingBottom: 8,
  },
  barCol: {
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  axis: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
});
