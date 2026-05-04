import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

type Mode = 'license' | 'password' | 'register';

export const LoginScreen: React.FC = () => {
  const { colors, spacing, typography, radius } = useTheme();
  const { loginWithLicense, loginWithPassword, register, loading, error } = useAuth();
  const [mode, setMode] = useState<Mode>('license');
  const [licenseKey, setLicenseKey] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');

  const onSubmit = async () => {
    if (mode === 'license') {
      await loginWithLicense(licenseKey.trim());
    } else if (mode === 'password') {
      await loginWithPassword(username.trim(), password);
    } else {
      await register(
        username.trim(),
        password,
        licenseKey.trim(),
        email.trim() || undefined
      );
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[`${colors.primary}33`, 'transparent']}
        style={[StyleSheet.absoluteFill, { height: 400 }]}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.xxl,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center', marginBottom: spacing.xxl }}>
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
                marginTop: spacing.md,
              }}
            >
              KeyAuth SaaS
            </Text>
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.body,
                marginTop: 4,
              }}
            >
              Sign in to access your dashboard
            </Text>
          </View>

          <Card variant="elevated" padding="lg">
            {/* Mode tabs */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.bgElevated,
                borderRadius: radius.md,
                padding: 4,
                marginBottom: spacing.lg,
              }}
            >
              {(['license', 'password', 'register'] as Mode[]).map((m) => {
                const active = mode === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setMode(m)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: radius.sm,
                      backgroundColor: active ? colors.card : 'transparent',
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      style={{
                        color: active ? colors.textPrimary : colors.textSecondary,
                        ...typography.smallStrong,
                        textTransform: 'capitalize',
                      }}
                    >
                      {m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {(mode === 'password' || mode === 'register') && (
              <Input
                label="Username"
                placeholder="yourname"
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
              />
            )}

            {(mode === 'password' || mode === 'register') && (
              <Input
                label="Password"
                placeholder="••••••••"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            )}

            {(mode === 'license' || mode === 'register') && (
              <Input
                label="License Key"
                placeholder="XXXX-XXXX-XXXX-XXXX"
                autoCapitalize="characters"
                autoCorrect={false}
                value={licenseKey}
                onChangeText={setLicenseKey}
              />
            )}

            {mode === 'register' && (
              <Input
                label="Email (optional)"
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            )}

            {error ? (
              <View
                style={{
                  backgroundColor: colors.dangerSoft,
                  borderRadius: radius.sm,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                }}
              >
                <Text style={{ color: colors.danger, ...typography.small }}>{error}</Text>
              </View>
            ) : null}

            <Button
              title={
                mode === 'register'
                  ? 'Create account'
                  : mode === 'password'
                    ? 'Login'
                    : 'Continue with license'
              }
              onPress={onSubmit}
              loading={loading}
              fullWidth
              size="lg"
            />
          </Card>

          <Text
            style={{
              color: colors.textMuted,
              ...typography.small,
              textAlign: 'center',
              marginTop: spacing.xl,
            }}
          >
            Powered by KeyAuth + Supabase Realtime
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  logo: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
