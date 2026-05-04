/**
 * KeyAuth 1.3 API client.
 *
 * Docs: https://docs.keyauth.cc/api/
 *
 * The KeyAuth API exposes a single GET endpoint at `/api/{version}/` and
 * differentiates calls via the `type` query parameter (`init`, `login`,
 * `register`, `license`, `check`, `logout`, `log`, `ban`, ...).
 *
 * Notes:
 *  - Every call after `init` requires the `sessionid` returned by `init`.
 *  - HWID must be stable for a given user/device — see {@link utils/device}.
 *  - The KeyAuth response schema is `{ success: boolean, message: string, ... }`.
 */
import Constants from 'expo-constants';

import type {
  AuthUser,
  KeyAuthGenericResponse,
  KeyAuthInitResponse,
  KeyAuthLoginResponse,
  Role,
} from '@/types';

interface KeyAuthConfig {
  name: string;
  ownerid: string;
  version: string;
  apiVersion: string;
}

function readConfig(): KeyAuthConfig {
  const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
  return {
    name:
      process.env.EXPO_PUBLIC_KEYAUTH_NAME ??
      extra.EXPO_PUBLIC_KEYAUTH_NAME ??
      '',
    ownerid:
      process.env.EXPO_PUBLIC_KEYAUTH_OWNERID ??
      extra.EXPO_PUBLIC_KEYAUTH_OWNERID ??
      '',
    version:
      process.env.EXPO_PUBLIC_KEYAUTH_VERSION ??
      extra.EXPO_PUBLIC_KEYAUTH_VERSION ??
      '1.0',
    apiVersion:
      process.env.EXPO_PUBLIC_KEYAUTH_API_VERSION ??
      extra.EXPO_PUBLIC_KEYAUTH_API_VERSION ??
      '1.3',
  };
}

const ADMIN_LABELS = new Set(['admin', 'administrator', 'staff', 'owner']);

function resolveRole(subscription: string | undefined): Role {
  if (!subscription) return 'user';
  return ADMIN_LABELS.has(subscription.toLowerCase()) ? 'admin' : 'user';
}

class KeyAuthError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = 'KeyAuthError';
  }
}

export class KeyAuthClient {
  private sessionId: string | null = null;
  private initialized = false;
  private readonly config: KeyAuthConfig;

  constructor(config?: Partial<KeyAuthConfig>) {
    const base = readConfig();
    this.config = { ...base, ...config };
  }

  get baseUrl(): string {
    return `https://keyauth.win/api/${this.config.apiVersion}/`;
  }

  get hasCredentials(): boolean {
    return Boolean(this.config.name && this.config.ownerid);
  }

  get session(): string | null {
    return this.sessionId;
  }

  /**
   * Build a `application/x-www-form-urlencoded` POST request to KeyAuth.
   * KeyAuth tolerates GET, but POST avoids URL length limits and is the
   * style used in the official PHP/Python examples.
   */
  private async request<T extends KeyAuthGenericResponse>(
    params: Record<string, string | undefined>
  ): Promise<T> {
    if (!this.hasCredentials) {
      throw new KeyAuthError(
        'KeyAuth credentials missing — set EXPO_PUBLIC_KEYAUTH_NAME and EXPO_PUBLIC_KEYAUTH_OWNERID.'
      );
    }

    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) body.append(k, v);
    }
    body.append('name', this.config.name);
    body.append('ownerid', this.config.ownerid);

    const res = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
    });

    const text = await res.text();
    let json: T;
    try {
      json = JSON.parse(text) as T;
    } catch {
      throw new KeyAuthError(`Invalid response from KeyAuth: ${text.slice(0, 120)}`);
    }
    return json;
  }

  /** Required first call. Establishes a session id used by subsequent calls. */
  async init(): Promise<KeyAuthInitResponse> {
    const data = await this.request<KeyAuthInitResponse>({
      type: 'init',
      ver: this.config.version,
    });
    if (data.success && data.sessionid) {
      this.sessionId = data.sessionid;
      this.initialized = true;
    } else if (
      // KeyAuth returns this exact message when re-initializing on the same session.
      data.message === 'Application not found' ||
      data.message === 'invalid_ver'
    ) {
      throw new KeyAuthError(data.message);
    }
    return data;
  }

  private ensureInit(): void {
    if (!this.initialized || !this.sessionId) {
      throw new KeyAuthError('KeyAuth not initialised — call init() first.');
    }
  }

  /** Username + password login. */
  async login(username: string, password: string, hwid: string): Promise<KeyAuthLoginResponse> {
    this.ensureInit();
    return this.request<KeyAuthLoginResponse>({
      type: 'login',
      username,
      pass: password,
      hwid,
      sessionid: this.sessionId!,
    });
  }

  /** License-only login/register (the recommended flow for SaaS distribution). */
  async license(key: string, hwid: string): Promise<KeyAuthLoginResponse> {
    this.ensureInit();
    return this.request<KeyAuthLoginResponse>({
      type: 'license',
      key,
      hwid,
      sessionid: this.sessionId!,
    });
  }

  /** Register with username/password/license. */
  async register(
    username: string,
    password: string,
    license: string,
    hwid: string,
    email?: string
  ): Promise<KeyAuthLoginResponse> {
    this.ensureInit();
    return this.request<KeyAuthLoginResponse>({
      type: 'register',
      username,
      pass: password,
      key: license,
      hwid,
      sessionid: this.sessionId!,
      ...(email ? { email } : {}),
    });
  }

  /** Check that the current session is still authenticated. */
  async check(): Promise<KeyAuthGenericResponse> {
    this.ensureInit();
    return this.request<KeyAuthGenericResponse>({
      type: 'check',
      sessionid: this.sessionId!,
    });
  }

  /** Sends a log entry to the KeyAuth dashboard. */
  async log(message: string, pcuser?: string): Promise<KeyAuthGenericResponse> {
    this.ensureInit();
    return this.request<KeyAuthGenericResponse>({
      type: 'log',
      message,
      pcuser: pcuser ?? 'mobile',
      sessionid: this.sessionId!,
    });
  }

  /** Invalidate the current session. */
  async logout(): Promise<KeyAuthGenericResponse> {
    if (!this.sessionId) {
      return { success: true, message: 'no-active-session' };
    }
    const res = await this.request<KeyAuthGenericResponse>({
      type: 'logout',
      sessionid: this.sessionId,
    });
    this.sessionId = null;
    this.initialized = false;
    return res;
  }

  /** Restore a previously-saved sessionid (e.g. after auto-login). */
  hydrateSession(sessionid: string): void {
    this.sessionId = sessionid;
    this.initialized = true;
  }
}

/** Map a KeyAuth login/license response into an `AuthUser`. */
export function buildAuthUser(
  response: KeyAuthLoginResponse,
  options: { licenseKey?: string; hwid: string }
): AuthUser | null {
  if (!response.success || !response.info) return null;
  const sub = response.info.subscriptions?.[0];
  return {
    username: response.info.username,
    ip: response.info.ip,
    expiry: sub?.expiry ?? '0',
    subscription: sub?.subscription ?? 'default',
    hwid: response.info.hwid || options.hwid,
    lastLogin: response.info.lastlogin,
    createdAt: response.info.createdate,
    licenseKey: options.licenseKey,
    role: resolveRole(sub?.subscription),
  };
}

export const keyauth = new KeyAuthClient();
export { KeyAuthError };
