import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useExplore } from '@/hooks/useApi';

export default function ExploreScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { data, loading, error, refetch } = useExplore(searchQuery);

  const navigateItem = (route?: string) => {
    if (!route) return;
    router.push(route as any);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Explore Campus"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />
      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={[styles.searchBox, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[
            styles.searchInput,
            { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary },
          ]}
          placeholder="Search events, sports, courses, library..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} tintColor={colors.primary} />
        }
      >
        {loading && data.trending.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Text style={{ color: '#EF4444', marginBottom: 12 }}>{error}</Text>
            <TouchableOpacity onPress={refetch} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {searchQuery.trim().length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Search Results ({data.searchResults.length})
                </Text>
                {data.searchResults.length === 0 ? (
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    No matching campus items found for &quot;{searchQuery}&quot;
                  </Text>
                ) : (
                  data.searchResults.map((item, idx) => (
                    <TouchableOpacity
                      key={`${item.title}-${idx}`}
                      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                      onPress={() => navigateItem(item.route)}
                    >
                      <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                      <Text style={[styles.cardMeta, { color: colors.primary }]}>
                        {item.category || 'Campus'} • Tap to open →
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Trending on Campus</Text>
              {data.trending.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No trending items right now</Text>
              ) : (
                data.trending.map((item, idx) => (
                  <TouchableOpacity
                    key={`${item.title}-${idx}`}
                    style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => navigateItem(item.route)}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={[styles.cardTitle, { color: colors.textPrimary, flex: 1 }]}>{item.title}</Text>
                      {item.category && (
                        <View style={[styles.badge, { backgroundColor: colors.primary + '20' }]}>
                          <Text style={[styles.badgeText, { color: colors.primary }]}>{item.category}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>Tap to view details →</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recommended For You</Text>
              {data.recommendations.map((item, idx) => (
                <TouchableOpacity
                  key={`${item.title}-${idx}`}
                  style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => navigateItem(item.route)}
                >
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                  <Text style={[styles.cardMeta, { color: colors.primary }]}>
                    {item.category || 'Quick Link'} • Open →
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBox: { padding: 16, borderBottomWidth: 1 },
  searchInput: { height: 42, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 15 },
  content: { flex: 1, padding: 16 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  cardMeta: { fontSize: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  centerBox: { paddingVertical: 48, alignItems: 'center', justifyContent: 'center' },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  emptyText: { fontSize: 14, paddingVertical: 8 },
});
