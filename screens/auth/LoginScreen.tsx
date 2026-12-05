
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Image } from 'react-native';
import {
  MOCK_PERSONAS,
  MockPersonaConfig,
  isMockPreviewEnabled,
  switchMockPersona,
  resolveMockBackendUrl,
} from '@/contexts/mockPreviewBootstrap';
import { getTenantLookupBaseUrl, normalizeBaseUrl } from '@/api/appConfig';
import { RoleRouteExplorer } from '@/components/RoleRouteExplorer';


export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedPersonaLoading, setSelectedPersonaLoading] = useState<string | null>(null);
  const [routeExplorerPersona, setRouteExplorerPersona] = useState<MockPersonaConfig | null>(null);
  const [demoExpanded, setDemoExpanded] = useState(true);
  const router = useRouter();
  const { login } = useAuth();
  const { colors } = useTheme();
  const [errors, setErrors] = useState({});
  // const navigation = useNavigation();

  const handleSelectDemoPersona = async (persona: MockPersonaConfig) => {
    if (selectedPersonaLoading) return;
    setSelectedPersonaLoading(persona.id);
    try {
      await switchMockPersona(persona.id);
      const targetBaseUrl = resolveMockBackendUrl();
      const storedUserData = await AsyncStorage.getItem('user_data');
      if (storedUserData) {
        await login(persona.token, JSON.parse(storedUserData), targetBaseUrl);
      }
      const destination = persona.defaultLandingRoute || '/';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.href = destination;
      } else {
        router.replace(destination as any);
      }
    } catch (err) {
      console.error('Failed to select demo persona:', err);
      Alert.alert('Demo Login Failed', 'Could not initialize demo persona session.');
    } finally {
      setSelectedPersonaLoading(null);
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      // Step 1: Validate email to resolve tenant base URL (or hosted/local demo server)
      const isMock = isMockPreviewEnabled();
      const mockApiUrl = resolveMockBackendUrl();
      const validateTarget = `${getTenantLookupBaseUrl()}/api/organisations/validate-email/`;

      const validateResponse = await fetch(
        validateTarget,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        }
      );

      if (!validateResponse.ok) {
        throw new Error('Invalid organization or email domain');
      }

      const validateData = await validateResponse.json();
      const baseUrl = isMock && mockApiUrl
        ? mockApiUrl
        : normalizeBaseUrl(validateData.url);

      // Step 2: Store base URL
      await AsyncStorage.setItem('base_url', baseUrl);

      // Step 3: Login with username/password
      const loginResponse = await fetch(`${baseUrl}/api/get-token/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: email,
          password: password,
        }),
      });

      const loginData = await loginResponse.json();

      if (!loginResponse.ok) {
        throw new Error(loginData.detail || loginData.error || 'Login failed');
      }

      // Step 4: Construct user object
      const userData = {
        id: loginData.user_id,
        email: loginData.email,
        username: loginData.username || email,
        role: loginData.role || 'Admin',
        ...(loginData.user_type ? { user_type: loginData.user_type } : {}),
        ...(loginData.organization ? { organization: loginData.organization } : {}),
        ...(loginData.branch ? { branch: loginData.branch } : {}),
        is_superuser: loginData.is_superuser,
        is_staff: loginData.is_staff,
        is_active: loginData.is_active,
      };

      // Step 5: Store token, user and mark onboarding complete
      await AsyncStorage.setItem('auth_token', loginData.token);
      await AsyncStorage.setItem('user_data', JSON.stringify(userData));
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');

      // Step 6: Update auth context (replace `login` with your context function)
      await login(loginData.token, userData, baseUrl);

      // Step 7: Navigate to redirector
      router.replace('/auth/redirector');

    } catch (error) {
      console.error('Login error:', error);
      setErrors({
        general:
          error instanceof Error
            ? error.message
            : 'Login failed. Please try again.',
      });
      Alert.alert('Login Failed', (error as any)?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            {/* Header */}
            <View style={styles.header}>
              <Image
                source={require('../../assets/images/icon.png')}
                style={styles.logoImg}
              />
              {/* <Text style={styles.logo}>📚</Text> */}
              <Text style={[styles.title, { color: colors.primary }]}>VisionariesAI</Text>
              <Text style={[styles.subtitle, { color: colors.primary }]}>School System</Text>
              <Text style={[styles.description, { color: colors.textSecondary }]}>
                Sign in to access your school management portal
              </Text>
            </View>

            {/* Login Form */}
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Email Address</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  placeholder="Enter your organization email"
                  placeholderTextColor={colors.placeholder}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Password</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.placeholder}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                style={[styles.loginButton, { backgroundColor: colors.primary }, loading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.loginButtonText}>Sign In</Text>
                )}
              </TouchableOpacity>

            </View>

            {/* Explore Demo Access (Local Dev Preview & Explicit Public Demo Builds Only) */}
            {isMockPreviewEnabled() && (
              <View style={[styles.demoSection, { borderTopColor: colors.border }]}>
                <TouchableOpacity
                  style={styles.demoHeaderToggle}
                  onPress={() => setDemoExpanded(!demoExpanded)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.demoHeading, { color: colors.textPrimary }]}>⚡ Explore Demo Access</Text>
                    <Text style={[styles.demoSubtitle, { color: colors.textSecondary }]}>
                      Choose a user role to preview the application and its role-specific features.
                    </Text>
                  </View>
                  <Text style={[styles.demoToggleIcon, { color: colors.textSecondary }]}>{demoExpanded ? '▲' : '▼'}</Text>
                </TouchableOpacity>

                {demoExpanded && (
                  <View style={styles.personaGrid}>
                    {MOCK_PERSONAS.map((p) => {
                      const isPersonaLoading = selectedPersonaLoading === p.id;
                      return (
                        <View
                          key={p.id}
                          style={[
                            styles.personaCard,
                            { backgroundColor: colors.surface, borderColor: colors.border },
                          ]}
                        >
                          <View style={styles.personaCardHeader}>
                            <Text style={[styles.personaBadge, { color: colors.textPrimary }]}>{p.badge}</Text>
                            <View style={[styles.roleTag, { backgroundColor: colors.statusInfoBg }]}>
                              <Text style={[styles.roleTagText, { color: colors.info }]}>{p.role.toUpperCase()}</Text>
                            </View>
                          </View>

                          <Text style={[styles.personaName, { color: colors.textPrimary }]}>{p.name}</Text>
                          <Text style={[styles.personaTitle, { color: colors.textSecondary }]}>{p.title}</Text>
                          <Text style={[styles.personaContext, { color: colors.textSecondary }]}>
                            🏢 {p.organization.name} • {p.branch.name}
                          </Text>
                          <Text style={[styles.personaDesc, { color: colors.textSecondary }]}>
                            {p.accessibleSummary || 'Access role-specific features and modules.'}
                          </Text>

                          <View style={styles.personaActions}>
                            <TouchableOpacity
                              testID={`preview-btn-${p.id}`}
                              style={[
                                styles.previewButton,
                                { backgroundColor: colors.primary },
                                isPersonaLoading && styles.previewButtonLoading,
                              ]}
                              onPress={() => handleSelectDemoPersona(p)}
                              disabled={Boolean(selectedPersonaLoading)}
                              activeOpacity={0.8}
                            >
                              {isPersonaLoading ? (
                                <ActivityIndicator color="#FFFFFF" size="small" />
                              ) : (
                                <Text style={styles.previewButtonText}>Preview as {p.role}</Text>
                              )}
                            </TouchableOpacity>

                            <TouchableOpacity
                              testID={`routes-btn-${p.id}`}
                              style={[
                                styles.routesButton,
                                { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border },
                              ]}
                              onPress={() => setRouteExplorerPersona(p)}
                              activeOpacity={0.7}
                            >
                              <Text style={[styles.routesButtonText, { color: colors.textPrimary }]}>🗺️ Routes</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* Help Text */}
            <View style={styles.helpSection}>
              <Text style={[styles.helpText, { color: colors.textSecondary }]}>
                Need help? Contact your school administrator
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.primary }]}>VisionariesAI Labs PVT. LTD.</Text>
        <Text style={[styles.versionText, { color: colors.textSecondary }]}>Version 1.0.0</Text>
      </View>

      {routeExplorerPersona && (
        <RoleRouteExplorer
          visible={Boolean(routeExplorerPersona)}
          persona={routeExplorerPersona}
          onClose={() => setRouteExplorerPersona(null)}
          onSelectRoute={async (route) => {
            await handleSelectDemoPersona(routeExplorerPersona);
            router.push(route as any);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    fontSize: 64,
    marginBottom: 16,
  },
  logoImg: {
    width: 120,
    height: 120,
    resizeMode: 'contain',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4A90E2',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#4A90E2',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
    color: '#111827',
  },
  loginButton: {
    backgroundColor: '#4A90E2',
    height: 50,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  helpSection: {
    marginTop: 32,
    alignItems: 'center',
  },
  helpText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  footerText: {
    color: '#4A90E2',
    fontSize: 12,
    opacity: 0.8,
    marginBottom: 4,
  },
  versionText: {
    color: '#4A90E2',
    fontSize: 10,
    opacity: 0.6,
  },
  demoSection: {
    marginTop: 28,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  demoHeaderToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  demoHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  demoSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 18,
  },
  demoToggleIcon: {
    fontSize: 16,
    color: '#64748B',
    paddingLeft: 8,
  },
  personaGrid: {
    gap: 12,
  },
  personaCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  personaCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  personaBadge: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  roleTag: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284C7',
  },
  personaName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  personaTitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 4,
  },
  personaContext: {
    fontSize: 11,
    color: '#475569',
    marginBottom: 6,
  },
  personaDesc: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
    marginBottom: 12,
  },
  personaActions: {
    flexDirection: 'row',
    gap: 8,
  },
  previewButton: {
    flex: 1,
    backgroundColor: '#0284C7',
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewButtonLoading: {
    opacity: 0.7,
  },
  previewButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  routesButton: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routesButtonText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '600',
  },
});
