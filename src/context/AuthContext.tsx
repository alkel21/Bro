/**
 * AuthContext — global auth state powered by KeyAuth + AsyncStorage.
 *
 * On boot:
 *   1. `bootstrap()` calls `keyauth.init()`.
 *   2. If a previous AuthUser is in AsyncStorage we hydrate it and call
 *      `keyauth.check()` to confirm the session is still valid. If it is
 *      not, we silently fall back to the login screen.
 *
 * Login / register methods accept either user/password or license-only
 * flows and write back into AsyncStorage so the next launch is instant.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { KeyAuthError, buildAuthUser, keyauth } from '@/api/keyauth';
import { logActivity } from '@/api/supabase';
import type { AuthUser, LicenseStatus } from '@/types';
import { getDeviceInfo } from '@/utils/device';
import { StorageKeys, getItem, removeItem, setItem } from '@/utils/storage';

interface AuthContextValue {
  ready: boolean;
  loading: boolean;
  user: AuthUser | null;
  error: string | null;
  licenseStatus: LicenseStatus;
  bootstrap: () => Promise<void>;
  loginWithPassword: (username: string, password: string) => Promise<boolean>;
  loginWithLicense: (key: string) => Promise<boolean>;
  register: (
    username: string,
    password: string,
    license: string,
    email?: string
  ) => Promise<boolean>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function deriveLicenseStatus(user: AuthUser | null): LicenseStatus {
  if (!user) return 'unknown';
  if (user.subscription?.toLowerCase().includes('ban')) return 'banned';
  const expiry = Number(user.expiry);
  if (!expiry) return 'active';
  return expiry * 1000 > Date.now() ? 'active' : 'expired';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persistUser = useCallback(async (next: AuthUser | null) => {
    setUser(next);
    if (next) {
      await setItem(StorageKeys.authUser, next);
    } else {
      await removeItem(StorageKeys.authUser);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setReady(false);
    setError(null);
    try {
      const initRes = await keyauth.init();
      if (!initRes.success) {
        // Initialization failure usually means bad credentials. Surface, but
        // still allow the user to attempt login (the login call will fail
        // again with the same error which is more actionable).
        setError(initRes.message || 'Failed to initialise KeyAuth');
      }

      const cached = await getItem<AuthUser>(StorageKeys.authUser);
      const cachedSession = await getItem<string>(StorageKeys.session);
      if (cached && cachedSession) {
        keyauth.hydrateSession(cachedSession);
        try {
          const check = await keyauth.check();
          if (check.success) {
            setUser(cached);
          } else {
            await removeItem(StorageKeys.authUser);
            await removeItem(StorageKeys.session);
          }
        } catch {
          await removeItem(StorageKeys.authUser);
          await removeItem(StorageKeys.session);
        }
      }
    } catch (e) {
      const msg = e instanceof KeyAuthError ? e.message : 'Bootstrap failed.';
      setError(msg);
    } finally {
      setReady(true);
    }
  }, []);

  const loginWithPassword = useCallback<AuthContextValue['loginWithPassword']>(
    async (username, password) => {
      setLoading(true);
      setError(null);
      try {
        const device = await getDeviceInfo();
        const res = await keyauth.login(username, password, device.hwid);
        if (!res.success) {
          setError(res.message);
          await logActivity({
            user_id: null,
            username,
            type: 'login_fail',
            message: res.message,
          });
          return false;
        }
        const built = buildAuthUser(res, { hwid: device.hwid });
        if (built) {
          await persistUser(built);
          if (keyauth.session) {
            await setItem<string>(StorageKeys.session, keyauth.session);
          }
          await logActivity({
            user_id: null,
            username: built.username,
            type: 'login',
            message: `Login OK (${device.platform})`,
          });
        }
        return Boolean(built);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [persistUser]
  );

  const loginWithLicense = useCallback<AuthContextValue['loginWithLicense']>(
    async (key) => {
      setLoading(true);
      setError(null);
      try {
        const device = await getDeviceInfo();
        const res = await keyauth.license(key, device.hwid);
        if (!res.success) {
          setError(res.message);
          await logActivity({
            user_id: null,
            username: null,
            type: 'login_fail',
            message: res.message,
          });
          return false;
        }
        const built = buildAuthUser(res, { licenseKey: key, hwid: device.hwid });
        if (built) {
          await persistUser(built);
          if (keyauth.session) {
            await setItem<string>(StorageKeys.session, keyauth.session);
          }
          await logActivity({
            user_id: null,
            username: built.username,
            type: 'login',
            message: `License login (${device.platform})`,
          });
        }
        return Boolean(built);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [persistUser]
  );

  const register = useCallback<AuthContextValue['register']>(
    async (username, password, license, email) => {
      setLoading(true);
      setError(null);
      try {
        const device = await getDeviceInfo();
        const res = await keyauth.register(username, password, license, device.hwid, email);
        if (!res.success) {
          setError(res.message);
          return false;
        }
        const built = buildAuthUser(res, { licenseKey: license, hwid: device.hwid });
        if (built) {
          await persistUser(built);
          if (keyauth.session) {
            await setItem<string>(StorageKeys.session, keyauth.session);
          }
          await logActivity({
            user_id: null,
            username: built.username,
            type: 'register',
            message: 'New account registered',
          });
        }
        return Boolean(built);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [persistUser]
  );

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      const username = user?.username ?? null;
      await keyauth.logout().catch(() => undefined);
      await removeItem(StorageKeys.session);
      await persistUser(null);
      if (username) {
        await logActivity({
          user_id: null,
          username,
          type: 'logout',
          message: 'User logged out',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [persistUser, user?.username]);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const res = await keyauth.check();
      if (!res.success) {
        await logout();
      }
    } catch {
      // Network errors should not log the user out automatically.
    }
  }, [logout, user]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      loading,
      user,
      error,
      licenseStatus: deriveLicenseStatus(user),
      bootstrap,
      loginWithPassword,
      loginWithLicense,
      register,
      logout,
      refresh,
    }),
    [
      bootstrap,
      error,
      loading,
      loginWithLicense,
      loginWithPassword,
      logout,
      ready,
      refresh,
      register,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
