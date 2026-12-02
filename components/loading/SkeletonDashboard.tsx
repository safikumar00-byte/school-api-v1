import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SkeletonBase } from './SkeletonBase';
import { SkeletonCard } from './SkeletonCard';
import { SkeletonChart } from './SkeletonChart';
import { SkeletonList } from './SkeletonList';

export const SkeletonDashboard: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Greeting & Filters Skeleton */}
      <View style={styles.header}>
        <View>
          <SkeletonBase width={160} height={24} borderRadius={6} style={{ marginBottom: 6 }} />
          <SkeletonBase width={220} height={14} borderRadius={4} />
        </View>
        <SkeletonBase width={44} height={44} borderRadius={22} />
      </View>

      {/* Filter Chips */}
      <View style={styles.chipsRow}>
        <SkeletonBase width={120} height={32} borderRadius={16} style={{ marginRight: 8 }} />
        <SkeletonBase width={140} height={32} borderRadius={16} />
      </View>

      {/* KPI 2x3 Grid */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCol}>
          <SkeletonCard height={110} />
          <SkeletonCard height={110} />
          <SkeletonCard height={110} />
        </View>
        <View style={styles.kpiCol}>
          <SkeletonCard height={110} />
          <SkeletonCard height={110} />
          <SkeletonCard height={110} />
        </View>
      </View>

      {/* Quick Actions Row */}
      <View style={styles.sectionHeader}>
        <SkeletonBase width={130} height={18} borderRadius={4} />
      </View>
      <View style={styles.quickActionsGrid}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <View
            key={i}
            style={[
              styles.actionBox,
              {
                backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                borderColor: colors.border,
              },
            ]}
          >
            <SkeletonBase width={36} height={36} borderRadius={18} style={{ marginBottom: 8 }} />
            <SkeletonBase width={60} height={12} borderRadius={3} />
          </View>
        ))}
      </View>

      {/* Analytics Chart Skeleton */}
      <SkeletonChart height={180} />

      {/* Recent Activity List */}
      <View style={styles.sectionHeader}>
        <SkeletonBase width={140} height={18} borderRadius={4} />
      </View>
      <SkeletonList items={3} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chipsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  kpiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  kpiCol: {
    flex: 0.485,
  },
  sectionHeader: {
    marginVertical: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  actionBox: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    padding: 8,
  },
});
