import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  fetchActivity,
  fetchUsers,
  setUserStatus,
  subscribeActivity,
} from '@/api/supabase';
import { ActivityItem } from '@/components/ActivityItem';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import type { ActivityEntry, SupabaseUserRow } from '@/types';
import { formatRelative } from '@/utils/format';

export const AdminScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const { user } = useAuth();
  const [users, setUsers] = useState<SupabaseUserRow[]>([]);
  const [logs, setLogs] = useState<ActivityEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  const reload = useCallback(async () => {
    const [u, a] = await Promise.all([fetchUsers(), fetchActivity(50)]);
    setUsers(u);
    setLogs(a);
  }, []);

  useEffect(() => {
    void reload();
    const unsub = subscribeActivity((entry) => {
      setLogs((prev) => [entry, ...prev].slice(0, 50));
    });
    return unsub;
  }, [reload]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const toggleBan = useCallback(async (row: SupabaseUserRow) => {
    setBusyId(row.id);
    const next = row.status === 'banned' ? 'active' : 'banned';
    const ok = await setUserStatus(row.id, next);
    setBusyId(null);
    if (!ok) {
      // Optimistic UI update so the demo still feels responsive even when
      // Supabase isn't connected yet.
      setUsers((prev) =>
        prev.map((u) => (u.id === row.id ? { ...u, status: next } : u))
      );
      Alert.alert(
        'Mock action',
        `Backend not configured — locally toggled "${row.username}" to ${next}.`
      );
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === row.id ? { ...u, status: next } : u))
    );
  }, []);

  if (!isAdmin) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
        <StatusBar style="light" />
        <ScreenHeader
          title="Admin"
          subtitle="This area requires the admin role on your KeyAuth subscription."
        />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card variant="outline" padding="lg">
            <Text style={{ color: colors.textSecondary, ...typography.body }}>
              Your current role is{' '}
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                {user?.role ?? 'guest'}
              </Text>
              . Switch your KeyAuth subscription label to{' '}
              <Text style={{ color: colors.primary, fontWeight: '700' }}>admin</Text>{' '}
              to unlock this screen.
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <ScreenHeader
          title="Admin"
          subtitle="Manage users · view logs · monitor health"
        />

        {/* Quick stats */}
        <View
          style={{
            flexDirection: 'row',
            paddingHorizontal: spacing.lg,
            gap: spacing.md,
          }}
        >
          <Card variant="elevated" padding="md" style={{ flex: 1 }}>
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.caption,
                textTransform: 'uppercase',
              }}
            >
              Users
            </Text>
            <Text
              style={{
                color: colors.textPrimary,
                ...typography.h1,
                marginTop: 2,
              }}
            >
              {users.length}
            </Text>
          </Card>
          <Card variant="elevated" padding="md" style={{ flex: 1 }}>
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.caption,
                textTransform: 'uppercase',
              }}
            >
              Banned
            </Text>
            <Text
              style={{
                color: colors.danger,
                ...typography.h1,
                marginTop: 2,
              }}
            >
              {users.filter((u) => u.status === 'banned').length}
            </Text>
          </Card>
        </View>

        {/* User table */}
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <Text
            style={{
              color: colors.textPrimary,
              ...typography.h2,
              marginBottom: spacing.md,
            }}
          >
            Users
          </Text>
          <Card padding="none">
            {users.map((row, idx) => (
              <View
                key={row.id}
                style={[
                  styles.userRow,
                  {
                    borderBottomColor: colors.border,
                    borderBottomWidth:
                      idx === users.length - 1 ? 0 : StyleSheet.hairlineWidth,
                    paddingHorizontal: spacing.lg,
                    paddingVertical: spacing.md,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text
                      style={{
                        color: colors.textPrimary,
                        ...typography.bodyStrong,
                      }}
                    >
                      {row.username}
                    </Text>
                    <Badge
                      label={row.role}
                      tone={row.role === 'admin' ? 'primary' : 'neutral'}
                    />
                    <Badge
                      label={row.status}
                      tone={row.status === 'banned' ? 'danger' : 'success'}
                    />
                  </View>
                  <Text
                    style={{
                      color: colors.textMuted,
                      ...typography.small,
                      marginTop: 4,
                    }}
                  >
                    Last seen {formatRelative(row.last_seen)}
                  </Text>
                </View>
                <Button
                  title={row.status === 'banned' ? 'Unban' : 'Ban'}
                  size="sm"
                  variant={row.status === 'banned' ? 'secondary' : 'danger'}
                  loading={busyId === row.id}
                  onPress={() => void toggleBan(row)}
                />
              </View>
            ))}
          </Card>
        </View>

        {/* Logs viewer */}
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <Text
            style={{
              color: colors.textPrimary,
              ...typography.h2,
              marginBottom: spacing.md,
            }}
          >
            Logs
          </Text>
          <Card padding="none" style={{ paddingHorizontal: spacing.lg }}>
            {logs.length === 0 ? (
              <View style={{ padding: spacing.lg }}>
                <Text style={{ color: colors.textMuted, ...typography.small }}>
                  No log entries yet.
                </Text>
              </View>
            ) : (
              logs.map((log) => <ActivityItem key={log.id} entry={log} />)
            )}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
