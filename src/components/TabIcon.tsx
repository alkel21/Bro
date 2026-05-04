import React from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

interface TabIconProps {
  name: 'dashboard' | 'stats' | 'admin' | 'profile';
  focused: boolean;
}

const GLYPH: Record<TabIconProps['name'], string> = {
  dashboard: '◐',
  stats: '⌁',
  admin: '⚙',
  profile: '◉',
};

export const TabIcon: React.FC<TabIconProps> = ({ name, focused }) => {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Text
        style={{
          fontSize: 22,
          color: focused ? colors.primary : colors.textMuted,
          textShadowColor: focused ? `${colors.primary}66` : 'transparent',
          textShadowRadius: 8,
        }}
      >
        {GLYPH[name]}
      </Text>
    </View>
  );
};
