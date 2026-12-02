/**
 * Access Denied Screen Component
 * Rendered when a user navigates directly to a route outside their authorized permissions
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

interface AccessDeniedScreenProps {
  route?: string;
  reason?: string;
}

export const AccessDeniedScreen: React.FC<AccessDeniedScreenProps> = ({
  route,
  reason,
}) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const handleReturnDashboard = () => {
    if (user) {
      router.replace('/' as any);
    } else {
      router.replace('/auth/login' as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.iconContainer}>
          <MaterialIcons name="security" size={64} color="#EF4444" />
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Access Restricted
        </Text>

        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          You do not have the required permissions to view this screen.
        </Text>

        {route && (
          <View style={[styles.routeBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.routeText, { color: colors.primary }]}>{route}</Text>
          </View>
        )}

        <View style={styles.userInfoBox}>
          <Text style={[styles.userLabel, { color: colors.textSecondary }]}>
            Signed in as:
          </Text>
          <Text style={[styles.userValue, { color: colors.textPrimary }]}>
            {user ? `${user.first_name || user.username || 'User'} (${user.role || 'Student'})` : 'Not signed in'}
          </Text>
          {user?.organization?.name && (
            <Text style={[styles.orgValue, { color: colors.textSecondary }]}>
              {user.organization.name}
            </Text>
          )}
        </View>

        {reason && (
          <Text style={styles.reasonText}>
            🔒 {reason}
          </Text>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={handleReturnDashboard}
            activeOpacity={0.8}
          >
            <MaterialIcons name={user ? "home" : "login"} size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.primaryButtonText}>{user ? "Return to Dashboard" : "Go to Login"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  routeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  routeText: {
    fontSize: 13,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  userInfoBox: {
    width: '100%',
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  userLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  userValue: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  orgValue: {
    fontSize: 12,
  },
  reasonText: {
    fontSize: 12,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  actions: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
