import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import type { LicenseStatus } from '@/types';
import { getDeviceInfo, maskLicense, type DeviceInfo } from '@/utils/device';
import { formatDate } from '@/utils/format';

const STATUS_TONE: Record<LicenseStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  active: 'success',
  expired: 'warning',
  banned: 'danger',
  unknown: 'neutral',
};

export const ProfileScreen: React.FC = () => {
  const { colors, spacing, typography, radius } = useTheme();
  const { user, licenseStatus, logout, loading } = useAuth();
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    let mounted = true;
    getDeviceInfo().then((d) => {
      if (mounted) setDevice(d);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const confirmLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  const rows: { label: string; value: string }[] = [
    { label: 'Username', value: user?.username ?? '—' },
    { label: 'Subscription', value: user?.subscription ?? '—' },
    { label: 'Role', value: user?.role ?? '—' },
    { label: 'IP', value: user?.ip ?? '—' },
    { label: 'Account created', value: formatDate(user?.createdAt ?? null) },
    { label: 'Last login', value: formatDate(user?.lastLogin ?? null) },
    { label: 'Subscription expiry', value: formatDate(user?.expiry ?? null) },
  ];

  const deviceRows: { label: string; value: string }[] = [
    { label: 'Platform', value: device?.platform ?? '—' },
    { label: 'Brand', value: device?.brand ?? '—' },
    { label: 'Model', value: device?.modelName ?? '—' },
    {
      label: 'OS',
      value:
        device?.osName && device?.osVersion
          ? `${device.osName} ${device.osVersion}`
          : '—',
    },
    { label: 'HWID', value: device?.hwid ?? user?.hwid ?? '—' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
        <ScreenHeader
          title="Profile"
          subtitle="Account, license and device information"
          trailing={<Badge label={licenseStatus} tone={STATUS_TONE[licenseStatus]} />}
        />

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
          {/* Avatar / hero */}
          <Card variant="elevated" padding="lg" style={{ alignItems: 'center' }}>
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radius.pill,
                  borderColor: colors.primary,
                },
              ]}
            >
              <Text
                style={{
                  color: colors.primary,
                  fontSize: 28,
                  fontWeight: '800',
                }}
              >
                {(user?.username ?? '?').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <Text
              style={{
                color: colors.textPrimary,
                ...typography.h1,
                marginTop: spacing.md,
              }}
            >
              {user?.username ?? 'Guest'}
            </Text>
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.small,
                marginTop: 2,
              }}
            >
              {user?.subscription ?? 'no-subscription'}
            </Text>
          </Card>

          {/* License key (masked) */}
          <Card variant="default" padding="lg">
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.caption,
                textTransform: 'uppercase',
              }}
            >
              License key
            </Text>
            <View style={styles.licenseRow}>
              <Text
                style={{
                  color: colors.textPrimary,
                  ...typography.bodyStrong,
                  letterSpacing: 1,
                }}
              >
                {revealed
                  ? user?.licenseKey ?? 'No license key bound'
                  : maskLicense(user?.licenseKey)}
              </Text>
              <Pressable onPress={() => setRevealed((v) => !v)}>
                <Text
                  style={{
                    color: colors.primary,
                    ...typography.smallStrong,
                  }}
                >
                  {revealed ? 'Hide' : 'Reveal'}
                </Text>
              </Pressable>
            </View>
          </Card>

          {/* Account info */}
          <Card padding="lg">
            <Text
              style={{
                color: colors.textPrimary,
                ...typography.h3,
                marginBottom: spacing.md,
              }}
            >
              Account
            </Text>
            {rows.map((r, i) => (
              <View
                key={r.label}
                style={[
                  styles.row,
                  {
                    borderBottomColor: colors.border,
                    borderBottomWidth:
                      i === rows.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <Text style={{ color: colors.textSecondary, ...typography.small }}>
                  {r.label}
                </Text>
                <Text
                  style={{ color: colors.textPrimary, ...typography.body }}
                  numberOfLines={1}
                >
                  {r.value}
                </Text>
              </View>
            ))}
          </Card>

          {/* Device info */}
          <Card padding="lg">
            <Text
              style={{
                color: colors.textPrimary,
                ...typography.h3,
                marginBottom: spacing.md,
              }}
            >
              Device
            </Text>
            {deviceRows.map((r, i) => (
              <View
                key={r.label}
                style={[
                  styles.row,
                  {
                    borderBottomColor: colors.border,
                    borderBottomWidth:
                      i === deviceRows.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <Text style={{ color: colors.textSecondary, ...typography.small }}>
                  {r.label}
                </Text>
                <Text
                  style={{ color: colors.textPrimary, ...typography.body }}
                  numberOfLines={1}
                >
                  {r.value}
                </Text>
              </View>
            ))}
          </Card>

          <Button
            title="Logout"
            variant="danger"
            fullWidth
            size="lg"
            loading={loading}
            onPress={confirmLogout}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  avatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  licenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
});
