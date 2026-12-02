import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiService, extractArrayData } from '@/api/apiService';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { GlobalFilters } from '@/components/GlobalFilters';
import { EmptyState } from '@/components/EmptyState';

interface AttendanceRecord {
  id: number;
  student_id?: number;
  student_name?: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  subject: string;
  period: string;
  teacher: string;
  remarks?: string;
}

interface RosterStudent {
  id: number;
  student_id: number;
  student_name: string;
  roll_number: string;
  status: 'present' | 'absent' | 'late';
  remarks?: string;
}

export default function StudentAttendanceScreen() {
  const { colors } = useTheme();
  const { user, hasPermission } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ standard?: string; section?: string }>();

  const userRole = (user?.role || '').toLowerCase();
  const canMarkAttendance = Boolean(
    user?.is_staff &&
    userRole !== 'student' &&
    userRole !== 'parent' &&
    userRole !== 'accountant' &&
    hasPermission('academics.attendance.mark')
  );

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'mark' | 'history'>(canMarkAttendance ? 'mark' : 'history');

  // Marking state
  const [selectedStandard, setSelectedStandard] = useState(params.standard || 'Grade 10');
  const [selectedSection, setSelectedSection] = useState(params.section || 'Section A');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // History state
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'absent' | 'late'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const standardsOptions = ['Grade 10', 'Grade 11', 'Grade 12'];
  const sectionsOptions = ['Section A', 'Section B'];

  const fetchAttendanceData = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);

      const historyRes = await apiService.getAttendance({
        limit: 100,
        branch: selectedBranch,
        academic_year: selectedAcademicYear,
      });
      const historyList = extractArrayData(historyRes);
      setAttendanceRecords(historyList);

      if (canMarkAttendance) {
        const classRes = await apiService.getClassAttendance({
          branch: selectedBranch,
          standard: selectedStandard,
          section: selectedSection,
          date: attendanceDate,
        });
        let classList = extractArrayData(classRes);

        // If no attendance saved yet for chosen date, seed roster from section's latest class attendance list
        if (classList.length === 0) {
          const fallbackRes = await apiService.getClassAttendance({
            branch: selectedBranch,
            standard: selectedStandard,
            section: selectedSection,
          });
          const seen = new Set<string>();
          classList = extractArrayData(fallbackRes)
            .filter((item: any) => {
              const key = String(item.student_id || item.student_name);
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            })
            .map((item: any) => ({ ...item, status: 'present', remarks: '' }));
        }

        setRoster(
          classList.map((r: any) => ({
            id: r.id,
            student_id: r.student_id || r.id,
            student_name: r.student_name || 'Student',
            roll_number: r.roll_number || '10A00',
            status: (r.status || 'present') as 'present' | 'absent' | 'late',
            remarks: r.remarks || '',
          }))
        );
      }
    } catch (err: any) {
      console.error('Error fetching attendance data:', err);
      setError(err.response?.data?.detail || 'Failed to fetch attendance data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedBranch, selectedAcademicYear, selectedStandard, selectedSection, attendanceDate, canMarkAttendance]);

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  const handleStatusChange = (studentId: number, status: 'present' | 'absent' | 'late') => {
    setRoster((prev) =>
      prev.map((s) => (s.student_id === studentId ? { ...s, status } : s))
    );
  };

  const handleMarkAllPresent = () => {
    setRoster((prev) => prev.map((s) => ({ ...s, status: 'present' })));
  };

  const handleSaveAttendance = async () => {
    if (!attendanceDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Please enter a valid date in YYYY-MM-DD format.');
      return;
    }
    if (roster.length === 0) {
      Alert.alert('Empty Roster', 'No students found in this class/section to mark.');
      return;
    }

    try {
      setSaving(true);
      const res = await apiService.bulkCreateAttendance({
        date: attendanceDate,
        standard: selectedStandard,
        section: selectedSection,
        branch: selectedBranch || 1,
        records: roster.map((s) => ({
          student_id: s.student_id,
          student_name: s.student_name,
          roll_number: s.roll_number,
          status: s.status,
          remarks: s.remarks || '',
        })),
      });

      await fetchAttendanceData();
      Alert.alert('Attendance Saved', res?.detail || `Saved attendance for ${roster.length} student(s).`);
    } catch (err: any) {
      Alert.alert('Save Failed', err.response?.data?.detail || err.message || 'Could not save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const filteredRoster = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return roster;
    return roster.filter(
      (s) =>
        s.student_name.toLowerCase().includes(q) ||
        s.roll_number.toLowerCase().includes(q)
    );
  }, [roster, searchQuery]);

  const filteredHistory = useMemo(() => {
    return attendanceRecords.filter((r) => {
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (r.student_name && r.student_name.toLowerCase().includes(q)) ||
        (r.subject && r.subject.toLowerCase().includes(q)) ||
        (r.date && r.date.includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [attendanceRecords, statusFilter, searchQuery]);

  const attendanceStats = useMemo(() => {
    const total_days = attendanceRecords.length;
    const present_days = attendanceRecords.filter((r) => r.status === 'present').length;
    const absent_days = attendanceRecords.filter((r) => r.status === 'absent').length;
    const late_days = attendanceRecords.filter((r) => r.status === 'late').length;
    const attendance_percentage = total_days > 0 ? (present_days / total_days) * 100 : 0;
    return { total_days, present_days, absent_days, late_days, attendance_percentage };
  }, [attendanceRecords]);

  const rosterSummary = useMemo(() => {
    const total = roster.length;
    const present = roster.filter((s) => s.status === 'present').length;
    const absent = roster.filter((s) => s.status === 'absent').length;
    const late = roster.filter((s) => s.status === 'late').length;
    return { total, present, absent, late };
  }, [roster]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return '#10B981';
      case 'absent': return '#EF4444';
      case 'late': return '#F59E0B';
      default: return colors.textSecondary;
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'present': return '#ECFDF5';
      case 'absent': return '#FEF2F2';
      case 'late': return '#FFFBEB';
      default: return colors.surface;
    }
  };

  const renderMarkTab = () => (
    <View style={{ paddingBottom: 40 }}>
      {/* Class, Section & Date Controls */}
      <View style={[styles.statsCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Class / Standard</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {standardsOptions.map((std) => (
            <TouchableOpacity
              key={std}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedStandard === std ? colors.primary : colors.background,
                  borderColor: selectedStandard === std ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedStandard(std)}
            >
              <Text style={{ color: selectedStandard === std ? '#FFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                {std}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Section</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {sectionsOptions.map((sec) => (
            <TouchableOpacity
              key={sec}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedSection === sec ? colors.primary : colors.background,
                  borderColor: selectedSection === sec ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedSection(sec)}
            >
              <Text style={{ color: selectedSection === sec ? '#FFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                {sec}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Attendance Date (YYYY-MM-DD)</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
          value={attendanceDate}
          onChangeText={setAttendanceDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textSecondary}
        />

        {/* Live Session Summary + Mark All Present */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            Present: <Text style={{ color: '#10B981', fontWeight: 'bold' }}>{rosterSummary.present}</Text> •
            Absent: <Text style={{ color: '#EF4444', fontWeight: 'bold' }}> {rosterSummary.absent}</Text> •
            Late: <Text style={{ color: '#F59E0B', fontWeight: 'bold' }}> {rosterSummary.late}</Text>
          </Text>
          <TouchableOpacity onPress={handleMarkAllPresent}>
            <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 12 }}>✓ Mark All Present</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Roster Student Rows */}
      {filteredRoster.length === 0 ? (
        <EmptyState
          icon="👩‍🎓"
          title="No Students Found"
          description={`No student roster available for ${selectedStandard} - ${selectedSection}.`}
          actionText="Reset Filters"
          onAction={() => {
            setSearchQuery('');
            setSelectedStandard('Grade 10');
            setSelectedSection('Section A');
          }}
        />
      ) : (
        filteredRoster.map((stu) => (
          <View key={stu.student_id} style={[styles.recordCard, { backgroundColor: colors.surface }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.textPrimary }}>{stu.student_name}</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>Roll #{stu.roll_number}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(stu.status) }]}>
                <Text style={[styles.statusText, { color: getStatusColor(stu.status) }]}>
                  {stu.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['present', 'absent', 'late'] as const).map((statusOption) => {
                const active = stu.status === statusOption;
                return (
                  <TouchableOpacity
                    key={statusOption}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: active ? getStatusColor(statusOption) : colors.border,
                      backgroundColor: active ? getStatusColor(statusOption) : colors.background,
                      alignItems: 'center',
                    }}
                    onPress={() => handleStatusChange(stu.student_id, statusOption)}
                  >
                    <Text style={{ color: active ? '#FFF' : colors.textPrimary, fontWeight: '600', fontSize: 12 }}>
                      {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))
      )}

      {roster.length > 0 && (
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: colors.primary }, saving && { opacity: 0.7 }]}
          disabled={saving}
          onPress={handleSaveAttendance}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>💾 Save Attendance ({roster.length} Students)</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );

  const renderHistoryTab = () => (
    <View style={{ paddingBottom: 32 }}>
      <View style={[styles.statsCard, { backgroundColor: colors.surface }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <Text style={[styles.statsTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            Attendance Summary
          </Text>
          {canMarkAttendance && (
            <TouchableOpacity onPress={() => router.push('/attendance-dashboard' as any)}>
              <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>Dashboard →</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {attendanceStats.attendance_percentage.toFixed(1)}%
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Overall</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>{attendanceStats.present_days}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Present</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#EF4444' }]}>{attendanceStats.absent_days}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Absent</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#F59E0B' }]}>{attendanceStats.late_days}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Late</Text>
          </View>
        </View>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${attendanceStats.attendance_percentage}%`,
                backgroundColor: attendanceStats.attendance_percentage >= 75 ? '#10B981' : '#F59E0B',
              },
            ]}
          />
        </View>
        <Text style={[styles.totalDays, { color: colors.textSecondary }]}>
          Total Recorded Sessions: {attendanceStats.total_days}
        </Text>
      </View>

      {/* Status Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {(['all', 'present', 'absent', 'late'] as const).map((st) => (
          <TouchableOpacity
            key={st}
            style={[
              styles.chip,
              {
                backgroundColor: statusFilter === st ? colors.primary : colors.surface,
                borderColor: statusFilter === st ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={{ color: statusFilter === st ? '#FFF' : colors.textPrimary, fontWeight: '600', fontSize: 12 }}>
              {st.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        Attendance History ({filteredHistory.length})
      </Text>

      {filteredHistory.length > 0 ? (
        filteredHistory.map((record) => (
          <View key={record.id} style={[styles.recordCard, { backgroundColor: colors.surface }]}>
            <View style={styles.recordHeader}>
              <View>
                {record.student_name && (
                  <Text style={{ fontSize: 15, fontWeight: 'bold', color: colors.textPrimary }}>
                    {record.student_name}
                  </Text>
                )}
                <Text style={[styles.recordDate, { color: colors.textSecondary }]}>{record.date}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(record.status) }]}>
                <Text style={[styles.statusText, { color: getStatusColor(record.status) }]}>
                  {record.status.toUpperCase()}
                </Text>
              </View>
            </View>
            <View style={styles.recordDetails}>
              <Text style={[styles.recordSubject, { color: colors.textPrimary }]}>{record.subject}</Text>
              <Text style={[styles.recordInfo, { color: colors.textSecondary }]}>
                {record.period} • {record.teacher}
              </Text>
              {record.remarks ? (
                <Text style={[styles.recordRemarks, { color: colors.textSecondary }]}>
                  Note: {record.remarks}
                </Text>
              ) : null}
            </View>
          </View>
        ))
      ) : (
        <EmptyState
          icon="📅"
          title="No Attendance Records"
          description="No attendance entries match the selected filters."
          actionText="Reset Filters"
          onAction={() => {
            setStatusFilter('all');
            setSearchQuery('');
          }}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Student Attendance"
        showBack={true}
        fallbackUrl="/(tabs)/classes"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <GlobalFilters compact={true} />

      {/* Search & Mode Tabs */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <TextInput
          style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary, marginBottom: 10 }]}
          placeholder="Search student name, roll no, date, or subject..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        {canMarkAttendance && (
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'mark' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
              onPress={() => setActiveTab('mark')}
            >
              <Text style={{ fontWeight: '600', color: activeTab === 'mark' ? colors.primary : colors.textSecondary }}>
                Mark Attendance
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'history' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
              onPress={() => setActiveTab('history')}
            >
              <Text style={{ fontWeight: '600', color: activeTab === 'history' ? colors.primary : colors.textSecondary }}>
                History & Reports
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || loading}
            onRefresh={() => {
              setRefreshing(true);
              fetchAttendanceData();
            }}
            colors={[colors.primary]}
          />
        }
      >
        {error && (
          <View style={[styles.errorCard, { backgroundColor: '#FFEBEE', borderColor: '#F44336' }]}>
            <Text style={[styles.errorText, { color: '#C62828' }]}>{error}</Text>
            <TouchableOpacity onPress={fetchAttendanceData} style={styles.retryButton}>
              <Text style={[styles.retryText, { color: colors.primary }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && attendanceRecords.length === 0 && roster.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : activeTab === 'mark' && canMarkAttendance ? (
          renderMarkTab()
        ) : (
          renderHistoryTab()
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 16 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, marginRight: 8 },
  filterLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, marginBottom: 8 },
  saveButton: { paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  saveButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  errorCard: { padding: 14, borderRadius: 8, borderWidth: 1, marginBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  errorText: { flex: 1, fontSize: 13 },
  retryButton: { paddingHorizontal: 12, paddingVertical: 6 },
  retryText: { fontSize: 13, fontWeight: 'bold' },
  statsCard: { padding: 16, borderRadius: 12, marginBottom: 16, elevation: 2 },
  statsTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 14 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 2 },
  progressBar: { height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, marginBottom: 8, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  totalDays: { fontSize: 12, textAlign: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 12 },
  recordCard: { padding: 14, borderRadius: 10, marginBottom: 10, elevation: 1 },
  recordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  recordDate: { fontSize: 12 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 10, fontWeight: 'bold' },
  recordDetails: { marginTop: 4 },
  recordSubject: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  recordInfo: { fontSize: 13, marginBottom: 2 },
  recordRemarks: { fontSize: 12, fontStyle: 'italic' },
});
