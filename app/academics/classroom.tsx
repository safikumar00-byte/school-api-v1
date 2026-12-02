import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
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
import { useClassrooms } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { apiService } from '@/api/apiService';
import { EmptyState } from '@/components/EmptyState';

interface Classroom {
  id: string;
  name: string;
  grade: string;
  section?: string;
  roomNo: string;
  teacher: string;
  studentCount: number;
  capacity: number;
  subjects: string[];
  status: 'active' | 'inactive';
}

export default function ClassroomScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { selectedBranch } = useGlobalFilters();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'assignments' | 'timetable'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null);
  const [detailsClassroom, setDetailsClassroom] = useState<Classroom | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    grade: 'Grade 10',
    roomNo: '',
    teacher: '',
    capacity: '40',
    subjectsText: 'Mathematics, Physics',
  });

  const classroomParams = useMemo(() => ({ branch: selectedBranch }), [selectedBranch]);
  const { data: classrooms, loading, refetch } = useClassrooms(classroomParams);

  const canManage = Boolean(user?.is_staff && user?.role?.toLowerCase() !== 'accountant');

  const filteredClassrooms = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return classrooms;
    return classrooms.filter((c: Classroom) =>
      c.name.toLowerCase().includes(q) ||
      c.grade.toLowerCase().includes(q) ||
      c.roomNo.toLowerCase().includes(q) ||
      (c.teacher && c.teacher.toLowerCase().includes(q))
    );
  }, [classrooms, searchQuery]);

  const openAddModal = () => {
    setEditingClassroom(null);
    setForm({ name: '', grade: 'Grade 10', roomNo: '', teacher: '', capacity: '40', subjectsText: 'Mathematics, Physics' });
    setAddModalVisible(true);
  };

  const openEditModal = (item: Classroom) => {
    setEditingClassroom(item);
    setForm({
      name: item.name,
      grade: item.grade,
      roomNo: item.roomNo,
      teacher: item.teacher,
      capacity: String(item.capacity),
      subjectsText: (item.subjects || []).join(', '),
    });
    setAddModalVisible(true);
  };

  const handleSaveClassroom = async () => {
    if (!form.name.trim() || !form.grade.trim() || !form.roomNo.trim()) {
      Alert.alert('Validation Error', 'Classroom name, grade, and room number are required.');
      return;
    }

    const cap = parseInt(form.capacity, 10) || 35;
    const subjectsArr = form.subjectsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      setIsSubmitting(true);
      const payload = {
        name: form.name.trim(),
        grade: form.grade.trim(),
        roomNo: form.roomNo.trim(),
        teacher: form.teacher.trim() || 'Unassigned',
        capacity: cap,
        subjects: subjectsArr,
        branch: selectedBranch || 1,
      };

      if (editingClassroom) {
        await apiService.updateClassroom(editingClassroom.id, payload);
        Alert.alert('Updated', 'Classroom details & assignments updated.');
      } else {
        await apiService.createClassroom(payload);
        Alert.alert('Success', 'New classroom created.');
      }

      await refetch();
      setAddModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || err.message || 'Failed to save classroom.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderClassroomCard = ({ item }: { item: Classroom }) => {
    const cap = item.capacity || 40;
    const ratio = Math.min(100, Math.round(((item.studentCount || 0) / cap) * 100));
    return (
      <TouchableOpacity
        style={[styles.classroomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => setDetailsClassroom(item)}
      >
        <View style={styles.cardHeader}>
          <View style={styles.classroomInfo}>
            <Text style={[styles.classroomName, { color: colors.textPrimary }]}>{item.name}</Text>
            <Text style={[styles.classroomDetails, { color: colors.textSecondary }]}>
              {item.grade} • Room {item.roomNo}
            </Text>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.status === 'active' ? '#10B981' : '#8E8E93' }
          ]}>
            <Text style={styles.statusText}>{String(item.status || 'active').toUpperCase()}</Text>
          </View>
        </View>

        <Text style={[styles.teacherName, { color: colors.textPrimary }]}>
          👨‍🏫 {item.teacher}
        </Text>

        <View style={styles.occupancyContainer}>
          <Text style={[styles.occupancyText, { color: colors.textSecondary }]}>
            Enrolled Strength: {item.studentCount || 0}/{cap} ({ratio}%)
          </Text>
          <View style={[styles.occupancyBar, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.occupancyFill,
                { backgroundColor: colors.primary, width: `${ratio}%` },
              ]}
            />
          </View>
        </View>

        {Array.isArray(item.subjects) && item.subjects.length > 0 && (
          <View style={styles.subjectsContainer}>
            <Text style={[styles.subjectsLabel, { color: colors.textSecondary }]}>Subjects:</Text>
            <View style={styles.subjectsList}>
              {item.subjects.slice(0, 4).map((subject, index) => (
                <View
                  key={index}
                  style={[styles.subjectBadge, { backgroundColor: colors.primary + '20' }]}
                >
                  <Text style={[styles.subjectText, { color: colors.primary }]}>{subject}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.classroomActions}>
          {canManage && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={() => openEditModal(item)}
            >
              <Text style={styles.actionButtonText}>Edit Assignment</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
            onPress={() => router.push('/academics/class-timetable' as any)}
          >
            <Text style={styles.actionButtonText}>View Timetable</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderAssignmentsTab = () => (
    <ScrollView style={styles.listContent}>
      {filteredClassrooms.map((cls: Classroom) => (
        <View key={cls.id} style={[styles.classroomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={[styles.classroomName, { color: colors.textPrimary }]}>{cls.name}</Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primary }}>{cls.roomNo}</Text>
          </View>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 4 }}>
            Lead Teacher: <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>{cls.teacher}</Text>
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 10 }}>
            Assigned Subjects: <Text style={{ color: colors.textPrimary }}>{(cls.subjects || []).join(', ') || 'None'}</Text>
          </Text>
          {canManage && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={() => openEditModal(cls)}
            >
              <Text style={styles.actionButtonText}>Update Teacher / Subjects</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );

  const renderTimetableTab = () => (
    <ScrollView style={styles.listContent}>
      <View style={[styles.classroomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.classroomName, { color: colors.textPrimary, marginBottom: 8 }]}>
          Classroom Schedule Overview
        </Text>
        <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 14 }}>
          Room allocations across active grades for the selected branch.
        </Text>
        {filteredClassrooms.map((cls: Classroom) => (
          <View key={cls.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.textPrimary }}>Room {cls.roomNo} — {cls.grade}</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Homeroom: {cls.teacher} • {cls.studentCount} Students</Text>
            </View>
            <TouchableOpacity
              style={{ backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
              onPress={() => router.push('/academics/class-timetable' as any)}
            >
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>Grid</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Classroom Management"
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

      {/* Search */}
      <View style={{ padding: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <TextInput
          style={{
            backgroundColor: colors.background,
            color: colors.textPrimary,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            fontSize: 14,
          }}
          placeholder="Search classroom, room no, grade, or teacher..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
        {[
          { key: 'list', label: 'Classrooms' },
          { key: 'assignments', label: 'Assignments' },
          { key: 'timetable', label: 'Room Schedule' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === tab.key ? colors.primary : colors.textSecondary }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats */}
      <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{filteredClassrooms.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Classrooms</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            {filteredClassrooms.filter((c: Classroom) => c.status === 'active').length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Active</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {filteredClassrooms.reduce((sum: number, c: Classroom) => sum + (c.studentCount || 0), 0)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Students</Text>
        </View>
      </View>

      {loading && classrooms.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : activeTab === 'list' ? (
        <FlatList
          data={filteredClassrooms}
          renderItem={renderClassroomCard}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="🏫"
              title="No Classrooms Found"
              description="No classrooms match your current search or branch selection."
              actionText="Clear Search"
              onAction={() => setSearchQuery('')}
            />
          }
        />
      ) : activeTab === 'assignments' ? (
        renderAssignmentsTab()
      ) : (
        renderTimetableTab()
      )}

      {canManage && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={openAddModal}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Add/Edit Classroom Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isSubmitting && setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {editingClassroom ? 'Edit Classroom & Assignment' : 'Add New Classroom'}
            </Text>

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Classroom Name *"
              placeholderTextColor={colors.textSecondary}
              value={form.name}
              onChangeText={(text) => setForm((prev) => ({ ...prev, name: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Grade (e.g. Grade 10) *"
              placeholderTextColor={colors.textSecondary}
              value={form.grade}
              onChangeText={(text) => setForm((prev) => ({ ...prev, grade: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Room Number (e.g. R-101) *"
              placeholderTextColor={colors.textSecondary}
              value={form.roomNo}
              onChangeText={(text) => setForm((prev) => ({ ...prev, roomNo: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Assigned Teacher"
              placeholderTextColor={colors.textSecondary}
              value={form.teacher}
              onChangeText={(text) => setForm((prev) => ({ ...prev, teacher: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Subjects (comma separated)"
              placeholderTextColor={colors.textSecondary}
              value={form.subjectsText}
              onChangeText={(text) => setForm((prev) => ({ ...prev, subjectsText: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Capacity"
              placeholderTextColor={colors.textSecondary}
              value={form.capacity}
              onChangeText={(text) => setForm((prev) => ({ ...prev, capacity: text }))}
              keyboardType="numeric"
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
                onPress={handleSaveClassroom}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalButtonText}>{editingClassroom ? 'Save Changes' : 'Add'}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Details Modal */}
      <Modal
        visible={Boolean(detailsClassroom)}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setDetailsClassroom(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {detailsClassroom?.name}
            </Text>
            {detailsClassroom && (
              <View style={{ gap: 8, marginBottom: 18 }}>
                <Text style={{ color: colors.textSecondary }}>Grade: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{detailsClassroom.grade}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Room No: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{detailsClassroom.roomNo}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Lead Teacher: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{detailsClassroom.teacher}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Occupancy: <Text style={{ color: colors.primary, fontWeight: '600' }}>{detailsClassroom.studentCount}/{detailsClassroom.capacity}</Text></Text>
                <Text style={{ color: colors.textSecondary }}>Subjects: <Text style={{ color: colors.textPrimary }}>{(detailsClassroom.subjects || []).join(', ')}</Text></Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.primary, flex: 0, paddingVertical: 12 }]}
              onPress={() => setDetailsClassroom(null)}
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
  statsContainer: { flexDirection: 'row', padding: 14, marginHorizontal: 16, marginTop: 8, borderRadius: 12 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', marginBottom: 2 },
  statLabel: { fontSize: 12, textAlign: 'center' },
  listContent: { padding: 16, paddingBottom: 80 },
  classroomCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  classroomInfo: { flex: 1 },
  classroomName: { fontSize: 17, fontWeight: 'bold' },
  classroomDetails: { fontSize: 13, marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  teacherName: { fontSize: 14, fontWeight: '600', marginBottom: 10 },
  occupancyContainer: { marginBottom: 12 },
  occupancyText: { fontSize: 12, marginBottom: 4 },
  occupancyBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  occupancyFill: { height: '100%', borderRadius: 3 },
  subjectsContainer: { marginBottom: 12 },
  subjectsLabel: { fontSize: 12, marginBottom: 6 },
  subjectsList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  subjectBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  subjectText: { fontSize: 11, fontWeight: '600' },
  classroomActions: { flexDirection: 'row', gap: 8 },
  actionButton: { flex: 1, paddingVertical: 9, borderRadius: 6, alignItems: 'center' },
  actionButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 6 },
  fabText: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 14, textAlign: 'center' },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10, fontSize: 14 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  modalButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  modalButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
