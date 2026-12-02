/**
 * Legacy _mock route redirect
 * Redirects legacy /_mock/student-marks to canonical /academics/student-marks
 * Preserves query parameters and avoids redirect loops via router.replace
 */

import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function MockStudentMarksRedirect() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    const hasParams = Object.keys(params).length > 0;
    router.replace(hasParams ? { pathname: '/academics/student-marks', params: params as any } : '/academics/student-marks');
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
