/**
 * Legacy _mock route redirect
 * Redirects legacy /_mock/staff-payroll to canonical /finance/staff-payroll
 * Preserves query parameters and avoids redirect loops via router.replace
 */

import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function MockStaffPayrollRedirect() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    const hasParams = Object.keys(params).length > 0;
    router.replace(hasParams ? { pathname: '/finance/staff-payroll', params: params as any } : '/finance/staff-payroll');
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="small" color="#2563EB" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
