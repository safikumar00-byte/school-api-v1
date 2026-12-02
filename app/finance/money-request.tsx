import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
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
import { useMoneyRequests } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface MoneyRequest {
  id: string | number;
  amount: number;
  reason: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'Approved' | 'Rejected';
  requestDate: string;
  requestedBy?: string;
  department?: string;
  approverNotes?: string;
}

export default function MoneyRequestScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'history'>('requests');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newRequest, setNewRequest] = useState({
    amount: '',
    reason: '',
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
    department: 'General Administration',
  });

  const { data: rawRequests, loading, refetch } = useMoneyRequests();

  const requests: MoneyRequest[] = useMemo(() => {
    if (!rawRequests || rawRequests.length === 0) {
      return [
        {
          id: '1',
          amount: 25000,
          reason: 'Science Lab Equipment',
          priority: 'High',
          status: 'Pending',
          requestDate: '2024-03-01',
          requestedBy: 'Priya Sharma',
          department: 'Academics',
        },
        {
          id: '2',
          amount: 8500,
          reason: 'Annual Sports Day Medals & Trophies',
          priority: 'Medium',
          status: 'Approved',
          requestDate: '2024-02-20',
          requestedBy: 'Sports Dept',
          department: 'Athletics',
          approverNotes: 'Approved as per sports committee annual allocation',
        },
      ];
    }

    return rawRequests.map((r: any) => ({
      id: r.id,
      amount: typeof r.amount === 'number' ? r.amount : parseFloat(r.amount) || 0,
      reason: r.title || r.reason || r.description || 'General Request',
      priority: (r.priority || 'Medium') as 'Low' | 'Medium' | 'High',
      status: (r.status || 'Pending') as 'Pending' | 'Approved' | 'Rejected',
      requestDate: r.date || r.requestDate || new Date().toISOString().split('T')[0],
      requestedBy: r.requested_by || r.requestedBy,
      department: r.department,
      approverNotes: r.approverNotes || (r.status === 'Approved' ? 'Approved by Administration' : undefined),
    }));
  }, [rawRequests]);

  const filteredRequests = useMemo(() => {
    if (activeTab === 'requests') {
      return requests.filter(r => r.status === 'Pending');
    }
    return requests;
  }, [requests, activeTab]);

  const handleAddRequest = async () => {
    if (!newRequest.amount || !newRequest.reason) {
      Alert.alert('Validation Error', 'Please enter both amount and reason.');
      return;
    }

    const amt = parseFloat(newRequest.amount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }

    try {
      setIsSubmitting(true);
      await apiService.createMoneyRequest({
        title: newRequest.reason,
        amount: amt,
        priority: newRequest.priority,
        department: newRequest.department,
        requested_by: user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Staff Member',
        status: 'Pending',
        date: new Date().toISOString().split('T')[0],
      });

      await refetch();
      setAddModalVisible(false);
      setNewRequest({ amount: '', reason: '', priority: 'Medium', department: 'General Administration' });
      Alert.alert('Success', 'Money request submitted successfully.');
    } catch (err: any) {
      console.error('Error creating money request:', err);
      Alert.alert('Error', err.message || 'Failed to submit money request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id: string | number, status: 'Approved' | 'Rejected') => {
    try {
      await apiService.updateMoneyRequest(id, {
        status,
        approverNotes: `${status} by ${user?.first_name || 'Admin'} on ${new Date().toLocaleDateString()}`,
      });
      await refetch();
      Alert.alert('Updated', `Money request marked as ${status}.`);
    } catch (err: any) {
      console.error('Error updating status:', err);
      Alert.alert('Error', err.message || `Failed to update money request.`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return '#10B981';
      case 'Pending': return '#F59E0B';
      case 'Rejected': return '#EF4444';
      default: return colors.textSecondary;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return '#EF4444';
      case 'Medium': return '#F59E0B';
      case 'Low': return '#10B981';
      default: return colors.textSecondary;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const renderRequestCard = ({ item }: { item: MoneyRequest }) => (
    <View style={[styles.requestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={styles.requestInfo}>
          <Text style={[styles.amount, { color: colors.textPrimary }]}>{formatCurrency(item.amount)}</Text>
          <Text style={[styles.reason, { color: colors.textPrimary }]}>{item.reason}</Text>
          {item.department && (
            <Text style={[styles.department, { color: colors.textSecondary }]}>
              Dept: {item.department} {item.requestedBy ? `• ${item.requestedBy}` : ''}
            </Text>
          )}
          <Text style={[styles.date, { color: colors.textSecondary }]}>
            Date: {item.requestDate}
          </Text>
        </View>
        <View style={styles.badges}>
          <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) }]}>
            <Text style={styles.badgeText}>{item.priority}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.badgeText}>{item.status}</Text>
          </View>
        </View>
      </View>

      {item.approverNotes && (
        <View style={[styles.notesContainer, { borderTopColor: colors.border }]}>
          <Text style={[styles.notesLabel, { color: colors.textSecondary }]}>Notes:</Text>
          <Text style={[styles.notes, { color: colors.textPrimary }]}>{item.approverNotes}</Text>
        </View>
      )}

      {item.status === 'Pending' && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#10B981', backgroundColor: '#ECFDF5' }]}
            onPress={() => handleStatusUpdate(item.id, 'Approved')}
          >
            <Text style={{ color: '#059669', fontWeight: 'bold', fontSize: 13 }}>✓ Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#EF4444', backgroundColor: '#FEF2F2' }]}
            onPress={() => handleStatusUpdate(item.id, 'Rejected')}
          >
            <Text style={{ color: '#DC2626', fontWeight: 'bold', fontSize: 13 }}>✕ Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Money Requests"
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
      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'requests' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('requests')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'requests' ? colors.primary : colors.textSecondary }]}>
            Pending Requests ({requests.filter(r => r.status === 'Pending').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'history' ? colors.primary : colors.textSecondary }]}>
            All History ({requests.length})
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredRequests}
        renderItem={renderRequestCard}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.requestList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', padding: 40 }}>
              <Text style={{ fontSize: 32, marginBottom: 8 }}>📋</Text>
              <Text style={{ fontSize: 16, color: colors.textSecondary, textAlign: 'center' }}>
                No money requests found in this tab.
              </Text>
            </View>
          ) : null
        }
      />

      {/* Add Request Button */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => setAddModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Add Request Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isSubmitting && setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Money Request</Text>

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Amount (₹)"
              placeholderTextColor={colors.textSecondary}
              value={newRequest.amount}
              keyboardType="numeric"
              editable={!isSubmitting}
              onChangeText={(text) => setNewRequest(prev => ({ ...prev, amount: text }))}
            />

            <TextInput
              style={[styles.input, styles.textArea, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Reason & Purpose"
              placeholderTextColor={colors.textSecondary}
              value={newRequest.reason}
              multiline
              numberOfLines={4}
              editable={!isSubmitting}
              onChangeText={(text) => setNewRequest(prev => ({ ...prev, reason: text }))}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>Priority:</Text>
            <View style={styles.priorityButtons}>
              {['Low', 'Medium', 'High'].map((priority) => (
                <TouchableOpacity
                  key={priority}
                  style={[
                    styles.priorityButton,
                    {
                      backgroundColor: newRequest.priority === priority ? colors.primary : 'transparent',
                      borderColor: colors.border
                    }
                  ]}
                  onPress={() => setNewRequest(prev => ({ ...prev, priority: priority as any }))}
                >
                  <Text style={[
                    styles.priorityButtonText,
                    { color: newRequest.priority === priority ? '#FFFFFF' : colors.textSecondary }
                  ]}>
                    {priority}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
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
                onPress={handleAddRequest}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalButtonText}>Submit Request</Text>
                )}
              </TouchableOpacity>
            </View>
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
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  requestList: {
    padding: 16,
    paddingBottom: 80,
  },
  requestCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  requestInfo: {
    flex: 1,
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  reason: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  department: {
    fontSize: 13,
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
  },
  badges: {
    alignItems: 'flex-end',
    gap: 4,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  notesContainer: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  notes: {
    fontSize: 13,
  },
  actionRow: {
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
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: -2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    borderRadius: 12,
    padding: 20,
    elevation: 6,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 15,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  priorityButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  priorityButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
