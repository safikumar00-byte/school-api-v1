import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useExams } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { apiService } from '@/api/apiService';
import { EmptyState } from '@/components/EmptyState';

interface Exam {
  id: number | string;
  title?: string;
  name?: string;
  subject: string;
  class: string;
  date: string;
  time: string;
  duration: number;
  venue: string;
  maxMarks: number;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  teacher: string;
  is_online?: boolean;
}

export default function ScheduleExamScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'calendar'>('list');
  const [filterStatus, setFilterStatus] = useState<'all' | 'upcoming' | 'ongoing' | 'completed'>('all');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [selectedDetailsExam, setSelectedDetailsExam] = useState<Exam | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newExam, setNewExam] = useState({
    title: '',
    subject: 'Mathematics',
    class: '10-A',
    date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    time: '09:00',
    duration: '120',
    venue: 'Hall A',
    maxMarks: '100',
    teacher: 'Priya Sharma',
  });

  const examParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
  }), [selectedBranch, selectedAcademicYear]);

  const { data: rawExams, loading, refetch } = useExams(examParams);
  const exams: Exam[] = useMemo(() => (Array.isArray(rawExams) ? rawExams : []), [rawExams]);
  const canManage = Boolean(user?.is_staff && user?.role?.toLowerCase() !== 'accountant');

  const openCreateModal = () => {
    setEditingExam(null);
    setNewExam({
      title: '',
      subject: 'Mathematics',
      class: '10-A',
      date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      time: '09:00',
      duration: '120',
      venue: 'Hall A',
      maxMarks: '100',
      teacher: 'Priya Sharma',
    });
    setAddModalVisible(true);
  };

  const openEditModal = (exam: Exam) => {
    setEditingExam(exam);
    setNewExam({
      title: exam.title || exam.name || '',
      subject: exam.subject || 'Mathematics',
      class: exam.class || '10-A',
      date: exam.date || '',
      time: exam.time || '09:00',
      duration: String(exam.duration || 120),
      venue: exam.venue || 'Hall A',
      maxMarks: String(exam.maxMarks || 100),
      teacher: exam.teacher || 'Priya Sharma',
    });
    setAddModalVisible(true);
  };

  const handleSaveExam = async () => {
    if (!newExam.title.trim() || !newExam.subject.trim() || !newExam.class.trim() || !newExam.date.trim() || !newExam.time.trim()) {
      Alert.alert('Validation Error', 'Please fill title, subject, class, date, and time.');
      return;
    }

    if (!newExam.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Date must be in YYYY-MM-DD format.');
      return;
    }

    const maxMarksNum = parseInt(newExam.maxMarks, 10);
    const durationNum = parseInt(newExam.duration, 10);
    if (isNaN(maxMarksNum) || maxMarksNum <= 0 || isNaN(durationNum) || durationNum <= 0) {
      Alert.alert('Invalid Numbers', 'Duration and Maximum Marks must be positive numbers.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        title: newExam.title.trim(),
        name: newExam.title.trim(),
        subject: newExam.subject.trim(),
        class: newExam.class.trim(),
        date: newExam.date.trim(),
        time: newExam.time.trim(),
        duration: durationNum,
        venue: newExam.venue.trim() || 'Exam Hall',
        maxMarks: maxMarksNum,
        teacher: newExam.teacher.trim() || 'Assigned Invigilator',
        branch: selectedBranch || 1,
      };

      if (editingExam) {
        await apiService.updateExamSchedule(editingExam.id, payload);
        Alert.alert('Updated', 'Exam schedule updated successfully.');
      } else {
        await apiService.createExamSchedule(payload);
        Alert.alert('Success', 'Exam scheduled successfully.');
      }

      await refetch();
      setAddModalVisible(false);
    } catch (err: any) {
      Alert.alert('Schedule Error', err.response?.data?.detail || err.message || 'Could not schedule exam.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelExam = (exam: Exam) => {
    Alert.alert('Cancel Exam', `Cancel "${exam.title || exam.name}"?`, [
      { text: 'Keep Exam', style: 'cancel' },
      {
        text: 'Cancel Exam',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiService.updateExamSchedule(exam.id, { status: 'cancelled' });
            await refetch();
          } catch (err) {
            Alert.alert('Error', 'Failed to cancel exam.');
          }
        },
      },
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming': return '#3B82F6';
      case 'ongoing': return '#F59E0B';
      case 'completed': return '#10B981';
      case 'cancelled': return '#EF4444';
      default: return colors.textSecondary;
    }
  };

  const filteredExams = useMemo(() => {
    if (filterStatus === 'all') return exams;
    return exams.filter((exam: Exam) => exam.status === filterStatus);
  }, [exams, filterStatus]);

  const renderExamCard = ({ item }: { item: Exam }) => (
    <View style={[styles.examCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={styles.examInfo}>
          <Text style={[styles.examTitle, { color: colors.textPrimary }]}>{item.title || item.name}</Text>
          <Text style={[styles.examDetails, { color: colors.textSecondary }]}>
            {item.subject} • Class {item.class}
          </Text>
          <Text style={[styles.examDetails, { color: colors.textSecondary }]}>
            📅 {item.date || 'TBD'} at {item.time || '09:00'} • {item.duration || 120} min
          </Text>
          <Text style={[styles.examDetails, { color: colors.textSecondary }]}>
            📍 {item.venue || 'Main Hall'} • Max: {item.maxMarks || 100} marks
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{String(item.status || 'upcoming').toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.examActions}>
        {canManage && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={() => openEditModal(item)}
          >
            <Text style={styles.actionButtonText}>Edit</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
          onPress={() => setSelectedDetailsExam(item)}
        >
          <Text style={styles.actionButtonText}>Details</Text>
        </TouchableOpacity>
        {canManage && item.status === 'upcoming' && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#EF4444' }]}
            onPress={() => handleCancelExam(item)}
          >
            <Text style={styles.actionButtonText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderCalendarContent = () => {
    const sorted = [...filteredExams].sort((a: Exam, b: Exam) => String(a.date).localeCompare(String(b.date)));
    return (
      <ScrollView style={styles.listContent}>
        <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 }}>
          Chronological Exam Timeline
        </Text>
        {sorted.length === 0 ? (
          <EmptyState icon="📆" title="No Exams Scheduled" description="No exams in timeline." />
        ) : (
          sorted.map((ex: Exam) => (
            <View key={ex.id} style={[styles.examCard, { backgroundColor: colors.surface, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: getStatusColor(ex.status) }]}>
              <Text style={{ fontSize: 12, fontWeight: 'bold', color: colors.primary }}>
                {ex.date} • {ex.time} ({ex.duration}m)
              </Text>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.textPrimary, marginVertical: 3 }}>
                {ex.title || ex.name}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                {ex.subject} • Class {ex.class} • {ex.venue}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Exam Schedule"
        showBack={true}
        fallbackUrl="/exams/student-exam-timetable"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
        {[
          { key: 'list', label: 'Schedule List' },
          { key: 'calendar', label: 'Date Timeline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text style={[styles.tabText, { color: activeTab === tab.key ? colors.primary : colors.textSecondary }]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={[styles.filterContainer, { backgroundColor: colors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'all', label: 'All' },
            { key: 'upcoming', label: 'Upcoming' },
            { key: 'ongoing', label: 'Ongoing' },
            { key: 'completed', label: 'Completed' },
          ].map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterButton,
                {
                  backgroundColor: filterStatus === filter.key ? colors.primary : colors.background,
                  borderColor: colors.border
                }
              ]}
              onPress={() => setFilterStatus(filter.key as any)}
            >
              <Text style={[styles.filterButtonText, { color: filterStatus === filter.key ? '#FFFFFF' : colors.textPrimary }]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {exams.filter((e: Exam) => e.status === 'upcoming').length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Upcoming</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {exams.filter((e: Exam) => e.status === 'ongoing').length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Ongoing</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            {exams.filter((e: Exam) => e.status === 'completed').length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completed</Text>
        </View>
      </View>

      {loading && exams.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : activeTab === 'list' ? (
        <FlatList
          data={filteredExams}
          renderItem={renderExamCard}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              icon="📝"
              title="No Exams Found"
              description="No exams match the selected status filter."
              actionText="Show All"
              onAction={() => setFilterStatus('all')}
            />
          }
        />
      ) : (
        renderCalendarContent()
      )}

      {canManage && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={openCreateModal}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Add/Edit Exam Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isSubmitting && setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollContainer}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {editingExam ? 'Edit Exam Schedule' : 'Schedule New Exam'}
              </Text>

              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Exam Title *"
                placeholderTextColor={colors.textSecondary}
                value={newExam.title}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, title: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Subject *"
                placeholderTextColor={colors.textSecondary}
                value={newExam.subject}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, subject: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Class (e.g. 10-A) *"
                placeholderTextColor={colors.textSecondary}
                value={newExam.class}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, class: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Date (YYYY-MM-DD) *"
                placeholderTextColor={colors.textSecondary}
                value={newExam.date}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, date: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Time (HH:MM) *"
                placeholderTextColor={colors.textSecondary}
                value={newExam.time}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, time: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Duration (minutes)"
                placeholderTextColor={colors.textSecondary}
                value={newExam.duration}
                keyboardType="numeric"
                onChangeText={(text) => setNewExam(prev => ({ ...prev, duration: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Venue"
                placeholderTextColor={colors.textSecondary}
                value={newExam.venue}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, venue: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Maximum Marks"
                placeholderTextColor={colors.textSecondary}
                value={newExam.maxMarks}
                keyboardType="numeric"
                onChangeText={(text) => setNewExam(prev => ({ ...prev, maxMarks: text }))}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Invigilator / Teacher Name"
                placeholderTextColor={colors.textSecondary}
                value={newExam.teacher}
                onChangeText={(text) => setNewExam(prev => ({ ...prev, teacher: text }))}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.border }]}
                  disabled={isSubmitting}
                  onPress={() => setAddModalVisible(false)}
                >
                  <Text style={[styles.modalButtonText, { color: colors.textPrimary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  disabled={isSubmitting}
                  onPress={handleSaveExam}
                >
                  {isSubmitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.modalButtonText}>Save</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Details Modal */}
      <Modal
        visible={Boolean(selectedDetailsExam)}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setSelectedDetailsExam(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, margin: 20 }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {selectedDetailsExam?.title || selectedDetailsExam?.name}
            </Text>
            {selectedDetailsExam && (
              <View style={{ gap: 8, marginBottom: 16 }}>
                <Text style={{ color: colors.textSecondary }}>Subject: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{selectedDetailsExam.subject}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Class: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{selectedDetailsExam.class}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Date & Time: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{selectedDetailsExam.date} at {selectedDetailsExam.time}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Duration: <Text style={{ color: colors.textPrimary }}>{selectedDetailsExam.duration} minutes</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Venue: <Text style={{ color: colors.textPrimary }}>{selectedDetailsExam.venue}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Max Marks: <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{selectedDetailsExam.maxMarks}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Invigilator: <Text style={{ color: colors.textPrimary }}>{selectedDetailsExam.teacher}</Text></Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.primary, flex: 0, paddingVertical: 12 }]}
              onPress={() => setSelectedDetailsExam(null)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabContainer: { flexDirection: 'row', paddingHorizontal: 16 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  filterContainer: { paddingVertical: 8, paddingHorizontal: 16 },
  filterButton: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, marginRight: 8, borderWidth: 1 },
  filterButtonText: { fontSize: 12, fontWeight: '600' },
  statsContainer: { flexDirection: 'row', padding: 14, marginHorizontal: 16, marginTop: 8, borderRadius: 12 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', marginBottom: 2 },
  statLabel: { fontSize: 12 },
  listContent: { padding: 16, paddingBottom: 80 },
  examCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  examInfo: { flex: 1 },
  examTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 4 },
  examDetails: { fontSize: 13, marginBottom: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  examActions: { flexDirection: 'row', gap: 8 },
  actionButton: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  actionButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  fab: { position: 'absolute', right: 16, bottom: 16, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  fabText: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center' },
  modalScrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  modalContent: { padding: 20, borderRadius: 12 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 14, textAlign: 'center' },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 14 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 12 },
  modalButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  modalButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
