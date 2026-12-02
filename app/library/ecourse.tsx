import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useECourses } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

export default function ECourseScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [selectedCourse, setSelectedCourse] = useState<any | null>(null);
  const [viewerModalVisible, setViewerModalVisible] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const { data: courses, loading, error, refetch } = useECourses();

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    courses.forEach((c: any) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course: any) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (course.title || '').toLowerCase().includes(q) ||
        (course.instructor || '').toLowerCase().includes(q) ||
        (course.category || '').toLowerCase().includes(q);
      const matchesCategory = filterCategory === 'All' || course.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [courses, searchQuery, filterCategory]);

  const handleOpenCourse = (course: any) => {
    setSelectedCourse(course);
    setViewerModalVisible(true);
  };

  const handleEnroll = async (courseId: number) => {
    try {
      setActionBusy(true);
      const updated = await apiService.enrollECourse(courseId);
      setSelectedCourse(updated);
      await refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Could not enroll in course');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdvanceProgress = async (course: any) => {
    try {
      setActionBusy(true);
      const currentProg = Number(course.progress_percent ?? course.progress ?? 0);
      const next = Math.min(100, currentProg + 25);
      const updated = await apiService.updateECourseProgress(course.id, next);
      setSelectedCourse(updated);
      await refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Could not update progress');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="E-Courses"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />
      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={[styles.filterContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Search courses or instructors..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterGroup}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.filterButton,
                  { borderColor: colors.border },
                  filterCategory === cat && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => setFilterCategory(cat)}
              >
                <Text style={[styles.filterButtonText, { color: filterCategory === cat ? '#FFFFFF' : colors.textPrimary }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <ScrollView
        style={styles.coursesList}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
      >
        {loading && courses.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Text style={{ color: '#EF4444', marginBottom: 12 }}>{error}</Text>
            <TouchableOpacity onPress={refetch} style={[styles.openButton, { backgroundColor: colors.primary }]}>
              <Text style={styles.openButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredCourses.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={{ color: colors.textSecondary }}>No courses found</Text>
          </View>
        ) : (
          filteredCourses.map((course: any) => (
            <View
              key={course.id}
              style={[styles.courseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.courseHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.courseTitle, { color: colors.textPrimary }]}>{course.title}</Text>
                  <Text style={[styles.courseSubject, { color: colors.textSecondary }]}>
                    {course.category || 'General'} • {course.instructor || 'Faculty'}
                  </Text>
                </View>
                <View style={[styles.typeBadge, { backgroundColor: course.is_enrolled ? '#10B981' : colors.primary }]}>
                  <Text style={styles.typeText}>{course.is_enrolled ? 'ENROLLED' : 'OPEN'}</Text>
                </View>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, Number(course.progress_percent ?? course.progress ?? 0))}%`, backgroundColor: colors.primary },
                  ]}
                />
              </View>

              <View style={styles.courseFooter}>
                <Text style={[styles.courseDate, { color: colors.textSecondary }]}>
                  {course.modules_count ?? course.lessons ?? 0} modules • {course.duration || 'Self-paced'} • {course.progress_percent ?? course.progress ?? 0}% complete
                </Text>
                <TouchableOpacity
                  style={[styles.openButton, { backgroundColor: colors.primary }]}
                  onPress={() => handleOpenCourse(course)}
                >
                  <Text style={styles.openButtonText}>Open</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={viewerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setViewerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {selectedCourse?.title}
              </Text>
              <TouchableOpacity onPress={() => setViewerModalVisible(false)}>
                <Text style={{ fontSize: 18, color: colors.primary }}>✕</Text>
              </TouchableOpacity>
            </View>
            {selectedCourse && (
              <View style={{ gap: 12 }}>
                <Text style={{ color: colors.textSecondary }}>
                  Instructor: {selectedCourse.instructor} • {selectedCourse.modules_count ?? selectedCourse.lessons ?? 0} Modules
                </Text>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                  Current Progress: {selectedCourse.progress_percent ?? selectedCourse.progress ?? 0}%
                </Text>
                {!selectedCourse.is_enrolled ? (
                  <TouchableOpacity
                    disabled={actionBusy}
                    onPress={() => handleEnroll(selectedCourse.id)}
                    style={[styles.openButton, { backgroundColor: colors.primary, paddingVertical: 12, alignItems: 'center' }]}
                  >
                    <Text style={styles.openButtonText}>{actionBusy ? 'Enrolling...' : 'Enroll in Course'}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    disabled={actionBusy || Number(selectedCourse.progress_percent ?? selectedCourse.progress ?? 0) >= 100}
                    onPress={() => handleAdvanceProgress(selectedCourse)}
                    style={[
                      styles.openButton,
                      {
                        backgroundColor: Number(selectedCourse.progress_percent ?? selectedCourse.progress ?? 0) >= 100 ? '#10B981' : colors.primary,
                        paddingVertical: 12,
                        alignItems: 'center',
                      },
                    ]}
                  >
                    <Text style={styles.openButtonText}>
                      {Number(selectedCourse.progress_percent ?? selectedCourse.progress ?? 0) >= 100
                        ? 'Course Completed ✓'
                        : actionBusy
                          ? 'Updating...'
                          : 'Complete Next Module (+25%)'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterContainer: { padding: 16, borderBottomWidth: 1, gap: 10 },
  searchInput: { height: 42, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 15 },
  filterGroup: { flexDirection: 'row', gap: 8 },
  filterButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  filterButtonText: { fontSize: 12, fontWeight: '600' },
  coursesList: { flex: 1, padding: 16 },
  courseCard: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  courseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 10 },
  courseTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  courseSubject: { fontSize: 13 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  typeText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%' },
  courseFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  courseDate: { fontSize: 12, flex: 1 },
  openButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  openButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  centerBox: { paddingVertical: 48, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalContent: { borderRadius: 16, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', flex: 1, marginRight: 12 },
});
