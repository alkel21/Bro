import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  trailing,
}) => {
  const { colors, typography, spacing } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, ...typography.h1 }}>{title}</Text>
        {subtitle ? (
          <Text
            style={{
              color: colors.textSecondary,
              ...typography.small,
              marginTop: 4,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View>{trailing}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
});
