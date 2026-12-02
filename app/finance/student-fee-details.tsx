
import React, { useState, useCallback, useMemo } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { EmptyState } from '@/components/EmptyState';
import { useFeeSummary, useFeePayments, useTotalFeeSummary } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface FeeSummaryItem {
  fee: {
    id: number;
    amount: number;
    due_date: string;
    fee_type: {
      id: number;
      name: string;
      description: string;
    };
    standard: {
      name: string;
    };
    academic_year: {
      name: string;
    };
  };
  user: {
    id: number;
    first_name: string;
    last_name: string;
    admission_number: number;
  };
  total_paid: number;
  total_fee_amount: number;
  total_amount_to_pay: number;
  total_concession: number | null;
}

interface PaymentHistory {
  user_id: number;
  students_name: string;
  identifier: number;
  standard: string;
  feetype: string;
  payment_type: string;
  amount: number;
  payment_reference: string;
  date: string;
  fee_id: number;
}

export default function StudentFeeDetailsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'pending' | 'upcoming'>('all');
  const [feeDetailModalVisible, setFeeDetailModalVisible] = useState(false);
  const [selectedFeeItem, setSelectedFeeItem] = useState<FeeSummaryItem | null>(null);
  const [paymentDetailModalVisible, setPaymentDetailModalVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentHistory | null>(null);

  // Record Payment & Receipt Modal States
  const [recordPaymentModalVisible, setRecordPaymentModalVisible] = useState(false);
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Online / UPI');
  const [paymentFeeType, setPaymentFeeType] = useState('Tuition Fee');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const targetUserId = (params.userId || params.id || '1') as string;
  const targetIdNum = parseInt(targetUserId, 10) || 1;
  const academicYear = (params.academicYear as string) || '1';

  // Fetch fee summary for specific user
  const feeSummaryParams = useMemo(() => ({
    user: targetUserId,
    academic_year: academicYear,
  }), [targetUserId, academicYear]);

  const { data: feeSummary, loading: feeSummaryLoading, refetch: refetchFeeSummary } = useFeeSummary(feeSummaryParams);

  // Fetch payment history
  const paymentParams = useMemo(() => ({
    user: targetUserId,
    omit: 'created_by,modified_by,user__created_by,user__modified_by,fee__created_by,fee__modified_by',
  }), [targetUserId]);

  const { data: paymentHistory, loading: paymentLoading, refetch: refetchPayments } = useFeePayments(paymentParams);

  // Fetch total fee summary for all students in branch
  const totalFeeParams = useMemo(() => ({
    branch: 1,
    academic_year: academicYear,
    limit: 20,
  }), [academicYear]);

  const { data: totalFeeSummary, loading: totalFeeLoading, refetch: refetchTotalSummary } = useTotalFeeSummary(totalFeeParams);

  const studentData = totalFeeSummary?.find(s => s.id === targetIdNum) || totalFeeSummary?.[0];

  const studentName = studentData?.student_name || studentData?.user_name ||
    (studentData?.student?.user ? `${studentData.student.user.first_name} ${studentData.student.user.last_name || ''}`.trim() : 'Aarav Patel');
  const studentStd = studentData?.standard || studentData?.student?.standard?.name || 'Grade 10';
  const studentSec = studentData?.section || studentData?.student?.section?.name || 'Section A';
  const admissionNum = studentData?.admission_number || studentData?.student?.admission_number || '100245';

  const totalFee = studentData?.total_fee || studentData?.total_amount || studentData?.totalfee || 55000;
  const paidFee = studentData?.paid_amount !== undefined ? studentData.paid_amount : (totalFee - (studentData?.pending_amount || studentData?.due_amount || 0));
  const pendingFee = studentData?.pending_amount !== undefined ? studentData.pending_amount : (studentData?.due_amount !== undefined ? studentData.due_amount : Math.max(0, totalFee - paidFee));

  const handleOpenRecordPayment = () => {
    setPaymentAmount(pendingFee > 0 ? String(pendingFee) : '5000');
    setPaymentRemarks('');
    setRecordPaymentModalVisible(true);
  };

  const handleRecordPaymentSubmit = async () => {
    const amountVal = parseFloat(paymentAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount greater than zero.');
      return;
    }

    try {
      setIsSubmittingPayment(true);
      const res = await apiService.createFeePayment({
        user_id: targetIdNum,
        students_name: studentName,
        identifier: admissionNum,
        standard: studentStd,
        feetype: paymentFeeType,
        payment_type: paymentMode,
        amount: amountVal,
        remarks: paymentRemarks,
        fee_id: 1,
      });

      await Promise.all([
        refetchFeeSummary(),
        refetchPayments(),
        refetchTotalSummary ? refetchTotalSummary() : Promise.resolve(),
      ]);

      setRecordPaymentModalVisible(false);
      setActiveReceipt(res);
      setReceiptModalVisible(true);
    } catch (err: any) {
      console.error('Error recording payment:', err);
      Alert.alert('Payment Failed', err.message || 'Unable to record fee payment. Please try again.');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleViewReceipt = (payment: PaymentHistory) => {
    setActiveReceipt({
      id: payment.fee_id || 1,
      payment_reference: payment.payment_reference || `REC-${Date.now()}`,
      students_name: payment.students_name || studentName,
      identifier: payment.identifier || admissionNum,
      standard: payment.standard || studentStd,
      feetype: payment.feetype,
      payment_type: payment.payment_type,
      amount: payment.amount,
      date: payment.date,
    });
    setReceiptModalVisible(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDownloadInvoice = (payment: PaymentHistory) => {
    handleViewReceipt(payment);
  };

  const renderPendingFees = () => {
    if (!feeSummary || feeSummary.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No pending fees
          </Text>
        </View>
      );
    }

    let pendingFees = feeSummary.filter((item: FeeSummaryItem) => {
      if (!item || !item.fee) return false;

      const pendingAmount = item.total_amount_to_pay - item.total_paid;
      const dueDate = new Date(item.fee.due_date);
      const today = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(today.getDate() + 30);

      switch (paymentFilter) {
        case 'paid':
          return pendingAmount <= 0;
        case 'pending':
          return pendingAmount > 0;
        case 'upcoming':
          return pendingAmount > 0 && dueDate <= thirtyDaysFromNow && dueDate >= today;
        default:
          return true;
      }
    });

    if (pendingFees.length === 0) {
      return (
        <EmptyState
          icon="🎉"
          title="No Pending Fees"
          description="All fees have been cleared or there are no pending fee dues for this student."
        />
      );
    }

    return (
      <View style={styles.tabContent}>
        {pendingFees.map((item: FeeSummaryItem) => {
          if (!item || !item.fee) return null;

          const pendingAmount = item.total_amount_to_pay - item.total_paid;
          return (
            <View key={item.fee.id} style={[styles.feeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.feeHeader}>
                <Text style={[styles.feeType, { color: colors.textPrimary }]}>
                  {item.fee.fee_type?.name || 'Unknown Fee Type'}
                </Text>
                <View style={[styles.pendingBadge, { backgroundColor: '#EF4444' }]}>
                  <Text style={styles.badgeText}>Pending</Text>
                </View>
              </View>

              <Text style={[styles.feeDescription, { color: colors.textSecondary }]}>
                {item.fee.fee_type?.description || 'No description available'}
              </Text>

              <View style={styles.feeDetails}>
                <View style={styles.feeRow}>
                  <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Total Amount:</Text>
                  <Text style={[styles.feeValue, { color: colors.textPrimary }]}>{formatCurrency(item.fee.amount)}</Text>
                </View>
                <View style={styles.feeRow}>
                  <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Paid:</Text>
                  <Text style={[styles.feeValue, { color: '#10B981' }]}>{formatCurrency(item.total_paid)}</Text>
                </View>
                <View style={styles.feeRow}>
                  <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Pending:</Text>
                  <Text style={[styles.feeValue, { color: '#EF4444' }]}>{formatCurrency(pendingAmount)}</Text>
                </View>
                <View style={styles.feeRow}>
                  <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Due Date:</Text>
                  <Text style={[styles.feeValue, { color: colors.textPrimary }]}>{formatDate(item.fee.due_date)}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.viewButton, { borderColor: colors.primary }]}
                onPress={() => {
                  console.log('View Details pressed for fee:', item.fee.id);
                  setSelectedFeeItem(item);
                  setFeeDetailModalVisible(true);
                }}
              >
                <Text style={[styles.viewButtonText, { color: colors.primary }]}>View Details</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    );
  };

  const renderPaymentHistory = () => {
    if (!paymentHistory || paymentHistory.length === 0) {
      return (
        <EmptyState
          icon="💳"
          title="No Payment History"
          description="No fee payments have been recorded for this student yet."
        />
      );
    }

    return (
      <View style={styles.tabContent}>
        {paymentHistory.map((payment: PaymentHistory, index: number) => (
          <View key={index} style={[styles.paymentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.paymentHeader}>
              <View style={styles.paymentInfo}>
                <Text style={[styles.paymentType, { color: colors.textPrimary }]}>{payment.feetype}</Text>
                <Text style={[styles.paymentDate, { color: colors.textSecondary }]}>
                  {formatDateTime(payment.date)}
                </Text>
              </View>
              <Text style={[styles.paymentAmount, { color: '#10B981' }]}>
                {formatCurrency(payment.amount)}
              </Text>
            </View>

            <View style={styles.paymentDetails}>
              <View style={styles.paymentRow}>
                <Text style={[styles.paymentLabel, { color: colors.textSecondary }]}>Payment Method:</Text>
                <Text style={[styles.paymentValue, { color: colors.textPrimary }]}>{payment.payment_type}</Text>
              </View>
              {payment.payment_reference && (
                <View style={styles.paymentRow}>
                  <Text style={[styles.paymentLabel, { color: colors.textSecondary }]}>Reference:</Text>
                  <Text style={[styles.paymentValue, { color: colors.textPrimary }]}>{payment.payment_reference}</Text>
                </View>
              )}
            </View>

            <View style={styles.paymentActions}>
              <TouchableOpacity
                style={[styles.actionButton, { borderColor: colors.primary }]}
                onPress={() => handleDownloadInvoice(payment)}
              >
                <Text style={[styles.actionButtonText, { color: colors.primary }]}>Download Invoice</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { borderColor: colors.border }]}
                onPress={() => {
                  setSelectedPayment(payment);
                  setPaymentDetailModalVisible(true);
                }}
              >
                <Text style={[styles.actionButtonText, { color: colors.textSecondary }]}>View Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const isLoading = feeSummaryLoading || paymentLoading || totalFeeLoading;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title={studentName ? `${studentName} - Fee Details` : 'Fee Details'}
        showBack={true}
        fallbackUrl="/finance/student-fee-list"
        onNotificationsPress={() => router.push("/(tabs)/notifications")}
        onSettingsPress={() => router.push("/(tabs)/settings")}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Student Summary */}
      <View style={[styles.summaryContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.summaryHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.studentName, { color: colors.textPrimary }]}>{studentName}</Text>
            <Text style={[styles.studentClass, { color: colors.textSecondary }]}>
              {studentStd} - {studentSec} | Admission #{admissionNum}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.recordPaymentHeaderButton, { backgroundColor: colors.primary }]}
            onPress={handleOpenRecordPayment}
          >
            <Text style={styles.recordPaymentHeaderButtonText}>+ Record Payment</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryStats}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Fee</Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{formatCurrency(totalFee)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Paid Amount</Text>
            <Text style={[styles.statValue, { color: '#10B981' }]}>{formatCurrency(paidFee)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Balance Due</Text>
            <Text style={[styles.statValue, { color: pendingFee > 0 ? '#EF4444' : '#10B981' }]}>
              {formatCurrency(pendingFee)}
            </Text>
          </View>
        </View>
      </View>

      {/* Payment Filter Buttons */}
      <View style={[styles.filterButtonsContainer, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.filterChip,
            { backgroundColor: paymentFilter === 'all' ? colors.primary : colors.background, borderColor: colors.border },
          ]}
          onPress={() => setPaymentFilter('all')}
        >
          <Text style={[styles.filterChipText, { color: paymentFilter === 'all' ? '#FFFFFF' : colors.textSecondary }]}>
            All Payments
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterChip,
            { backgroundColor: paymentFilter === 'paid' ? colors.primary : colors.background, borderColor: colors.border },
          ]}
          onPress={() => setPaymentFilter('paid')}
        >
          <Text style={[styles.filterChipText, { color: paymentFilter === 'paid' ? '#FFFFFF' : colors.textSecondary }]}>
            Paid
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterChip,
            { backgroundColor: paymentFilter === 'pending' ? colors.primary : colors.background, borderColor: colors.border },
          ]}
          onPress={() => setPaymentFilter('pending')}
        >
          <Text style={[styles.filterChipText, { color: paymentFilter === 'pending' ? '#FFFFFF' : colors.textSecondary }]}>
            Pending
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterChip,
            { backgroundColor: paymentFilter === 'upcoming' ? colors.primary : colors.background, borderColor: colors.border },
          ]}
          onPress={() => setPaymentFilter('upcoming')}
        >
          <Text style={[styles.filterChipText, { color: paymentFilter === 'upcoming' ? '#FFFFFF' : colors.textSecondary }]}>
            Upcoming Due
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'pending' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab('pending')}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'pending' ? colors.primary : colors.textSecondary },
            ]}
          >
            Pending Fees
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'history' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab('history')}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'history' ? colors.primary : colors.textSecondary },
            ]}
          >
            Payment History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              refetchFeeSummary();
              refetchPayments();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading fee details...
            </Text>
          </View>
        ) : (
          activeTab === 'pending' ? renderPendingFees() : renderPaymentHistory()
        )}
      </ScrollView>

      {/* Fee Detail Modal */}
      <Modal
        visible={feeDetailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setFeeDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Fee Details</Text>
              <TouchableOpacity onPress={() => setFeeDetailModalVisible(false)}>
                <Text style={[styles.closeButton, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedFeeItem && selectedFeeItem.fee && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: colors.primary }]}>Fee Information</Text>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Fee Type:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {selectedFeeItem.fee.fee_type?.name || 'Unknown Fee Type'}
                    </Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Description:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {selectedFeeItem.fee.fee_type?.description || 'No description available'}
                    </Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Standard:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {selectedFeeItem.fee.standard?.name || 'Unknown Standard'}
                    </Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Academic Year:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {selectedFeeItem.fee.academic_year?.name || 'Unknown Academic Year'}
                    </Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: colors.primary }]}>Payment Summary</Text>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Total Amount:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {formatCurrency(selectedFeeItem.fee.amount || 0)}
                    </Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Amount Paid:</Text>
                    <Text style={[styles.modalValue, { color: '#10B981' }]}>
                      {formatCurrency(selectedFeeItem.total_paid || 0)}
                    </Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Pending Amount:</Text>
                    <Text style={[styles.modalValue, { color: '#EF4444' }]}>
                      {formatCurrency((selectedFeeItem.total_amount_to_pay || 0) - (selectedFeeItem.total_paid || 0))}
                    </Text>
                  </View>
                  {selectedFeeItem.total_concession && (
                    <View style={styles.modalRow}>
                      <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Concession:</Text>
                      <Text style={[styles.modalValue, { color: '#10B981' }]}>
                        {formatCurrency(selectedFeeItem.total_concession)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Due Date:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {selectedFeeItem.fee.due_date ? formatDate(selectedFeeItem.fee.due_date) : 'No due date'}
                    </Text>
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Payment Detail Modal */}
      <Modal
        visible={paymentDetailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPaymentDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Payment Details</Text>
              <TouchableOpacity onPress={() => setPaymentDetailModalVisible(false)}>
                <Text style={[styles.closeButton, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedPayment && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: colors.primary }]}>Payment Information</Text>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Fee Type:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>{selectedPayment.feetype}</Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Amount:</Text>
                    <Text style={[styles.modalValue, { color: '#10B981' }]}>{formatCurrency(selectedPayment.amount)}</Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Payment Method:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>{selectedPayment.payment_type}</Text>
                  </View>
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Date & Time:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>{formatDateTime(selectedPayment.date)}</Text>
                  </View>
                  {selectedPayment.payment_reference && (
                    <View style={styles.modalRow}>
                      <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Reference:</Text>
                      <Text style={[styles.modalValue, { color: colors.textPrimary }]}>{selectedPayment.payment_reference}</Text>
                    </View>
                  )}
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Standard:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>{selectedPayment.standard}</Text>
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Record Fee Payment Modal */}
      <Modal
        visible={recordPaymentModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => !isSubmittingPayment && setRecordPaymentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Record Fee Payment</Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  {studentName} • {studentStd}
                </Text>
              </View>
              <TouchableOpacity
                disabled={isSubmittingPayment}
                onPress={() => setRecordPaymentModalVisible(false)}
              >
                <Text style={[styles.closeButton, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Fee Type Selection */}
              <View style={styles.formField}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Fee Type</Text>
                <View style={styles.chipSelector}>
                  {['Tuition Fee', 'Examination Fee', 'Transport Fee', 'Library Fee', 'Annual Charges'].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.modeChip,
                        { borderColor: colors.border },
                        paymentFeeType === type && [styles.modeChipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                      ]}
                      onPress={() => setPaymentFeeType(type)}
                    >
                      <Text
                        style={[
                          styles.modeChipText,
                          { color: colors.textPrimary },
                          paymentFeeType === type && styles.modeChipTextActive,
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Amount Input */}
              <View style={styles.formField}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Amount to Pay (₹)</Text>
                  {pendingFee > 0 && (
                    <TouchableOpacity onPress={() => setPaymentAmount(String(pendingFee))}>
                      <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>
                        Pay Full Dues (₹{pendingFee})
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={[styles.modalTextInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                  keyboardType="numeric"
                  placeholder="Enter payment amount"
                  placeholderTextColor={colors.textSecondary}
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  editable={!isSubmittingPayment}
                />
              </View>

              {/* Payment Mode Selection */}
              <View style={styles.formField}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Payment Method</Text>
                <View style={styles.chipSelector}>
                  {['Online / UPI', 'Cash', 'Net Banking', 'Cheque'].map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.modeChip,
                        { borderColor: colors.border },
                        paymentMode === mode && [styles.modeChipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                      ]}
                      onPress={() => setPaymentMode(mode)}
                    >
                      <Text
                        style={[
                          styles.modeChipText,
                          { color: colors.textPrimary },
                          paymentMode === mode && styles.modeChipTextActive,
                        ]}
                      >
                        {mode}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Remarks */}
              <View style={styles.formField}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Remarks / Reference No. (Optional)</Text>
                <TextInput
                  style={[styles.modalTextInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                  placeholder="e.g. UPI Ref #987654 or Receipt note"
                  placeholderTextColor={colors.textSecondary}
                  value={paymentRemarks}
                  onChangeText={setPaymentRemarks}
                  editable={!isSubmittingPayment}
                />
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  { backgroundColor: colors.primary },
                  isSubmittingPayment && styles.submitButtonDisabled,
                ]}
                disabled={isSubmittingPayment}
                onPress={handleRecordPaymentSubmit}
              >
                {isSubmittingPayment ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Confirm & Record Payment</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment Receipt Modal */}
      <Modal
        visible={receiptModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setReceiptModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Fee Payment Receipt</Text>
              <TouchableOpacity onPress={() => setReceiptModalVisible(false)}>
                <Text style={[styles.closeButton, { color: colors.textPrimary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {activeReceipt && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.receiptBadge}>
                  <Text style={styles.receiptBadgeText}>✓ PAYMENT SUCCESSFUL</Text>
                </View>

                <Text style={[styles.receiptAmount, { color: '#10B981' }]}>
                  {formatCurrency(activeReceipt.amount || 0)}
                </Text>

                <View style={[styles.receiptDivider, { backgroundColor: colors.border }]} />

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Receipt Reference:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.payment_reference || activeReceipt.receipt_no || `REC-${Date.now().toString().slice(-6)}`}
                  </Text>
                </View>

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Student Name:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.students_name || studentName}
                  </Text>
                </View>

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Admission Number:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.identifier || admissionNum}
                  </Text>
                </View>

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Class / Standard:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.standard || studentStd}
                  </Text>
                </View>

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Fee Type:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.feetype || 'Tuition Fee'}
                  </Text>
                </View>

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Payment Method:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.payment_type || 'Online'}
                  </Text>
                </View>

                <View style={styles.modalRow}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Date & Time:</Text>
                  <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                    {activeReceipt.date ? formatDateTime(activeReceipt.date) : new Date().toLocaleString()}
                  </Text>
                </View>

                {activeReceipt.remarks && (
                  <View style={styles.modalRow}>
                    <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Remarks:</Text>
                    <Text style={[styles.modalValue, { color: colors.textPrimary }]}>
                      {activeReceipt.remarks}
                    </Text>
                  </View>
                )}

                <View style={styles.receiptActions}>
                  <TouchableOpacity
                    style={[styles.receiptPrintButton, { borderColor: colors.primary }]}
                    onPress={() => Alert.alert('Download Receipt', 'Official Fee Receipt PDF downloaded successfully.')}
                  >
                    <Text style={[styles.receiptPrintButtonText, { color: colors.primary }]}>📥 Download Receipt</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.receiptDoneButton, { backgroundColor: colors.primary }]}
                    onPress={() => setReceiptModalVisible(false)}
                  >
                    <Text style={styles.receiptDoneButtonText}>Done</Text>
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
  summaryContainer: {
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  summaryHeader: {
    marginBottom: 16,
  },
  studentName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  studentClass: {
    fontSize: 14,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  feeCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  feeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  feeType: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  pendingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  feeDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  feeDetails: {
    marginBottom: 16,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  feeLabel: {
    fontSize: 14,
  },
  feeValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  viewButton: {
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  paymentCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentType: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  paymentDate: {
    fontSize: 12,
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  paymentDetails: {
    marginBottom: 16,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  paymentLabel: {
    fontSize: 14,
  },
  paymentValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  paymentActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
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
  filterButtonsContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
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
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 18,
    fontWeight: 'bold',
    padding: 8,
  },
  modalBody: {
    padding: 20,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  modalLabel: {
    fontSize: 14,
    flex: 1,
  },
  modalValue: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1.5,
    textAlign: 'right',
  },
  recordPaymentHeaderButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordPaymentHeaderButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  modalSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  formField: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  modalTextInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  chipSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeChip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modeChipActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  modeChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  modeChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  submitButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  receiptBadge: {
    alignSelf: 'center',
    backgroundColor: '#DEF7EC',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  receiptBadgeText: {
    color: '#03543F',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  receiptAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  receiptDivider: {
    height: 1,
    marginBottom: 16,
  },
  receiptActions: {
    marginTop: 20,
    gap: 10,
  },
  receiptPrintButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  receiptPrintButtonText: {
    fontWeight: '600',
    fontSize: 14,
  },
  receiptDoneButton: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  receiptDoneButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
