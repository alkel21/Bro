/**
 * Supabase client + helpers.
 *
 * The app does NOT have its own backend; instead it uses Supabase
 * as a serverless data + realtime layer. Authentication is handled
 * separately by KeyAuth — Supabase here is anonymous-read access
 * (configure RLS on the project to permit only what you need).
 *
 * Required tables (see README for SQL):
 *   - app_stats(id, metric, value, updated_at)
 *   - activity(id, user_id, username, type, message, created_at)
 *   - users(id, username, role, status, last_seen, created_at)
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

import type { ActivityEntry, AppStat, SupabaseUserRow } from '@/types';

function readConfig(): { url: string; anonKey: string } {
  const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
  return {
    url:
      process.env.EXPO_PUBLIC_SUPABASE_URL ??
      extra.EXPO_PUBLIC_SUPABASE_URL ??
      '',
    anonKey:
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
      extra.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
      '',
  };
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (client) return client;
  const { url, anonKey } = readConfig();
  if (!url || !anonKey) {
    if (__DEV__) {
      console.warn(
        '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY — running in mock mode.'
      );
    }
    return null;
  }
  client = createClient(url, anonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

/** ---------- Stats ---------- */

export async function fetchStats(): Promise<AppStat[]> {
  const sb = getSupabase();
  if (!sb) return mockStats();
  const { data, error } = await sb.from('app_stats').select('*').limit(20);
  if (error) {
    if (__DEV__) console.warn('[supabase] fetchStats failed:', error.message);
    return mockStats();
  }
  return (data ?? []) as AppStat[];
}

export async function incrementStat(metric: string, by = 1): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  // Best-effort fire-and-forget. RLS may block this for non-admins, which is fine.
  await sb.rpc('increment_stat', { p_metric: metric, p_by: by }).then(({ error }) => {
    if (error && __DEV__) console.warn('[supabase] incrementStat failed:', error.message);
  });
}

/** ---------- Activity ---------- */

export async function fetchActivity(limit = 30): Promise<ActivityEntry[]> {
  const sb = getSupabase();
  if (!sb) return mockActivity();
  const { data, error } = await sb
    .from('activity')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    if (__DEV__) console.warn('[supabase] fetchActivity failed:', error.message);
    return mockActivity();
  }
  return (data ?? []) as ActivityEntry[];
}

export async function logActivity(
  entry: Omit<ActivityEntry, 'id' | 'created_at'>
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.from('activity').insert(entry).then(({ error }) => {
    if (error && __DEV__) console.warn('[supabase] logActivity failed:', error.message);
  });
}

/** ---------- Users (admin) ---------- */

export async function fetchUsers(): Promise<SupabaseUserRow[]> {
  const sb = getSupabase();
  if (!sb) return mockUsers();
  const { data, error } = await sb.from('users').select('*').limit(100);
  if (error) {
    if (__DEV__) console.warn('[supabase] fetchUsers failed:', error.message);
    return mockUsers();
  }
  return (data ?? []) as SupabaseUserRow[];
}

export async function setUserStatus(id: string, status: 'active' | 'banned'): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { error } = await sb.from('users').update({ status }).eq('id', id);
  if (error && __DEV__) console.warn('[supabase] setUserStatus failed:', error.message);
  return !error;
}

/** ---------- Realtime subscriptions ---------- */

export function subscribeStats(onChange: () => void): () => void {
  const sb = getSupabase();
  if (!sb) return () => undefined;
  const channel = sb
    .channel('public:app_stats')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_stats' }, onChange)
    .subscribe();
  return () => {
    sb.removeChannel(channel);
  };
}

export function subscribeActivity(onInsert: (entry: ActivityEntry) => void): () => void {
  const sb = getSupabase();
  if (!sb) return () => undefined;
  const channel = sb
    .channel('public:activity')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'activity' },
      (payload) => onInsert(payload.new as ActivityEntry)
    )
    .subscribe();
  return () => {
    sb.removeChannel(channel);
  };
}

/** ---------- Mocks (used when Supabase isn't configured yet) ---------- */

function mockStats(): AppStat[] {
  const now = new Date().toISOString();
  return [
    { id: '1', metric: 'live_users', value: 142, updated_at: now },
    { id: '2', metric: 'logins_success', value: 8423, updated_at: now },
    { id: '3', metric: 'logins_failed', value: 312, updated_at: now },
    { id: '4', metric: 'api_calls', value: 154_882, updated_at: now },
  ];
}

function mockActivity(): ActivityEntry[] {
  const base = Date.now();
  const make = (
    i: number,
    type: ActivityEntry['type'],
    username: string,
    message: string
  ): ActivityEntry => ({
    id: `mock-${i}`,
    user_id: null,
    username,
    type,
    message,
    created_at: new Date(base - i * 1000 * 60 * Math.random() * 5).toISOString(),
  });
  return [
    make(1, 'login', 'devuser', 'Login from Berlin, DE'),
    make(2, 'api_call', 'devuser', 'Called /v1/generate'),
    make(3, 'login_fail', 'unknown', 'Bad license key'),
    make(4, 'register', 'newcomer', 'New account registered'),
    make(5, 'admin_action', 'admin', 'Banned user spammer42'),
    make(6, 'logout', 'devuser', 'Session ended'),
  ];
}

function mockUsers(): SupabaseUserRow[] {
  const now = new Date().toISOString();
  return [
    {
      id: '1',
      username: 'devuser',
      role: 'user',
      status: 'active',
      last_seen: now,
      created_at: now,
    },
    {
      id: '2',
      username: 'admin',
      role: 'admin',
      status: 'active',
      last_seen: now,
      created_at: now,
    },
    {
      id: '3',
      username: 'spammer42',
      role: 'user',
      status: 'banned',
      last_seen: null,
      created_at: now,
    },
  ];
}
