import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useWalletBalance, useWalletTransactions } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface Transaction {
  id: string | number;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  date: string;
  status: 'completed' | 'pending' | 'failed';
}

export default function WalletScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'recharge'>('overview');
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customAmountText, setCustomAmountText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const { data: balanceData, loading: balanceLoading, refetch: refetchBalance } = useWalletBalance();
  const { data: rawTransactions, loading: txLoading, refetch: refetchTransactions } = useWalletTransactions();

  const loading = balanceLoading || txLoading;

  const walletBalance = useMemo(() => {
    if (balanceData && typeof balanceData.balance === 'number') {
      return balanceData.balance;
    }
    return 1250;
  }, [balanceData]);

  const transactions: Transaction[] = useMemo(() => {
    if (!rawTransactions || rawTransactions.length === 0) {
      return [
        {
          id: '1',
          type: 'debit',
          amount: 150,
          description: 'Canteen Cafeteria Lunch',
          date: '2024-03-15',
          status: 'completed',
        },
        {
          id: '2',
          type: 'credit',
          amount: 1000,
          description: 'UPI Wallet Top-up',
          date: '2024-03-14',
          status: 'completed',
        },
        {
          id: '3',
          type: 'debit',
          amount: 75,
          description: 'Library Late Fee',
          date: '2024-03-13',
          status: 'completed',
        },
        {
          id: '4',
          type: 'debit',
          amount: 200,
          description: 'Science Lab Manual Booklet',
          date: '2024-03-12',
          status: 'completed',
        },
      ];
    }

    return rawTransactions.map((tx: any) => ({
      id: tx.id,
      type: (tx.type || 'credit') as 'credit' | 'debit',
      amount: typeof tx.amount === 'number' ? tx.amount : parseFloat(tx.amount) || 0,
      description: tx.description || 'Wallet Transaction',
      date: tx.date || new Date().toISOString().split('T')[0],
      status: (tx.status || 'completed') as 'completed' | 'pending' | 'failed',
    }));
  }, [rawTransactions]);

  const handleRecharge = async (amount: number) => {
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    Alert.alert(
      'Confirm Wallet Recharge',
      `Add ₹${amount} to your student / staff digital wallet?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Top Up',
          onPress: async () => {
            try {
              setIsProcessing(true);
              await apiService.topupWallet({ amount });
              await Promise.all([refetchBalance(), refetchTransactions()]);
              setCustomModalVisible(false);
              setCustomAmountText('');
              setActiveTab('overview');
              Alert.alert('Success', `₹${amount} added successfully! New Balance: ₹${walletBalance + amount}`);
            } catch (err: any) {
              console.error('Wallet recharge error:', err);
              Alert.alert('Recharge Failed', err.message || 'Unable to recharge wallet.');
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleCustomRechargeSubmit = () => {
    const val = parseFloat(customAmountText);
    if (isNaN(val) || val <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid recharge amount.');
      return;
    }
    handleRecharge(val);
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View style={[styles.transactionItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.transactionIcon}>
        <Text style={styles.transactionIconText}>
          {item.type === 'credit' ? '💳' : '💸'}
        </Text>
      </View>
      <View style={styles.transactionDetails}>
        <Text style={[styles.transactionDescription, { color: colors.textPrimary }]}>
          {item.description}
        </Text>
        <Text style={[styles.transactionDate, { color: colors.textSecondary }]}>
          {item.date} • {item.status.toUpperCase()}
        </Text>
      </View>
      <Text
        style={[
          styles.transactionAmount,
          {
            color: item.type === 'credit' ? '#10B981' : '#EF4444',
          },
        ]}
      >
        {item.type === 'credit' ? '+' : '-'}₹{item.amount}
      </Text>
    </View>
  );

  const renderOverview = () => (
    <View>
      {/* Balance Card */}
      <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
        <Text style={styles.balanceLabel}>Active Wallet Balance</Text>
        <Text style={styles.balanceAmount}>₹{walletBalance}</Text>
        <TouchableOpacity
          style={[styles.quickRechargeBtn, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
          onPress={() => setActiveTab('recharge')}
        >
          <Text style={styles.quickRechargeBtnText}>⚡ Instant Recharge</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/finance/student-fee-list' as any)}
          >
            <Text style={styles.actionIcon}>🎓</Text>
            <Text style={[styles.actionText, { color: colors.textPrimary }]}>Pay Fees</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => setActiveTab('recharge')}
          >
            <Text style={styles.actionIcon}>🔄</Text>
            <Text style={[styles.actionText, { color: colors.textPrimary }]}>Top Up</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/invoice' as any)}
          >
            <Text style={styles.actionIcon}>📄</Text>
            <Text style={[styles.actionText, { color: colors.textPrimary }]}>Invoices</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Transactions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Activity</Text>
          <TouchableOpacity onPress={() => setActiveTab('transactions')}>
            <Text style={[styles.viewAllText, { color: colors.primary }]}>View All ({transactions.length})</Text>
          </TouchableOpacity>
        </View>
        {transactions.slice(0, 4).map((transaction) => (
          <View key={transaction.id}>
            {renderTransaction({ item: transaction })}
          </View>
        ))}
      </View>
    </View>
  );

  const renderTransactions = () => (
    <View style={{ flex: 1 }}>
      {transactions.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 40 }}>
          <Text style={{ fontSize: 32, marginBottom: 8 }}>💳</Text>
          <Text style={{ color: colors.textSecondary }}>No transactions recorded yet.</Text>
        </View>
      ) : (
        transactions.map(item => (
          <View key={item.id}>
            {renderTransaction({ item })}
          </View>
        ))
      )}
    </View>
  );

  const renderRecharge = () => (
    <View style={styles.rechargeContainer}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Select Recharge Amount</Text>
      <View style={styles.rechargeOptions}>
        {[100, 250, 500, 1000, 2000, 5000].map((amount) => (
          <TouchableOpacity
            key={amount}
            style={[styles.rechargeOption, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => handleRecharge(amount)}
            disabled={isProcessing}
          >
            <Text style={[styles.rechargeAmount, { color: colors.textPrimary }]}>₹{amount}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.customRechargeBtn, { backgroundColor: colors.primary }]}
        onPress={() => setCustomModalVisible(true)}
      >
        <Text style={styles.customRechargeBtnText}>Enter Custom Amount</Text>
      </TouchableOpacity>

      <View style={styles.paymentMethods}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 12 }]}>Payment Gateway Methods</Text>
        <TouchableOpacity style={[styles.paymentMethod, { backgroundColor: colors.surface }]}>
          <Text style={styles.paymentIcon}>📱</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.paymentText, { color: colors.textPrimary }]}>UPI / Google Pay / PhonePe</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Instant zero-fee reload</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.paymentMethod, { backgroundColor: colors.surface }]}>
          <Text style={styles.paymentIcon}>💳</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.paymentText, { color: colors.textPrimary }]}>Debit / Credit Card</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Visa, MasterCard, RuPay</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.paymentMethod, { backgroundColor: colors.surface }]}>
          <Text style={styles.paymentIcon}>🏦</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.paymentText, { color: colors.textPrimary }]}>Net Banking</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>All major Indian banks supported</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Digital Wallet"
        onMenuPress={() => setDrawerVisible(true)}
        showSettings={false}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'transactions', label: 'Transactions' },
          { key: 'recharge', label: 'Recharge' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab.key ? colors.primary : colors.textSecondary },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              refetchBalance();
              refetchTransactions();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'transactions' && renderTransactions()}
        {activeTab === 'recharge' && renderRecharge()}
      </ScrollView>

      {/* Custom Recharge Modal */}
      <Modal
        visible={customModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isProcessing && setCustomModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Custom Amount Recharge</Text>
              <TouchableOpacity
                disabled={isProcessing}
                onPress={() => setCustomModalVisible(false)}
              >
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={{ padding: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                Enter Recharge Amount (₹)
              </Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="e.g. 750"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={customAmountText}
                editable={!isProcessing}
                onChangeText={setCustomAmountText}
                autoFocus
              />

              <TouchableOpacity
                style={[styles.customRechargeBtn, { backgroundColor: colors.primary, marginTop: 12 }, isProcessing && { opacity: 0.7 }]}
                disabled={isProcessing}
                onPress={handleCustomRechargeSubmit}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.customRechargeBtnText}>Proceed to Pay</Text>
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
  content: {
    flex: 1,
    padding: 16,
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
    fontSize: 15,
    fontWeight: '600',
  },
  balanceCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    marginBottom: 6,
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  quickRechargeBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  quickRechargeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginHorizontal: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  transactionsList: {
    flex: 1,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  transactionIcon: {
    marginRight: 12,
  },
  transactionIconText: {
    fontSize: 22,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  rechargeContainer: {
    flex: 1,
  },
  rechargeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    marginBottom: 20,
  },
  rechargeOption: {
    width: '30%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    margin: '1.5%',
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  rechargeAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  customRechargeBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 24,
  },
  customRechargeBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  paymentMethods: {
    marginTop: 8,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  paymentIcon: {
    fontSize: 22,
    marginRight: 14,
  },
  paymentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '88%',
    borderRadius: 12,
    elevation: 6,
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
    fontSize: 17,
    fontWeight: 'bold',
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 12,
  },
});
