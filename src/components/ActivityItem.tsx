import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { ActivityEntry } from '@/types';
import { formatRelative } from '@/utils/format';

const TYPE_META: Record<
  ActivityEntry['type'],
  { tone: 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'neutral'; icon: string }
> = {
  login: { tone: 'success', icon: '→' },
  logout: { tone: 'neutral', icon: '←' },
  login_fail: { tone: 'danger', icon: '!' },
  api_call: { tone: 'info', icon: '∿' },
  admin_action: { tone: 'warning', icon: '⚙' },
  register: { tone: 'primary', icon: '+' },
};

const TONE_TO_COLOR_KEY = {
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
  primary: 'primary',
  neutral: 'textSecondary',
} as const;

export const ActivityItem: React.FC<{ entry: ActivityEntry }> = ({ entry }) => {
  const { colors, typography, spacing, radius } = useTheme();
  const meta = TYPE_META[entry.type] ?? TYPE_META.api_call;
  const colorKey = TONE_TO_COLOR_KEY[meta.tone];
  const color = colors[colorKey];

  return (
    <View
      style={[
        styles.row,
        {
          paddingVertical: spacing.md,
          borderBottomColor: colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: `${color}22`,
            borderRadius: radius.pill,
          },
        ]}
      >
        <Text style={{ color, fontSize: 14, fontWeight: '700' }}>{meta.icon}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={{ color: colors.textPrimary, ...typography.bodyStrong }}>
          {entry.username ?? 'system'}
        </Text>
        <Text
          numberOfLines={1}
          style={{ color: colors.textSecondary, ...typography.small, marginTop: 2 }}
        >
          {entry.message}
        </Text>
      </View>
      <Text style={{ color: colors.textMuted, ...typography.small }}>
        {formatRelative(entry.created_at)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
