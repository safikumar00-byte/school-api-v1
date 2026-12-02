import React, { useState, useMemo } from 'react';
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
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { ModalDropdownFilter } from '@/components/ModalDropdownFilter';
import { EmptyState } from '@/components/EmptyState';
import { useHostelStudents, useRooms, useStandards } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface HostelStudent {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  user: {
    first_name: string;
    last_name: string;
    email: string;
  };
  room?: {
    room_number: string;
    floor: number;
  };
  standard: {
    name: string;
  };
  allocation_date?: string;
  is_active: boolean;
}

export default function HostelStudentsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [selectedStandard, setSelectedStandard] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [transferRoomId, setTransferRoomId] = useState<number | null>(null);
  const [transferBusy, setTransferBusy] = useState(false);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRoom(null);
    setSelectedStandard(null);
    setSelectedStatus(null);
  };

  const hasActiveFilters = Boolean(
    searchQuery ||
    selectedRoom !== null ||
    selectedStandard !== null ||
    selectedStatus !== null
  );

  const {
    selectedBranch,
    selectedAcademicYear,
    branches,
    academicYears,
    setSelectedBranch,
    setSelectedAcademicYear
  } = useGlobalFilters();

  // Fetch hostel resident students cleanly
  const studentsParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
    ...(selectedStandard && { standard: selectedStandard }),
    ...(searchQuery && { search: searchQuery }),
  }), [selectedBranch, selectedAcademicYear, selectedStandard, searchQuery]);

  const {
    data: students = [],
    loading: studentsLoading,
    error: studentsError,
    refetch: refetchStudents
  } = useHostelStudents(studentsParams);

  const { data: rooms = [], refetch: refetchRooms } = useRooms({ branch: selectedBranch });
  const { data: standards = [] } = useStandards({
    branch: selectedBranch,
    academic_year: selectedAcademicYear
  });


  // Filter options
  const roomOptions = [
    { id: null, name: 'All Rooms' },
    ...rooms.map((room: any) => ({ id: room.room_number, name: `Room ${room.room_number}` }))
  ];

  const standardOptions = [
    { id: null, name: 'All Standards' },
    ...standards.map((standard: any) => ({ id: standard.id, name: standard.name }))
  ];

  const statusOptions = [
    { id: null, name: 'All Statuses' },
    { id: 'Allocated', name: 'Allocated' },
    { id: 'Pending', name: 'Pending Allocation' },
    { id: 'Checked Out', name: 'Checked Out' }
  ];

  const filteredStudents = useMemo(() => {
    let filtered = students;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((st: any) =>
        (`${st.first_name || ''} ${st.last_name || ''} ${st.name || ''}`).toLowerCase().includes(q) ||
        (st.room?.room_number || '').toLowerCase().includes(q)
      );
    }

    if (selectedRoom) {
      filtered = filtered.filter((student: any) =>
        student.room?.room_number === selectedRoom
      );
    }

    if (selectedStatus) {
      filtered = filtered.filter((student: any) => student.status === selectedStatus);
    }

    return filtered;
  }, [students, searchQuery, selectedRoom, selectedStatus]);

  const getStatusColor = (status: any) => {
    switch (String(status || '').toLowerCase()) {
      case 'allocated':
      case 'true': return '#10B981';
      case 'pending':
      case 'false': return '#F59E0B';
      case 'checked out': return '#6B7280';
      default: return '#8B5CF6';
    }
  };

  const handleStudentAction = (student: any) => {
    setTransferRoomId(null);
    setSelectedStudent(student);
  };

  const handleTransferRoom = async () => {
    if (!selectedStudent?.bed_id || !transferRoomId) {
      Alert.alert('Select Room', 'Choose a destination room with vacant beds.');
      return;
    }
    try {
      setTransferBusy(true);
      await apiService.transferHostelBed({
        from_bed_id: selectedStudent.bed_id,
        target_room_id: transferRoomId,
      });
      await Promise.all([refetchStudents(), refetchRooms()]);
      setSelectedStudent(null);
      Alert.alert('Success', 'Student room transfer completed.');
    } catch (err: any) {
      Alert.alert('Transfer Error', err.response?.data?.detail || 'Failed to transfer student.');
    } finally {
      setTransferBusy(false);
    }
  };

  const handleVacateBed = async () => {
    if (!selectedStudent?.bed_id) return;
    try {
      setTransferBusy(true);
      await apiService.releaseHostelBed(selectedStudent.bed_id);
      await Promise.all([refetchStudents(), refetchRooms()]);
      setSelectedStudent(null);
      Alert.alert('Vacated', 'Hostel bed allocation released.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to vacate bed.');
    } finally {
      setTransferBusy(false);
    }
  };

  const renderStudentCard = (student: any) => (
    <View
      key={student.id}
      style={[
        styles.studentCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: getStatusColor(student.status)
        }
      ]}
    >
      <View style={styles.studentHeader}>
        <View style={styles.studentInfo}>
          <Text style={[styles.studentName, { color: colors.textPrimary }]}>
            {student.first_name} {student.last_name}
          </Text>
          <Text style={[styles.studentEmail, { color: colors.textSecondary }]}>
            {student.email}
          </Text>
          {student.standard && (
            <Text style={[styles.studentClass, { color: colors.textSecondary }]}>
              Class: {student.standard.name}
            </Text>
          )}
        </View>

        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(student.status) }]}>
          <Text style={styles.statusText}>{student.is_active ? 'Active' : 'Inactive'}</Text>
        </View>
      </View>

      {student.room && (
        <View style={styles.roomInfo}>
          <Text style={[styles.roomText, { color: colors.textPrimary }]}>
            🏠 Room {student.room.room_number} • Floor {student.room.floor}
          </Text>
          {student.allocation_date && (
            <Text style={[styles.allocationDate, { color: colors.textSecondary }]}>
              Allocated: {new Date(student.allocation_date).toLocaleDateString()}
            </Text>
          )}
        </View>
      )}

      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: colors.primary }]}
        onPress={() => handleStudentAction(student)}
      >
        <Text style={styles.actionButtonText}>
          {student.status === 'Pending' ? 'Allocate Room' : 'View Details'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Hostel Students"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
        <TextInput
          style={[
            styles.searchInput,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
          placeholder="Search students..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Global Filters */}
      <View style={[styles.filtersContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
          <View style={styles.filtersRow}>
            <Text style={[styles.filtersLabel, { color: colors.textSecondary }]}>Filters:</Text>

            <ModalDropdownFilter
              label="Branch"
              items={branches || []}
              selectedValue={selectedBranch}
              onValueChange={setSelectedBranch}
              compact={true}
            />

            <ModalDropdownFilter
              label="Academic Year"
              items={academicYears || []}
              selectedValue={selectedAcademicYear}
              onValueChange={setSelectedAcademicYear}
              compact={true}
            />

            <ModalDropdownFilter
              label="Standard"
              items={standardOptions}
              selectedValue={selectedStandard}
              onValueChange={setSelectedStandard}
              compact={true}
            />

            <ModalDropdownFilter
              label="Room"
              items={roomOptions}
              selectedValue={selectedRoom}
              onValueChange={setSelectedRoom}
              compact={true}
            />

            <ModalDropdownFilter
              label="Status"
              items={statusOptions}
              selectedValue={selectedStatus}
              onValueChange={setSelectedStatus}
              compact={true}
            />

            {hasActiveFilters && (
              <TouchableOpacity
                onPress={handleResetFilters}
                style={[styles.resetButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.resetButtonText, { color: colors.primary }]}>↺ Reset</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>

      {/* Content */}
      {studentsLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading students...
          </Text>
        </View>
      ) : studentsError ? (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: '#FF6B6B' }]}>
            Failed to load students. Please try again.
          </Text>
          <TouchableOpacity
            onPress={refetchStudents}
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={studentsLoading}
              onRefresh={refetchStudents}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {filteredStudents.length === 0 ? (
            <EmptyState
              icon="👥"
              title="No Students Found"
              description={hasActiveFilters ? "No students match your selected filters." : "No students currently allocated to hostel in this branch."}
              actionText={hasActiveFilters ? "Reset Filters" : undefined}
              onAction={hasActiveFilters ? handleResetFilters : undefined}
            />
          ) : (
            <View style={styles.studentsList}>
              {filteredStudents.map(renderStudentCard)}
            </View>
          )}
        </ScrollView>
      )}
      {/* Student Transfer / Vacate Modal */}
      <Modal visible={!!selectedStudent} transparent={true} animationType="slide" onRequestClose={() => setSelectedStudent(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                {selectedStudent?.first_name} {selectedStudent?.last_name}
              </Text>
              <TouchableOpacity onPress={() => setSelectedStudent(null)}>
                <Text style={{ fontSize: 18, color: colors.primary }}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 6 }}>
              Room: {selectedStudent?.room?.room_number || 'Unassigned'} • Bed: {selectedStudent?.bed_number || 'N/A'}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 12 }}>
              Class: {selectedStudent?.standard?.name || 'N/A'} • Allocated: {selectedStudent?.allocation_date || 'N/A'}
            </Text>
            {selectedStudent?.bed_id && (
              <>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 }}>Transfer to Vacant Room</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {rooms.filter((r: any) => r.id !== selectedStudent?.room?.id && (r.available || 0) > 0).map((r: any) => (
                      <TouchableOpacity
                        key={r.id}
                        style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: transferRoomId === r.id ? colors.primary : colors.border, backgroundColor: transferRoomId === r.id ? colors.primary + '20' : colors.background }}
                        onPress={() => setTransferRoomId(r.id)}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '600', color: transferRoomId === r.id ? colors.primary : colors.textPrimary }}>
                          {r.room_number} ({r.available} free)
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={{ flex: 1, backgroundColor: '#3B82F6', paddingVertical: 11, borderRadius: 8, alignItems: 'center' }}
                    onPress={handleTransferRoom}
                    disabled={transferBusy}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Transfer Room</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ flex: 1, backgroundColor: '#EF4444', paddingVertical: 11, borderRadius: 8, alignItems: 'center' }}
                    onPress={handleVacateBed}
                    disabled={transferBusy}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Vacate Bed</Text>
                  </TouchableOpacity>
                </View>
              </>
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
  searchContainer: {
    padding: 16,
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  filtersContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  filtersScroll: {
    paddingHorizontal: 16,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filtersLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  resetButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'center',
    marginLeft: 8,
  },
  resetButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  studentsList: {
    padding: 16,
  },
  studentCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  studentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
    marginBottom: 4,
  },
  studentClass: {
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  roomInfo: {
    marginBottom: 16,
  },
  roomText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  allocationDate: {
    fontSize: 12,
  },
  actionButton: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
});