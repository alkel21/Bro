import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';

interface BadgeProps {
  label: string;
  tone?: Tone;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ label, tone = 'neutral', style }) => {
  const { colors, radius, typography } = useTheme();

  const map: Record<Tone, { bg: string; fg: string }> = {
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.infoSoft, fg: colors.info },
    primary: { bg: colors.primarySoft, fg: colors.primary },
    neutral: { bg: colors.bgElevated, fg: colors.textSecondary },
  };
  const c = map[tone];

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: c.bg,
          borderRadius: radius.pill,
        },
        style,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text
        style={{
          color: c.fg,
          ...typography.caption,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
});
