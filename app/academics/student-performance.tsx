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
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStudentPerformance } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { EmptyState } from '@/components/EmptyState';

interface StudentPerformance {
  id: string;
  name: string;
  rollNumber: string;
  class: string;
  average?: number;
  overallGrade: string;
  attendance: number;
  subjects: {
    name: string;
    marks: number;
    grade: string;
    exam_type?: string;
  }[];
}

export default function StudentPerformanceScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedView, setSelectedView] = useState<'overview' | 'subject' | 'individual'>('overview');
  const [selectedStudent, setSelectedStudent] = useState<StudentPerformance | null>(null);

  const userRole = (user?.role || '').toLowerCase();
  const isStudentOrParent = userRole === 'student' || userRole === 'parent';

  const perfParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
    view: selectedView,
  }), [selectedBranch, selectedAcademicYear, selectedView]);

  const { data: students, loading, error, refetch } = useStudentPerformance(perfParams);

  const summaryStats = useMemo(() => {
    if (!students || students.length === 0) {
      return { classAvg: 0, totalStudents: 0, avgAttendance: 0 };
    }
    const avgMarks = students.reduce((sum: number, s: StudentPerformance) => {
      const sAvg = s.average ?? (s.subjects.length > 0 ? s.subjects.reduce((a, b) => a + b.marks, 0) / s.subjects.length : 0);
      return sum + sAvg;
    }, 0) / students.length;
    const avgAtt = students.reduce((sum: number, s: StudentPerformance) => sum + (s.attendance || 0), 0) / students.length;
    return {
      classAvg: Number(avgMarks.toFixed(1)),
      totalStudents: students.length,
      avgAttendance: Math.round(avgAtt),
    };
  }, [students]);

  const subjectAverages = useMemo(() => {
    const map: Record<string, number[]> = {};
    students.forEach((st: StudentPerformance) => {
      (st.subjects || []).forEach((sub) => {
        if (!map[sub.name]) map[sub.name] = [];
        map[sub.name].push(sub.marks);
      });
    });
    return Object.entries(map).map(([name, scores]) => ({
      name,
      avg: Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)),
      highest: Math.max(...scores),
      count: scores.length,
    }));
  }, [students]);

  const renderStudentCard = ({ item }: { item: StudentPerformance }) => {
    const avg = item.subjects.length > 0
      ? Math.round(item.subjects.reduce((sum, s) => sum + s.marks, 0) / item.subjects.length)
      : (item.average || 0);

    return (
      <View style={[styles.studentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.studentHeader}>
          <View>
            <Text style={[styles.studentName, { color: colors.textPrimary }]}>{item.name}</Text>
            <Text style={[styles.studentInfo, { color: colors.textSecondary }]}>
              Roll #{item.rollNumber} • {item.class}
            </Text>
          </View>
          <View style={[styles.gradeBadge, {
            backgroundColor: item.overallGrade === 'A+' ? '#10B981' : item.overallGrade === 'A' ? '#3B82F6' : '#F59E0B'
          }]}>
            <Text style={styles.gradeText}>{item.overallGrade}</Text>
          </View>
        </View>

        <View style={styles.performanceRow}>
          <View style={styles.performanceItem}>
            <Text style={[styles.performanceValue, { color: colors.textPrimary }]}>{avg}%</Text>
            <Text style={[styles.performanceLabel, { color: colors.textSecondary }]}>Overall Average</Text>
          </View>
          <View style={styles.performanceItem}>
            <Text style={[styles.performanceValue, { color: '#10B981' }]}>{item.attendance}%</Text>
            <Text style={[styles.performanceLabel, { color: colors.textSecondary }]}>Attendance</Text>
          </View>
        </View>

        <View style={styles.subjectsContainer}>
          <Text style={[styles.subjectsTitle, { color: colors.textPrimary }]}>Subject Performance</Text>
          <View style={styles.subjectsGrid}>
            {item.subjects.map((subject, index) => (
              <View key={index} style={[styles.subjectItem, { backgroundColor: colors.background }]}>
                <Text style={[styles.subjectName, { color: colors.textSecondary }]} numberOfLines={1}>{subject.name}</Text>
                <Text style={[styles.subjectMarks, { color: colors.textPrimary }]}>{subject.marks}%</Text>
                <Text style={[styles.subjectGrade, { color: colors.primary }]}>{subject.grade}</Text>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.detailsButton, { borderColor: colors.primary }]}
          onPress={() => setSelectedStudent(item)}
        >
          <Text style={[styles.detailsText, { color: colors.primary }]}>View Detailed Report</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title={isStudentOrParent ? (userRole === 'parent' ? "Ward Performance" : "My Academic Performance") : "Student Performance"}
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
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'subject', label: 'By Subject' },
          { key: 'individual', label: 'Individual' },
        ].map((view) => (
          <TouchableOpacity
            key={view.key}
            style={[styles.filterTab, selectedView === view.key && { backgroundColor: colors.primary }]}
            onPress={() => setSelectedView(view.key as any)}
          >
            <Text style={[styles.filterText, { color: selectedView === view.key ? '#FFFFFF' : colors.textPrimary }]}>
              {view.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Summary Statistics */}
      <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{summaryStats.classAvg}%</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {isStudentOrParent ? 'Overall Avg' : 'Class Average'}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{summaryStats.totalStudents}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {isStudentOrParent ? 'Student Record' : 'Evaluated'}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#10B981' }]}>{summaryStats.avgAttendance}%</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Attendance</Text>
        </View>
      </View>

      {loading && students.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <EmptyState icon="⚠️" title="Unable to Load" description={error} actionText="Retry" onAction={refetch} />
      ) : selectedView === 'subject' ? (
        <ScrollView
          style={styles.studentsList}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
        >
          {subjectAverages.map((sub, idx) => (
            <View key={idx} style={[styles.studentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 6 }}>{sub.name}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.textSecondary }}>Average: <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{sub.avg}%</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Highest: <Text style={{ color: '#10B981', fontWeight: 'bold' }}>{sub.highest}%</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Entries: {sub.count}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <FlatList
          data={students}
          renderItem={renderStudentCard}
          keyExtractor={(item) => String(item.id)}
          style={styles.studentsList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              icon="📊"
              title="No Performance Records"
              description="No examination marks or attendance performance records found for this branch."
            />
          }
        />
      )}

      {/* Detailed Student Report Modal */}
      <Modal
        visible={Boolean(selectedStudent)}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedStudent(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '90%', maxHeight: '80%', backgroundColor: colors.surface, borderRadius: 12, padding: 20 }}>
            <Text style={{ fontSize: 19, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 4 }}>
              {selectedStudent?.name}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 14 }}>
              Roll #{selectedStudent?.rollNumber} • {selectedStudent?.class} • Grade {selectedStudent?.overallGrade}
            </Text>

            <ScrollView style={{ marginBottom: 14 }}>
              {selectedStudent?.subjects.map((sub, idx) => (
                <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>{sub.name}</Text>
                    {sub.exam_type && <Text style={{ fontSize: 11, color: colors.textSecondary }}>{sub.exam_type}</Text>}
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.primary }}>
                    {sub.marks}% ({sub.grade})
                  </Text>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={{ backgroundColor: colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center' }}
              onPress={() => setSelectedStudent(null)}
            >
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Close Report</Text>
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
  statsContainer: { flexDirection: 'row', padding: 14, marginHorizontal: 16, borderRadius: 12, marginBottom: 14 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold', marginBottom: 2 },
  statLabel: { fontSize: 12 },
  studentsList: { flex: 1, paddingHorizontal: 16 },
  studentCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  studentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  studentName: { fontSize: 17, fontWeight: 'bold', marginBottom: 2 },
  studentInfo: { fontSize: 13 },
  gradeBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16 },
  gradeText: { color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' },
  performanceRow: { flexDirection: 'row', marginBottom: 14 },
  performanceItem: { flex: 1, alignItems: 'center' },
  performanceValue: { fontSize: 20, fontWeight: 'bold', marginBottom: 2 },
  performanceLabel: { fontSize: 12 },
  subjectsContainer: { marginBottom: 14 },
  subjectsTitle: { fontSize: 13, fontWeight: '600', marginBottom: 10 },
  subjectsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  subjectItem: { flex: 1, minWidth: '46%', padding: 10, borderRadius: 8, alignItems: 'center' },
  subjectName: { fontSize: 11, marginBottom: 3 },
  subjectMarks: { fontSize: 15, fontWeight: 'bold', marginBottom: 2 },
  subjectGrade: { fontSize: 12, fontWeight: '600' },
  detailsButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 9, alignItems: 'center' },
  detailsText: { fontSize: 13, fontWeight: '600' },
});
