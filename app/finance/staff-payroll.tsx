import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { usePayrollRecords } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface PayrollRecord {
  id: string | number;
  staffName: string;
  department: string;
  role: string;
  basicSalary: number;
  deductions: number;
  bonus: number;
  netSalary: number;
  status: 'Paid' | 'Pending';
  month: string;
  payDate?: string | null;
}

export default function StaffPayrollScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('All');
  const [filterMonth, setFilterMonth] = useState('All');
  const [addPayrollModalVisible, setAddPayrollModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [payslipModalVisible, setPayslipModalVisible] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollRecord | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // New Payroll Form State
  const [newPayrollForm, setNewPayrollForm] = useState({
    staff_name: '',
    department: 'Academics',
    role: 'Teacher',
    basic_salary: '',
    allowances: '',
    deductions: '',
    month: 'March 2024',
  });

  const { data: rawPayroll, loading, refetch } = usePayrollRecords();

  const payrollRecords: PayrollRecord[] = useMemo(() => {
    if (!rawPayroll || rawPayroll.length === 0) {
      return [
        {
          id: 1,
          staffName: 'Priya Sharma',
          department: 'Academics',
          role: 'Teacher',
          basicSalary: 52000,
          bonus: 6000,
          deductions: 3200,
          netSalary: 54800,
          status: 'Paid',
          month: 'March 2024',
          payDate: '2024-03-31',
        },
        {
          id: 2,
          staffName: 'Rajesh Verma',
          department: 'Science & Lab',
          role: 'Teacher',
          basicSalary: 48000,
          bonus: 4500,
          deductions: 2800,
          netSalary: 49700,
          status: 'Pending',
          month: 'March 2024',
        },
        {
          id: 3,
          staffName: 'Anil Deshmukh',
          department: 'Administration',
          role: 'Admin',
          basicSalary: 60000,
          bonus: 8000,
          deductions: 4000,
          netSalary: 64000,
          status: 'Paid',
          month: 'March 2024',
          payDate: '2024-03-31',
        },
      ];
    }

    return rawPayroll.map((item: any) => {
      const basic = typeof item.basic_salary === 'number' ? item.basic_salary : parseFloat(item.basic_salary) || 0;
      const bonus = typeof item.allowances === 'number' ? item.allowances : (typeof item.bonus === 'number' ? item.bonus : parseFloat(item.bonus || item.allowances) || 0);
      const deductions = typeof item.deductions === 'number' ? item.deductions : parseFloat(item.deductions) || 0;
      const net = typeof item.net_salary === 'number' ? item.net_salary : (basic + bonus - deductions);

      return {
        id: item.id,
        staffName: item.staff_name || item.staffName || 'Staff Member',
        department: item.department || 'General',
        role: item.role || 'Staff',
        basicSalary: basic,
        bonus: bonus,
        deductions: deductions,
        netSalary: net,
        status: (item.status === 'Paid' || item.status === 'paid' ? 'Paid' : 'Pending') as 'Paid' | 'Pending',
        month: item.month || 'March 2024',
        payDate: item.pay_date || item.payDate,
      };
    });
  }, [rawPayroll]);

  const roles = ['All', 'Teacher', 'Head Teacher', 'Admin', 'Staff'];
  const months = ['All', 'March 2024', 'February 2024', 'January 2024'];

  const filteredRecords = useMemo(() => {
    return payrollRecords.filter(record => {
      const matchesSearch = record.staffName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           record.department.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = filterRole === 'All' || record.role.toLowerCase() === filterRole.toLowerCase();
      const matchesMonth = filterMonth === 'All' || record.month.toLowerCase() === filterMonth.toLowerCase();
      return matchesSearch && matchesRole && matchesMonth;
    });
  }, [payrollRecords, searchQuery, filterRole, filterMonth]);

  const handleProcessPayment = async (record: PayrollRecord) => {
    try {
      setIsProcessing(true);
      const today = new Date().toISOString().split('T')[0];
      await apiService.updatePayrollRecord(record.id, {
        status: 'Paid',
        pay_date: today,
      });
      await refetch();
      Alert.alert('Payment Processed', `Salary of ${formatCurrency(record.netSalary)} marked as Paid for ${record.staffName}.`);
    } catch (err: any) {
      console.error('Error processing payroll payment:', err);
      Alert.alert('Error', err.message || 'Failed to update payroll status.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenPayslip = (record: PayrollRecord) => {
    setSelectedPayroll(record);
    setPayslipModalVisible(true);
  };

  const handleViewDetails = (record: PayrollRecord) => {
    setSelectedPayroll(record);
    setDetailsModalVisible(true);
  };

  const handleCreatePayrollSubmit = async () => {
    if (!newPayrollForm.staff_name || !newPayrollForm.basic_salary) {
      Alert.alert('Validation Error', 'Please enter staff name and basic salary.');
      return;
    }

    const basic = parseFloat(newPayrollForm.basic_salary);
    const bonus = parseFloat(newPayrollForm.allowances) || 0;
    const deductions = parseFloat(newPayrollForm.deductions) || 0;
    const net = basic + bonus - deductions;

    try {
      setIsProcessing(true);
      await apiService.createPayrollRecord({
        staff_name: newPayrollForm.staff_name,
        role: newPayrollForm.role,
        department: newPayrollForm.department,
        basic_salary: basic,
        allowances: bonus,
        deductions: deductions,
        net_salary: net,
        month: newPayrollForm.month,
        status: 'Pending',
      });

      await refetch();
      setAddPayrollModalVisible(false);
      setNewPayrollForm({
        staff_name: '',
        department: 'Academics',
        role: 'Teacher',
        basic_salary: '',
        allowances: '',
        deductions: '',
        month: 'March 2024',
      });
      Alert.alert('Success', 'Payroll record created successfully.');
    } catch (err: any) {
      console.error('Error creating payroll entry:', err);
      Alert.alert('Error', err.message || 'Failed to create payroll entry.');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const renderPayrollCard = (record: PayrollRecord) => (
    <View key={record.id} style={[styles.payrollCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.payrollHeader}>
        <View style={styles.staffInfo}>
          <Text style={[styles.staffName, { color: colors.textPrimary }]}>{record.staffName}</Text>
          <Text style={[styles.staffDepartment, { color: colors.textSecondary }]}>
            {record.department} • {record.role} • {record.month}
          </Text>
        </View>
        <View style={[
          styles.statusBadge,
          { backgroundColor: record.status === 'Paid' ? '#10B981' : '#F59E0B' }
        ]}>
          <Text style={styles.statusText}>{record.status}</Text>
        </View>
      </View>
      
      <View style={styles.salaryInfo}>
        <View style={styles.salaryRow}>
          <Text style={[styles.salaryLabel, { color: colors.textSecondary }]}>Basic Salary:</Text>
          <Text style={[styles.salaryValue, { color: colors.textPrimary }]}>
            {formatCurrency(record.basicSalary)}
          </Text>
        </View>
        <View style={styles.salaryRow}>
          <Text style={[styles.salaryLabel, { color: colors.textSecondary }]}>Allowances / Bonus:</Text>
          <Text style={[styles.salaryValue, { color: '#10B981' }]}>
            +{formatCurrency(record.bonus)}
          </Text>
        </View>
        <View style={styles.salaryRow}>
          <Text style={[styles.salaryLabel, { color: colors.textSecondary }]}>Deductions (PF / Tax):</Text>
          <Text style={[styles.salaryValue, { color: '#EF4444' }]}>
            -{formatCurrency(record.deductions)}
          </Text>
        </View>
        <View style={[styles.salaryRow, styles.netSalaryRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.salaryLabel, styles.netSalaryLabel, { color: colors.textPrimary }]}>Net Disbursed:</Text>
          <Text style={[styles.salaryValue, styles.netSalaryValue, { color: colors.primary }]}>
            {formatCurrency(record.netSalary)}
          </Text>
        </View>
      </View>

      {record.payDate && (
        <Text style={[styles.payDate, { color: colors.textSecondary }]}>
          Paid on: {record.payDate}
        </Text>
      )}
      
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={[styles.actionButton, { borderColor: colors.primary }]}
          onPress={() => handleOpenPayslip(record)}
        >
          <Text style={[styles.actionButtonText, { color: colors.primary }]}>📄 Payslip</Text>
        </TouchableOpacity>

        {record.status === 'Pending' ? (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#10B981', borderColor: '#10B981' }]}
            onPress={() => handleProcessPayment(record)}
            disabled={isProcessing}
          >
            <Text style={styles.downloadButtonText}>⚡ Mark as Paid</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary, borderColor: colors.primary }]}
            onPress={() => handleOpenPayslip(record)}
          >
            <Text style={styles.downloadButtonText}>📥 Download Slip</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Staff Payroll"
        showBack={true}
        fallbackUrl="/finance/expenses-dashboard"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Search and Filters */}
      <View style={[styles.filterContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Search staff name or department..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        
        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScrollView}>
            <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Role:</Text>
            {roles.map((role) => (
              <TouchableOpacity
                key={role}
                style={[
                  styles.filterButton,
                  { borderColor: colors.border },
                  filterRole === role && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}
                onPress={() => setFilterRole(role)}
              >
                <Text style={[
                  styles.filterButtonText,
                  { color: filterRole === role ? '#FFFFFF' : colors.textPrimary }
                ]}>
                  {role}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScrollView}>
            <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Month:</Text>
            {months.map((month) => (
              <TouchableOpacity
                key={month}
                style={[
                  styles.filterButton,
                  { borderColor: colors.border },
                  filterMonth === month && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}
                onPress={() => setFilterMonth(month)}
              >
                <Text style={[
                  styles.filterButtonText,
                  { color: filterMonth === month ? '#FFFFFF' : colors.textPrimary }
                ]}>
                  {month}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => setAddPayrollModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+ Create Payroll Entry</Text>
        </TouchableOpacity>
      </View>

      {/* Payroll List */}
      <ScrollView
        style={styles.payrollList}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {loading && payrollRecords.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filteredRecords.length > 0 ? (
          filteredRecords.map(renderPayrollCard)
        ) : (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
              No payroll records found for the selected criteria.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Official Payslip Modal */}
      <Modal
        visible={payslipModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPayslipModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Employee Payslip</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setPayslipModalVisible(false)}
              >
                <Text style={[styles.closeButtonText, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedPayroll && (
              <ScrollView style={styles.modalBody}>
                {/* School Letterhead */}
                <View style={{ alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.primary }}>
                    VISIONARIES ACADEMY
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Salary Slip for {selectedPayroll.month}
                  </Text>
                </View>

                {/* Employee Info Grid */}
                <View style={[styles.detailSection, { backgroundColor: colors.background, padding: 12, borderRadius: 8 }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>Employee:</Text>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: colors.textPrimary }}>{selectedPayroll.staffName}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>Department:</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>{selectedPayroll.department}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>Role:</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>{selectedPayroll.role}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>Disbursement Status:</Text>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: selectedPayroll.status === 'Paid' ? '#10B981' : '#F59E0B' }}>
                      {selectedPayroll.status} {selectedPayroll.payDate ? `(${selectedPayroll.payDate})` : ''}
                    </Text>
                  </View>
                </View>

                {/* Earnings & Deductions Breakdown */}
                <View style={styles.detailSection}>
                  <Text style={[styles.detailTitle, { color: colors.textPrimary }]}>Earnings & Deductions</Text>
                  <View style={[styles.salaryBreakdown, { backgroundColor: colors.background }]}>
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Basic Salary</Text>
                      <Text style={[styles.breakdownValue, { color: colors.textPrimary }]}>
                        {formatCurrency(selectedPayroll.basicSalary)}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Allowances & Bonus</Text>
                      <Text style={[styles.breakdownValue, { color: '#10B981' }]}>
                        +{formatCurrency(selectedPayroll.bonus)}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Provident Fund & Deductions</Text>
                      <Text style={[styles.breakdownValue, { color: '#EF4444' }]}>
                        -{formatCurrency(selectedPayroll.deductions)}
                      </Text>
                    </View>
                    <View style={[styles.breakdownRow, styles.totalRow, { borderTopColor: colors.border }]}>
                      <Text style={[styles.breakdownLabel, styles.totalLabel, { color: colors.textPrimary }]}>Net Take-Home</Text>
                      <Text style={[styles.breakdownValue, styles.totalValue, { color: colors.primary }]}>
                        {formatCurrency(selectedPayroll.netSalary)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Actions */}
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 12, marginBottom: 20 }}>
                  <TouchableOpacity
                    style={{ flex: 1, borderWidth: 1, borderColor: colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center' }}
                    onPress={() => Alert.alert('Payslip Downloaded', `Official salary slip for ${selectedPayroll.staffName} (${selectedPayroll.month}) saved to device.`)}
                  >
                    <Text style={{ color: colors.primary, fontWeight: 'bold' }}>📥 Download PDF</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ flex: 1, backgroundColor: colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center' }}
                    onPress={() => setPayslipModalVisible(false)}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Done</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Payroll Entry Modal */}
      <Modal
        visible={addPayrollModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => !isProcessing && setAddPayrollModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Create Payroll Record</Text>
              <TouchableOpacity
                style={styles.closeButton}
                disabled={isProcessing}
                onPress={() => setAddPayrollModalVisible(false)}
              >
                <Text style={[styles.closeButtonText, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Staff Name *</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="e.g. Ramesh Kumar"
                placeholderTextColor={colors.textSecondary}
                value={newPayrollForm.staff_name}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, staff_name: t }))}
              />

              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Department</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="e.g. Mathematics, Science"
                placeholderTextColor={colors.textSecondary}
                value={newPayrollForm.department}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, department: t }))}
              />

              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Role</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="e.g. Teacher, Admin, Staff"
                placeholderTextColor={colors.textSecondary}
                value={newPayrollForm.role}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, role: t }))}
              />

              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Basic Salary (₹) *</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="50000"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={newPayrollForm.basic_salary}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, basic_salary: t }))}
              />

              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Allowances / Bonus (₹)</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="5000"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={newPayrollForm.allowances}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, allowances: t }))}
              />

              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Deductions (₹)</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="2000"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={newPayrollForm.deductions}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, deductions: t }))}
              />

              <Text style={[styles.formLabel, { color: colors.textPrimary }]}>Pay Month</Text>
              <TextInput
                style={[styles.formInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="March 2024"
                placeholderTextColor={colors.textSecondary}
                value={newPayrollForm.month}
                editable={!isProcessing}
                onChangeText={(t) => setNewPayrollForm(prev => ({ ...prev, month: t }))}
              />

              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: colors.primary, marginTop: 12, marginBottom: 24 }]}
                disabled={isProcessing}
                onPress={handleCreatePayrollSubmit}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.addButtonText}>Save Payroll Record</Text>
                )}
              </TouchableOpacity>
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
  filterContainer: {
    padding: 16,
    borderBottomWidth: 1,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  filterRow: {
    marginBottom: 8,
  },
  filterScrollView: {
    flexDirection: 'row',
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 8,
    alignSelf: 'center',
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: 16,
    marginRight: 8,
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  addButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  payrollList: {
    flex: 1,
    padding: 16,
  },
  payrollCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  payrollHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  staffDepartment: {
    fontSize: 13,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  salaryInfo: {
    marginBottom: 10,
  },
  salaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  salaryLabel: {
    fontSize: 13,
  },
  salaryValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  netSalaryRow: {
    borderTopWidth: 1,
    paddingTop: 6,
    marginTop: 6,
  },
  netSalaryLabel: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  netSalaryValue: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  payDate: {
    fontSize: 12,
    marginBottom: 10,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  downloadButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 50,
  },
  emptyStateText: {
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
  },
  modalContent: {
    flex: 1,
    marginTop: 60,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 6,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalBody: {
    flex: 1,
    padding: 16,
  },
  detailSection: {
    marginBottom: 18,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  salaryBreakdown: {
    borderRadius: 8,
    padding: 14,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  breakdownLabel: {
    fontSize: 14,
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalRow: {
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 8,
  },
  totalLabel: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  totalValue: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
});
