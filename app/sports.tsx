import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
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
import { useSportsData } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

export default function SportsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'teams' | 'matches' | 'recommendations'>('teams');
  const [teamModalVisible, setTeamModalVisible] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamSport, setTeamSport] = useState('');
  const [teamSchedule, setTeamSchedule] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const canManage = Boolean(user?.is_staff || user?.is_superuser);
  const { teams, matches, recommendations, loading, error, refetch } = useSportsData();

  const handleJoinToggle = async (teamId: number) => {
    try {
      setBusyId(teamId);
      await apiService.joinSportsTeam(teamId);
      await refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Could not update team membership');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      Alert.alert('Validation Error', 'Team name is required.');
      return;
    }
    try {
      await apiService.createSportsTeam({
        name: teamName.trim(),
        sport: teamSport.trim() || 'Athletics',
        schedule: teamSchedule.trim() || 'Tue & Thu, 4:30 PM',
      });
      setTeamName('');
      setTeamSport('');
      setTeamSchedule('');
      setTeamModalVisible(false);
      await refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Could not create team');
    }
  };

  const handleCompleteMatch = async (match: any) => {
    try {
      await apiService.updateSportsMatch(match.id, { status: 'Completed', score: match.score || '2 - 1' });
      await refetch();
    } catch {
      Alert.alert('Error', 'Unable to update match status');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Sports & Athletics"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />
      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {(['teams', 'matches', 'recommendations'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && { borderBottomWidth: 2, borderBottomColor: colors.primary },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, { color: activeTab === tab ? colors.primary : colors.textSecondary }]}>
              {tab === 'teams' ? 'Teams' : tab === 'matches' ? 'Fixtures' : 'For You'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
      >
        {loading && teams.length === 0 ? (
          <View style={styles.centerBox}><ActivityIndicator size="large" color={colors.primary} /></View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Text style={{ color: '#EF4444', marginBottom: 10 }}>{error}</Text>
            <TouchableOpacity onPress={refetch} style={[styles.btn, { backgroundColor: colors.primary }]}>
              <Text style={styles.btnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : activeTab === 'teams' ? (
          <>
            {canManage && (
              <TouchableOpacity
                onPress={() => setTeamModalVisible(true)}
                style={[styles.btn, { backgroundColor: colors.primary, marginBottom: 14 }]}
              >
                <Text style={styles.btnText}>+ Create New Sports Team</Text>
              </TouchableOpacity>
            )}
            {teams.length === 0 ? (
              <View style={styles.centerBox}><Text style={{ color: colors.textSecondary }}>No teams listed</Text></View>
            ) : (
              teams.map((team: any) => (
                <View key={team.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{team.name}</Text>
                      <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>{team.sport}</Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                        Coach: {team.coach} • Members: {team.members_count ?? (Array.isArray(team.members) ? team.members.length : team.members ?? 0)}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                        Record: {team.wins ?? 0}W - {team.losses ?? 0}L {team.schedule ? `• ${team.schedule}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      disabled={busyId === team.id}
                      onPress={() => handleJoinToggle(team.id)}
                      style={[
                        styles.btn,
                        {
                          backgroundColor: team.is_member ? colors.surface : colors.primary,
                          borderWidth: team.is_member ? 1 : 0,
                          borderColor: colors.primary,
                        },
                      ]}
                    >
                      <Text style={[styles.btnText, { color: team.is_member ? colors.primary : '#FFFFFF' }]}>
                        {team.is_member ? 'Joined ✓' : 'Join'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        ) : activeTab === 'matches' ? (
          matches.length === 0 ? (
            <View style={styles.centerBox}><Text style={{ color: colors.textSecondary }}>No upcoming matches</Text></View>
          ) : (
            matches.map((match: any) => (
              <View key={match.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary, flex: 1 }]}>
                    {match.title || `${match.teamA || 'Home'} vs ${match.teamB || 'Away'}`}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: String(match.status).toLowerCase() === 'completed' ? '#10B98120' : '#2196F320' }]}>
                    <Text style={{ color: String(match.status).toLowerCase() === 'completed' ? '#10B981' : '#2196F3', fontSize: 11, fontWeight: '700' }}>
                      {String(match.status || 'Scheduled').toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
                  {match.notes || match.sport || 'Match'} • {match.date} at {match.time}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                  Venue: {match.location || match.venue || 'Main Ground'} {match.score ? `• Score: ${match.score}` : ''}
                </Text>
                {canManage && String(match.status).toLowerCase() !== 'completed' && (
                  <TouchableOpacity
                    onPress={() => handleCompleteMatch(match)}
                    style={[styles.btn, { backgroundColor: colors.primary, marginTop: 10, alignSelf: 'flex-start' }]}
                  >
                    <Text style={styles.btnText}>Record Result</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )
        ) : (
          recommendations.map((rec: any, idx: number) => (
            <View key={rec.id || idx} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>🏅 {rec.title || rec.activity}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>{rec.description || rec.reason}</Text>
              <Text style={{ color: colors.primary, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
                {rec.category ? `${rec.category} • ` : ''}{rec.schedule || rec.difficulty || ''}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={teamModalVisible} transparent animationType="slide" onRequestClose={() => setTeamModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 12 }]}>Create Sports Team</Text>
            <TextInput
              style={[styles.input, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Team Name"
              placeholderTextColor={colors.textSecondary}
              value={teamName}
              onChangeText={setTeamName}
            />
            <TextInput
              style={[styles.input, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Sport (Football, Basketball...)"
              placeholderTextColor={colors.textSecondary}
              value={teamSport}
              onChangeText={setTeamSport}
            />
            <TextInput
              style={[styles.input, { marginBottom: 14, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Practice Schedule"
              placeholderTextColor={colors.textSecondary}
              value={teamSchedule}
              onChangeText={setTeamSchedule}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setTeamModalVisible(false)}
                style={[styles.btn, { flex: 1, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreateTeam} style={[styles.btn, { flex: 1, backgroundColor: colors.primary }]}>
                <Text style={styles.btnText}>Create</Text>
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
  tabContainer: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 15, fontWeight: '600' },
  content: { flex: 1, padding: 16 },
  card: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: 'bold' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  btn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  centerBox: { paddingVertical: 48, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 16, padding: 20 },
  input: { height: 42, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 14 },
});
