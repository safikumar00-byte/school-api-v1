import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { ModalDropdownFilter } from '@/components/ModalDropdownFilter';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/loading';
import { useTotalFeeSummary, useStandards } from '@/hooks/useApi';

interface FeeItem {
  id: number;
  student_name: string;
  standard: string;
  section: string;
  total_fee: number;
  paid_amount: number;
  pending_amount: number;
  status: 'paid' | 'partial' | 'pending';
  due_date: string;
  student?: {
    user?: {
      first_name?: string;
      last_name?: string;
    };
    admission_number?: string;
    standard?: {
      name?: string;
    };
    section?: {
      name?: string;
    };
  };
  payment_status?: string;
  total_amount?: number;
  due_amount?: number;
}

export default function StudentFeeListScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStandard, setSelectedStandard] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const {
    selectedBranch,
    selectedAcademicYear,
    branches,
    academicYears,
    setSelectedBranch,
    setSelectedAcademicYear,
    resetFilters,
  } = useGlobalFilters();

  const handleResetAllFilters = () => {
    setSearchQuery('');
    setSelectedStandard(null);
    setSelectedStatus('all');
    resetFilters();
  };

  const hasActiveFilters = Boolean(
    searchQuery || selectedStandard || selectedStatus !== 'all'
  );

  // API parameters
  const apiParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
    standard: selectedStandard,
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
  }), [selectedBranch, selectedAcademicYear, selectedStandard, selectedStatus]);

  const { data: feeData, loading, error, refetch } = useTotalFeeSummary(apiParams);
  const { data: standards } = useStandards({
    branch: selectedBranch,
    academic_year: selectedAcademicYear
  });

  const standardOptions = useMemo(() => {
    const options = [{ id: 0, name: 'All Standards' }];
    if (standards) {
      options.push(...standards.map(s => ({ id: s.id, name: s.name })));
    }
    return options;
  }, [standards]);

  const statusOptions = [
    { id: 0, name: 'All Status' },
    { id: 1, name: 'Paid' },
    { id: 2, name: 'Partial' },
    { id: 3, name: 'Pending' },
  ];

  // Filter data based on search query
  const filteredData = useMemo(() => {
    if (!feeData) return [];

    let filtered = feeData;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.student_name?.toLowerCase().includes(query) ||
        item.standard?.toLowerCase().includes(query) ||
        item.section?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [feeData, searchQuery]);

  const handleRefresh = () => {
    refetch();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return '#4CAF50';
      case 'PARTIAL': return '#FF9800';
      case 'PENDING': return '#F44336';
      default: return colors.textSecondary;
    }
  };

  const handleViewDetails = (item: FeeItem) => {
    router.push(`/finance/student-fee-details?id=${item.id}&userId=${item.id}`);
  };

  const renderFeeItem = (item: FeeItem) => {
    const studentName = item.student_name ||
      (item.student?.user?.first_name ? `${item.student.user.first_name} ${item.student.user.last_name || ''}`.trim() : `Student #${item.id}`);
    const stdName = item.standard || item.student?.standard?.name || 'Standard';
    const secName = item.section || item.student?.section?.name || 'A';
    const total = item.total_fee || item.total_amount || 0;
    const paid = item.paid_amount !== undefined ? item.paid_amount : (total - (item.pending_amount || item.due_amount || 0));
    const pending = item.pending_amount !== undefined ? item.pending_amount : (item.due_amount !== undefined ? item.due_amount : total - paid);
    const rawStatus = item.status || item.payment_status || (pending <= 0 ? 'paid' : paid > 0 ? 'partial' : 'pending');
    const statusUpper = rawStatus.toUpperCase();

    return (
      <TouchableOpacity
        key={`fee-card-${item.id}`}
        style={[styles.feeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => handleViewDetails(item)}
        activeOpacity={0.7}
      >
        <View style={styles.feeHeader}>
          <View>
            <Text style={[styles.studentName, { color: colors.textPrimary }]}>
              {studentName}
            </Text>
            {item.student?.admission_number && (
              <Text style={[styles.admissionNumber, { color: colors.textSecondary }]}>
                #{item.student.admission_number}
              </Text>
            )}
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(statusUpper) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(statusUpper) }]}>
              {statusUpper}
            </Text>
          </View>
        </View>

        <View style={styles.feeDetails}>
          <View style={styles.feeRow}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Class:</Text>
            <Text style={[styles.feeValue, { color: colors.textPrimary }]}>
              {stdName} - {secName}
            </Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Total Amount:</Text>
            <Text style={[styles.feeValue, { color: colors.textPrimary, fontWeight: '600' }]}>
              ₹{total.toLocaleString()}
            </Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Paid Amount:</Text>
            <Text style={[styles.feeValue, { color: '#10B981', fontWeight: '600' }]}>
              ₹{paid.toLocaleString()}
            </Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Due Amount:</Text>
            <Text style={[styles.feeValue, { color: '#EF4444', fontWeight: '700' }]}>
              ₹{pending.toLocaleString()}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.viewButton, { borderColor: colors.primary }]}
          onPress={() => handleViewDetails(item)}
        >
          <Text style={[styles.viewButtonText, { color: colors.primary }]}>View Details</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <TopBar
          title="Student Fee List"
          onMenuPress={() => setDrawerVisible(true)}
          onNotificationsPress={() => router.push('/(tabs)/notifications')}
          onSettingsPress={() => router.push('/(tabs)/settings')}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading fee data...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Student Fee List"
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersScroll}
          contentContainerStyle={styles.filtersContentContainer}
        >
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
              selectedValue={selectedStandard || 0}
              onValueChange={(value) => setSelectedStandard(value === 0 ? null : value)}
              compact={true}
            />

            <ModalDropdownFilter
              label="Status"
              items={statusOptions}
              selectedValue={parseInt(selectedStatus)}
              onValueChange={(value) => setSelectedStatus(value.toString())}
              compact={true}
            />

            {hasActiveFilters && (
              <TouchableOpacity
                style={[styles.resetButton, { borderColor: colors.border }]}
                onPress={handleResetAllFilters}
                accessibilityRole="button"
                accessibilityLabel="Reset filters"
              >
                <Text style={[styles.resetButtonText, { color: colors.primary }]}>
                  ↺ Reset
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={[
            styles.searchInput,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
          placeholder="Search by student name, standard, or section..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={filteredData}
        keyExtractor={(item, index) => item.id ? String(item.id) : String(index)}
        renderItem={({ item }) => renderFeeItem(item)}
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 32 }}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            {error && (
              <View style={[styles.errorCard, { backgroundColor: '#FFEBEE', borderColor: '#F44336' }]}>
                <Text style={[styles.errorText, { color: '#C62828' }]}>{error}</Text>
                <TouchableOpacity onPress={handleRefresh} style={styles.retryButton}>
                  <Text style={[styles.retryText, { color: colors.primary }]}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Fee Summary ({filteredData.length} students)
            </Text>
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="💰"
            title="No Fee Records Found"
            description={hasActiveFilters ? "No fee records match your active search or filter criteria." : "No fee records available for this branch and academic year."}
            actionText={hasActiveFilters ? "Reset Filters" : undefined}
            onAction={handleResetAllFilters}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  classInfo: {
    fontSize: 14,
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
  },
  amount: {
    fontSize: 16,
  },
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
  filtersContentContainer: {
    paddingRight: 32,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: '100%',
  },
  filtersLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  resetButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 13,
    fontWeight: '600',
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
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  feeCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
  },
  feeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  admissionNumber: {
    fontSize: 14,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  feeDetails: {
    gap: 8,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  feeValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  dueDate: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  viewButton: {
    marginTop: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
});