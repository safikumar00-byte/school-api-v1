
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  secondaryActionText?: string;
  onSecondaryAction?: () => void;
  onResetFilters?: () => void;
  style?: any;
  testID?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = '📋',
  title,
  description,
  actionText,
  onAction,
  secondaryActionText,
  onSecondaryAction,
  onResetFilters,
  style,
  testID = 'empty-state',
}) => {
  const { colors } = useTheme();

  const effectiveActionText = actionText || (onResetFilters ? 'Reset Filters' : undefined);
  const effectiveOnAction = onAction || onResetFilters;

  return (
    <View style={[styles.container, style]} testID={testID}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {description && (
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {description}
        </Text>
      )}
      <View style={styles.buttonGroup}>
        {effectiveActionText && effectiveOnAction && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={effectiveOnAction}
            testID={`${testID}-action-button`}
            accessibilityRole="button"
            accessibilityLabel={effectiveActionText}
          >
            <Text style={[styles.actionButtonText, { color: colors.onPrimary }]}>
              {effectiveActionText}
            </Text>
          </TouchableOpacity>
        )}
        {secondaryActionText && onSecondaryAction && (
          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={onSecondaryAction}
            testID={`${testID}-secondary-button`}
            accessibilityRole="button"
            accessibilityLabel={secondaryActionText}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.textPrimary }]}>
              {secondaryActionText}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    minHeight: 240,
  },
  icon: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    maxWidth: 300,
  },
  buttonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
