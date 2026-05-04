import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { compactNumber } from '@/utils/format';

import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: number | string;
  delta?: number; // positive = green, negative = red
  hint?: string;
  accent?: 'primary' | 'accent' | 'success' | 'warning' | 'danger';
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  delta,
  hint,
  accent = 'primary',
}) => {
  const { colors, typography, spacing } = useTheme();

  const accentMap = {
    primary: colors.primary,
    accent: colors.accent,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
  } as const;
  const c = accentMap[accent];

  const numericValue = typeof value === 'number' ? compactNumber(value) : value;

  return (
    <Card variant="elevated" padding="md" style={{ overflow: 'hidden' }}>
      <LinearGradient
        colors={[`${c}33`, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Text
        style={{
          color: colors.textSecondary,
          ...typography.caption,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: colors.textPrimary,
          ...typography.display,
          marginTop: spacing.xs,
        }}
      >
        {numericValue}
      </Text>

      <View style={styles.row}>
        {delta !== undefined ? (
          <Text
            style={{
              color: delta >= 0 ? colors.success : colors.danger,
              ...typography.smallStrong,
            }}
          >
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%
          </Text>
        ) : null}
        {hint ? (
          <Text
            style={{
              color: colors.textMuted,
              ...typography.small,
              marginLeft: delta !== undefined ? 8 : 0,
            }}
          >
            {hint}
          </Text>
        ) : null}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
});
