import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Linking,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { EmptyState } from '@/components/EmptyState';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOnlineClasses } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { apiService } from '@/api/apiService';

interface OnlineClass {
  id: string;
  subject: string;
  teacher: string;
  standard?: string;
  section?: string;
  date: string;
  time: string;
  duration: number;
  meetingLink: string;
  status: 'upcoming' | 'live' | 'completed';
  recordingLink?: string;
}

export default function OnlineClassScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { selectedBranch } = useGlobalFilters();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingClass, setEditingClass] = useState<OnlineClass | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newClass, setNewClass] = useState({
    subject: '',
    teacher: user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Priya Sharma',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    duration: '60',
    meetingLink: 'https://meet.google.com/vai-live-room',
  });

  const params = useMemo(() => ({ branch: selectedBranch }), [selectedBranch]);
  const { data: classes, loading, refetch } = useOnlineClasses(params);

  const canManage = Boolean(user?.is_staff && user?.role?.toLowerCase() !== 'accountant');

  const handleJoinClass = (meetingLink: string) => {
    if (!meetingLink) {
      Alert.alert('Missing Link', 'No meeting URL configured for this session.');
      return;
    }
    Linking.openURL(meetingLink).catch(() => {
      Alert.alert('Meeting Ready', `Session Link: ${meetingLink}`);
    });
  };

  const openScheduleModal = () => {
    setEditingClass(null);
    setNewClass({
      subject: '',
      teacher: user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Priya Sharma',
      date: new Date().toISOString().split('T')[0],
      time: '10:00',
      duration: '60',
      meetingLink: 'https://meet.google.com/vai-live-room',
    });
    setAddModalVisible(true);
  };

  const openEditModal = (cls: OnlineClass) => {
    setEditingClass(cls);
    setNewClass({
      subject: cls.subject,
      teacher: cls.teacher,
      date: cls.date,
      time: cls.time,
      duration: String(cls.duration),
      meetingLink: cls.meetingLink,
    });
    setAddModalVisible(true);
  };

  const handleSaveClass = async () => {
    if (!newClass.subject.trim() || !newClass.teacher.trim() || !newClass.date.trim() || !newClass.time.trim()) {
      Alert.alert('Validation Error', 'Please fill subject, teacher, date, and time.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        subject: newClass.subject.trim(),
        teacher: newClass.teacher.trim(),
        date: newClass.date.trim(),
        time: newClass.time.trim(),
        duration: parseInt(newClass.duration, 10) || 60,
        meetingLink: newClass.meetingLink.trim() || 'https://meet.google.com/vai-live-room',
        branch: selectedBranch || 1,
      };

      if (editingClass) {
        await apiService.updateOnlineClass(editingClass.id, payload);
        Alert.alert('Updated', 'Online class updated successfully.');
      } else {
        await apiService.createOnlineClass(payload);
        Alert.alert('Success', 'Online class scheduled successfully.');
      }

      await refetch();
      setAddModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || err.message || 'Failed to schedule online class.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (item: OnlineClass, nextStatus: 'live' | 'completed') => {
    try {
      await apiService.updateOnlineClass(item.id, {
        status: nextStatus,
        ...(nextStatus === 'completed' ? { recordingLink: `https://drive.google.com/recording/vai-${item.id}` } : {}),
      });
      await refetch();
      Alert.alert('Updated', `Session marked as ${nextStatus.toUpperCase()}.`);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to update class status.');
    }
  };

  const renderClassCard = ({ item }: { item: OnlineClass }) => (
    <View style={[styles.classCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={styles.classInfo}>
          <Text style={[styles.subject, { color: colors.textPrimary }]}>{item.subject}</Text>
          <Text style={[styles.teacher, { color: colors.textSecondary }]}>
            👨‍🏫 {item.teacher}{item.standard ? ` • ${item.standard} ${item.section || ''}` : ''}
          </Text>
        </View>
        <View style={[
          styles.statusBadge,
          { backgroundColor: item.status === 'upcoming' ? '#007AFF' : item.status === 'live' ? '#10B981' : '#8E8E93' }
        ]}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.timeInfo}>
        <Text style={[styles.dateTime, { color: colors.textPrimary }]}>
          📅 {item.date} at {item.time}
        </Text>
        <Text style={[styles.duration, { color: colors.textSecondary }]}>
          ⏱️ {item.duration} minutes
        </Text>
      </View>

      <View style={styles.classActions}>
        {(item.status === 'upcoming' || item.status === 'live') && (
          <TouchableOpacity
            style={[styles.joinButton, { backgroundColor: item.status === 'live' ? '#10B981' : '#3B82F6' }]}
            onPress={() => handleJoinClass(item.meetingLink)}
          >
            <Text style={styles.joinButtonText}>{item.status === 'live' ? '🔴 Join Live Now' : 'Join Session'}</Text>
          </TouchableOpacity>
        )}

        {item.status === 'completed' && item.recordingLink && (
          <TouchableOpacity
            style={[styles.recordingButton, { backgroundColor: colors.primary }]}
            onPress={() => handleJoinClass(item.recordingLink!)}
          >
            <Text style={styles.joinButtonText}>▶ Watch Recording</Text>
          </TouchableOpacity>
        )}

        {canManage && item.status === 'upcoming' && (
          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: '#10B981' }]}
            onPress={() => handleStatusChange(item, 'live')}
          >
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 13 }}>Go Live</Text>
          </TouchableOpacity>
        )}

        {canManage && item.status === 'live' && (
          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: '#6B7280' }]}
            onPress={() => handleStatusChange(item, 'completed')}
          >
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 13 }}>End</Text>
          </TouchableOpacity>
        )}

        {canManage && (
          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: colors.border }]}
            onPress={() => openEditModal(item)}
          >
            <Text style={[styles.editButtonText, { color: colors.textPrimary }]}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const filteredClasses = classes.filter((cls: OnlineClass) => {
    if (activeTab === 'upcoming') {
      return cls.status === 'upcoming' || cls.status === 'live';
    }
    return cls.status === 'completed';
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Online Classes"
        showBack={true}
        fallbackUrl="/(tabs)/classes"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface }]}>
        {[
          { key: 'upcoming', label: 'Live & Upcoming' },
          { key: 'history', label: 'Recorded History' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === tab.key ? colors.primary : colors.textSecondary }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats */}
      <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {classes.filter((c: OnlineClass) => c.status === 'upcoming' || c.status === 'live').length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Live / Upcoming</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {classes.filter((c: OnlineClass) => c.status === 'completed').length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completed</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {classes.filter((c: OnlineClass) => c.recordingLink).length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Recordings</Text>
        </View>
      </View>

      {loading && classes.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredClasses}
          renderItem={renderClassCard}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              icon="💻"
              title={activeTab === 'upcoming' ? 'No Upcoming Classes' : 'No Completed Classes'}
              description={activeTab === 'upcoming' ? 'No live or upcoming online sessions scheduled.' : 'No recorded classes in history.'}
            />
          }
        />
      )}

      {canManage && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={openScheduleModal}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isSubmitting && setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {editingClass ? 'Edit Online Class' : 'Schedule Online Class'}
            </Text>

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Subject & Topic *"
              placeholderTextColor={colors.textSecondary}
              value={newClass.subject}
              onChangeText={(text) => setNewClass(prev => ({ ...prev, subject: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Teacher Name *"
              placeholderTextColor={colors.textSecondary}
              value={newClass.teacher}
              onChangeText={(text) => setNewClass(prev => ({ ...prev, teacher: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Date (YYYY-MM-DD) *"
              placeholderTextColor={colors.textSecondary}
              value={newClass.date}
              onChangeText={(text) => setNewClass(prev => ({ ...prev, date: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Time (HH:MM) *"
              placeholderTextColor={colors.textSecondary}
              value={newClass.time}
              onChangeText={(text) => setNewClass(prev => ({ ...prev, time: text }))}
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Duration (minutes)"
              placeholderTextColor={colors.textSecondary}
              value={newClass.duration}
              onChangeText={(text) => setNewClass(prev => ({ ...prev, duration: text }))}
              keyboardType="numeric"
            />

            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Meeting Link"
              placeholderTextColor={colors.textSecondary}
              value={newClass.meetingLink}
              onChangeText={(text) => setNewClass(prev => ({ ...prev, meetingLink: text }))}
            />

            <View style={styles.modalButtons}>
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
                onPress={handleSaveClass}
              >
                {isSubmitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.modalButtonText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabContainer: { flexDirection: 'row', paddingHorizontal: 16 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  statsContainer: { flexDirection: 'row', padding: 14, marginHorizontal: 16, marginTop: 8, borderRadius: 12 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', marginBottom: 2 },
  statLabel: { fontSize: 12, textAlign: 'center' },
  listContent: { padding: 16, paddingBottom: 80 },
  classCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  classInfo: { flex: 1 },
  subject: { fontSize: 17, fontWeight: 'bold', marginBottom: 2 },
  teacher: { fontSize: 13 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  timeInfo: { marginBottom: 12 },
  dateTime: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  duration: { fontSize: 12 },
  classActions: { flexDirection: 'row', gap: 8 },
  joinButton: { flex: 2, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  recordingButton: { flex: 2, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  joinButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  editButton: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, alignItems: 'center' },
  editButtonText: { fontSize: 13, fontWeight: '600' },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 6 },
  fabText: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 14, textAlign: 'center' },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10, fontSize: 14 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  modalButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  modalButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
