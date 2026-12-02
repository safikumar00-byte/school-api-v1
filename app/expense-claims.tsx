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
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useExpenseClaims } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface Claim {
  id: string | number;
  category: string;
  amount: number;
  date: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  receipt: string;
  submittedDate: string;
  comments?: string;
  approver?: string;
}

export default function ExpenseClaimsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'my-claims' | 'new-claim'>('my-claims');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newClaim, setNewClaim] = useState({
    category: 'Travel',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    receipt: '',
  });

  const { data: rawClaims, loading, refetch } = useExpenseClaims();

  const claims: Claim[] = useMemo(() => {
    if (!rawClaims || rawClaims.length === 0) {
      return [
        {
          id: '1',
          category: 'Travel',
          amount: 2500,
          date: '2024-03-01',
          description: 'Inter-branch teacher training travel expenses',
          status: 'approved',
          receipt: 'travel_voucher_01.pdf',
          submittedDate: '2024-03-02',
          comments: 'Approved by principal',
          approver: 'Marcus Vance',
        },
        {
          id: '2',
          category: 'Office Supplies',
          amount: 1450,
          date: '2024-03-05',
          description: 'Whiteboard markers and chart paper for science lab',
          status: 'pending',
          receipt: 'stationery_bill.pdf',
          submittedDate: '2024-03-06',
        },
      ];
    }

    return rawClaims.map((c: any) => ({
      id: c.id,
      category: c.category || c.expence_title || 'General',
      amount: typeof c.amount === 'number' ? c.amount : parseFloat(c.amount) || 0,
      date: c.date || c.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
      description: c.description || c.expence_title || 'Claim request',
      status: (c.status || 'pending').toLowerCase() as 'pending' | 'approved' | 'rejected',
      receipt: c.receipt || c.bill_image || 'receipt_attached.pdf',
      submittedDate: c.created_at?.split('T')[0] || c.date || new Date().toISOString().split('T')[0],
      comments: c.comments,
      approver: c.approver,
    }));
  }, [rawClaims]);

  const categories = ['Travel', 'Meals', 'Office Supplies', 'Equipment', 'Training', 'Other'];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#10B981';
      case 'pending': return '#F59E0B';
      case 'rejected': return '#EF4444';
      default: return colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return '✅';
      case 'pending': return '⏳';
      case 'rejected': return '❌';
      default: return '📄';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleSubmitClaim = async () => {
    if (!newClaim.category || !newClaim.amount || !newClaim.description) {
      Alert.alert('Validation Error', 'Please fill in category, amount, and description.');
      return;
    }

    const amt = parseFloat(newClaim.amount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount.');
      return;
    }

    try {
      setIsSubmitting(true);
      await apiService.createExpenseClaim({
        category: newClaim.category,
        amount: amt,
        date: newClaim.date || new Date().toISOString().split('T')[0],
        description: newClaim.description,
        status: 'pending',
        receipt: newClaim.receipt || 'voucher.pdf',
        submitted_by: user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Staff Member',
      });

      await refetch();
      setNewClaim({ category: 'Travel', amount: '', date: new Date().toISOString().split('T')[0], description: '', receipt: '' });
      setActiveTab('my-claims');
      Alert.alert('Success', 'Expense claim submitted successfully.');
    } catch (err: any) {
      console.error('Error submitting expense claim:', err);
      Alert.alert('Error', err.message || 'Failed to submit claim.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string | number, status: 'approved' | 'rejected') => {
    try {
      await apiService.updateExpenseClaim(id, {
        status,
        approver: user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Admin Approver',
        comments: `${status === 'approved' ? 'Approved' : 'Rejected'} on ${new Date().toLocaleDateString()}`,
      });
      await refetch();
      Alert.alert('Status Updated', `Claim has been ${status}.`);
    } catch (err: any) {
      console.error('Error updating claim status:', err);
      Alert.alert('Error', err.message || 'Failed to update claim.');
    }
  };

  const ClaimCard = ({ claim }: { claim: Claim }) => (
    <View style={[styles.claimCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.claimHeader}>
        <View style={styles.claimTitle}>
          <Text style={[styles.claimCategory, { color: colors.textPrimary }]}>
            {claim.category}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(claim.status) }]}>
            <Text style={styles.statusText}>
              {getStatusIcon(claim.status)} {claim.status.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={[styles.claimAmount, { color: colors.textPrimary }]}>
          {formatCurrency(claim.amount)}
        </Text>
      </View>

      <Text style={[styles.claimDescription, { color: colors.textSecondary }]}>
        {claim.description}
      </Text>

      <View style={styles.claimDetails}>
        <Text style={[styles.claimDate, { color: colors.textSecondary }]}>
          Expense Date: {claim.date} • Submitted: {claim.submittedDate}
        </Text>
      </View>

      {claim.comments && (
        <View style={[styles.commentsSection, { backgroundColor: colors.background }]}>
          <Text style={[styles.commentsLabel, { color: colors.textPrimary }]}>
            Comments:
          </Text>
          <Text style={[styles.commentsText, { color: colors.textSecondary }]}>
            {claim.comments}
          </Text>
          {claim.approver && (
            <Text style={[styles.approverText, { color: colors.textSecondary }]}>
              - {claim.approver}
            </Text>
          )}
        </View>
      )}

      <View style={styles.claimFooter}>
        <Text style={[styles.receiptText, { color: colors.textSecondary }]}>
          📎 {claim.receipt}
        </Text>
        <TouchableOpacity
          style={[styles.viewButton, { borderColor: colors.primary }]}
          onPress={() => Alert.alert('Claim Details', `${claim.category}\nAmount: ${formatCurrency(claim.amount)}\nDate: ${claim.date}\nStatus: ${claim.status}`)}
        >
          <Text style={[styles.viewButtonText, { color: colors.primary }]}>
            View Receipt
          </Text>
        </TouchableOpacity>
      </View>

      {claim.status === 'pending' && (
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#10B981', backgroundColor: '#ECFDF5' }]}
            onPress={() => handleUpdateStatus(claim.id, 'approved')}
          >
            <Text style={{ color: '#059669', fontWeight: 'bold', fontSize: 13 }}>✓ Approve Claim</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#EF4444', backgroundColor: '#FEF2F2' }]}
            onPress={() => handleUpdateStatus(claim.id, 'rejected')}
          >
            <Text style={{ color: '#DC2626', fontWeight: 'bold', fontSize: 13 }}>✕ Reject Claim</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const CategorySelector = ({ value, onSelect }: { value: string; onSelect: (category: string) => void }) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>Category *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              {
                backgroundColor: value === category ? colors.primary : colors.surface,
                borderColor: colors.border,
              }
            ]}
            onPress={() => onSelect(category)}
          >
            <Text
              style={[
                styles.categoryChipText,
                {
                  color: value === category ? '#FFFFFF' : colors.textPrimary,
                }
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Expense Claims"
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

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'my-claims' && { borderBottomColor: colors.primary }
          ]}
          onPress={() => setActiveTab('my-claims')}
        >
          <Text
            style={[
              styles.tabText,
              {
                color: activeTab === 'my-claims' ? colors.primary : colors.textSecondary,
                fontWeight: activeTab === 'my-claims' ? 'bold' : 'normal',
              }
            ]}
          >
            Claims ({claims.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'new-claim' && { borderBottomColor: colors.primary }
          ]}
          onPress={() => setActiveTab('new-claim')}
        >
          <Text
            style={[
              styles.tabText,
              {
                color: activeTab === 'new-claim' ? colors.primary : colors.textSecondary,
                fontWeight: activeTab === 'new-claim' ? 'bold' : 'normal',
              }
            ]}
          >
            + New Claim
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'my-claims' ? (
        <ScrollView
          style={styles.claimsList}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refetch}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {loading && claims.length === 0 ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
          ) : claims.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💰</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No expense claims found
              </Text>
            </View>
          ) : (
            claims.map((claim) => (
              <ClaimCard key={claim.id} claim={claim} />
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView style={styles.formContainer}>
          <View style={styles.form}>
            <CategorySelector
              value={newClaim.category}
              onSelect={(category) => setNewClaim(prev => ({ ...prev, category }))}
            />

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Amount (₹) *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="0.00"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={newClaim.amount}
                editable={!isSubmitting}
                onChangeText={(text) => setNewClaim(prev => ({ ...prev, amount: text }))}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Expense Date *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textSecondary}
                value={newClaim.date}
                editable={!isSubmitting}
                onChangeText={(text) => setNewClaim(prev => ({ ...prev, date: text }))}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Description *</Text>
              <TextInput
                style={[styles.textArea, { backgroundColor: colors.surface, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="Describe the expense purpose..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={3}
                value={newClaim.description}
                editable={!isSubmitting}
                onChangeText={(text) => setNewClaim(prev => ({ ...prev, description: text }))}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Receipt Reference</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="e.g. Invoice #1234 or receipt_file.pdf"
                placeholderTextColor={colors.textSecondary}
                value={newClaim.receipt}
                editable={!isSubmitting}
                onChangeText={(text) => setNewClaim(prev => ({ ...prev, receipt: text }))}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: colors.primary }, isSubmitting && { opacity: 0.7 }]}
              disabled={isSubmitting}
              onPress={handleSubmitClaim}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Submit Claim</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 15,
  },
  claimsList: {
    flex: 1,
    padding: 16,
  },
  claimCard: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  claimHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  claimTitle: {
    flex: 1,
    marginRight: 12,
  },
  claimCategory: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  claimAmount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  claimDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  claimDetails: {
    marginBottom: 10,
  },
  claimDate: {
    fontSize: 12,
  },
  commentsSection: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  commentsLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  commentsText: {
    fontSize: 13,
    lineHeight: 18,
  },
  approverText: {
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'right',
    marginTop: 2,
  },
  claimFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  receiptText: {
    fontSize: 12,
    flex: 1,
  },
  viewButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 6,
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  formContainer: {
    flex: 1,
    padding: 16,
  },
  form: {
    flex: 1,
  },
  formGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  categoryScroll: {
    marginBottom: 4,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    height: 80,
    textAlignVertical: 'top',
  },
  submitButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
