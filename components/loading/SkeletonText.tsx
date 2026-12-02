import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { SkeletonBase } from './SkeletonBase';

export interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number;
  spacing?: number;
  width?: number | string;
  lastLineWidth?: number | string;
  style?: ViewStyle;
}

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 2,
  lineHeight = 14,
  spacing = 8,
  width = '100%',
  lastLineWidth = '60%',
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: lines }).map((_, index) => {
        const isLast = index === lines - 1;
        const currentWidth = isLast && lines > 1 ? lastLineWidth : width;
        return (
          <SkeletonBase
            key={index}
            width={currentWidth}
            height={lineHeight}
            borderRadius={lineHeight / 2}
            style={index > 0 ? { marginTop: spacing } : undefined}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
