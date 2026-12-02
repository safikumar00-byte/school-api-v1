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
import { useInvoices } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface Invoice {
  id: string | number;
  invoiceNumber: string;
  type: 'fee' | 'vendor' | 'staff';
  recipientName: string;
  recipientEmail: string;
  amount: number;
  dueDate: string;
  issueDate: string;
  status: 'paid' | 'due' | 'overdue';
  description: string;
  items: InvoiceItem[];
}

export default function InvoiceScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'due' | 'overdue'>('all');
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Invoice Form
  const [form, setForm] = useState({
    recipientName: '',
    recipientEmail: '',
    type: 'fee' as 'fee' | 'vendor' | 'staff',
    description: '',
    itemDesc: 'Tuition & Academic Services',
    quantity: '1',
    rate: '',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
  });

  const { data: rawInvoices, loading, refetch } = useInvoices();

  const invoices: Invoice[] = useMemo(() => {
    if (!rawInvoices || rawInvoices.length === 0) {
      return [
        {
          id: '1',
          invoiceNumber: 'INV-2024-001',
          type: 'fee',
          recipientName: 'Aarav Patel',
          recipientEmail: 'aarav.patel@student.edu',
          amount: 55000,
          dueDate: '2024-04-15',
          issueDate: '2024-03-01',
          status: 'paid',
          description: 'Term 1 Comprehensive School Fee',
          items: [
            { description: 'Tuition Fee', quantity: 1, rate: 45000, amount: 45000 },
            { description: 'Library & Laboratory Fee', quantity: 1, rate: 5000, amount: 5000 },
            { description: 'Sports & Amenities Fee', quantity: 1, rate: 5000, amount: 5000 },
          ],
        },
        {
          id: '2',
          invoiceNumber: 'INV-2024-002',
          type: 'vendor',
          recipientName: 'Vanguard Stationery & Tech',
          recipientEmail: 'billing@vanguardbooks.com',
          amount: 28500,
          dueDate: '2024-04-20',
          issueDate: '2024-03-10',
          status: 'due',
          description: 'Science Laboratory Equipment & Notebooks',
          items: [
            { description: 'Physics & Chemistry Apparatus', quantity: 1, rate: 20000, amount: 20000 },
            { description: 'Practical Journals (100 units)', quantity: 100, rate: 85, amount: 8500 },
          ],
        },
        {
          id: '3',
          invoiceNumber: 'INV-2024-003',
          type: 'staff',
          recipientName: 'Priya Sharma',
          recipientEmail: 'priya.sharma@school.edu',
          amount: 54800,
          dueDate: '2024-03-31',
          issueDate: '2024-03-25',
          status: 'paid',
          description: 'Monthly Staff Salary Disbursement - March 2024',
          items: [
            { description: 'Basic Salary', quantity: 1, rate: 52000, amount: 52000 },
            { description: 'Special Performance Allowance', quantity: 1, rate: 6000, amount: 6000 },
            { description: 'Provident Fund & Deductions', quantity: 1, rate: -3200, amount: -3200 },
          ],
        },
      ];
    }

    return rawInvoices.map((inv: any) => ({
      id: inv.id,
      invoiceNumber: inv.invoice_number || inv.invoiceNumber || `INV-2024-${String(inv.id).padStart(3, '0')}`,
      type: (inv.type || 'fee') as 'fee' | 'vendor' | 'staff',
      recipientName: inv.recipient_name || inv.recipientName || 'Student / Client',
      recipientEmail: inv.recipient_email || inv.recipientEmail || 'info@school.edu',
      amount: typeof inv.amount === 'number' ? inv.amount : parseFloat(inv.amount) || 0,
      dueDate: inv.due_date || inv.dueDate || '2024-04-30',
      issueDate: inv.issue_date || inv.issueDate || '2024-03-01',
      status: (inv.status || 'due').toLowerCase() as 'paid' | 'due' | 'overdue',
      description: inv.description || 'School Services Invoice',
      items: inv.items && Array.isArray(inv.items) && inv.items.length > 0 ? inv.items : [
        {
          description: inv.description || 'Educational Fee',
          quantity: 1,
          rate: typeof inv.amount === 'number' ? inv.amount : parseFloat(inv.amount) || 0,
          amount: typeof inv.amount === 'number' ? inv.amount : parseFloat(inv.amount) || 0,
        }
      ],
    }));
  }, [rawInvoices]);

  const statusOptions = ['all', 'paid', 'due', 'overdue'] as const;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return '#10B981';
      case 'due': return '#F59E0B';
      case 'overdue': return '#EF4444';
      default: return colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return '✅';
      case 'due': return '⏳';
      case 'overdue': return '🚨';
      default: return '📄';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'fee': return '🎓';
      case 'vendor': return '🏢';
      case 'staff': return '👨‍💼';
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

  const filteredInvoices = useMemo(() => {
    return invoices.filter(invoice => {
      // Role-based visibility
      if (user?.role === 'student' && invoice.type !== 'fee') return false;
      if (user?.role === 'staff' && invoice.type === 'vendor') return false;

      // Search filter
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesNum = invoice.invoiceNumber.toLowerCase().includes(term);
        const matchesName = invoice.recipientName.toLowerCase().includes(term);
        const matchesDesc = invoice.description.toLowerCase().includes(term);
        if (!matchesNum && !matchesName && !matchesDesc) return false;
      }

      // Status filter
      if (statusFilter !== 'all' && invoice.status !== statusFilter) {
        return false;
      }

      return true;
    });
  }, [invoices, user, searchTerm, statusFilter]);

  const handleCreateInvoiceSubmit = async () => {
    if (!form.recipientName || !form.rate) {
      Alert.alert('Validation Error', 'Please enter recipient name and rate/amount.');
      return;
    }

    const qty = parseInt(form.quantity, 10) || 1;
    const rate = parseFloat(form.rate);
    if (isNaN(rate) || rate <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }

    const totalAmt = qty * rate;

    try {
      setIsSubmitting(true);
      await apiService.createInvoice({
        recipient_name: form.recipientName,
        recipient_email: form.recipientEmail || 'billing@school.edu',
        type: form.type,
        amount: totalAmt,
        due_date: form.dueDate,
        issue_date: new Date().toISOString().split('T')[0],
        status: 'due',
        description: form.description || `${form.type.toUpperCase()} Invoice`,
        items: [
          {
            description: form.itemDesc || 'General Item',
            quantity: qty,
            rate: rate,
            amount: totalAmt,
          }
        ],
      });

      await refetch();
      setCreateModalVisible(false);
      setForm({
        recipientName: '',
        recipientEmail: '',
        type: 'fee',
        description: '',
        itemDesc: 'Tuition & Academic Services',
        quantity: '1',
        rate: '',
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      });
      Alert.alert('Success', 'Invoice created successfully.');
    } catch (err: any) {
      console.error('Error creating invoice:', err);
      Alert.alert('Error', err.message || 'Failed to create invoice.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkAsPaid = async (invoice: Invoice) => {
    try {
      await apiService.updateInvoice(invoice.id, {
        status: 'paid',
      });
      await refetch();
      Alert.alert('Payment Recorded', `Invoice ${invoice.invoiceNumber} has been marked as Paid.`);
    } catch (err: any) {
      console.error('Error updating invoice:', err);
      Alert.alert('Error', err.message || 'Failed to update invoice status.');
    }
  };

  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setDetailsModalVisible(true);
  };

  const InvoiceCard = ({ invoice }: { invoice: Invoice }) => (
    <View style={[styles.invoiceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.invoiceHeader}>
        <View style={styles.invoiceTitle}>
          <Text style={styles.typeIcon}>{getTypeIcon(invoice.type)}</Text>
          <View style={styles.invoiceInfo}>
            <Text style={[styles.invoiceNumber, { color: colors.textPrimary }]}>
              {invoice.invoiceNumber}
            </Text>
            <Text style={[styles.recipientName, { color: colors.textSecondary }]}>
              {invoice.recipientName} ({invoice.type.toUpperCase()})
            </Text>
          </View>
        </View>
        <View style={styles.invoiceMeta}>
          <Text style={[styles.invoiceAmount, { color: colors.primary }]}>
            {formatCurrency(invoice.amount)}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(invoice.status) }]}>
            <Text style={styles.statusText}>
              {getStatusIcon(invoice.status)} {invoice.status.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      <Text style={[styles.invoiceDescription, { color: colors.textSecondary }]}>
        {invoice.description}
      </Text>

      <View style={styles.invoiceDetails}>
        <Text style={[styles.invoiceDate, { color: colors.textSecondary }]}>
          Issued: {invoice.issueDate} • Due: {invoice.dueDate}
        </Text>
      </View>

      {/* Invoice Items */}
      <View style={[styles.itemsSection, { backgroundColor: colors.background }]}>
        <Text style={[styles.itemsTitle, { color: colors.textPrimary }]}>Itemized Line Items:</Text>
        {invoice.items.map((item, index) => (
          <View key={index} style={styles.itemRow}>
            <Text style={[styles.itemDescription, { color: colors.textSecondary }]}>
              {item.description} ({item.quantity} × {formatCurrency(item.rate)})
            </Text>
            <Text style={[styles.itemAmount, { color: colors.textPrimary }]}>
              {formatCurrency(item.amount)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.invoiceActions}>
        <TouchableOpacity
          style={[styles.viewButton, { borderColor: colors.primary }]}
          onPress={() => handleViewInvoice(invoice)}
        >
          <Text style={[styles.viewButtonText, { color: colors.primary }]}>
            View Details
          </Text>
        </TouchableOpacity>

        {invoice.status !== 'paid' ? (
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: '#10B981' }]}
            onPress={() => handleMarkAsPaid(invoice)}
          >
            <Text style={styles.downloadButtonText}>✓ Mark as Paid</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: colors.primary }]}
            onPress={() => Alert.alert('Download Invoice', `Official PDF invoice for ${invoice.invoiceNumber} downloaded.`)}
          >
            <Text style={styles.downloadButtonText}>📥 PDF Receipt</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Invoices & Billing"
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
      <View style={[styles.filtersContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
          placeholder="Search invoice number, recipient, description..."
          placeholderTextColor={colors.textSecondary}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          <Text style={[styles.filterLabel, { color: colors.textPrimary }]}>Status:</Text>
          {statusOptions.map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterChip,
                {
                  backgroundColor: statusFilter === status ? colors.primary : colors.background,
                  borderColor: colors.border,
                }
              ]}
              onPress={() => setStatusFilter(status)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color: statusFilter === status ? '#FFFFFF' : colors.textPrimary,
                  }
                ]}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Generate Invoice Button */}
      <View style={styles.generateButtonContainer}>
        <TouchableOpacity
          style={[styles.generateButton, { backgroundColor: colors.primary }]}
          onPress={() => setCreateModalVisible(true)}
        >
          <Text style={styles.generateButtonText}>+ Create New Invoice</Text>
        </TouchableOpacity>
      </View>

      {/* Invoice List */}
      <ScrollView
        style={styles.invoicesList}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {loading && invoices.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filteredInvoices.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📄</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No invoices found matching criteria.
            </Text>
          </View>
        ) : (
          filteredInvoices.map((invoice) => (
            <InvoiceCard key={invoice.id} invoice={invoice} />
          ))
        )}
      </ScrollView>

      {/* Create Invoice Modal */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isSubmitting && setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Create Invoice</Text>
              <TouchableOpacity
                disabled={isSubmitting}
                onPress={() => setCreateModalVisible(false)}
              >
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ padding: 16 }}>
              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Invoice Type</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                {(['fee', 'vendor', 'staff'] as const).map(t => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeOption,
                      {
                        borderColor: form.type === t ? colors.primary : colors.border,
                        backgroundColor: form.type === t ? colors.primary : 'transparent',
                      }
                    ]}
                    onPress={() => setForm(prev => ({ ...prev, type: t }))}
                  >
                    <Text style={{ color: form.type === t ? '#FFFFFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                      {t.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Recipient Name *</Text>
              <TextInput
                style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="e.g. Aarav Patel or Vendor Agency"
                placeholderTextColor={colors.textSecondary}
                value={form.recipientName}
                editable={!isSubmitting}
                onChangeText={(t) => setForm(prev => ({ ...prev, recipientName: t }))}
              />

              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Recipient Email</Text>
              <TextInput
                style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="billing@domain.com"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                value={form.recipientEmail}
                editable={!isSubmitting}
                onChangeText={(t) => setForm(prev => ({ ...prev, recipientEmail: t }))}
              />

              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Item Description *</Text>
              <TextInput
                style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="e.g. Annual Tuition Fee or Science Supplies"
                placeholderTextColor={colors.textSecondary}
                value={form.itemDesc}
                editable={!isSubmitting}
                onChangeText={(t) => setForm(prev => ({ ...prev, itemDesc: t }))}
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Quantity</Text>
                  <TextInput
                    style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                    keyboardType="numeric"
                    value={form.quantity}
                    editable={!isSubmitting}
                    onChangeText={(t) => setForm(prev => ({ ...prev, quantity: t }))}
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Rate (₹) *</Text>
                  <TextInput
                    style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                    keyboardType="numeric"
                    placeholder="0.00"
                    placeholderTextColor={colors.textSecondary}
                    value={form.rate}
                    editable={!isSubmitting}
                    onChangeText={(t) => setForm(prev => ({ ...prev, rate: t }))}
                  />
                </View>
              </View>

              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>Due Date (YYYY-MM-DD)</Text>
              <TextInput
                style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                value={form.dueDate}
                editable={!isSubmitting}
                onChangeText={(t) => setForm(prev => ({ ...prev, dueDate: t }))}
              />

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: colors.primary }, isSubmitting && { opacity: 0.7 }]}
                disabled={isSubmitting}
                onPress={handleCreateInvoiceSubmit}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Issue Invoice</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Details Modal */}
      <Modal
        visible={detailsModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setDetailsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Invoice Summary</Text>
              <TouchableOpacity onPress={() => setDetailsModalVisible(false)}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedInvoice && (
              <ScrollView style={{ padding: 16 }}>
                <View style={{ alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.primary }}>
                    {selectedInvoice.invoiceNumber}
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                    {selectedInvoice.recipientName} • {selectedInvoice.type.toUpperCase()}
                  </Text>
                  <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#10B981', marginTop: 8 }}>
                    {formatCurrency(selectedInvoice.amount)}
                  </Text>
                </View>

                <View style={{ gap: 8, marginBottom: 16, backgroundColor: colors.background, padding: 12, borderRadius: 8 }}>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>Status: {selectedInvoice.status.toUpperCase()}</Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>Issue Date: {selectedInvoice.issueDate}</Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>Due Date: {selectedInvoice.dueDate}</Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>Recipient: {selectedInvoice.recipientEmail}</Text>
                </View>

                <Text style={{ fontSize: 15, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>Line Items</Text>
                {selectedInvoice.items.map((item, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                    <Text style={{ fontSize: 13, color: colors.textPrimary }}>{item.description} ({item.quantity} × {formatCurrency(item.rate)})</Text>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: colors.textPrimary }}>{formatCurrency(item.amount)}</Text>
                  </View>
                ))}

                <TouchableOpacity
                  style={{ backgroundColor: colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 24 }}
                  onPress={() => setDetailsModalVisible(false)}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Close</Text>
                </TouchableOpacity>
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
  filtersContainer: {
    padding: 16,
    borderBottomWidth: 1,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    alignSelf: 'center',
    marginRight: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  generateButtonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  generateButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  invoicesList: {
    flex: 1,
    padding: 16,
  },
  invoiceCard: {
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
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  invoiceTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  typeIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  recipientName: {
    fontSize: 13,
    marginTop: 2,
  },
  invoiceMeta: {
    alignItems: 'flex-end',
  },
  invoiceAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  invoiceDescription: {
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 8,
  },
  invoiceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  invoiceDate: {
    fontSize: 12,
  },
  itemsSection: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  itemsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 12,
    flex: 1,
  },
  itemAmount: {
    fontSize: 12,
    fontWeight: '600',
  },
  invoiceActions: {
    flexDirection: 'row',
    gap: 10,
  },
  viewButton: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  downloadButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  downloadButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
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
    fontSize: 15,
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
    maxHeight: '85%',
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
    fontSize: 18,
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  typeOption: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  submitButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
