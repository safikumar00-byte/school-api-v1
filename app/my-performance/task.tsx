import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { useTasks } from '@/hooks/useApi';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { EmptyState } from '@/components/EmptyState';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

interface TaskMetric {
  id: string;
  title: string;
  status: 'In Progress' | 'Done' | 'Late';
  completion: number;
  priority: string;
  dueDate: string;
}

export default function TaskPerformanceScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'In Progress' | 'Done' | 'Late'>('all');

  const { data: apiTasks = [], loading, refetch } = useTasks({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
  });

  const tasks: TaskMetric[] = useMemo(() => {
    const today = new Date();
    return (Array.isArray(apiTasks) ? apiTasks : []).map((t: any) => {
      const due = new Date(t.due_date || '');
      const isDone = Boolean(t.is_submitted) || String(t.status || '').toLowerCase() === 'completed';
      const isLate = !isDone && !isNaN(due.getTime()) && due < today;
      const status: 'In Progress' | 'Done' | 'Late' = isDone ? 'Done' : isLate ? 'Late' : 'In Progress';
      const completion = isDone ? 100 : (Number(t.submission_task_percentage) || 35);

      return {
        id: String(t.id),
        title: t.title || 'Untitled Task',
        status,
        completion,
        priority: t.priority || 'Medium',
        dueDate: t.due_date || 'N/A',
      };
    });
  }, [apiTasks]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Done': return '#34C759';
      case 'In Progress': return '#007AFF';
      case 'Late': return '#FF3B30';
      default: return colors.textSecondary;
    }
  };

  const renderTaskCard = ({ item }: { item: TaskMetric }) => (
    <View style={[styles.taskCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.taskHeader}>
        <Text style={[styles.taskTitle, { color: colors.textPrimary }]}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
          Completion: {item.completion}%
        </Text>
        <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: getStatusColor(item.status),
                width: `${item.completion}%`,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.timeInfo}>
        <Text style={[styles.timeText, { color: colors.textSecondary }]}>
          Priority: {item.priority}
        </Text>
        <Text style={[styles.dueDateText, { color: colors.textSecondary }]}>
          Due: {item.dueDate}
        </Text>
      </View>
    </View>
  );

  const filteredTasks = tasks.filter((task) => {
    if (filterStatus === 'all') return true;
    return task.status === filterStatus;
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Task Performance"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <ScrollView horizontal style={styles.filterContainer} showsHorizontalScrollIndicator={false}>
        {(['all', 'In Progress', 'Done', 'Late'] as const).map((status) => (
          <TouchableOpacity
            key={status}
            style={[
              styles.filterButton,
              {
                backgroundColor: filterStatus === status ? colors.primary : 'transparent',
                borderColor: colors.border,
              },
            ]}
            onPress={() => setFilterStatus(status)}
          >
            <Text
              style={[
                styles.filterButtonText,
                { color: filterStatus === status ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              {status}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={filteredTasks}
          renderItem={renderTaskCard}
          keyExtractor={(item) => item.id}
          style={styles.taskList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="📊"
              title="No Tasks Found"
              description="No tasks match the selected status filter."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterContainer: { paddingVertical: 8, paddingHorizontal: 16, maxHeight: 52 },
  filterButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
  filterButtonText: { fontSize: 12, fontWeight: '600' },
  taskList: { padding: 16 },
  taskCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  taskHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 },
  taskTitle: { fontSize: 16, fontWeight: 'bold', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  progressContainer: { marginBottom: 12 },
  progressLabel: { fontSize: 12, marginBottom: 4 },
  progressBar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%' },
  timeInfo: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { fontSize: 12 },
  dueDateText: { fontSize: 12 },
});
