import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { EmptyState } from '@/components/EmptyState';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { ModalDropdownFilter } from '@/components/ModalDropdownFilter';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLeaveRequests, useAllUsersExceptStudents } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';
import { GlobalFilters } from '@/components/GlobalFilters';

interface LeaveRequest {
  id: number;
  employee: {
    id: number;
    first_name: string;
    email: string;
    department?: {
      id: number;
      name: string;
    };
  };

  leave_type: string;
  created: string;
  from_date: string;
  to_date: string;
  days_requested: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  applied_date: string;
  approved_by?: {
    id: number;
    name: string;
  };
  user: {
    first_name: string;
    email: string;
  }
  approved_date?: string;
  rejection_reason?: string;
}

export default function LeaveRequestsScreen() {
  const { colors } = useTheme();
  const { user, hasPermission } = useAuth();
  const canApplyLeave = hasPermission('leave.apply');
  const canManageLeave = hasPermission('leave.manage');
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedLeaveType, setSelectedLeaveType] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [applyModalVisible, setApplyModalVisible] = useState(false);
  const [submittingLeave, setSubmittingLeave] = useState(false);
  const [decidingLeave, setDecidingLeave] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'Casual Leave',
    from_date: new Date().toISOString().split('T')[0],
    to_date: new Date().toISOString().split('T')[0],
    reason: '',
  });

  const handleResetFilters = () => {
    setSelectedEmployee(null);
    setSelectedStatus(null);
    setSelectedLeaveType(null);
  };

  const hasActiveFilters = Boolean(
    selectedEmployee !== null ||
    selectedStatus !== null ||
    selectedLeaveType !== null
  );


  // Global filters
  const {
    selectedBranch,
    selectedAcademicYear,
    // branches,
    // academicYears,
    branchesLoading,
    academicYearsLoading
  } = useGlobalFilters();

  // const { selectedBranch, selectedAcademicYear } = useGlobalFilters();


  // https://vai.dev.sms.visionariesai.com/api/leave/?branch=1&academic_year=2&employee=204&status=approved&limit=5&omit=modified_by,created_by,l1_approved_by__modified_by,l1_approved_by__group__permissions,l1_approved_by__education_details


  // Fetch 2
  const { data: employees = [], loading: employeesLoading } = useAllUsersExceptStudents({
    branch: selectedBranch,
    academic_year: selectedAcademicYear
  });

  // console.log('employees', employees);

  const requestsParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
    employee: selectedEmployee,
    status: selectedStatus,
    leave_type: selectedLeaveType,
    limit: 50,
  }), [selectedBranch, selectedAcademicYear, selectedEmployee, selectedStatus, selectedLeaveType]);


  // &user=&limit=5&offset=0&omit=modified_by,created_by,l1_approved_by__modified_by,l1_approved_by__group__permissions,l1_approved_by__education_details
  const {
    data: leaveRequests = [],
    loading: requestsLoading,
    error: requestsError,
    refetch: refetchRequests
  } = useLeaveRequests(requestsParams);

  // console.log('leaveRequests', leaveRequests);

  // Extract leave types from requests
  const leaveTypes = useMemo(() => {
    const types = new Map();
    leaveRequests.forEach((request: any) => {
      if (request.leave_type) {
        const typeId = typeof request.leave_type === 'object' ? request.leave_type.id : request.leave_type;
        const typeObj = typeof request.leave_type === 'object' ? request.leave_type : { id: typeId, name: typeId };
        types.set(typeId, typeObj);
      }
    });
    return Array.from(types.values());
  }, [leaveRequests]);

  // Filter options
  const employeeOptions = useMemo(() => [
    { id: 0, name: 'All Employees' },
    ...employees.map((employee: any) => ({
      id: employee.id,
      name: employee.first_name || employee.email || 'Unnamed Employee'
    }))
  ], [employees]);

  const statusOptions = useMemo(() => [
    { id: 0, name: 'All Statuses' },
    { id: 1, name: 'Pending' },
    { id: 2, name: 'Approved' },
    { id: 3, name: 'Rejected' },
    { id: 4, name: 'Cancelled' }
  ], []);

  const statusMapping: Record<number, string | null> = {
    0: null,
    1: 'pending',
    2: 'approved',
    3: 'rejected',
    4: 'cancelled'
  };

  const leaveTypeOptions = useMemo(() => [
    { id: 0, name: 'All Leave Types' },
    ...leaveTypes.map((type: any) => ({
      id: type.id,
      name: type.name || 'Unnamed Leave Type'
    }))
  ], [leaveTypes]);

  const leaveSummary = useMemo(() => {
    const pending = leaveRequests.filter((r: any) => (r.status || '').toLowerCase() === 'pending').length;
    const approved = leaveRequests.filter((r: any) => (r.status || '').toLowerCase() === 'approved').length;
    const rejected = leaveRequests.filter((r: any) => (r.status || '').toLowerCase() === 'rejected').length;
    return { total: leaveRequests.length, pending, approved, rejected };
  }, [leaveRequests]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return colors.warning || '#f59e0b';
      case 'approved': return colors.success || '#10b981';
      case 'rejected': return colors.error || '#ef4444';
      case 'cancelled': return colors.textSecondary || '#6b7280';
      default: return colors.textSecondary || '#6b7280';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return 'Invalid Date';
    }
  };

  const calculateDays = (startDate: string, endDate: string) => {
    if (!startDate || !endDate) return 0;
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    } catch {
      return 0;
    }
  };

  const handleRefresh = () => {
    refetchRequests();
  };

  const handleRequestPress = (request: LeaveRequest) => {
    setRejectionReason(request.rejection_reason || '');
    setSelectedRequest(request);
  };

  const handleSubmitLeave = async () => {
    if (!leaveForm.from_date.trim() || !leaveForm.to_date.trim()) {
      Alert.alert('Validation Error', 'Please provide both start and end dates (YYYY-MM-DD).');
      return;
    }
    const fromD = new Date(leaveForm.from_date);
    const toD = new Date(leaveForm.to_date);
    if (isNaN(fromD.getTime()) || isNaN(toD.getTime()) || toD < fromD) {
      Alert.alert('Invalid Date Range', 'To Date must be on or after From Date.');
      return;
    }
    if (!leaveForm.reason.trim()) {
      Alert.alert('Validation Error', 'Please enter a reason for leave.');
      return;
    }
    try {
      setSubmittingLeave(true);
      await apiService.createLeaveRequest({
        leave_type: leaveForm.leave_type,
        from_date: leaveForm.from_date.trim(),
        to_date: leaveForm.to_date.trim(),
        reason: leaveForm.reason.trim(),
        branch: selectedBranch,
        academic_year: selectedAcademicYear,
      });
      setApplyModalVisible(false);
      setLeaveForm((prev) => ({ ...prev, reason: '' }));
      refetchRequests();
      Alert.alert('Success', 'Leave request submitted for approval.');
    } catch (err: any) {
      Alert.alert('Unable to Submit', err.response?.data?.detail || 'Failed to submit leave request.');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const handleLeaveDecision = async (decision: 'approved' | 'rejected' | 'cancelled') => {
    if (!selectedRequest) return;
    if (decision === 'rejected' && !rejectionReason.trim()) {
      Alert.alert('Validation Error', 'Please enter a rejection reason.');
      return;
    }
    try {
      setDecidingLeave(true);
      if (decision === 'cancelled') {
        await apiService.updateLeaveRequest(selectedRequest.id, { status: 'cancelled' });
      } else {
        await apiService.approveLeaveRequest(selectedRequest.id, {
          status: decision,
          rejection_reason: decision === 'rejected' ? rejectionReason.trim() : undefined,
        });
      }
      setSelectedRequest(null);
      refetchRequests();
      Alert.alert('Success', `Leave request marked as ${decision}.`);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to process leave decision.');
    } finally {
      setDecidingLeave(false);
    }
  };

  const renderRequestCard = ({ item }: { item: LeaveRequest }) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.requestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => handleRequestPress(item)}
    >
      <View style={styles.requestHeader}>
        <Text style={[styles.employeeName, { color: colors.textPrimary }]} numberOfLines={1}>
          {item.user?.first_name || item.employee?.email || 'Unknown Employee'}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusLabel(item.status)}
          </Text>
        </View>
      </View>

      <Text style={[styles.leaveType, { color: colors.primary }]}>
        {item.leave_type || 'Unknown Leave Type'}
      </Text>

      <View style={styles.dateRow}>
        <Text style={[styles.dateText, { color: colors.textSecondary }]}>
          From: {formatDate(item.from_date)}
        </Text>
        <Text style={[styles.dateText, { color: colors.textSecondary }]}>
          To: {formatDate(item.to_date)}
        </Text>
      </View>

      <Text style={[styles.daysRequested, { color: colors.textSecondary }]}>
        Days Requested: {item.days_requested || calculateDays(item.from_date, item.to_date)}
      </Text>

      {item.reason && (
        <Text style={[styles.reason, { color: colors.textSecondary }]} numberOfLines={2}>
          Reason: {item.reason}
        </Text>
      )}

      <Text style={[styles.appliedDate, { color: colors.textSecondary }]}>
        Applied: {formatDate(item.created)}
      </Text>

      {item.approved_by && (
        <Text style={[styles.approvedBy, { color: colors.textSecondary }]}>
          Approved by: {item.approved_by.name} on {formatDate(item.approved_date || '')}
        </Text>
      )}

      {item.rejection_reason && (
        <Text style={[styles.rejectionReason, { color: colors.error }]} numberOfLines={2}>
          Rejection Reason: {item.rejection_reason}
        </Text>
      )}
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <EmptyState
      icon="🏖️"
      title="No Leave Requests Found"
      description={hasActiveFilters ? "No leave requests match your selected filters." : "There are no leave requests recorded for this period."}
      actionText={hasActiveFilters ? "Reset Filters" : undefined}
      onAction={hasActiveFilters ? handleResetFilters : undefined}
    />
  );

  const renderErrorState = () => (
    <View style={styles.errorState}>
      <Text style={[styles.errorTitle, { color: colors.error }]}>
        Unable to Load Leave Requests
      </Text>
      <Text style={[styles.errorText, { color: colors.textSecondary }]}>
        Please check your connection and try again.
      </Text>
      <TouchableOpacity
        style={[styles.retryButton, { backgroundColor: colors.primary }]}
        onPress={handleRefresh}
      >
        <Text style={[styles.retryButtonText, { color: colors.surface }]}>
          Retry
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (branchesLoading || academicYearsLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <TopBar
          title="Leave Requests"
          onMenuPress={() => setDrawerVisible(true)}
          onNotificationsPress={() => router.push('/(tabs)/notifications')}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading filters...
          </Text>
        </View>
        <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Leave Requests"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
      />

      {/* Global Filters */}
      <View style={[styles.filtersContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
          <View style={styles.filtersRow}>
            <GlobalFilters />

            <ModalDropdownFilter
              label="Employee"
              items={employeeOptions}
              selectedValue={selectedEmployee || 0}
              onValueChange={(value) => setSelectedEmployee(value === 0 ? null : value)}
              loading={employeesLoading}
              compact={true}
            />

            <ModalDropdownFilter
              label="Status"
              items={statusOptions}
              selectedValue={selectedStatus ? parseInt(Object.keys(statusMapping).find(key => (statusMapping as any)[key] === selectedStatus) || '0', 10) : 0}
              onValueChange={(value) => setSelectedStatus((statusMapping as any)[value])}
              compact={true}
            />

            <ModalDropdownFilter
              label="Leave Type"
              items={leaveTypeOptions}
              selectedValue={selectedLeaveType || 0}
              onValueChange={(value) => setSelectedLeaveType(value === 0 ? null : String(value))}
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

      {/* Summary & Apply Leave Bar */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#F59E0B' }}>Pending: {leaveSummary.pending}</Text>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#10B981' }}>Approved: {leaveSummary.approved}</Text>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#EF4444' }}>Rejected: {leaveSummary.rejected}</Text>
        </View>
        {canApplyLeave && (
          <TouchableOpacity
            style={{ backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
            onPress={() => setApplyModalVisible(true)}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>+ Apply Leave</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {requestsLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading leave requests...
            </Text>
          </View>
        ) : requestsError ? (
          renderErrorState()
        ) : (
          <FlatList
            data={leaveRequests}
            renderItem={({ item }) => <View key={item.id}><>{renderRequestCard({ item })}</></View>}
            contentContainerStyle={styles.listContainer}
            refreshControl={
              <RefreshControl
                refreshing={requestsLoading}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={renderEmptyState}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Apply Leave Modal */}
      <Modal
        visible={applyModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setApplyModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>Apply for Leave</Text>
              <TouchableOpacity onPress={() => setApplyModalVisible(false)}>
                <Text style={{ fontSize: 18, color: colors.primary }}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 }}>Category</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {['Casual Leave', 'Sick Leave', 'Privilege Leave'].map((lt) => (
                <TouchableOpacity
                  key={lt}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: leaveForm.leave_type === lt ? colors.primary : colors.border,
                    backgroundColor: leaveForm.leave_type === lt ? colors.primary + '20' : colors.background,
                  }}
                  onPress={() => setLeaveForm((p) => ({ ...p, leave_type: lt }))}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: leaveForm.leave_type === lt ? colors.primary : colors.textPrimary }}>
                    {lt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>From Date *</Text>
                <TextInput
                  style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 40, color: colors.textPrimary, backgroundColor: colors.background }}
                  value={leaveForm.from_date}
                  onChangeText={(t) => setLeaveForm((p) => ({ ...p, from_date: t }))}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>To Date *</Text>
                <TextInput
                  style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 40, color: colors.textPrimary, backgroundColor: colors.background }}
                  value={leaveForm.to_date}
                  onChangeText={(t) => setLeaveForm((p) => ({ ...p, to_date: t }))}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>Reason *</Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingTop: 8, height: 80, textAlignVertical: 'top', color: colors.textPrimary, backgroundColor: colors.background, marginBottom: 14 }}
              value={leaveForm.reason}
              onChangeText={(t) => setLeaveForm((p) => ({ ...p, reason: t }))}
              placeholder="Enter leave reason..."
              placeholderTextColor={colors.textSecondary}
              multiline
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 11, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }}
                onPress={() => setApplyModalVisible(false)}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 11, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center' }}
                onPress={handleSubmitLeave}
                disabled={submittingLeave}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{submittingLeave ? 'Submitting...' : 'Submit Request'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Review / Action Modal */}
      <Modal
        visible={!!selectedRequest}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedRequest(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>Leave Request Details</Text>
              <TouchableOpacity onPress={() => setSelectedRequest(null)}>
                <Text style={{ fontSize: 18, color: colors.primary }}>✕</Text>
              </TouchableOpacity>
            </View>
            {selectedRequest && (
              <>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                  {selectedRequest.user?.first_name || selectedRequest.employee?.first_name || 'Employee'}
                </Text>
                <Text style={{ fontSize: 13, color: colors.primary, marginBottom: 8 }}>
                  {selectedRequest.leave_type} • {selectedRequest.days_requested || calculateDays(selectedRequest.from_date, selectedRequest.to_date)} day(s)
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 6 }}>
                  Dates: {formatDate(selectedRequest.from_date)} → {formatDate(selectedRequest.to_date)}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textPrimary, marginBottom: 8 }}>
                  Reason: {selectedRequest.reason}
                </Text>
                <Text style={{ fontSize: 13, fontWeight: '600', color: getStatusColor(selectedRequest.status), marginBottom: 12 }}>
                  Status: {getStatusLabel(selectedRequest.status)}
                </Text>

                {canManageLeave && selectedRequest.status === 'pending' && (
                  <>
                    <TextInput
                      style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, height: 42, color: colors.textPrimary, backgroundColor: colors.background, marginBottom: 12 }}
                      placeholder="Rejection reason (required if rejecting)"
                      placeholderTextColor={colors.textSecondary}
                      value={rejectionReason}
                      onChangeText={setRejectionReason}
                    />
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        style={{ flex: 1, backgroundColor: '#10B981', paddingVertical: 11, borderRadius: 8, alignItems: 'center' }}
                        onPress={() => handleLeaveDecision('approved')}
                        disabled={decidingLeave}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={{ flex: 1, backgroundColor: '#EF4444', paddingVertical: 11, borderRadius: 8, alignItems: 'center' }}
                        onPress={() => handleLeaveDecision('rejected')}
                        disabled={decidingLeave}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                {selectedRequest.status === 'pending' && (selectedRequest.employee?.id === user?.id || selectedRequest.user?.email === user?.email) && (
                  <TouchableOpacity
                    style={{ marginTop: 10, borderWidth: 1, borderColor: '#6B7280', paddingVertical: 10, borderRadius: 8, alignItems: 'center' }}
                    onPress={() => handleLeaveDecision('cancelled')}
                    disabled={decidingLeave}
                  >
                    <Text style={{ color: '#6B7280', fontWeight: '600' }}>Withdraw / Cancel Request</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filtersContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  filtersScroll: {
    flexGrow: 0,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filtersLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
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
  listContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  requestCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  leaveType: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dateText: {
    fontSize: 12,
  },
  daysRequested: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  reason: {
    fontSize: 12,
    marginBottom: 6,
    fontStyle: 'italic',
  },
  appliedDate: {
    fontSize: 12,
    marginBottom: 4,
  },
  approvedBy: {
    fontSize: 12,
    marginBottom: 4,
  },
  rejectionReason: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});