import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useLibraryResources } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

export default function LibraryResourcesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [busyId, setBusyId] = useState<number | null>(null);

  const { data: resources, loading, error, refetch } = useLibraryResources();

  const subjects = useMemo(() => {
    const set = new Set<string>(['all']);
    resources.forEach((r: any) => {
      const cat = r.category || r.subject;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [resources]);

  const types = useMemo(() => {
    const set = new Set<string>(['all']);
    resources.forEach((r: any) => {
      if (r.type) set.add(r.type);
    });
    return Array.from(set);
  }, [resources]);

  const filteredResources = useMemo(() => {
    return resources.filter((resource: any) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (resource.title || '').toLowerCase().includes(q) ||
        (resource.author || '').toLowerCase().includes(q) ||
        (resource.category || resource.subject || '').toLowerCase().includes(q);
      const matchesType = filterType === 'all' || (resource.type || 'Book').toLowerCase() === filterType.toLowerCase();
      const matchesSubject =
        filterSubject === 'all' || (resource.category || resource.subject || '').toLowerCase() === filterSubject.toLowerCase();
      return matchesSearch && matchesType && matchesSubject;
    });
  }, [resources, searchQuery, filterType, filterSubject]);

  const handleBorrowToggle = async (item: any) => {
    try {
      setBusyId(item.id);
      if (item.borrowed_by_me) {
        await apiService.returnLibraryResource(item.id);
      } else {
        await apiService.borrowLibraryResource(item.id);
      }
      await refetch();
    } catch (err: any) {
      Alert.alert('Notice', err?.response?.data?.detail || 'Could not update checkout status');
    } finally {
      setBusyId(null);
    }
  };

  const renderResourceCard = ({ item }: { item: any }) => {
    const availableCount = Number(item.available_copies ?? item.available ?? 0);
    const totalCount = Number(item.total_copies ?? availableCount ?? 1);
    const isBorrowed = Boolean(item.borrowed_by_me);
    const badgeColor = isBorrowed ? '#2196F3' : availableCount > 0 ? '#4CAF50' : '#F44336';
    const badgeText = isBorrowed ? 'BORROWED BY YOU' : availableCount > 0 ? 'AVAILABLE' : 'CHECKED OUT';

    return (
      <View style={[styles.resourceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <View style={styles.resourceInfo}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
            <Text style={[styles.author, { color: colors.textSecondary }]}>by {item.author}</Text>
            <Text style={[styles.details, { color: colors.textSecondary }]}>
              {item.category || item.subject} • {item.location_rack || item.type || 'Physical Copy'}
            </Text>
          </View>
          <View style={styles.statusContainer}>
            <View style={[styles.statusBadge, { backgroundColor: badgeColor }]}>
              <Text style={styles.statusText}>{badgeText}</Text>
            </View>
            <Text style={[styles.copies, { color: colors.textSecondary }]}>
              {availableCount}/{totalCount} available
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.borrowButton,
            {
              backgroundColor: isBorrowed ? '#FF9800' : availableCount > 0 ? colors.primary : colors.border,
              opacity: busyId === item.id ? 0.6 : 1,
            },
          ]}
          disabled={busyId === item.id || (!isBorrowed && availableCount <= 0)}
          onPress={() => handleBorrowToggle(item)}
        >
          <Text style={styles.borrowButtonText}>
            {busyId === item.id ? 'Updating...' : isBorrowed ? 'Return Copy' : 'Borrow Resource'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Library Resources"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />
      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={styles.searchContainer}>
        <TextInput
          style={[styles.searchInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.surface }]}
          placeholder="Search books, authors, subjects..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            <Text style={[styles.filterLabel, { color: colors.textPrimary }]}>Format:</Text>
            {types.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.filterButton,
                  { backgroundColor: filterType === type ? colors.primary : 'transparent', borderColor: colors.border },
                ]}
                onPress={() => setFilterType(type)}
              >
                <Text style={[styles.filterButtonText, { color: filterType === type ? '#FFFFFF' : colors.textSecondary }]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            <Text style={[styles.filterLabel, { color: colors.textPrimary }]}>Subject:</Text>
            {subjects.map((subject) => (
              <TouchableOpacity
                key={subject}
                style={[
                  styles.filterButton,
                  { backgroundColor: filterSubject === subject ? colors.primary : 'transparent', borderColor: colors.border },
                ]}
                onPress={() => setFilterSubject(subject)}
              >
                <Text style={[styles.filterButtonText, { color: filterSubject === subject ? '#FFFFFF' : colors.textSecondary }]}>
                  {subject}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {loading && resources.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={{ color: '#EF4444', marginBottom: 12 }}>{error}</Text>
          <TouchableOpacity onPress={refetch} style={[styles.borrowButton, { backgroundColor: colors.primary, paddingHorizontal: 18 }]}>
            <Text style={styles.borrowButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredResources}
          renderItem={renderResourceCard}
          keyExtractor={(item) => String(item.id)}
          style={styles.resourceList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text style={{ color: colors.textSecondary }}>No library resources match your filter</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchContainer: { padding: 16, paddingBottom: 8 },
  searchInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  filtersContainer: { paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  filterLabel: { fontSize: 13, fontWeight: '600' },
  filterButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  filterButtonText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  resourceList: { flex: 1, paddingHorizontal: 16 },
  resourceCard: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  resourceInfo: { flex: 1, marginRight: 12 },
  title: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  author: { fontSize: 13, marginBottom: 4 },
  details: { fontSize: 12 },
  statusContainer: { alignItems: 'flex-end' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, marginBottom: 6 },
  statusText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  copies: { fontSize: 11 },
  borrowButton: { paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  borrowButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
});
