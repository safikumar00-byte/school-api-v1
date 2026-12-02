import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SkeletonBase } from './SkeletonBase';

export interface SkeletonFormProps {
  fields?: number;
  hasButton?: boolean;
  style?: ViewStyle;
}

export const SkeletonForm: React.FC<SkeletonFormProps> = ({
  fields = 4,
  hasButton = true,
  style,
}) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: fields }).map((_, i) => (
        <View key={i} style={styles.fieldGroup}>
          <SkeletonBase width="35%" height={14} borderRadius={4} style={{ marginBottom: 8 }} />
          <SkeletonBase
            width="100%"
            height={48}
            borderRadius={10}
            style={{ borderColor: colors.border }}
          />
        </View>
      ))}

      {hasButton && (
        <SkeletonBase
          width="100%"
          height={52}
          borderRadius={12}
          style={{ marginTop: 12 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  fieldGroup: {
    marginBottom: 18,
  },
});
