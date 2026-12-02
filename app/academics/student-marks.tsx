import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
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
import { useStudentExamMarks, useExamTypes, useSubjects } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { apiService } from '@/api/apiService';
import { EmptyState } from '@/components/EmptyState';

interface StudentMarkRecord {
  id: number;
  student: {
    id: number;
    name: string;
    roll_number?: string;
    standard?: string;
    section?: string;
  };
  subject: {
    id: number;
    name: string;
  };
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  grade: string;
  exam_type: string;
  exam_date: string;
}

const KNOWN_STUDENTS = [
  { id: 11, name: 'Rohan Verma', roll_number: '10A03' },
  { id: 7, name: 'Aarav Patel', roll_number: '10A01' },
  { id: 8, name: 'Ananya Sharma', roll_number: '10A02' },
];

export default function StudentMarksScreen() {
  const { colors } = useTheme();
  const { user, hasPermission } = useAuth();
  const router = useRouter();
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const userRole = (user?.role || '').toLowerCase();
  const canEnterMarks = Boolean(
    user?.is_staff &&
    userRole !== 'student' &&
    userRole !== 'parent' &&
    userRole !== 'accountant' &&
    hasPermission('academics.marks.entry')
  );

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'view' | 'entry'>('view');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('All');
  const [selectedExamFilter, setSelectedExamFilter] = useState('All');
  const [isSaving, setIsSaving] = useState(false);

  // Edit existing mark modal
  const [editingMark, setEditingMark] = useState<StudentMarkRecord | null>(null);
  const [editObtained, setEditObtained] = useState('');

  // New marks entry form
  const [newMark, setNewMark] = useState({
    studentId: 11,
    studentName: 'Rohan Verma',
    rollNumber: '10A03',
    subject: 'Mathematics',
    examType: 'Unit Test 1',
    maxMarks: '100',
    obtainedMarks: '',
  });

  const marksParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
  }), [selectedBranch, selectedAcademicYear]);

  const { data: marksRaw, loading, refetch } = useStudentExamMarks(marksParams);
  const { data: apiSubjects } = useSubjects({ branch: selectedBranch });
  const { data: apiExamTypes } = useExamTypes();

  const marks: StudentMarkRecord[] = useMemo(() => {
    if (Array.isArray(marksRaw)) return marksRaw;
    if (marksRaw && Array.isArray((marksRaw as any).results)) return (marksRaw as any).results;
    return [];
  }, [marksRaw]);

  const subjectNames: string[] = useMemo(() => {
    const names: string[] = apiSubjects?.length
      ? apiSubjects.map((s: any) => String(s.name))
      : ['Mathematics', 'Physics', 'Chemistry', 'English Literature', 'Computer Science'];
    return ['All', ...Array.from(new Set<string>(names))];
  }, [apiSubjects]);

  const examTypeNames: string[] = useMemo(() => {
    const rawList = Array.isArray(apiExamTypes) ? apiExamTypes : (apiExamTypes as any)?.results || [];
    const names: string[] = rawList.length
      ? rawList.map((e: any) => String(e.name))
      : ['Unit Test 1', 'Mid-Term Examination', 'Unit Test 2', 'Final Annual Examination'];
    return ['All', ...Array.from(new Set<string>(names))];
  }, [apiExamTypes]);

  const calculateGrade = (obtained: number, max: number) => {
    if (!max || max <= 0 || isNaN(obtained)) return 'F';
    const percentage = (obtained / max) * 100;
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C';
    return 'F';
  };

  const filteredMarks = useMemo(() => {
    return marks.filter((m) => {
      const matchSub = selectedSubjectFilter === 'All' || m.subject?.name === selectedSubjectFilter;
      const matchExam = selectedExamFilter === 'All' || m.exam_type === selectedExamFilter;
      return matchSub && matchExam;
    });
  }, [marks, selectedSubjectFilter, selectedExamFilter]);

  const stats = useMemo(() => {
    if (filteredMarks.length === 0) return { avg: 0, highest: 0, lowest: 0 };
    const pcts = filteredMarks.map((m) => m.percentage);
    return {
      avg: pcts.reduce((a, b) => a + b, 0) / pcts.length,
      highest: Math.max(...filteredMarks.map((m) => m.marks_obtained)),
      lowest: Math.min(...filteredMarks.map((m) => m.marks_obtained)),
    };
  }, [filteredMarks]);

  const handleSaveMark = async () => {
    const max = parseFloat(newMark.maxMarks);
    const obtained = parseFloat(newMark.obtainedMarks);

    if (isNaN(max) || max <= 0) {
      Alert.alert('Invalid Max Marks', 'Maximum marks must be greater than 0.');
      return;
    }
    if (isNaN(obtained) || obtained < 0 || obtained > max) {
      Alert.alert('Invalid Marks', `Obtained marks must be between 0 and ${max}.`);
      return;
    }

    try {
      setIsSaving(true);
      await apiService.createStudentMark({
        student_id: newMark.studentId,
        student_name: newMark.studentName,
        roll_number: newMark.rollNumber,
        subject_name: newMark.subject,
        exam_type: newMark.examType,
        marks_obtained: obtained,
        total_marks: max,
        branch: selectedBranch || 1,
      });

      await refetch();
      setNewMark((prev) => ({ ...prev, obtainedMarks: '' }));
      setActiveTab('view');
      Alert.alert('Saved', `Marks recorded for ${newMark.studentName} (${newMark.subject}).`);
    } catch (err: any) {
      if (err.response?.status === 409) {
        const existingId = err.response?.data?.existing_id;
        Alert.alert(
          'Duplicate Entry Detected',
          err.response?.data?.detail || 'Marks already exist for this student, subject, and exam.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Overwrite Existing',
              onPress: async () => {
                try {
                  if (existingId) {
                    await apiService.updateStudentMark(existingId, { marks_obtained: obtained, total_marks: max });
                  } else {
                    await apiService.createStudentMark({
                      student_id: newMark.studentId,
                      student_name: newMark.studentName,
                      roll_number: newMark.rollNumber,
                      subject_name: newMark.subject,
                      exam_type: newMark.examType,
                      marks_obtained: obtained,
                      total_marks: max,
                      overwrite: true,
                    });
                  }
                  await refetch();
                  setNewMark((prev) => ({ ...prev, obtainedMarks: '' }));
                  setActiveTab('view');
                } catch (e: any) {
                  Alert.alert('Update Failed', 'Could not update existing marks.');
                }
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', err.response?.data?.detail || err.message || 'Could not save marks.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateExistingMark = async () => {
    if (!editingMark) return;
    const obtained = parseFloat(editObtained);
    if (isNaN(obtained) || obtained < 0 || obtained > editingMark.total_marks) {
      Alert.alert('Invalid Marks', `Marks must be between 0 and ${editingMark.total_marks}.`);
      return;
    }

    try {
      setIsSaving(true);
      await apiService.updateStudentMark(editingMark.id, { marks_obtained: obtained });
      await refetch();
      setEditingMark(null);
      Alert.alert('Updated', 'Student marks updated cleanly.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Could not update marks.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderMarkItem = ({ item }: { item: StudentMarkRecord }) => (
    <View style={[styles.markItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.studentInfo}>
        <Text style={[styles.studentName, { color: colors.textPrimary }]}>{item.student?.name}</Text>
        <Text style={[styles.rollNumber, { color: colors.textSecondary }]}>
          {item.student?.roll_number} • {item.subject?.name}
        </Text>
      </View>
      <View style={styles.markDetails}>
        <Text style={[styles.examType, { color: colors.textSecondary }]}>{item.exam_type}</Text>
        <Text style={[styles.marks, { color: colors.textPrimary }]}>
          {item.marks_obtained}/{item.total_marks} ({item.percentage}%)
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={[styles.gradeBadge, {
            backgroundColor: item.grade?.startsWith('A') ? '#10B981' : item.grade?.startsWith('B') ? '#F59E0B' : '#EF4444'
          }]}>
            <Text style={styles.gradeText}>{item.grade}</Text>
          </View>
          {canEnterMarks && (
            <TouchableOpacity
              onPress={() => {
                setEditingMark(item);
                setEditObtained(String(item.marks_obtained));
              }}
            >
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  const renderViewContent = () => (
    <View style={styles.content}>
      {/* Subject & Exam Filters */}
      <View style={[styles.filtersContainer, { backgroundColor: colors.surface }]}>
        <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 6 }]}>Subject</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {subjectNames.map((sub: string) => (
            <TouchableOpacity
              key={sub}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: selectedSubjectFilter === sub ? colors.primary : colors.border,
                backgroundColor: selectedSubjectFilter === sub ? colors.primary : colors.background,
                marginRight: 8,
              }}
              onPress={() => setSelectedSubjectFilter(sub)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: selectedSubjectFilter === sub ? '#FFF' : colors.textPrimary }}>
                {sub}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 6 }]}>Exam Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {examTypeNames.map((et: string) => (
            <TouchableOpacity
              key={et}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: selectedExamFilter === et ? colors.primary : colors.border,
                backgroundColor: selectedExamFilter === et ? colors.primary : colors.background,
                marginRight: 8,
              }}
              onPress={() => setSelectedExamFilter(et)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: selectedExamFilter === et ? '#FFF' : colors.textPrimary }}>
                {et}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Live Statistics */}
      <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{stats.avg.toFixed(1)}%</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Average</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#10B981' }]}>{stats.highest}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Highest</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>{stats.lowest}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Lowest</Text>
        </View>
      </View>

      {loading && marks.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredMarks}
          renderItem={renderMarkItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.marksList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              icon="📊"
              title="No Marks Found"
              description="No marks match the selected subject and examination filters."
              actionText="Reset Filters"
              onAction={() => {
                setSelectedSubjectFilter('All');
                setSelectedExamFilter('All');
              }}
            />
          }
        />
      )}
    </View>
  );

  const renderEntryContent = () => (
    <ScrollView style={styles.content}>
      <View style={[styles.formContainer, { backgroundColor: colors.surface }]}>
        <Text style={[styles.formTitle, { color: colors.textPrimary }]}>Enter Student Marks</Text>

        {/* Student Selector */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Select Student *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {KNOWN_STUDENTS.map((st) => (
              <TouchableOpacity
                key={st.id}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: newMark.studentId === st.id ? colors.primary : colors.border,
                  backgroundColor: newMark.studentId === st.id ? colors.primary : colors.background,
                  marginRight: 8,
                }}
                onPress={() => setNewMark({ ...newMark, studentId: st.id, studentName: st.name, rollNumber: st.roll_number })}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: newMark.studentId === st.id ? '#FFF' : colors.textPrimary }}>
                  {st.name} ({st.roll_number})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Subject Selector */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Subject *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {subjectNames.filter((s) => s !== 'All').map((sub: string) => (
              <TouchableOpacity
                key={sub}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: newMark.subject === sub ? colors.primary : colors.border,
                  backgroundColor: newMark.subject === sub ? colors.primary : colors.background,
                  marginRight: 8,
                }}
                onPress={() => setNewMark({ ...newMark, subject: sub })}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: newMark.subject === sub ? '#FFF' : colors.textPrimary }}>
                  {sub}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Exam Type Selector */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Examination *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {examTypeNames.filter((e) => e !== 'All').map((et: string) => (
              <TouchableOpacity
                key={et}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: newMark.examType === et ? colors.primary : colors.border,
                  backgroundColor: newMark.examType === et ? colors.primary : colors.background,
                  marginRight: 8,
                }}
                onPress={() => setNewMark({ ...newMark, examType: et })}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: newMark.examType === et ? '#FFF' : colors.textPrimary }}>
                  {et}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Maximum Marks *</Text>
          <TextInput
            style={[styles.textInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
            value={newMark.maxMarks}
            onChangeText={(text) => setNewMark({ ...newMark, maxMarks: text })}
            keyboardType="numeric"
            placeholder="100"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Obtained Marks *</Text>
          <TextInput
            style={[styles.textInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
            value={newMark.obtainedMarks}
            onChangeText={(text) => setNewMark({ ...newMark, obtainedMarks: text })}
            keyboardType="numeric"
            placeholder="Enter marks"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {newMark.obtainedMarks !== '' && !isNaN(parseFloat(newMark.obtainedMarks)) && (
          <View style={styles.gradePreview}>
            <Text style={[styles.gradePreviewLabel, { color: colors.textSecondary }]}>Computed Grade:</Text>
            <Text style={[styles.gradePreviewValue, { color: colors.primary }]}>
              {calculateGrade(parseFloat(newMark.obtainedMarks), parseFloat(newMark.maxMarks))}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: colors.primary }, isSaving && { opacity: 0.7 }]}
          disabled={isSaving}
          onPress={handleSaveMark}
        >
          {isSaving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveButtonText}>Save Marks</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Student Marks & Grading"
        showBack={true}
        fallbackUrl="/(tabs)/classes"
        onMenuPress={() => setDrawerVisible(true)}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {canEnterMarks && (
        <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'view' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab('view')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'view' ? colors.primary : colors.textSecondary }]}>
              View Marks ({marks.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'entry' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab('entry')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'entry' ? colors.primary : colors.textSecondary }]}>
              + Enter Marks
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === 'view' || !canEnterMarks ? renderViewContent() : renderEntryContent()}

      {/* Edit Mark Modal */}
      <Modal
        visible={Boolean(editingMark)}
        animationType="fade"
        transparent={true}
        onRequestClose={() => !isSaving && setEditingMark(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '88%', backgroundColor: colors.surface, borderRadius: 12, padding: 20 }}>
            <Text style={{ fontSize: 17, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
              Update Marks
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 14 }}>
              {editingMark?.student?.name} • {editingMark?.subject?.name} ({editingMark?.exam_type})
            </Text>
            <TextInput
              style={[styles.textInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background, marginBottom: 16 }]}
              keyboardType="numeric"
              value={editObtained}
              onChangeText={setEditObtained}
              placeholder={`0 - ${editingMark?.total_marks || 100}`}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 11, borderRadius: 8, backgroundColor: colors.border, alignItems: 'center' }}
                onPress={() => setEditingMark(null)}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 11, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center' }}
                onPress={handleUpdateExistingMark}
              >
                <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabContainer: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 15, fontWeight: '600' },
  content: { flex: 1 },
  filtersContainer: { padding: 14, marginHorizontal: 16, marginTop: 12, borderRadius: 12 },
  statsContainer: { flexDirection: 'row', padding: 14, marginHorizontal: 16, marginTop: 10, borderRadius: 12 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', marginBottom: 2 },
  statLabel: { fontSize: 12 },
  marksList: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  markItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, marginBottom: 8, borderWidth: 1 },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  rollNumber: { fontSize: 12 },
  markDetails: { alignItems: 'flex-end' },
  examType: { fontSize: 11, marginBottom: 2 },
  marks: { fontSize: 14, fontWeight: 'bold', marginBottom: 4 },
  gradeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  gradeText: { color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' },
  formContainer: { margin: 16, padding: 18, borderRadius: 12 },
  formTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  formField: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  textInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  gradePreview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  gradePreviewLabel: { fontSize: 15, marginRight: 8 },
  gradePreviewValue: { fontSize: 20, fontWeight: 'bold' },
  saveButton: { paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
});
