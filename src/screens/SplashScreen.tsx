import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

export const AppSplashScreen: React.FC = () => {
  const { colors, typography, radius } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <LinearGradient
        colors={[`${colors.primary}33`, 'transparent']}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.logo,
          {
            backgroundColor: colors.primary,
            borderRadius: radius.lg,
          },
        ]}
      >
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>K</Text>
      </View>
      <Text
        style={{
          color: colors.textPrimary,
          ...typography.h1,
          marginTop: 16,
        }}
      >
        KeyAuth SaaS
      </Text>
      <ActivityIndicator
        color={colors.primary}
        style={{ marginTop: 24 }}
        size="large"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
