import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  fetchActivity,
  fetchStats,
  subscribeActivity,
  subscribeStats,
} from '@/api/supabase';
import { ActivityItem } from '@/components/ActivityItem';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SparkLine } from '@/components/SparkLine';
import { StatCard } from '@/components/StatCard';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import type { ActivityEntry, AppStat, LicenseStatus } from '@/types';
import { formatDate } from '@/utils/format';

const STATUS_TONE: Record<LicenseStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  active: 'success',
  expired: 'warning',
  banned: 'danger',
  unknown: 'neutral',
};

function getMetric(stats: AppStat[], metric: string): number {
  return stats.find((s) => s.metric === metric)?.value ?? 0;
}

function generateSpark(seed: number): number[] {
  // Deterministic faux-trend used until live history is wired up.
  return Array.from({ length: 24 }, (_, i) =>
    Math.round(seed * (0.6 + 0.4 * Math.sin(i / 2 + seed)))
  );
}

export const DashboardScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const { user, licenseStatus, refresh } = useAuth();
  const [stats, setStats] = useState<AppStat[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    const [s, a] = await Promise.all([fetchStats(), fetchActivity(20)]);
    setStats(s);
    setActivity(a);
  }, []);

  useEffect(() => {
    void reload();
    const unsubStats = subscribeStats(() => {
      void fetchStats().then(setStats);
    });
    const unsubActivity = subscribeActivity((entry) => {
      setActivity((prev) => [entry, ...prev].slice(0, 30));
    });
    return () => {
      unsubStats();
      unsubActivity();
    };
  }, [reload]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([reload(), refresh()]);
    setRefreshing(false);
  }, [refresh, reload]);

  const liveUsers = getMetric(stats, 'live_users');
  const loginsSuccess = getMetric(stats, 'logins_success');
  const loginsFailed = getMetric(stats, 'logins_failed');
  const apiCalls = getMetric(stats, 'api_calls');

  const sparkData = useMemo(() => generateSpark(Math.max(liveUsers, 50)), [liveUsers]);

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
          title={`Welcome${user ? `, ${user.username}` : ''}`}
          subtitle={`Last login ${formatDate(user?.lastLogin ?? null)}`}
          trailing={
            <Badge
              label={licenseStatus}
              tone={STATUS_TONE[licenseStatus]}
            />
          }
        />

        {/* Hero card with live trend */}
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card variant="elevated" padding="lg">
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.caption,
                textTransform: 'uppercase',
              }}
            >
              Live users (24h)
            </Text>
            <View style={styles.heroRow}>
              <Text style={{ color: colors.textPrimary, ...typography.display }}>
                {liveUsers}
              </Text>
              <Badge label="LIVE" tone="success" />
            </View>
            <SparkLine data={sparkData} width={300} height={70} />
          </Card>
        </View>

        {/* KPI grid */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            paddingHorizontal: spacing.lg - spacing.xs,
            marginTop: spacing.lg,
          }}
        >
          {(
            [
              {
                label: 'Logins · Success',
                value: loginsSuccess,
                accent: 'success',
                hint: 'Last 30 days',
                delta: 12,
              },
              {
                label: 'Logins · Failed',
                value: loginsFailed,
                accent: 'danger',
                hint: 'Last 30 days',
                delta: -3,
              },
              {
                label: 'API Calls',
                value: apiCalls,
                accent: 'accent',
                hint: 'Total',
                delta: 8,
              },
              {
                label: 'License',
                value: licenseStatus.toUpperCase(),
                accent:
                  licenseStatus === 'active'
                    ? 'success'
                    : licenseStatus === 'banned'
                      ? 'danger'
                      : 'warning',
                hint: user?.subscription ?? 'default',
                delta: undefined,
              },
            ] as Array<{
              label: string;
              value: number | string;
              accent: 'success' | 'danger' | 'accent' | 'warning' | 'primary';
              hint: string;
              delta?: number;
            }>
          ).map((kpi) => (
            <View
              key={kpi.label}
              style={{ width: '50%', padding: spacing.xs }}
            >
              <StatCard
                label={kpi.label}
                value={kpi.value}
                accent={kpi.accent}
                hint={kpi.hint}
                delta={kpi.delta}
              />
            </View>
          ))}
        </View>

        {/* Activity feed */}
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <View style={styles.sectionHeader}>
            <Text style={{ color: colors.textPrimary, ...typography.h2 }}>
              Recent Activity
            </Text>
            <Text style={{ color: colors.textMuted, ...typography.small }}>
              Realtime
            </Text>
          </View>
          <Card padding="none" style={{ paddingHorizontal: spacing.lg }}>
            {activity.length === 0 ? (
              <View style={{ padding: spacing.lg }}>
                <Text style={{ color: colors.textMuted, ...typography.small }}>
                  No activity yet.
                </Text>
              </View>
            ) : (
              activity.map((a) => <ActivityItem key={a.id} entry={a} />)
            )}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
});
