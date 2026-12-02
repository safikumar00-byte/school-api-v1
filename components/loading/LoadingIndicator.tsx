import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

export interface LoadingIndicatorProps {
  message?: string;
  size?: 'small' | 'large';
  color?: string;
  style?: ViewStyle;
  inline?: boolean;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  message,
  size = 'small',
  color,
  style,
  inline = false,
}) => {
  const { colors } = useTheme();
  const indicatorColor = color || colors.primary;

  if (inline) {
    return (
      <View style={[styles.inlineContainer, style]}>
        <ActivityIndicator size={size} color={indicatorColor} />
        {message ? (
          <Text style={[styles.inlineMessage, { color: colors.textSecondary }]}>
            {message}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.centeredContainer, style]}>
      <ActivityIndicator size={size} color={indicatorColor} />
      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {message}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  centeredContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  message: {
    fontSize: 14,
    marginTop: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  inlineMessage: {
    fontSize: 13,
    marginLeft: 8,
    fontWeight: '500',
  },
});
