import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  VictoryArea,
  VictoryAxis,
  VictoryBar,
  VictoryChart,
  VictoryGroup,
  VictoryLabel,
} from 'victory-native';

import { fetchStats, subscribeStats } from '@/api/supabase';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useTheme } from '@/context/ThemeContext';
import type { AppStat } from '@/types';
import { compactNumber } from '@/utils/format';

const SCREEN_WIDTH = Dimensions.get('window').width;

function buildSeries(seed: number, length = 12): { x: string; y: number }[] {
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  return Array.from({ length }, (_, i) => ({
    x: months[i % 12],
    y: Math.max(0, Math.round(seed * (0.5 + 0.5 * Math.sin(i / 1.6 + seed)))),
  }));
}

export const StatsScreen: React.FC = () => {
  const { colors, spacing, typography, radius } = useTheme();
  const [stats, setStats] = useState<AppStat[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    const next = await fetchStats();
    setStats(next);
  }, []);

  useEffect(() => {
    void reload();
    const unsub = subscribeStats(() => void reload());
    return unsub;
  }, [reload]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const success = stats.find((s) => s.metric === 'logins_success')?.value ?? 0;
  const failed = stats.find((s) => s.metric === 'logins_failed')?.value ?? 0;
  const apiCalls = stats.find((s) => s.metric === 'api_calls')?.value ?? 0;

  const trend = useMemo(() => buildSeries(Math.max(success / 12, 50)), [success]);
  const apiTrend = useMemo(() => buildSeries(Math.max(apiCalls / 12, 80)), [apiCalls]);
  const fails = useMemo(() => buildSeries(Math.max(failed / 12, 5), 7), [failed]);

  const chartTheme = useMemo(
    () => ({
      axis: {
        style: {
          axis: { stroke: colors.border },
          tickLabels: { fill: colors.textMuted, fontSize: 10 },
          grid: { stroke: colors.border, strokeDasharray: '2,4' },
        },
      },
    }),
    [colors]
  );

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
        <ScreenHeader title="Statistics" subtitle="Realtime metrics across all sessions" />

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
          {/* Logins area chart */}
          <Card variant="elevated" padding="md">
            <View style={styles.chartHeader}>
              <View>
                <Text
                  style={{
                    color: colors.textSecondary,
                    ...typography.caption,
                    textTransform: 'uppercase',
                  }}
                >
                  Logins success
                </Text>
                <Text
                  style={{
                    color: colors.textPrimary,
                    ...typography.h1,
                    marginTop: 2,
                  }}
                >
                  {compactNumber(success)}
                </Text>
              </View>
              <View
                style={[
                  styles.tag,
                  { backgroundColor: colors.successSoft, borderRadius: radius.pill },
                ]}
              >
                <Text style={{ color: colors.success, ...typography.smallStrong }}>+12%</Text>
              </View>
            </View>
            <VictoryChart
              width={SCREEN_WIDTH - spacing.lg * 2 - spacing.lg}
              height={200}
              padding={{ top: 12, bottom: 28, left: 36, right: 12 }}
            >
              <VictoryAxis style={chartTheme.axis.style} />
              <VictoryAxis dependentAxis style={chartTheme.axis.style} />
              <VictoryArea
                data={trend}
                style={{
                  data: {
                    fill: `${colors.primary}55`,
                    stroke: colors.primary,
                    strokeWidth: 2,
                  },
                }}
                interpolation="monotoneX"
              />
            </VictoryChart>
          </Card>

          {/* API calls grouped bars */}
          <Card variant="elevated" padding="md">
            <View style={styles.chartHeader}>
              <View>
                <Text
                  style={{
                    color: colors.textSecondary,
                    ...typography.caption,
                    textTransform: 'uppercase',
                  }}
                >
                  API usage
                </Text>
                <Text
                  style={{
                    color: colors.textPrimary,
                    ...typography.h1,
                    marginTop: 2,
                  }}
                >
                  {compactNumber(apiCalls)}
                </Text>
              </View>
              <View
                style={[
                  styles.tag,
                  { backgroundColor: colors.accentSoft, borderRadius: radius.pill },
                ]}
              >
                <Text style={{ color: colors.accent, ...typography.smallStrong }}>+8%</Text>
              </View>
            </View>
            <VictoryChart
              width={SCREEN_WIDTH - spacing.lg * 2 - spacing.lg}
              height={200}
              padding={{ top: 12, bottom: 28, left: 36, right: 12 }}
            >
              <VictoryAxis style={chartTheme.axis.style} />
              <VictoryAxis dependentAxis style={chartTheme.axis.style} />
              <VictoryGroup offset={10}>
                <VictoryBar
                  data={apiTrend}
                  style={{ data: { fill: colors.accent, width: 8 } }}
                  cornerRadius={{ topLeft: 4, topRight: 4 }}
                />
              </VictoryGroup>
            </VictoryChart>
          </Card>

          {/* Failed logins compact bars */}
          <Card variant="elevated" padding="md">
            <Text
              style={{
                color: colors.textSecondary,
                ...typography.caption,
                textTransform: 'uppercase',
              }}
            >
              Failed logins · last 7 days
            </Text>
            <Text
              style={{
                color: colors.textPrimary,
                ...typography.h1,
                marginTop: 2,
              }}
            >
              {compactNumber(failed)}
            </Text>
            <VictoryChart
              width={SCREEN_WIDTH - spacing.lg * 2 - spacing.lg}
              height={180}
              padding={{ top: 12, bottom: 28, left: 36, right: 12 }}
            >
              <VictoryAxis style={chartTheme.axis.style} />
              <VictoryAxis dependentAxis style={chartTheme.axis.style} />
              <VictoryBar
                data={fails}
                labels={({ datum }) => datum.y.toString()}
                labelComponent={
                  <VictoryLabel
                    dy={-6}
                    style={{ fill: colors.textMuted, fontSize: 9 }}
                  />
                }
                style={{ data: { fill: colors.danger, width: 14 } }}
                cornerRadius={{ topLeft: 4, topRight: 4 }}
              />
            </VictoryChart>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
