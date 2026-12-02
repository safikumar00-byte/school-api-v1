import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiService, extractArrayData } from '@/api/apiService';
import { useAcademicClasses } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { GlobalFilters } from '@/components/GlobalFilters';
import { EmptyState } from '@/components/EmptyState';

interface ClassData {
  id: number;
  name: string;
  standard?: string;
  section: string;
  subject: string;
  teacher: string;
  schedule: string;
  room: string;
  student_count: number;
  capacity?: number;
  is_active: boolean;
}

export default function ClassesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'classes' | 'timetable'>('classes');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStandardFilter, setSelectedStandardFilter] = useState<string>('All');
  const [selectedClass, setSelectedClass] = useState<ClassData | null>(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [classRoster, setClassRoster] = useState<any[]>([]);
  const [timetablePreview, setTimetablePreview] = useState<any>({});
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [selectedTimetableDay, setSelectedTimetableDay] = useState('Monday');

  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const classParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
  }), [selectedBranch, selectedAcademicYear]);

  const { data: classes, loading, error, refetch } = useAcademicClasses(classParams);

  const isStaffUser = Boolean(user?.is_staff);

  useEffect(() => {
    if (activeTab === 'timetable') {
      const loadTimetable = async () => {
        try {
          setTimetableLoading(true);
          const res = await apiService.getClassTimetable({ class_name: '10-A' });
          setTimetablePreview(res.timetable || res.all?.['10-A'] || {});
        } catch (err) {
          console.error('Error loading timetable preview:', err);
        } finally {
          setTimetableLoading(false);
        }
      };
      loadTimetable();
    }
  }, [activeTab]);

  const standardsList = useMemo(() => {
    const unique = new Set<string>(['All']);
    classes.forEach((c: ClassData) => {
      if (c.standard) unique.add(c.standard);
    });
    return Array.from(unique);
  }, [classes]);

  const filteredClasses = useMemo(() => {
    return classes.filter((c: ClassData) => {
      const matchesStandard = selectedStandardFilter === 'All' || c.standard === selectedStandardFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.teacher && c.teacher.toLowerCase().includes(q)) ||
        (c.subject && c.subject.toLowerCase().includes(q)) ||
        (c.room && c.room.toLowerCase().includes(q));
      return matchesStandard && matchesSearch;
    });
  }, [classes, selectedStandardFilter, searchQuery]);

  const handleOpenClassDetails = async (classItem: ClassData) => {
    setSelectedClass(classItem);
    setDetailsModalVisible(true);
    try {
      setRosterLoading(true);
      const rosterRes = await apiService.getClassAttendance({
        branch: selectedBranch,
        standard: classItem.standard,
        section: classItem.section,
      });
      setClassRoster(extractArrayData(rosterRes));
    } catch (err) {
      setClassRoster([]);
    } finally {
      setRosterLoading(false);
    }
  };

  const navigateToAttendance = (classItem: ClassData) => {
    router.push({
      pathname: '/academics/student-attendance',
      params: {
        standard: classItem.standard || 'Grade 10',
        section: classItem.section || 'Section A',
      },
    } as any);
  };

  const navigateToTimetable = (classItem: ClassData) => {
    const shortName = classItem.name.includes('10') && classItem.section.includes('B')
      ? '10-B'
      : classItem.name.includes('11')
      ? '11-A'
      : classItem.name.includes('12')
      ? '12-A'
      : '10-A';

    router.push({
      pathname: '/academics/class-timetable',
      params: { className: shortName },
    } as any);
  };

  const renderClassCard = (classItem: ClassData) => (
    <TouchableOpacity
      key={classItem.id}
      style={[styles.classCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => handleOpenClassDetails(classItem)}
    >
      <View style={styles.classHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.className, { color: colors.textPrimary }]}>
            {classItem.name}
          </Text>
          <Text style={[styles.classSection, { color: colors.textSecondary }]}>
            {classItem.standard ? `${classItem.standard} • ` : ''}{classItem.section}
          </Text>
        </View>
        <View style={[
          styles.statusBadge,
          { backgroundColor: classItem.is_active ? '#E8F5E8' : '#FFF3E0' }
        ]}>
          <Text style={[
            styles.statusText,
            { color: classItem.is_active ? '#4CAF50' : '#FF9800' }
          ]}>
            {classItem.is_active ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>

      <View style={styles.classDetails}>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Curriculum / Track:</Text>
          <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{classItem.subject}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Class Teacher:</Text>
          <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{classItem.teacher}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Room:</Text>
          <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{classItem.room}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Class Strength:</Text>
          <Text style={[styles.detailValue, { color: colors.primary, fontWeight: 'bold' }]}>
            {classItem.student_count} / {classItem.capacity || 40} students
          </Text>
        </View>
      </View>

      <View style={styles.classActions}>
        {isStaffUser ? (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={() => navigateToAttendance(classItem)}
          >
            <Text style={styles.actionButtonText}>Take Attendance</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={() => handleOpenClassDetails(classItem)}
          >
            <Text style={styles.actionButtonText}>Class Details</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
          onPress={() => navigateToTimetable(classItem)}
        >
          <Text style={styles.actionButtonText}>View Timetable</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderTimetableView = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const timeSlots = ['08:30-09:15', '09:15-10:00', '10:00-10:45', 'Break', '11:00-11:45', '11:45-12:30', '12:30-01:15'];
    const daySlots = timetablePreview[selectedTimetableDay] || [];

    return (
      <View style={styles.timetableContainer}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            Weekly Timetable (10-A)
          </Text>
          <TouchableOpacity onPress={() => router.push('/academics/class-timetable' as any)}>
            <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>Full Grid →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {days.map((day) => (
            <TouchableOpacity
              key={day}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 18,
                marginRight: 8,
                backgroundColor: selectedTimetableDay === day ? colors.primary : colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
              onPress={() => setSelectedTimetableDay(day)}
            >
              <Text style={{ color: selectedTimetableDay === day ? '#FFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                {day}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {timetableLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
        ) : daySlots.length === 0 ? (
          <EmptyState
            icon="📅"
            title="No Periods Scheduled"
            description={`No slots listed for ${selectedTimetableDay}. Open the Full Grid to inspect all classes.`}
            actionText="Open Class Timetable"
            onAction={() => router.push('/academics/class-timetable' as any)}
          />
        ) : (
          daySlots.map((slot: any, idx: number) => {
            const isBreak = idx === 3 || !slot?.subject;
            return (
              <View
                key={idx}
                style={[
                  styles.classCard,
                  {
                    backgroundColor: isBreak ? colors.background : colors.surface,
                    borderColor: colors.border,
                    marginBottom: 10,
                    padding: 12,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontWeight: 'bold', color: colors.primary, fontSize: 13 }}>
                    {isBreak ? 'Break / Free Period' : `Period ${idx > 3 ? idx : idx + 1}`} ({timeSlots[idx] || ''})
                  </Text>
                  {slot?.venue && (
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>{slot.venue}</Text>
                  )}
                </View>
                {slot?.subject && (
                  <View style={{ marginTop: 4 }}>
                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: colors.textPrimary }}>{slot.subject}</Text>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>👨‍🏫 {slot.teacher}</Text>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    );
  };

  if (loading && classes.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <TopBar
          title="Classes & Sections"
          onMenuPress={() => setDrawerVisible(true)}
          onNotificationsPress={() => router.push('/(tabs)/notifications')}
          onSettingsPress={() => router.push('/(tabs)/settings')}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading classes...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Classes & Sections"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <GlobalFilters />

      {/* Search & Standard Filter */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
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
            marginBottom: 8,
          }}
          placeholder="Search class, teacher, subject, or room..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {standardsList.map((std) => (
            <TouchableOpacity
              key={std}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: selectedStandardFilter === std ? colors.primary : colors.border,
                backgroundColor: selectedStandardFilter === std ? colors.primary : 'transparent',
                marginRight: 8,
              }}
              onPress={() => setSelectedStandardFilter(std)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: selectedStandardFilter === std ? '#FFFFFF' : colors.textPrimary }}>
                {std}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            { backgroundColor: activeTab === 'classes' ? colors.primary : colors.surface }
          ]}
          onPress={() => setActiveTab('classes')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'classes' ? '#fff' : colors.textPrimary }
          ]}>
            Classes ({filteredClasses.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            { backgroundColor: activeTab === 'timetable' ? colors.primary : colors.surface }
          ]}
          onPress={() => setActiveTab('timetable')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'timetable' ? '#fff' : colors.textPrimary }
          ]}>
            Timetable
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {error && (
          <View style={[styles.errorCard, { backgroundColor: '#FFEBEE', borderColor: '#F44336' }]}>
            <Text style={[styles.errorText, { color: '#C62828' }]}>{error}</Text>
            <TouchableOpacity onPress={refetch} style={styles.retryButton}>
              <Text style={[styles.retryText, { color: colors.primary }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'classes' ? (
          <View style={styles.classesContainer}>
            {filteredClasses.length > 0 ? (
              filteredClasses.map(renderClassCard)
            ) : (
              <EmptyState
                icon="🏫"
                title="No Classes Found"
                description="No classes or sections match the selected filters."
                actionText="Reset Filters"
                onAction={() => {
                  setSearchQuery('');
                  setSelectedStandardFilter('All');
                  refetch();
                }}
              />
            )}
          </View>
        ) : (
          renderTimetableView()
        )}
      </ScrollView>

      {/* Class Details & Student Roster Modal */}
      <Modal
        visible={detailsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDetailsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {selectedClass?.name || 'Class Details'}
              </Text>
              <TouchableOpacity
                onPress={() => setDetailsModalVisible(false)}
                style={styles.closeButton}
              >
                <Text style={[styles.closeButtonText, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedClass && (
              <ScrollView style={{ maxHeight: 420 }}>
                <View style={{ backgroundColor: colors.background, padding: 12, borderRadius: 8, marginBottom: 14 }}>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 4 }}>
                    Class Teacher: <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>{selectedClass.teacher}</Text>
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 4 }}>
                    Classroom: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{selectedClass.room}</Text>
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 4 }}>
                    Schedule: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{selectedClass.schedule}</Text>
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                    Enrolled Strength: <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{selectedClass.student_count} Students</Text>
                  </Text>
                </View>

                <Text style={{ fontSize: 15, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
                  Section Student Roster
                </Text>

                {rosterLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 16 }} />
                ) : classRoster.length === 0 ? (
                  <Text style={{ fontSize: 13, color: colors.textSecondary, fontStyle: 'italic', marginBottom: 12 }}>
                    No individual student attendance entries recorded yet for this section.
                  </Text>
                ) : (
                  classRoster.map((stu: any) => (
                    <View
                      key={stu.id}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>{stu.student_name}</Text>
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>Roll #{stu.roll_number}</Text>
                      </View>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: 'bold',
                        color: stu.status === 'present' ? '#10B981' : stu.status === 'late' ? '#F59E0B' : '#EF4444',
                      }}>
                        {String(stu.status || 'present').toUpperCase()}
                      </Text>
                    </View>
                  ))
                )}

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <TouchableOpacity
                    style={{ flex: 1, backgroundColor: '#3B82F6', paddingVertical: 10, borderRadius: 8, alignItems: 'center' }}
                    onPress={() => {
                      setDetailsModalVisible(false);
                      router.push('/academics/classroom' as any);
                    }}
                  >
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 13 }}>Classroom View</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ flex: 1, backgroundColor: colors.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' }}
                    onPress={() => {
                      setDetailsModalVisible(false);
                      navigateToTimetable(selectedClass);
                    }}
                  >
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 13 }}>Timetable</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  errorCard: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
  },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  classesContainer: {
    marginBottom: 20,
  },
  classCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
  },
  classHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  className: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  classSection: {
    fontSize: 13,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  classDetails: {
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
  },
  classActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  timetableContainer: {
    paddingBottom: 24,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: 10,
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});
