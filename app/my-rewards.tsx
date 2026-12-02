import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRewards } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

export default function MyRewardsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'redeem' | 'leaderboard'>('overview');
  const [redeemingTitle, setRedeemingTitle] = useState<string | null>(null);

  const { data: rewards, loading, error, refetch } = useRewards();

  const handleRedeem = async (item: { title: string; cost: number }) => {
    try {
      setRedeemingTitle(item.title);
      await apiService.redeemReward(item);
      await refetch();
      Alert.alert('Redeemed!', `Successfully redeemed "${item.title}" for ${item.cost} pts.`);
    } catch (err: any) {
      Alert.alert('Redeem Failed', err?.response?.data?.detail || 'Insufficient reward points');
    } finally {
      setRedeemingTitle(null);
    }
  };

  const points = Number(rewards?.points_balance ?? rewards?.points ?? 0);
  const badges = Array.isArray(rewards?.badges) ? rewards.badges : [];
  const leaderboard = Array.isArray(rewards?.leaderboard) ? rewards.leaderboard : [];
  const history = Array.isArray(rewards?.history) ? rewards.history : [];
  const catalog = Array.isArray(rewards?.catalog) ? rewards.catalog : [];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="My Rewards"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />
      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      {/* Header Points Summary */}
      <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
        <Text style={styles.heroLevel}>{rewards?.level || 'Campus Achiever'}</Text>
        <Text style={styles.heroPoints}>{points} pts</Text>
        <Text style={styles.heroRank}>Campus Rank #{rewards?.rank ?? '-'}</Text>
      </View>

      {/* Tabs */}
      <View style={[styles.tabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {(['overview', 'redeem', 'leaderboard'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tabItem,
              activeTab === tab && { borderBottomWidth: 2, borderBottomColor: colors.primary },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={{ color: activeTab === tab ? colors.primary : colors.textSecondary, fontWeight: '600' }}>
              {tab === 'overview' ? 'Badges & Log' : tab === 'redeem' ? 'Redeem' : 'Leaderboard'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
      >
        {loading && !rewards ? (
          <View style={styles.centerBox}><ActivityIndicator size="large" color={colors.primary} /></View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Text style={{ color: '#EF4444', marginBottom: 12 }}>{error}</Text>
            <TouchableOpacity onPress={refetch} style={[styles.btn, { backgroundColor: colors.primary }]}>
              <Text style={styles.btnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : activeTab === 'overview' ? (
          <>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Earned Badges ({badges.length})</Text>
            {badges.map((b: any) => (
              <View key={b.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{b.icon} {b.name}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>{b.description}</Text>
                <Text style={{ color: colors.primary, fontSize: 11, marginTop: 4 }}>Earned {b.earned_on || b.earned_date}</Text>
              </View>
            ))}

            <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 12 }]}>Points Activity</Text>
            {history.length === 0 ? (
              <Text style={{ color: colors.textSecondary }}>No reward transactions recorded yet.</Text>
            ) : (
              history.map((h: any) => (
                <View key={h.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardTitle, { color: colors.textPrimary, flex: 1 }]}>{h.title}</Text>
                    <Text style={{ color: Number(h.points) >= 0 ? '#10B981' : '#EF4444', fontWeight: '700' }}>
                      {Number(h.points) >= 0 ? `+${h.points}` : h.points} pts
                    </Text>
                  </View>
                  <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 2 }}>{h.date}</Text>
                </View>
              ))
            )}
          </>
        ) : activeTab === 'redeem' ? (
          <>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Rewards Store</Text>
            {catalog.map((item: any) => {
              const affordable = points >= Number(item.cost || 0);
              return (
                <View key={item.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                        {item.category} • {item.cost} pts
                      </Text>
                    </View>
                    <TouchableOpacity
                      disabled={!affordable || redeemingTitle === item.title}
                      onPress={() => handleRedeem(item)}
                      style={[
                        styles.btn,
                        { backgroundColor: affordable ? colors.primary : colors.border },
                      ]}
                    >
                      <Text style={styles.btnText}>
                        {redeemingTitle === item.title ? 'Wait...' : affordable ? 'Redeem' : 'Need More'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        ) : (
          <>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Campus Leaderboard</Text>
            {leaderboard.map((entry: any) => (
              <View key={entry.rank} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                    #{entry.rank} {entry.name}
                  </Text>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>{entry.points} pts</Text>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{entry.department || 'Campus Member'}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroCard: { padding: 20, alignItems: 'center' },
  heroLevel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  heroPoints: { color: '#FFFFFF', fontSize: 32, fontWeight: 'bold', marginVertical: 4 },
  heroRank: { color: 'rgba(255,255,255,0.9)', fontSize: 13 },
  tabsRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tabItem: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  content: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 10 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 12 },
  centerBox: { paddingVertical: 48, alignItems: 'center' },
});
