import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTeacherPerformance } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { EmptyState } from '@/components/EmptyState';

interface TeacherData {
  id: string;
  name: string;
  subject: string;
  department: string;
  rating: number;
  studentsCount: number;
  classesCount: number;
  attendance: number;
  feedback: string[];
}

export default function TeacherPerformanceScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'semester' | 'year'>('month');
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherData | null>(null);

  const perfParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
    period: selectedPeriod,
  }), [selectedBranch, selectedAcademicYear, selectedPeriod]);

  const { data: teachers, loading, error, refetch } = useTeacherPerformance(perfParams);

  const summary = useMemo(() => {
    if (!teachers || teachers.length === 0) return { avgRating: '0.0', count: 0, avgAttendance: 0 };
    const ratingSum = teachers.reduce((s: number, t: TeacherData) => s + (t.rating || 0), 0);
    const attSum = teachers.reduce((s: number, t: TeacherData) => s + (t.attendance || 0), 0);
    return {
      avgRating: (ratingSum / teachers.length).toFixed(1),
      count: teachers.length,
      avgAttendance: Math.round(attSum / teachers.length),
    };
  }, [teachers]);

  const renderTeacherCard = ({ item }: { item: TeacherData }) => (
    <View style={[styles.teacherCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.teacherHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.teacherName, { color: colors.textPrimary }]}>{item.name}</Text>
          <Text style={[styles.teacherSubject, { color: colors.textSecondary }]}>
            {item.subject} • {item.department}
          </Text>
        </View>
        <View style={[styles.ratingBadge, { backgroundColor: item.rating >= 4.5 ? '#10B981' : '#F59E0B' }]}>
          <Text style={styles.ratingText}>⭐ {item.rating}</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{item.studentsCount}</Text>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Students</Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{item.classesCount}</Text>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Classes</Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricValue, { color: '#10B981' }]}>{item.attendance}%</Text>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Attendance</Text>
        </View>
      </View>

      {Array.isArray(item.feedback) && item.feedback.length > 0 && (
        <View style={styles.feedbackSection}>
          <Text style={[styles.feedbackTitle, { color: colors.textPrimary }]}>Recent Evaluation Feedback</Text>
          {item.feedback.slice(0, 2).map((fb, index) => (
            <Text key={index} style={[styles.feedbackText, { color: colors.textSecondary }]}>
              • {fb}
            </Text>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={[styles.viewDetailsButton, { borderColor: colors.primary }]}
        onPress={() => setSelectedTeacher(item)}
      >
        <Text style={[styles.viewDetailsText, { color: colors.primary }]}>View Evaluation Details</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Teacher Performance"
        showBack={true}
        fallbackUrl="/(tabs)/classes"
        onMenuPress={() => setDrawerVisible(true)}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={[styles.filterContainer, { backgroundColor: colors.surface }]}>
        {['month', 'semester', 'year'].map((period) => (
          <TouchableOpacity
            key={period}
            style={[styles.filterTab, selectedPeriod === period && { backgroundColor: colors.primary }]}
            onPress={() => setSelectedPeriod(period as any)}
          >
            <Text style={[styles.filterText, { color: selectedPeriod === period ? '#FFFFFF' : colors.textPrimary }]}>
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={[styles.summaryContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{summary.avgRating}</Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Avg Rating</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{summary.count}</Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Evaluated Faculty</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: '#10B981' }]}>{summary.avgAttendance}%</Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Avg Attendance</Text>
        </View>
      </View>

      {loading && teachers.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState icon="⚠️" title="Unable to Load" description={error} actionText="Retry" onAction={refetch} />
      ) : (
        <FlatList
          data={teachers}
          renderItem={renderTeacherCard}
          keyExtractor={(item) => String(item.id)}
          style={styles.teachersList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              icon="👨‍🏫"
              title="No Faculty Records"
              description="No teacher evaluation records available for the selected branch."
            />
          }
        />
      )}

      {/* Teacher Evaluation Modal */}
      <Modal
        visible={Boolean(selectedTeacher)}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedTeacher(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '90%', backgroundColor: colors.surface, borderRadius: 12, padding: 20 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 4 }}>
              {selectedTeacher?.name}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 14 }}>
              {selectedTeacher?.subject} • {selectedTeacher?.department}
            </Text>

            <View style={{ backgroundColor: colors.background, padding: 12, borderRadius: 8, marginBottom: 14, gap: 6 }}>
              <Text style={{ color: colors.textPrimary }}>Evaluation Score: ⭐ {selectedTeacher?.rating} / 5.0</Text>
              <Text style={{ color: colors.textPrimary }}>Active Students Mentored: {selectedTeacher?.studentsCount}</Text>
              <Text style={{ color: colors.textPrimary }}>Weekly Classes Taught: {selectedTeacher?.classesCount}</Text>
              <Text style={{ color: '#10B981', fontWeight: 'bold' }}>Attendance Rate: {selectedTeacher?.attendance}%</Text>
            </View>

            <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 6 }}>
              Peer & Student Feedback
            </Text>
            <ScrollView style={{ maxHeight: 140, marginBottom: 16 }}>
              {(selectedTeacher?.feedback || []).map((fb, idx) => (
                <Text key={idx} style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 4 }}>• {fb}</Text>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={{ backgroundColor: colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center' }}
              onPress={() => setSelectedTeacher(null)}
            >
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterContainer: { flexDirection: 'row', padding: 14, gap: 8 },
  filterTab: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  filterText: { fontSize: 13, fontWeight: '600' },
  summaryContainer: { flexDirection: 'row', padding: 14, marginHorizontal: 16, borderRadius: 12, marginBottom: 14 },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: 22, fontWeight: 'bold', marginBottom: 2 },
  summaryLabel: { fontSize: 12 },
  teachersList: { flex: 1, paddingHorizontal: 16 },
  teacherCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  teacherHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  teacherName: { fontSize: 17, fontWeight: 'bold', marginBottom: 2 },
  teacherSubject: { fontSize: 13 },
  ratingBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16 },
  ratingText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  metricsRow: { flexDirection: 'row', marginBottom: 14 },
  metric: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: 18, fontWeight: 'bold', marginBottom: 2 },
  metricLabel: { fontSize: 12 },
  feedbackSection: { marginBottom: 14 },
  feedbackTitle: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  feedbackText: { fontSize: 12, marginBottom: 3 },
  viewDetailsButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 9, alignItems: 'center' },
  viewDetailsText: { fontSize: 13, fontWeight: '600' },
});
