import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiService } from '@/api/apiService';

interface TimetableSlot {
  subject?: string;
  teacher?: string;
  venue?: string;
}

interface ClassTimetable {
  [day: string]: TimetableSlot[];
}

export default function ClassTimetableScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ className?: string }>();

  const userRole = (user?.role || '').toLowerCase();
  const isStudentOrParent = userRole === 'student' || userRole === 'parent';
  const canEdit = Boolean(user?.is_staff && !isStudentOrParent && userRole !== 'accountant');

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedClass, setSelectedClass] = useState(params.className || '10-A');
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [classTimetables, setClassTimetables] = useState<{ [className: string]: ClassTimetable }>({});

  // Slot edit modal
  const [slotModalVisible, setSlotModalVisible] = useState(false);
  const [editingCoords, setEditingCoords] = useState<{ day: string; periodIndex: number } | null>(null);
  const [slotForm, setSlotForm] = useState({ subject: '', teacher: '', venue: '' });
  const [savingSlot, setSavingSlot] = useState(false);

  const periods = ['Period 1', 'Period 2', 'Period 3', 'Break', 'Period 4', 'Period 5', 'Period 6'];
  const timeSlots = ['08:30-09:15', '09:15-10:00', '10:00-10:45', '10:45-11:15', '11:15-12:00', '12:00-12:45', '12:45-01:30'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const classes = isStudentOrParent ? ['10-A'] : ['10-A', '10-B', '11-A', '12-A'];

  const fetchTimetable = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiService.getClassTimetable();
      if (res?.all) {
        setClassTimetables(res.all);
      }
    } catch (err) {
      console.error('Error fetching class timetable:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  useEffect(() => {
    if (params.className && !isStudentOrParent) {
      setSelectedClass(params.className);
    }
  }, [params.className, isStudentOrParent]);

  const handleSlotPress = (day: string, periodIndex: number) => {
    if (!editMode || !canEdit) return;
    if (periods[periodIndex] === 'Break') return;

    const currentSlot = classTimetables[selectedClass]?.[day]?.[periodIndex] || {};
    setEditingCoords({ day, periodIndex });
    setSlotForm({
      subject: currentSlot.subject || '',
      teacher: currentSlot.teacher || '',
      venue: currentSlot.venue || '',
    });
    setSlotModalVisible(true);
  };

  const handleSaveSlot = async () => {
    if (!editingCoords) return;
    try {
      setSavingSlot(true);
      const updatedSlot = slotForm.subject.trim()
        ? {
            subject: slotForm.subject.trim(),
            teacher: slotForm.teacher.trim() || 'Assigned Teacher',
            venue: slotForm.venue.trim() || 'Room 101',
          }
        : {};

      const res = await apiService.updateClassTimetable({
        class_name: selectedClass,
        day: editingCoords.day,
        period_index: editingCoords.periodIndex,
        slot: updatedSlot,
      });

      if (res?.all) {
        setClassTimetables(res.all);
      }
      setSlotModalVisible(false);
      Alert.alert('Saved', `${periods[editingCoords.periodIndex]} on ${editingCoords.day} updated.`);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || err.message || 'Failed to update slot.');
    } finally {
      setSavingSlot(false);
    }
  };

  const handleClearSlot = async () => {
    if (!editingCoords) return;
    try {
      setSavingSlot(true);
      const res = await apiService.updateClassTimetable({
        class_name: selectedClass,
        day: editingCoords.day,
        period_index: editingCoords.periodIndex,
        slot: {},
      });
      if (res?.all) setClassTimetables(res.all);
      setSlotModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to clear slot.');
    } finally {
      setSavingSlot(false);
    }
  };

  const renderTimetableSlot = (slot: TimetableSlot, day: string, periodIndex: number) => {
    const isBreak = periods[periodIndex] === 'Break';

    return (
      <TouchableOpacity
        key={`${day}-${periodIndex}`}
        style={[
          styles.slot,
          {
            backgroundColor: isBreak
              ? colors.border + '50'
              : slot?.subject
                ? colors.primary + '20'
                : colors.surface,
            borderColor: colors.border
          }
        ]}
        onPress={() => handleSlotPress(day, periodIndex)}
        disabled={isBreak || (!editMode && !slot?.subject)}
      >
        {isBreak ? (
          <Text style={[styles.breakText, { color: colors.textSecondary }]}>BREAK</Text>
        ) : slot?.subject ? (
          <View style={styles.slotContent}>
            <Text style={[styles.subjectText, { color: colors.textPrimary }]} numberOfLines={1}>
              {slot.subject}
            </Text>
            <Text style={[styles.teacherText, { color: colors.textSecondary }]} numberOfLines={1}>
              {slot.teacher}
            </Text>
            <Text style={[styles.venueText, { color: colors.textSecondary }]} numberOfLines={1}>
              {slot.venue}
            </Text>
          </View>
        ) : (
          <Text style={[styles.emptySlot, { color: colors.textSecondary }]}>
            {editMode ? '+ Assign' : 'Free'}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const currentTimetable = classTimetables[selectedClass] || {};

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Class Timetable"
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

      {/* Controls */}
      <View style={[styles.controlsContainer, { backgroundColor: colors.surface }]}>
        {isStudentOrParent ? (
          <View style={{ paddingVertical: 4 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
              {userRole === 'parent' ? "Ward's Enrolled Class: Grade 10 - Section A" : 'My Enrolled Class: Grade 10 - Section A'}
            </Text>
          </View>
        ) : (
          <View style={styles.classSelector}>
            <Text style={[styles.selectorLabel, { color: colors.textPrimary }]}>Select Class:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classButtons}>
              {classes.map(className => (
                <TouchableOpacity
                  key={className}
                  style={[
                    styles.classButton,
                    {
                      backgroundColor: selectedClass === className ? colors.primary : colors.background,
                      borderColor: colors.border
                    }
                  ]}
                  onPress={() => setSelectedClass(className)}
                >
                  <Text style={[
                    styles.classButtonText,
                    { color: selectedClass === className ? '#FFFFFF' : colors.textPrimary }
                  ]}>
                    {className}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {canEdit && (
          <TouchableOpacity
            style={[
              styles.editButton,
              { backgroundColor: editMode ? '#FF3B30' : colors.primary, marginTop: 8 }
            ]}
            onPress={() => setEditMode(!editMode)}
          >
            <Text style={styles.editButtonText}>
              {editMode ? 'Exit Edit Mode' : 'Edit Timetable'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Timetable */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchTimetable} colors={[colors.primary]} />
        }
      >
        {loading && Object.keys(classTimetables).length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={[styles.timetableSection, { backgroundColor: colors.surface }]}>
            <Text style={[styles.timetableTitle, { color: colors.textPrimary }]}>
              Class {selectedClass} Weekly Schedule
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.timetableContainer}>
                {/* Header Row */}
                <View style={styles.headerRow}>
                  <View style={[styles.timeHeader, { backgroundColor: colors.background }]}>
                    <Text style={[styles.headerText, { color: colors.textPrimary }]}>Time</Text>
                  </View>
                  {days.map(day => (
                    <View key={day} style={[styles.dayHeader, { backgroundColor: colors.background }]}>
                      <Text style={[styles.headerText, { color: colors.textPrimary }]}>{day}</Text>
                    </View>
                  ))}
                </View>

                {/* Period Rows */}
                {periods.map((period, periodIndex) => (
                  <View key={period} style={styles.periodRow}>
                    <View style={[styles.timeCell, { backgroundColor: colors.background }]}>
                      <Text style={[styles.periodText, { color: colors.textSecondary }]}>{period}</Text>
                      <Text style={[styles.timeText, { color: colors.textSecondary }]}>
                        {timeSlots[periodIndex]}
                      </Text>
                    </View>
                    {days.map(day => {
                      const daySchedule = currentTimetable[day] || [];
                      const slot = daySchedule[periodIndex] || {};
                      return renderTimetableSlot(slot, day, periodIndex);
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {editMode && canEdit && (
        <View style={[styles.editHelp, { backgroundColor: colors.primary }]}>
          <Text style={styles.editHelpText}>Tap any slot to assign or edit subject & teacher</Text>
        </View>
      )}

      {/* Slot Edit Modal */}
      <Modal
        visible={slotModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !savingSlot && setSlotModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {editingCoords ? `${periods[editingCoords.periodIndex]} • ${editingCoords.day}` : 'Edit Slot'}
            </Text>

            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Subject (e.g. Mathematics)"
              placeholderTextColor={colors.textSecondary}
              value={slotForm.subject}
              onChangeText={(t) => setSlotForm((p) => ({ ...p, subject: t }))}
            />
            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Teacher (e.g. Priya Sharma)"
              placeholderTextColor={colors.textSecondary}
              value={slotForm.teacher}
              onChangeText={(t) => setSlotForm((p) => ({ ...p, teacher: t }))}
            />
            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
              placeholder="Room / Venue (e.g. R-101)"
              placeholderTextColor={colors.textSecondary}
              value={slotForm.venue}
              onChangeText={(t) => setSlotForm((p) => ({ ...p, venue: t }))}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#EF4444' }]}
                disabled={savingSlot}
                onPress={handleClearSlot}
              >
                <Text style={styles.modalBtnText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.border }]}
                disabled={savingSlot}
                onPress={() => setSlotModalVisible(false)}
              >
                <Text style={[styles.modalBtnText, { color: colors.textPrimary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                disabled={savingSlot}
                onPress={handleSaveSlot}
              >
                {savingSlot ? <ActivityIndicator color="#FFF" /> : <Text style={styles.modalBtnText}>Save</Text>}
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
  controlsContainer: { padding: 14, marginHorizontal: 16, marginVertical: 8, borderRadius: 12 },
  classSelector: { marginBottom: 4 },
  selectorLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  classButtons: { flexDirection: 'row' },
  classButton: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 8, marginRight: 8, borderWidth: 1 },
  classButtonText: { fontSize: 13, fontWeight: '600' },
  editButton: { paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  editButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  content: { flex: 1 },
  timetableSection: { margin: 16, borderRadius: 12, padding: 16, elevation: 1 },
  timetableTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 14, textAlign: 'center' },
  timetableContainer: { minWidth: 800 },
  headerRow: { flexDirection: 'row', marginBottom: 2 },
  timeHeader: { width: 100, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 4, marginRight: 2 },
  dayHeader: { width: 140, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 4, marginRight: 2 },
  headerText: { fontSize: 13, fontWeight: '600' },
  periodRow: { flexDirection: 'row', marginBottom: 2 },
  timeCell: { width: 100, height: 78, justifyContent: 'center', alignItems: 'center', borderRadius: 4, marginRight: 2, padding: 4 },
  periodText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  timeText: { fontSize: 10, textAlign: 'center' },
  slot: { width: 140, height: 78, borderRadius: 4, marginRight: 2, borderWidth: 1, justifyContent: 'center', alignItems: 'center', padding: 6 },
  slotContent: { alignItems: 'center' },
  subjectText: { fontSize: 12, fontWeight: '600', textAlign: 'center', marginBottom: 2 },
  teacherText: { fontSize: 10, textAlign: 'center', marginBottom: 2 },
  venueText: { fontSize: 9, textAlign: 'center' },
  emptySlot: { fontSize: 12, fontStyle: 'italic' },
  breakText: { fontSize: 12, fontWeight: '600' },
  editHelp: { padding: 10, alignItems: 'center' },
  editHelpText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 14, textAlign: 'center' },
  modalInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10, fontSize: 14 },
  modalBtn: { flex: 1, paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  modalBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
});
