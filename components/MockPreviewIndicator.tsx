/**
 * Development-Only Mock Preview Mode Indicator & Persona Switcher
 * Floating non-intrusive badge showing environment status, multi-role persona switcher, and domain contexts
 * Strictly hidden in production builds
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import {
  isMockPreviewEnabled,
  resolveMockBackendUrl,
  resetMockPreviewAuth,
  switchMockPersona,
  returnToDemoRoleSelector,
  MOCK_PERSONAS,
  MockPersonaConfig,
} from '@/contexts/mockPreviewBootstrap';
import { RoleRouteExplorer } from '@/components/RoleRouteExplorer';

export const MockPreviewIndicator: React.FC = () => {
  const router = useRouter();
  const { refreshAuthSession } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [showRouteExplorer, setShowRouteExplorer] = useState(false);
  const [activeBaseUrl, setActiveBaseUrl] = useState<string>('Detecting...');
  const [activePersonaId, setActivePersonaId] = useState<string>('admin');
  const [activeUser, setActiveUser] = useState<any>(null);

  const isEnabled = isMockPreviewEnabled();

  useEffect(() => {
    if (!isEnabled) return;
    async function loadInfo() {
      const url = (await AsyncStorage.getItem('base_url')) || resolveMockBackendUrl();
      const currentPersona = (await AsyncStorage.getItem('mock_persona_id')) || 'admin';
      const storedUserData = await AsyncStorage.getItem('user_data');
      setActiveBaseUrl(url);
      setActivePersonaId(currentPersona);
      if (storedUserData) {
        try {
          setActiveUser(JSON.parse(storedUserData));
        } catch {}
      }
    }
    loadInfo();
  }, [expanded, isEnabled]);

  if (!isEnabled) {
    return null;
  }

  const handleSelectPersona = async (persona: MockPersonaConfig) => {
    await switchMockPersona(persona.id);
    await refreshAuthSession(persona.id);
    setActivePersonaId(persona.id);
    setExpanded(false);
    const destination = persona.defaultLandingRoute || '/';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = destination;
    } else {
      router.replace(destination as any);
    }
  };

  const handleReturnToDemoSelector = async () => {
    await returnToDemoRoleSelector();
    setExpanded(false);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = '/auth/login';
    } else {
      router.replace('/auth/login');
    }
  };

  const handleResync = async () => {
    await resetMockPreviewAuth();
    setExpanded(false);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = '/';
    } else {
      router.replace('/(tabs)');
    }
  };

  const currentPersona = MOCK_PERSONAS.find((p) => p.id === activePersonaId) || MOCK_PERSONAS[0];

  return (
    <>
      {/* Floating Pill Badge */}
      <TouchableOpacity
        style={styles.pillContainer}
        onPress={() => setExpanded(true)}
        activeOpacity={0.8}
        accessibilityLabel="Mock Preview Mode Active"
      >
        <View style={styles.pillBadge}>
          <Text style={styles.pillDot}>⚡</Text>
          <Text style={styles.pillText}>
            {currentPersona.badge.split(' ')[0]} {currentPersona.role.toUpperCase()}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Info & Persona Switcher Modal */}
      <Modal
        visible={expanded}
        transparent
        animationType="fade"
        onRequestClose={() => setExpanded(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setExpanded(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>⚡ MOCK PREVIEW PERSONAS</Text>
                <Text style={styles.modalSubtitle}>Switch roles & test domain isolation</Text>
              </View>
              <TouchableOpacity onPress={() => setExpanded(false)}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Current Active Persona Banner */}
            <View style={styles.activeBanner}>
              <Text style={styles.activeLabel}>CURRENT ACTIVE PERSONA:</Text>
              <Text style={styles.activeName}>
                {activeUser?.first_name || currentPersona.name.split(' ')[0]} {activeUser?.last_name || ''} ({currentPersona.badge})
              </Text>
              <Text style={styles.activeMeta}>
                🏢 {currentPersona.organization.name} • {currentPersona.branch.name}
              </Text>
              <Text style={styles.activeMeta}>
                🌐 Domain: {currentPersona.organization.domain}
              </Text>
              <Text style={styles.activeMeta}>
                ⚡ API Endpoint: {activeBaseUrl}
              </Text>
              <TouchableOpacity
                style={styles.browseRoutesBannerBtn}
                onPress={() => {
                  setExpanded(false);
                  setShowRouteExplorer(true);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.browseRoutesBannerText}>
                  🗺️ Browse Permitted Routes ({currentPersona.role}) →
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>SELECT PERSONA TO PREVIEW:</Text>
            <ScrollView style={styles.personasScroll} showsVerticalScrollIndicator={false}>
              {MOCK_PERSONAS.map((p) => {
                const isSelected = p.id === activePersonaId;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.personaCard,
                      isSelected && styles.personaCardActive,
                    ]}
                    onPress={() => handleSelectPersona(p)}
                  >
                    <View style={styles.personaRow}>
                      <Text style={styles.personaBadge}>{p.badge}</Text>
                      {isSelected && <Text style={styles.activeTag}>ACTIVE</Text>}
                    </View>
                    <Text style={styles.personaName}>{p.name}</Text>
                    <Text style={styles.personaTitle}>{p.title}</Text>
                    <Text style={styles.personaOrg}>
                      {p.organization.name} ({p.branch.name})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.returnSelectorBtn} onPress={handleReturnToDemoSelector}>
                <Text style={styles.returnSelectorBtnText}>🚪 Return to Demo Selector</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resyncBtn} onPress={handleResync}>
                <Text style={styles.resyncBtnText}>🔄 Reset Admin</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.dismissBtn} onPress={() => setExpanded(false)}>
                <Text style={styles.dismissBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Role Route Explorer Modal */}
      <RoleRouteExplorer
        visible={showRouteExplorer}
        persona={currentPersona}
        onClose={() => setShowRouteExplorer(false)}
        onSelectRoute={(route) => {
          setShowRouteExplorer(false);
          router.push(route as any);
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'web' ? 16 : 85,
    right: 16,
    zIndex: 999999,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderColor: '#38BDF8',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pillDot: {
    fontSize: 12,
    marginRight: 4,
  },
  pillText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 20,
    borderColor: '#334155',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomColor: '#1E293B',
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
  modalTitle: {
    color: '#38BDF8',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modalSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    color: '#94A3B8',
    fontSize: 18,
    padding: 4,
  },
  activeBanner: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderColor: '#38BDF8',
    borderLeftWidth: 3,
  },
  activeLabel: {
    color: '#38BDF8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  activeName: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  activeMeta: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  personasScroll: {
    maxHeight: 280,
  },
  personaCard: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderColor: '#334155',
    borderWidth: 1,
  },
  personaCardActive: {
    borderColor: '#38BDF8',
    backgroundColor: '#0369A120',
  },
  personaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  personaBadge: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
  activeTag: {
    backgroundColor: '#38BDF8',
    color: '#0F172A',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  personaName: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  personaTitle: {
    color: '#94A3B8',
    fontSize: 11,
  },
  personaOrg: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 4,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 10,
    borderTopColor: '#1E293B',
    borderTopWidth: 1,
    gap: 6,
  },
  browseRoutesBannerBtn: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 10,
    alignItems: 'center',
  },
  browseRoutesBannerText: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 12,
  },
  returnSelectorBtn: {
    backgroundColor: '#334155',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  returnSelectorBtnText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 11,
  },
  resyncBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resyncBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  dismissBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissBtnText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 12,
  },
});
