import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiService, extractArrayData } from '@/api/apiService';
import { GlobalFilters } from '@/components/GlobalFilters';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { EmptyState } from '@/components/EmptyState';

interface AttendanceRecord {
  id: number;
  student_name?: string;
  teacher_name?: string;
  standard?: string;
  section?: string;
  department?: string;
  status: 'present' | 'absent' | 'late';
  date: string;
}

export default function AttendanceDashboardScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedStandard, setSelectedStandard] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'class' | 'staff'>('class');
  const [loading, setLoading] = useState(true);
  const [classAttendance, setClassAttendance] = useState<AttendanceRecord[]>([]);
  const [staffAttendance, setStaffAttendance] = useState<AttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const canMarkStaff = Boolean(user?.is_staff && user?.role?.toLowerCase() !== 'accountant' && user?.role?.toLowerCase() !== 'teacher');

  const fetchAttendanceData = useCallback(async () => {
    try {
      setLoading(true);
      const classParams = {
        branch: selectedBranch,
        academic_year: selectedAcademicYear,
        ...(selectedStandard !== 'All' && { standard: selectedStandard }),
      };

      const [classRes, staffRes, analyticsRes] = await Promise.all([
        apiService.getClassAttendance(classParams),
        apiService.getStaffAttendance({ branch: selectedBranch }),
        apiService.getAttendanceAnalytics({ branch: selectedBranch }).catch(() => null),
      ]);

      setClassAttendance(extractArrayData(classRes));
      setStaffAttendance(extractArrayData(staffRes));
      setAnalytics(analyticsRes);
    } catch (error) {
      console.error('Error fetching attendance dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedBranch, selectedAcademicYear, selectedStandard]);

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  const attendanceStats = useMemo(() => {
    const totalStudents = classAttendance.length;
    const presentStudents = classAttendance.filter((r) => r.status === 'present').length;
    const absentStudents = classAttendance.filter((r) => r.status === 'absent').length;
    const studentAttendancePercentage = totalStudents > 0 ? (presentStudents / totalStudents) * 100 : 0;

    const totalTeachers = staffAttendance.length;
    const presentTeachers = staffAttendance.filter((r) => r.status === 'present').length;
    const absentTeachers = staffAttendance.filter((r) => r.status === 'absent').length;
    const teacherAttendancePercentage = totalTeachers > 0 ? (presentTeachers / totalTeachers) * 100 : 0;

    return {
      totalStudents,
      presentStudents,
      absentStudents,
      studentAttendancePercentage,
      totalTeachers,
      presentTeachers,
      absentTeachers,
      teacherAttendancePercentage,
    };
  }, [classAttendance, staffAttendance]);

  const handleToggleStaffStatus = async (staff: AttendanceRecord) => {
    if (!canMarkStaff) return;
    const nextStatus = staff.status === 'present' ? 'absent' : 'present';
    try {
      await apiService.createStaffAttendance({
        teacher_name: staff.teacher_name,
        department: staff.department,
        date: staff.date || new Date().toISOString().split('T')[0],
        status: nextStatus,
        branch: selectedBranch || 1,
      });
      await fetchAttendanceData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to update staff attendance.');
    }
  };

  const renderStatsCard = (title: string, stats: typeof attendanceStats, type: 'student' | 'teacher') => {
    const pct = type === 'student' ? stats.studentAttendancePercentage : stats.teacherAttendancePercentage;
    return (
      <View style={[styles.statsCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.statsTitle, { color: colors.textPrimary }]}>{title}</Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {type === 'student' ? stats.totalStudents : stats.totalTeachers}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>
              {type === 'student' ? stats.presentStudents : stats.presentTeachers}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Present</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#EF4444' }]}>
              {type === 'student' ? stats.absentStudents : stats.absentTeachers}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Absent</Text>
          </View>
        </View>

        <View style={styles.percentageContainer}>
          <Text style={[styles.percentageText, { color: colors.textPrimary }]}>
            {pct.toFixed(1)}% Attendance
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${pct}%`, backgroundColor: pct >= 75 ? '#10B981' : '#F59E0B' },
              ]}
            />
          </View>
        </View>
      </View>
    );
  };

  const renderAttendanceList = () => {
    const data = activeTab === 'class' ? classAttendance : staffAttendance;
    const title = activeTab === 'class' ? 'Student Attendance Log' : 'Faculty & Staff Attendance Log';

    return (
      <View style={[styles.listContainer, { backgroundColor: colors.surface }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={[styles.listTitle, { color: colors.textPrimary, marginBottom: 0 }]}>{title}</Text>
          {activeTab === 'class' && user?.role?.toLowerCase() !== 'accountant' && (
            <TouchableOpacity onPress={() => router.push('/academics/student-attendance' as any)}>
              <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>+ Mark Sheet</Text>
            </TouchableOpacity>
          )}
        </View>

        {data.length === 0 ? (
          <EmptyState
            icon="📋"
            title="No Records Found"
            description={`No ${activeTab === 'class' ? 'student' : 'staff'} attendance entries for this filter.`}
            actionText="Reset Filter"
            onAction={() => setSelectedStandard('All')}
          />
        ) : (
          data.map((record) => (
            <View key={record.id} style={[styles.attendanceItem, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.attendeeName, { color: colors.textPrimary }]}>
                  {record.student_name || record.teacher_name}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  {record.standard ? `${record.standard} ${record.section || ''}` : record.department || ''} • {record.date}
                </Text>
              </View>

              <TouchableOpacity
                disabled={activeTab !== 'staff' || !canMarkStaff}
                onPress={() => activeTab === 'staff' && handleToggleStaffStatus(record)}
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      record.status === 'present' ? '#ECFDF5' : record.status === 'late' ? '#FFFBEB' : '#FEF2F2',
                  },
                ]}
              >
                <Text
                  style={{
                    color: record.status === 'present' ? '#10B981' : record.status === 'late' ? '#F59E0B' : '#EF4444',
                    fontWeight: 'bold',
                    fontSize: 12,
                  }}
                >
                  {record.status.toUpperCase()}
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Attendance Dashboard"
        showBack={true}
        fallbackUrl="/academics/student-attendance"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <GlobalFilters />

      {/* Standard Filter */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {['All', 'Grade 10', 'Grade 11', 'Grade 12'].map((std) => (
            <TouchableOpacity
              key={std}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: selectedStandard === std ? colors.primary : colors.border,
                backgroundColor: selectedStandard === std ? colors.primary : 'transparent',
                marginRight: 8,
              }}
              onPress={() => setSelectedStandard(std)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: selectedStandard === std ? '#FFF' : colors.textPrimary }}>
                {std}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchAttendanceData} colors={[colors.primary]} />
        }
      >
        {loading && classAttendance.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading attendance data...</Text>
          </View>
        ) : (
          <>
            <View style={styles.statsContainer}>
              {renderStatsCard('Student Attendance', attendanceStats, 'student')}
              {renderStatsCard('Staff Attendance', attendanceStats, 'teacher')}
            </View>

            {/* Analytics Summary Card */}
            {analytics?.class_wise_attendance && (
              <View style={[styles.statsCard, { backgroundColor: colors.surface, marginBottom: 16 }]}>
                <Text style={[styles.statsTitle, { color: colors.textPrimary }]}>Class-Wise Attendance Trend</Text>
                {analytics.class_wise_attendance.slice(0, 4).map((item: any, idx: number) => (
                  <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
                    <Text style={{ fontSize: 13, color: colors.textPrimary }}>{item.standard}</Text>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#10B981' }}>{item.percentage}%</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Tab Selector */}
            <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'class' && { backgroundColor: colors.primary }]}
                onPress={() => setActiveTab('class')}
              >
                <Text style={[styles.tabText, { color: activeTab === 'class' ? '#FFFFFF' : colors.textSecondary }]}>
                  Class Attendance ({classAttendance.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, activeTab === 'staff' && { backgroundColor: colors.primary }]}
                onPress={() => setActiveTab('staff')}
              >
                <Text style={[styles.tabText, { color: activeTab === 'staff' ? '#FFFFFF' : colors.textSecondary }]}>
                  Staff Attendance ({staffAttendance.length})
                </Text>
              </TouchableOpacity>
            </View>

            {renderAttendanceList()}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 12, fontSize: 16 },
  statsContainer: { marginBottom: 12 },
  statsCard: { padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  statsTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 14 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold' },
  statLabel: { fontSize: 12 },
  percentageContainer: { alignItems: 'center' },
  percentageText: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  progressBar: { width: '100%', height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  tabContainer: { flexDirection: 'row', borderRadius: 10, padding: 4, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '600' },
  listContainer: { padding: 16, borderRadius: 12, marginBottom: 24, elevation: 1 },
  listTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  attendanceItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  attendeeName: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
});
