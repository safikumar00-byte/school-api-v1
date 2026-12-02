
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
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBranches, useAcademicYears } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';
import { GlobalFilters } from '@/components/GlobalFilters';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';

const { width } = Dimensions.get('window');

interface Vehicle {
  id: number;
  name: string;
  type: string;
  seats: number;
  date_of_joining: string;
  start_date?: string;
  end_date?: string;
  license_plate: string;
  driver_id?: number;
  status: 'active' | 'inactive' | 'maintenance';
  license_expiry?: string;
  vehicle_type?: string;
  joining_date?: string;
  registration_number?: string;
  total_seats?: number;
}

interface Trip {
  id: number;
  primary_driver_name?: string;
  secondary_driver_name?: string;
  start_point: string;
  end_point: string;
  passenger_count: number;
  vehicle_name: string;
  status: 'active' | 'completed' | 'cancelled';
  departure_time?: string;
  parking_location?: string;
  total_passengers?: number;
  stops: { stop_name: string }[];
}

interface TransportStats {
  totalVehicles: number;
  activeVehicles: number;
  totalDrivers: number;
  licenseExpiryAlerts: number;
  totalTrips: number;
  weeklyTrips: number;
  passengers: number;
  tripsWithTracking: number;
}

export default function TransportScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const isAdminUser = Boolean(
    user?.is_superuser || (user?.role || '').toLowerCase() === 'admin'
  );
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'vehicles' | 'trips' | 'drivers' | 'assignments'>('dashboard');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'vehicle' | 'trip' | 'driver' | 'assignment' | null>(null);
  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { selectedBranch, selectedAcademicYear } = useGlobalFilters();

  const [transportStats, setTransportStats] = useState<TransportStats>({
    totalVehicles: 0,
    activeVehicles: 0,
    totalDrivers: 0,
    licenseExpiryAlerts: 0,
    totalTrips: 0,
    weeklyTrips: 0,
    passengers: 0,
    tripsWithTracking: 0,
  });

  // Form states
  const [vehicleForm, setVehicleForm] = useState({
    name: '',
    type: 'Bus',
    seats: '',
    license_plate: '',
    driver_id: null as number | null,
    status: 'active' as 'active' | 'inactive' | 'maintenance',
  });

  const [tripForm, setTripForm] = useState({
    route_name: '',
    driver_id: null as number | null,
    secondary_driver_id: null as number | null,
    vehicle_id: null as number | null,
    start_point: '',
    end_point: '',
    departure_time: '07:30 AM',
    parking_location: '',
    stops_text: '',
  });

  const [driverForm, setDriverForm] = useState({
    name: '',
    phone: '',
    license_number: '',
    license_expiry: '2029-12-31',
  });

  const [assignmentForm, setAssignmentForm] = useState({
    student_name: '',
    standard: 'Grade 10',
    section: 'Section A',
    trip_id: null as number | null,
    stop_name: '',
  });

  // Fetch data
  const { data: branches } = useBranches({ is_active: true });
  const { data: academicYears } = useAcademicYears();

  const fetchTransportData = async () => {
    try {
      setLoading(true);

      const [vehiclesResponse, tripsResponse, driversResponse, assignmentsResponse] = await Promise.all([
        apiService.getVehicles({ branch: selectedBranch }).catch(() => ({ results: [] })),
        apiService.getTrips({ branch: selectedBranch }).catch(() => ({ results: [] })),
        apiService.getDrivers({ branch: selectedBranch }).catch(() => ({ results: [] })),
        apiService.getTransportAssignments({ branch: selectedBranch }).catch(() => ({ results: [] })),
      ]);

      setVehicles(vehiclesResponse.results || []);
      setTrips(tripsResponse.results || []);
      setDrivers(driversResponse.results || []);
      setAssignments(assignmentsResponse.results || []);
    } catch (error) {
      console.error('Error fetching transport data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateFallbackData = () => {
    const vehicleTypes = ['Bus', 'Van', 'Car'];
    const fallbackVehicles: Vehicle[] = [];
    const fallbackTrips: Trip[] = [];
    const fallbackDrivers: any[] = [];

    // Generate vehicles
    for (let i = 1; i <= 15; i++) {
      const type = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
      const seats = type === 'Bus' ? 40 + Math.floor(Math.random() * 20) : type === 'Van' ? 12 + Math.floor(Math.random() * 8) : 4;

      fallbackVehicles.push({
        id: i,
        name: `${type} ${i}`,
        type,
        seats,
        date_of_joining: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        license_plate: `ABC${1000 + i}`,
        status: Math.random() > 0.8 ? 'maintenance' : Math.random() > 0.9 ? 'inactive' : 'active',
        license_expiry: new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
    }

    // Generate drivers
    for (let i = 1; i <= 20; i++) {
      fallbackDrivers.push({
        id: i,
        first_name: `Driver`,
        last_name: `${i}`,
        phone: `9876543${100 + i}`,
        license_number: `DL${12345 + i}`,
        license_expiry: new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
    }

    // Generate trips
    // for (let i = 1; i <= 25; i++) {
    //   const vehicle = fallbackVehicles[Math.floor(Math.random() * fallbackVehicles.length)];
    //   const driver = fallbackDrivers[Math.floor(Math.random() * fallbackDrivers.length)];

    //   fallbackTrips.push({
    //     id: i,
    //     primary_driver_name: `${driver.first_name} ${driver.last_name}`,
    //     secondary_driver_name: Math.random() > 0.7 ? `${fallbackDrivers[Math.floor(Math.random() * fallbackDrivers.length)].first_name} Helper` : undefined,
    //     start_point: ['School Campus', 'City Center', 'Station Area', 'Residential Complex'][Math.floor(Math.random() * 4)],
    //     end_point: ['School Campus', 'City Center', 'Station Area', 'Residential Complex'][Math.floor(Math.random() * 4)],
    //     // passengers: Math.floor(Math.random() * vehicle.seats * 0.8),
    //     vehicle_name: vehicle.name,
    //     status: Math.random() > 0.7 ? 'completed' : Math.random() > 0.9 ? 'cancelled' : 'active',
    //     departure_time: `${Math.floor(Math.random() * 12) + 6}:${Math.floor(Math.random() * 6)}0 AM`,
    //     parking_location: 'Main Parking Area',
    //   });
    // }

    setVehicles(fallbackVehicles);
    setTrips(fallbackTrips);
    setDrivers(fallbackDrivers);
  };

  const calculateStats = () => {
    const totalVehicles = vehicles.length;
    const activeVehicles = vehicles.filter(v => v.status === 'active').length;
    const totalDrivers = drivers.length;

    // Calculate license expiry alerts (within 30 days)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const licenseExpiryAlerts = [
      ...vehicles.filter(v => v.license_expiry && new Date(v.license_expiry) <= thirtyDaysFromNow),
      ...drivers.filter(d => d.license_expiry && new Date(d.license_expiry) <= thirtyDaysFromNow)
    ].length;

    const totalTrips = trips.length;
    const weeklyTrips = trips.filter(t => {
      const tripDate = new Date();
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return tripDate >= weekAgo;
    }).length;

    const passengers = trips.reduce((sum, trip) => sum + (trip.total_passengers || 0), 0);
    const tripsWithTracking = trips.filter(t => t.status === 'active').length;

    setTransportStats({
      totalVehicles,
      activeVehicles,
      totalDrivers,
      licenseExpiryAlerts,
      totalTrips,
      weeklyTrips,
      passengers,
      tripsWithTracking,
    });
  };

  React.useEffect(() => {
    fetchTransportData();
  }, [selectedBranch, selectedAcademicYear]);

  React.useEffect(() => {
    calculateStats();
  }, [vehicles, trips, drivers]);

  const handleCreateVehicle = async () => {
    try {
      if (!vehicleForm.name.trim() || !vehicleForm.license_plate.trim() || !vehicleForm.seats) {
        Alert.alert('Error', 'Please fill all required vehicle fields');
        return;
      }
      const seatsNum = parseInt(vehicleForm.seats, 10);
      if (isNaN(seatsNum) || seatsNum <= 0) {
        Alert.alert('Validation Error', 'Seats must be a positive number');
        return;
      }

      if (editingVehicleId) {
        await apiService.updateVehicle(editingVehicleId, {
          ...vehicleForm,
          seats: seatsNum,
          total_seats: seatsNum,
          registration_number: vehicleForm.license_plate,
        });
        Alert.alert('Success', 'Vehicle updated successfully');
      } else {
        await apiService.createVehicle({
          ...vehicleForm,
          seats: seatsNum,
          branch: selectedBranch,
          academic_year: selectedAcademicYear,
        });
        Alert.alert('Success', 'Vehicle added successfully');
      }

      setModalVisible(false);
      setEditingVehicleId(null);
      resetVehicleForm();
      fetchTransportData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save vehicle');
    }
  };

  const handleCreateTrip = async () => {
    try {
      if (!tripForm.driver_id || !tripForm.vehicle_id || !tripForm.start_point.trim() || !tripForm.end_point.trim()) {
        Alert.alert('Error', 'Please select Driver, Vehicle, Start Point, and End Point');
        return;
      }

      const stopsList = tripForm.stops_text
        ? tripForm.stops_text.split(',').map((s) => s.trim()).filter(Boolean).map((stop_name) => ({ stop_name }))
        : [];

      await apiService.createTrip({
        ...tripForm,
        stops: stopsList,
        branch: selectedBranch,
        academic_year: selectedAcademicYear,
      });

      Alert.alert('Success', 'Route / Trip created successfully');
      setModalVisible(false);
      resetTripForm();
      fetchTransportData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create trip');
    }
  };

  const handleCreateDriver = async () => {
    try {
      if (!driverForm.name.trim() || !driverForm.license_number.trim()) {
        Alert.alert('Error', 'Driver name and license number are required');
        return;
      }
      await apiService.createDriver({
        ...driverForm,
        branch: selectedBranch,
      });
      Alert.alert('Success', 'Driver added successfully');
      setModalVisible(false);
      setDriverForm({ name: '', phone: '', license_number: '', license_expiry: '2029-12-31' });
      fetchTransportData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to add driver');
    }
  };

  const handleAssignStudent = async () => {
    try {
      if (!assignmentForm.student_name.trim() || !assignmentForm.trip_id) {
        Alert.alert('Error', 'Please enter student name and select a route');
        return;
      }
      await apiService.assignStudentTransport({
        ...assignmentForm,
      });
      Alert.alert('Success', 'Student assigned to transport route');
      setModalVisible(false);
      setAssignmentForm({ student_name: '', standard: 'Grade 10', section: 'Section A', trip_id: null, stop_name: '' });
      fetchTransportData();
    } catch (error: any) {
      Alert.alert('Assignment Error', error.response?.data?.detail || 'Failed to assign student transport');
    }
  };

  const handleRemoveAssignment = (assignment: any) => {
    Alert.alert('Remove Assignment', `Remove ${assignment.student_name} from ${assignment.route_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiService.removeTransportAssignment(assignment.id);
            fetchTransportData();
          } catch {
            Alert.alert('Error', 'Failed to remove transport assignment');
          }
        },
      },
    ]);
  };

  const resetVehicleForm = () => {
    setVehicleForm({
      name: '',
      type: 'Bus',
      seats: '',
      license_plate: '',
      driver_id: null,
      status: 'active',
    });
  };

  const resetTripForm = () => {
    setTripForm({
      route_name: '',
      driver_id: null,
      secondary_driver_id: null,
      vehicle_id: null,
      start_point: '',
      end_point: '',
      departure_time: '07:30 AM',
      parking_location: '',
      stops_text: '',
    });
  };

  const renderDashboard = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {transportStats.totalVehicles}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Total Vehicles
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>
              {transportStats.activeVehicles}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Active Vehicles
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {transportStats.totalDrivers}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Total Drivers
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: '#FF9800' }]}>
              {transportStats.licenseExpiryAlerts}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              License Alerts
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {transportStats.totalTrips}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Total Trips
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>
              {transportStats.weeklyTrips}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Weekly Trips
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {transportStats.passengers}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Passengers
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: '#2196F3' }]}>
              {transportStats.tripsWithTracking}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              With Tracking
            </Text>
          </View>
        </View>
      </View>

      {/* Charts Section */}
      <View style={[styles.chartSection, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Vehicle Types Distribution
        </Text>
        <View style={styles.vehicleTypes}>
          {['Bus', 'Van', 'Car'].map((type) => {
            const count = vehicles.filter(v => v.type === type).length;
            const percentage = vehicles.length > 0 ? (count / vehicles.length) * 100 : 0;

            return (
              <View key={type} style={styles.vehicleTypeItem}>
                <Text style={[styles.vehicleTypeName, { color: colors.textPrimary }]}>
                  {type}
                </Text>
                <Text style={[styles.vehicleTypeCount, { color: colors.textSecondary }]}>
                  {count} ({percentage.toFixed(1)}%)
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );

  const renderVehicles = () => (
    <FlatList
      data={vehicles}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }: { item: any }) => (
        <TouchableOpacity
          style={[styles.vehicleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => {
            if (!isAdminUser) return;
            setEditingVehicleId(item.id);
            setVehicleForm({
              name: item.name || '',
              type: item.type || 'Bus',
              seats: String(item.total_seats || item.seats || ''),
              license_plate: item.license_plate || item.registration_number || '',
              driver_id: item.driver_id || null,
              status: item.status || 'active',
            });
            setModalType('vehicle');
            setModalVisible(true);
          }}
        >
          <View style={styles.vehicleHeader}>
            <Text style={[styles.vehicleName, { color: colors.textPrimary }]}>
              {item.name}
            </Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: item.status === 'active' ? '#4CAF50' : item.status === 'maintenance' ? '#FF9800' : '#F44336' }
            ]}>
              <Text style={styles.statusText}>
                {(item.status || 'active').toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.vehicleDetails}>
            <Text style={[styles.vehicleInfo, { color: colors.textSecondary }]}>
              Occupancy: {item.occupied_seats ?? 0} / {item.total_seats || item.seats} seats ({item.type || item.vehicle_type})
            </Text>
            <Text style={[styles.vehicleInfo, { color: colors.textSecondary }]}>
              Plate: {item.registration_number || item.license_plate}
            </Text>
            <Text style={[styles.vehicleInfo, { color: colors.textSecondary }]}>
              DOJ: {item.joining_date ? new Date(item.joining_date).toLocaleDateString() : '-'}
              {isAdminUser ? ' • Tap to Edit' : ''}
            </Text>
          </View>
        </TouchableOpacity>
      )}
      contentContainerStyle={styles.listContent}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchTransportData} colors={[colors.primary]} />}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No vehicles found
          </Text>
        </View>
      }
    />
  );

  const renderTrips = () => (
    <FlatList
      data={trips}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={[styles.tripCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => {
            // Handle trip detail view with tracking
          }}
        >
          <View style={styles.tripHeader}>
            <Text style={[styles.tripRoute, { color: colors.textPrimary }]}>
              {item.start_point} → {item.end_point}
            </Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: item.status === 'active' ? '#4CAF50' : item.status === 'completed' ? '#2196F3' : '#F44336' }
            ]}>
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
          </View>

          <View style={styles.tripDetails}>
            <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
              Driver: {item.primary_driver_name}
            </Text>
            {item.secondary_driver_name && (
              <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
                Secondary: {item.secondary_driver_name}
              </Text>
            )}
            <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
              Vehicle: {item.vehicle_name} • Passengers: {item.total_passengers}
            </Text>
            {item.stops.length > 0 && (
              <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
                Stops: {item.stops.map((stop) => stop.stop_name).join(', ')}
              </Text>
            )}
            {item.departure_time && (
              <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
                Departure: {item.departure_time}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      )}
      contentContainerStyle={styles.listContent}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No trips found
          </Text>
        </View>
      }
    />
  );

  const renderDrivers = () => (
    <FlatList
      data={drivers}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <View style={[styles.driverCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.driverName, { color: colors.textPrimary }]}>
            {item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Driver'}
          </Text>
          <Text style={[styles.driverInfo, { color: colors.textSecondary }]}>
            Phone: {item.phone || 'N/A'} • Exp: {item.experience_years || 0} yrs
          </Text>
          <Text style={[styles.driverInfo, { color: colors.textSecondary }]}>
            License: {item.license_number}
          </Text>
          {(item.license_expiry || item.license_expiry_date) && (
            <Text style={[styles.driverInfo, { color: colors.textSecondary }]}>
              Expires: {new Date(item.license_expiry || item.license_expiry_date).toLocaleDateString()}
            </Text>
          )}
        </View>
      )}
      contentContainerStyle={styles.listContent}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchTransportData} colors={[colors.primary]} />}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No drivers found
          </Text>
        </View>
      }
    />
  );

  const renderAssignments = () => (
    <FlatList
      data={assignments}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <View style={[styles.tripCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.tripHeader}>
            <Text style={[styles.tripRoute, { color: colors.textPrimary }]}>
              {item.student_name} ({item.standard} - {item.section})
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: item.status === 'Active' ? '#4CAF50' : '#9E9E9E' }]}>
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
          </View>
          <View style={styles.tripDetails}>
            <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
              Route: {item.route_name}
            </Text>
            <Text style={[styles.tripInfo, { color: colors.textSecondary }]}>
              Vehicle: {item.vehicle_name} • Stop: {item.stop_name} ({item.pickup_time})
            </Text>
            <Text style={[styles.tripInfo, { color: colors.primary }]}>
              Transport Fee: {item.fee_status || 'Paid'}
            </Text>
          </View>
          {isAdminUser && (
            <TouchableOpacity
              style={{ marginTop: 8, alignSelf: 'flex-end', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: '#EF4444' }}
              onPress={() => handleRemoveAssignment(item)}
            >
              <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '600' }}>Remove Pass</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      contentContainerStyle={styles.listContent}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchTransportData} colors={[colors.primary]} />}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No student transport assignments found
          </Text>
        </View>
      }
    />
  );

  const renderModal = () => {
    if (!modalVisible || !modalType) return null;

    return (
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {modalType === 'vehicle'
                  ? (editingVehicleId ? 'Edit Vehicle' : 'Add Vehicle')
                  : modalType === 'driver'
                    ? 'Add Driver'
                    : modalType === 'assignment'
                      ? 'Assign Student Transport'
                      : 'Create Route / Trip'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setModalType(null);
                  setEditingVehicleId(null);
                  resetVehicleForm();
                  resetTripForm();
                }}
                style={styles.closeButton}
              >
                <Text style={[styles.closeButtonText, { color: colors.primary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {modalType === 'vehicle' ? (
                <>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Vehicle Name *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Enter vehicle name"
                      placeholderTextColor={colors.textSecondary}
                      value={vehicleForm.name}
                      onChangeText={(text) => setVehicleForm(prev => ({ ...prev, name: text }))}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Type *</Text>
                    <View style={styles.radioGroup}>
                      {['Bus', 'Van', 'Car'].map((type) => (
                        <TouchableOpacity
                          key={type}
                          style={styles.radioOption}
                          onPress={() => setVehicleForm(prev => ({ ...prev, type }))}
                        >
                          <View style={[
                            styles.radioCircle,
                            { borderColor: colors.border },
                            vehicleForm.type === type && { backgroundColor: colors.primary }
                          ]}>
                            {vehicleForm.type === type && (
                              <Text style={styles.radioCheck}>●</Text>
                            )}
                          </View>
                          <Text style={[styles.radioLabel, { color: colors.textPrimary }]}>
                            {type}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {editingVehicleId && (
                    <View style={styles.formGroup}>
                      <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Status</Text>
                      <View style={styles.radioGroup}>
                        {(['active', 'maintenance', 'inactive'] as const).map((st) => (
                          <TouchableOpacity
                            key={st}
                            style={styles.radioOption}
                            onPress={() => setVehicleForm(prev => ({ ...prev, status: st }))}
                          >
                            <View style={[styles.radioCircle, { borderColor: colors.border }, vehicleForm.status === st && { backgroundColor: colors.primary }]} />
                            <Text style={[styles.radioLabel, { color: colors.textPrimary }]}>{st.toUpperCase()}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Seats *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Number of seats"
                      placeholderTextColor={colors.textSecondary}
                      keyboardType="numeric"
                      value={vehicleForm.seats}
                      onChangeText={(text) => setVehicleForm(prev => ({ ...prev, seats: text }))}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>License Plate *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Enter license plate"
                      placeholderTextColor={colors.textSecondary}
                      value={vehicleForm.license_plate}
                      onChangeText={(text) => setVehicleForm(prev => ({ ...prev, license_plate: text }))}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.submitButton, { backgroundColor: colors.primary }]}
                    onPress={handleCreateVehicle}
                  >
                    <Text style={styles.submitButtonText}>{editingVehicleId ? 'Save Changes' : 'Add Vehicle'}</Text>
                  </TouchableOpacity>
                </>
              ) : modalType === 'driver' ? (
                <>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Driver Name *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Full name"
                      placeholderTextColor={colors.textSecondary}
                      value={driverForm.name}
                      onChangeText={(t) => setDriverForm((p) => ({ ...p, name: t }))}
                    />
                  </View>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>License Number *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="KA01-2020-001234"
                      placeholderTextColor={colors.textSecondary}
                      value={driverForm.license_number}
                      onChangeText={(t) => setDriverForm((p) => ({ ...p, license_number: t }))}
                    />
                  </View>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Phone</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="+91 98765 00000"
                      placeholderTextColor={colors.textSecondary}
                      value={driverForm.phone}
                      onChangeText={(t) => setDriverForm((p) => ({ ...p, phone: t }))}
                    />
                  </View>
                  <TouchableOpacity style={[styles.submitButton, { backgroundColor: colors.primary }]} onPress={handleCreateDriver}>
                    <Text style={styles.submitButtonText}>Add Driver</Text>
                  </TouchableOpacity>
                </>
              ) : modalType === 'assignment' ? (
                <>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Student Name *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="e.g. Rohan Verma"
                      placeholderTextColor={colors.textSecondary}
                      value={assignmentForm.student_name}
                      onChangeText={(t) => setAssignmentForm((p) => ({ ...p, student_name: t }))}
                    />
                  </View>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Select Route / Trip *</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {trips.map((tr: any) => (
                          <TouchableOpacity
                            key={tr.id}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 8,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: assignmentForm.trip_id === tr.id ? colors.primary : colors.border,
                              backgroundColor: assignmentForm.trip_id === tr.id ? colors.primary + '20' : colors.background,
                            }}
                            onPress={() => setAssignmentForm((p) => ({ ...p, trip_id: tr.id }))}
                          >
                            <Text style={{ color: assignmentForm.trip_id === tr.id ? colors.primary : colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                              {tr.route_name || `${tr.start_point} → ${tr.end_point}`}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Boarding Stop Name</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="e.g. Koramangala BDA Complex"
                      placeholderTextColor={colors.textSecondary}
                      value={assignmentForm.stop_name}
                      onChangeText={(t) => setAssignmentForm((p) => ({ ...p, stop_name: t }))}
                    />
                  </View>
                  <TouchableOpacity style={[styles.submitButton, { backgroundColor: colors.primary }]} onPress={handleAssignStudent}>
                    <Text style={styles.submitButtonText}>Assign Transport Pass</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Select Driver *</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {drivers.map((d: any) => (
                          <TouchableOpacity
                            key={d.id}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 8,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: tripForm.driver_id === d.id ? colors.primary : colors.border,
                              backgroundColor: tripForm.driver_id === d.id ? colors.primary + '20' : colors.background,
                            }}
                            onPress={() => setTripForm((prev) => ({ ...prev, driver_id: d.id }))}
                          >
                            <Text style={{ color: tripForm.driver_id === d.id ? colors.primary : colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                              {d.name || `${d.first_name || ''} ${d.last_name || ''}`.trim()}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Select Vehicle *</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {vehicles.map((v: any) => (
                          <TouchableOpacity
                            key={v.id}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 8,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: tripForm.vehicle_id === v.id ? colors.primary : colors.border,
                              backgroundColor: tripForm.vehicle_id === v.id ? colors.primary + '20' : colors.background,
                            }}
                            onPress={() => setTripForm((prev) => ({ ...prev, vehicle_id: v.id }))}
                          >
                            <Text style={{ color: tripForm.vehicle_id === v.id ? colors.primary : colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                              {v.name} ({v.seats} seats)
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Start Point *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Enter start location"
                      placeholderTextColor={colors.textSecondary}
                      value={tripForm.start_point}
                      onChangeText={(text) => setTripForm(prev => ({ ...prev, start_point: text }))}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>End Point *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Enter destination"
                      placeholderTextColor={colors.textSecondary}
                      value={tripForm.end_point}
                      onChangeText={(text) => setTripForm(prev => ({ ...prev, end_point: text }))}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Stops (comma separated)</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="e.g. Gate 1, Central Park, School Gate"
                      placeholderTextColor={colors.textSecondary}
                      value={tripForm.stops_text}
                      onChangeText={(text) => setTripForm(prev => ({ ...prev, stops_text: text }))}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Departure Time</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="07:30 AM"
                      placeholderTextColor={colors.textSecondary}
                      value={tripForm.departure_time}
                      onChangeText={(text) => setTripForm(prev => ({ ...prev, departure_time: text }))}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.submitButton, { backgroundColor: colors.primary }]}
                    onPress={handleCreateTrip}
                  >
                    <Text style={styles.submitButtonText}>Create Route / Trip</Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Transport Management"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Filter Row */}
      <GlobalFilters />

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(['dashboard', 'vehicles', 'trips', 'drivers', 'assignments'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tab,
                activeTab === tab && { backgroundColor: colors.primary }
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[
                styles.tabText,
                { color: activeTab === tab ? '#FFFFFF' : colors.textSecondary }
              ]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isAdminUser && (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: colors.primary, paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
            onPress={() => {
              setEditingVehicleId(null);
              resetVehicleForm();
              setModalType('vehicle');
              setModalVisible(true);
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>+ Vehicle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#3B82F6', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
            onPress={() => {
              resetTripForm();
              setModalType('trip');
              setModalVisible(true);
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>+ Route</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#8B5CF6', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
            onPress={() => {
              setModalType('driver');
              setModalVisible(true);
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>+ Driver</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#10B981', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
            onPress={() => {
              setModalType('assignment');
              setModalVisible(true);
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>+ Assign</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Content */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading transport data...
            </Text>
          </View>
        ) : (
          <>
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'vehicles' && renderVehicles()}
            {activeTab === 'trips' && renderTrips()}
            {activeTab === 'drivers' && renderDrivers()}
            {activeTab === 'assignments' && renderAssignments()}
          </>
        )}
      </View>

      {renderModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  filterButton: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '500',
  },
  addButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  tabContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    padding: 16,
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
  statsContainer: {
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  chartSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  vehicleTypes: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  vehicleTypeItem: {
    alignItems: 'center',
  },
  vehicleTypeName: {
    fontSize: 14,
    fontWeight: '600',
  },
  vehicleTypeCount: {
    fontSize: 12,
    marginTop: 4,
  },
  listContent: {
    paddingBottom: 20,
  },
  vehicleCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  vehicleDetails: {
    gap: 4,
  },
  vehicleInfo: {
    fontSize: 14,
  },
  tripCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tripRoute: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  tripDetails: {
    gap: 4,
  },
  tripInfo: {
    fontSize: 14,
  },
  driverCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  driverInfo: {
    fontSize: 14,
    marginBottom: 4,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 12,
    padding: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  formInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    justifyContent: 'center',
  },
  formInputText: {
    fontSize: 16,
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 16,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCheck: {
    color: '#FFFFFF',
    fontSize: 8,
  },
  radioLabel: {
    fontSize: 14,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
