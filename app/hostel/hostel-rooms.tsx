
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
  Modal,
  TextInput,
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
import { useRooms, useHostelBeds, useInventoryTypes } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface HostelRoom {
  id: number;
  room_number: string;
  floor: number;
  capacity: number;
  occupied: number;
  available: number;
  room_type: string;
  amenities: string[];
  status: 'Available' | 'Full' | 'Maintenance' | 'Reserved';
  branch: {
    id: number;
    name: string;
  };
}

export default function HostelRoomsScreen() {
  const { colors } = useTheme();
  const { user, hasPermission } = useAuth();
  const canManageHostel = Boolean(user?.is_superuser || hasPermission('hostel.manage') || (user?.role || '').toLowerCase() === 'admin');
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedRoomType, setSelectedRoomType] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);
  const [createRoomModal, setCreateRoomModal] = useState(false);
  const [roomForm, setRoomForm] = useState({ room_number: '', block: 'Block A', floor: '1', capacity: '4', room_type: 'Standard Quad', gender: 'Boys' });
  const [allocStudentName, setAllocStudentName] = useState('');
  const [allocClassName, setAllocClassName] = useState('Grade 10 - A');
  const [transferTargetRoomId, setTransferTargetRoomId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const handleResetFilters = () => {
    setSelectedRoomType(null);
    setSelectedStatus(null);
    setSelectedFloor(null);
  };

  const hasActiveFilters = Boolean(
    selectedRoomType !== null ||
    selectedStatus !== null ||
    selectedFloor !== null
  );

  const {
    selectedBranch,
    selectedAcademicYear,
    branches,
    academicYears,
    setSelectedBranch,
    setSelectedAcademicYear
  } = useGlobalFilters();

  // Fetch rooms with filters
  const roomsParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
    ...(selectedRoomType && { room_type: selectedRoomType }),
    ...(selectedStatus && { status: selectedStatus }),
    ...(selectedFloor && { floor: selectedFloor }),
  }), [selectedBranch, selectedAcademicYear, selectedRoomType, selectedStatus, selectedFloor]);

  const {
    data: rooms = [],
    loading: roomsLoading,
    error: roomsError,
    refetch: refetchRooms
  } = useRooms(roomsParams);

  const { data: beds = [], refetch: refetchBeds } = useHostelBeds({ branch: selectedBranch });
  const { data: roomTypes = [] } = useInventoryTypes({ type: 'room_type' });

  // Derived data
  const roomTypeOptions = [
    { id: null, name: 'All Room Types' },
    ...roomTypes.map((type: any) => ({ id: type.name, name: type.name }))
  ];

  const statusOptions = [
    { id: null, name: 'All Statuses' },
    { id: 'Available', name: 'Available' },
    { id: 'Full', name: 'Full' },
    { id: 'Maintenance', name: 'Maintenance' },
    { id: 'Reserved', name: 'Reserved' }
  ];

  const floorOptions = useMemo(() => {
    const floors = [...new Set(rooms.map((room: any) => room.floor).filter(Boolean))];
    return [
      { id: null, name: 'All Floors' },
      ...floors.map(floor => ({ id: floor, name: `Floor ${floor}` }))
    ];
  }, [rooms]);

  const getStatusColor = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'available': return '#10B981';
      case 'full':
      case 'unavailable': return '#EF4444';
      case 'maintenance': return '#F59E0B';
      case 'reserved': return '#8B5CF6';
      default: return '#6B7280';
    }
  };

  const renderRoomCard = (room: any) => (
    <View
      key={room.id}
      style={[
        styles.roomCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: getStatusColor(room.status)
        }
      ]}
    >
      <View style={styles.roomHeader}>
        <Text style={[styles.roomNumber, { color: colors.textPrimary }]}>
          Room {room.room_number || room.block_number}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(room.status) }]}>
          <Text style={styles.statusText}>
            {room.status || 'Available'}
          </Text>
        </View>
      </View>

      <View style={styles.roomDetails}>
        <Text style={[styles.roomType, { color: colors.textSecondary }]}>
          {(room?.room_type && typeof room.room_type === 'object' ? room.room_type.name : room?.room_type) || 'Standard'} • {room.block || `Floor ${room.floor || 1}`}
        </Text>

        <View style={styles.capacityInfo}>
          <Text style={[styles.capacityText, { color: colors.textPrimary }]}>
            Capacity: {room?.capacity || 0}
          </Text>
          <Text style={[styles.occupancyText, { color: colors.textSecondary }]}>
            Occupied: {room?.occupied || 0} | Available: {room?.available || 0}
          </Text>
        </View>

        {room?.amenities && Array.isArray(room.amenities) && room.amenities.length > 0 && (
          <View style={styles.amenitiesContainer}>
            <Text style={[styles.amenitiesLabel, { color: colors.textSecondary }]}>
              Amenities:
            </Text>
            <View style={styles.amenitiesList}>
              {room.amenities.slice(0, 3).map((amenity: any, index: number) => (
                <View key={`amenity-${index}`} style={[styles.amenityTag, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={[styles.amenityText, { color: colors.primary }]}>
                    {amenity && typeof amenity === 'object' ? (amenity.name || amenity.title || 'Amenity') : (amenity || 'Amenity')}
                  </Text>
                </View>
              ))}
              {room.amenities.length > 3 && (
                <Text style={[styles.moreAmenities, { color: colors.textSecondary }]}>
                  +{room.amenities.length - 3} more
                </Text>
              )}
            </View>
          </View>
        )}

        {/* {room?.amenities && Array.isArray(room.amenities) && room.amenities.length > 0 && (
          <View style={styles.amenitiesContainer}>
            <Text style={[styles.amenitiesLabel, { color: colors.textSecondary }]}>
              Amenities:
            </Text>
            <View style={styles.amenitiesList}>
              {room.amenities.slice(0, 3).map((amenity: any, index: number) => (
                <View key={`amenity-${index}`} style={[styles.amenityTag, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={[styles.amenityText, { color: colors.primary }]}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>
        )} */}
      </View>

      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: colors.primary }]}
        onPress={() => handleRoomAction(room)}
      >
        <Text style={styles.actionButtonText}>
          {room.status === 'Available' ? 'Allocate' : 'View Details'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const handleRoomAction = (room: any) => {
    setAllocStudentName('');
    setTransferTargetRoomId(null);
    setSelectedRoom(room);
  };

  const handleCreateRoom = async () => {
    if (!roomForm.room_number.trim() || !roomForm.capacity) {
      Alert.alert('Validation Error', 'Room number and capacity are required.');
      return;
    }
    const cap = parseInt(roomForm.capacity, 10);
    if (isNaN(cap) || cap <= 0) {
      Alert.alert('Validation Error', 'Capacity must be a positive number.');
      return;
    }
    try {
      setBusy(true);
      await apiService.createHostelRoom({
        room_number: roomForm.room_number.trim(),
        block: roomForm.block.trim() || 'Block A',
        floor: parseInt(roomForm.floor, 10) || 1,
        capacity: cap,
        room_type: roomForm.room_type,
        gender: roomForm.gender,
        branch: selectedBranch,
      });
      setCreateRoomModal(false);
      setRoomForm({ room_number: '', block: 'Block A', floor: '1', capacity: '4', room_type: 'Standard Quad', gender: 'Boys' });
      refetchRooms();
      refetchBeds();
      Alert.alert('Success', 'Hostel room created successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to create room.');
    } finally {
      setBusy(false);
    }
  };

  const handleAllocateToRoom = async () => {
    if (!selectedRoom || !allocStudentName.trim()) {
      Alert.alert('Validation Error', 'Please enter student name.');
      return;
    }
    try {
      setBusy(true);
      await apiService.allocateHostelRoom(selectedRoom.id, {
        student_name: allocStudentName.trim(),
        class_name: allocClassName.trim() || 'Grade 10 - A',
      });
      setAllocStudentName('');
      await Promise.all([refetchRooms(), refetchBeds()]);
      Alert.alert('Success', `${allocStudentName.trim()} allocated to Room ${selectedRoom.room_number}.`);
      setSelectedRoom(null);
    } catch (err: any) {
      Alert.alert('Allocation Blocked', err.response?.data?.detail || 'Unable to allocate room.');
    } finally {
      setBusy(false);
    }
  };

  const handleReleaseBed = async (bedId: number) => {
    try {
      setBusy(true);
      await apiService.releaseHostelBed(bedId);
      await Promise.all([refetchRooms(), refetchBeds()]);
      Alert.alert('Released', 'Bed vacated and room occupancy updated.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to release bed.');
    } finally {
      setBusy(false);
    }
  };

  const handleTransferBed = async (fromBedId: number) => {
    if (!transferTargetRoomId) {
      Alert.alert('Select Room', 'Choose a destination room first.');
      return;
    }
    try {
      setBusy(true);
      await apiService.transferHostelBed({ from_bed_id: fromBedId, target_room_id: transferTargetRoomId });
      await Promise.all([refetchRooms(), refetchBeds()]);
      setSelectedRoom(null);
      Alert.alert('Transferred', 'Student moved to new room cleanly.');
    } catch (err: any) {
      Alert.alert('Transfer Failed', err.response?.data?.detail || 'Unable to transfer student.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Hostel Rooms"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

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
              label="Room Type"
              items={roomTypeOptions}
              selectedValue={selectedRoomType}
              onValueChange={setSelectedRoomType}
              compact={true}
            />

            <ModalDropdownFilter
              label="Status"
              items={statusOptions}
              selectedValue={selectedStatus}
              onValueChange={setSelectedStatus}
              compact={true}
            />

            <ModalDropdownFilter
              label="Floor"
              items={floorOptions}
              selectedValue={selectedFloor}
              onValueChange={setSelectedFloor}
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

      {canManageHostel && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <TouchableOpacity
            style={{ backgroundColor: colors.primary, paddingVertical: 9, borderRadius: 8, alignItems: 'center' }}
            onPress={() => setCreateRoomModal(true)}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>+ Create Hostel Room</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Content */}
      {roomsLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading rooms...
          </Text>
        </View>
      ) : roomsError ? (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: '#FF6B6B' }]}>
            Failed to load rooms. Please try again.
          </Text>
          <TouchableOpacity
            onPress={refetchRooms}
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
              refreshing={roomsLoading}
              onRefresh={refetchRooms}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {rooms.length === 0 ? (
            <EmptyState
              icon="🛏️"
              title="No Rooms Found"
              description={hasActiveFilters ? "No rooms match your selected filters." : "No rooms registered for this branch."}
              actionText={hasActiveFilters ? "Reset Filters" : undefined}
              onAction={hasActiveFilters ? handleResetFilters : undefined}
            />
          ) : (
            <View style={styles.roomsList}>
              {rooms.map(renderRoomCard)}
            </View>
          )}
        </ScrollView>
      )}
      {/* Create Room Modal */}
      <Modal visible={createRoomModal} transparent={true} animationType="slide" onRequestClose={() => setCreateRoomModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>Create Hostel Room</Text>
              <TouchableOpacity onPress={() => setCreateRoomModal(false)}>
                <Text style={{ fontSize: 18, color: colors.primary }}>✕</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 42, color: colors.textPrimary, marginBottom: 10 }}
              placeholder="Room Number (e.g. H-301) *"
              placeholderTextColor={colors.textSecondary}
              value={roomForm.room_number}
              onChangeText={(t) => setRoomForm((p) => ({ ...p, room_number: t }))}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
              <TextInput
                style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 42, color: colors.textPrimary }}
                placeholder="Floor"
                keyboardType="numeric"
                value={roomForm.floor}
                onChangeText={(t) => setRoomForm((p) => ({ ...p, floor: t }))}
              />
              <TextInput
                style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 42, color: colors.textPrimary }}
                placeholder="Capacity *"
                keyboardType="numeric"
                value={roomForm.capacity}
                onChangeText={(t) => setRoomForm((p) => ({ ...p, capacity: t }))}
              />
            </View>
            <TextInput
              style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 42, color: colors.textPrimary, marginBottom: 14 }}
              placeholder="Room Type (e.g. AC Double)"
              placeholderTextColor={colors.textSecondary}
              value={roomForm.room_type}
              onChangeText={(t) => setRoomForm((p) => ({ ...p, room_type: t }))}
            />
            <TouchableOpacity style={{ backgroundColor: colors.primary, paddingVertical: 11, borderRadius: 8, alignItems: 'center' }} onPress={handleCreateRoom} disabled={busy}>
              <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{busy ? 'Creating...' : 'Save Room'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Manage Room & Allocate Modal */}
      <Modal visible={!!selectedRoom} transparent={true} animationType="slide" onRequestClose={() => setSelectedRoom(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 18, maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                Room {selectedRoom?.room_number} ({selectedRoom?.occupied}/{selectedRoom?.capacity})
              </Text>
              <TouchableOpacity onPress={() => setSelectedRoom(null)}>
                <Text style={{ fontSize: 18, color: colors.primary }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 }}>Current Occupants & Beds</Text>
              {beds.filter((b: any) => b.room === selectedRoom?.id).map((bed: any) => (
                <View key={bed.id} style={{ padding: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontWeight: '600', color: colors.textPrimary }}>
                      {bed.bed_number}: {bed.is_occupied ? bed.student?.name : 'Vacant'}
                    </Text>
                    {bed.is_occupied && canManageHostel && (
                      <TouchableOpacity onPress={() => handleReleaseBed(bed.id)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#EF4444' }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '600' }}>Release</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {bed.is_occupied && canManageHostel && rooms.filter((r: any) => r.id !== selectedRoom?.id && r.available > 0).length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' }}>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>Transfer to:</Text>
                      {rooms.filter((r: any) => r.id !== selectedRoom?.id && r.available > 0).map((r: any) => (
                        <TouchableOpacity
                          key={r.id}
                          style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: transferTargetRoomId === r.id ? colors.primary : colors.border }}
                          onPress={() => setTransferTargetRoomId(r.id)}
                        >
                          <Text style={{ fontSize: 11, color: colors.textPrimary }}>{r.room_number} ({r.available} free)</Text>
                        </TouchableOpacity>
                      ))}
                      {transferTargetRoomId && (
                        <TouchableOpacity onPress={() => handleTransferBed(bed.id)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#3B82F6' }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '600' }}>Confirm Transfer</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              ))}

              {canManageHostel && (selectedRoom?.available || 0) > 0 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 }}>Allocate Student to Free Bed</Text>
                  <TextInput
                    style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 40, color: colors.textPrimary, marginBottom: 8 }}
                    placeholder="Student Full Name *"
                    placeholderTextColor={colors.textSecondary}
                    value={allocStudentName}
                    onChangeText={setAllocStudentName}
                  />
                  <TextInput
                    style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 40, color: colors.textPrimary, marginBottom: 10 }}
                    placeholder="Class & Section (e.g. Grade 10 - A)"
                    placeholderTextColor={colors.textSecondary}
                    value={allocClassName}
                    onChangeText={setAllocClassName}
                  />
                  <TouchableOpacity style={{ backgroundColor: colors.primary, paddingVertical: 11, borderRadius: 8, alignItems: 'center' }} onPress={handleAllocateToRoom} disabled={busy}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{busy ? 'Allocating...' : 'Allocate Student'}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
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
  roomsList: {
    padding: 16,
  },
  roomCard: {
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
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  roomNumber: {
    fontSize: 18,
    fontWeight: 'bold',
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
  roomDetails: {
    marginBottom: 16,
  },
  roomType: {
    fontSize: 14,
    marginBottom: 8,
  },
  capacityInfo: {
    marginBottom: 8,
  },
  capacityText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  occupancyText: {
    fontSize: 12,
  },
  amenitiesContainer: {
    marginTop: 8,
  },
  amenitiesLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  amenitiesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  amenityTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  amenityText: {
    fontSize: 10,
    fontWeight: '500',
  },
  moreAmenities: {
    fontSize: 10,
    fontStyle: 'italic',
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
