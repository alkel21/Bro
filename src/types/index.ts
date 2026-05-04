/**
 * Shared types across the app.
 */

export type Role = 'user' | 'admin';

export type LicenseStatus = 'active' | 'expired' | 'banned' | 'unknown';

export interface AuthUser {
  /** KeyAuth username */
  username: string;
  /** KeyAuth user IP */
  ip: string;
  /** KeyAuth subscription expiry (unix seconds, as string) */
  expiry: string;
  /** Subscription/role label from KeyAuth (e.g. "default", "admin", "premium") */
  subscription: string;
  /** Hardware ID assigned to the session */
  hwid: string;
  /** Last login timestamp (unix seconds) */
  lastLogin: string;
  /** Account creation timestamp (unix seconds) */
  createdAt: string;
  /** License key the user logged in with (kept masked client-side) */
  licenseKey?: string;
  /** Resolved role — 'admin' if KeyAuth subscription / role is admin, else 'user' */
  role: Role;
}

export interface ActivityEntry {
  id: string;
  user_id: string | null;
  username: string | null;
  type: 'login' | 'logout' | 'login_fail' | 'api_call' | 'admin_action' | 'register';
  message: string;
  created_at: string;
}

export interface AppStat {
  id: string;
  metric: string;
  value: number;
  updated_at: string;
}

export interface SupabaseUserRow {
  id: string;
  username: string;
  role: Role;
  status: 'active' | 'banned';
  last_seen: string | null;
  created_at: string;
}

export interface KeyAuthGenericResponse {
  success: boolean;
  message: string;
  [key: string]: unknown;
}

export interface KeyAuthInitResponse extends KeyAuthGenericResponse {
  sessionid?: string;
  newSession?: boolean;
  appinfo?: {
    numUsers: string;
    numKeys: string;
    app_ver: string;
    customer_panel_link?: string;
    onlineUsers: string;
  };
}

export interface KeyAuthLoginResponse extends KeyAuthGenericResponse {
  info?: {
    username: string;
    ip: string;
    hwid: string;
    createdate: string;
    lastlogin: string;
    subscriptions?: Array<{
      subscription: string;
      expiry: string;
      timeleft: number;
    }>;
  };
}
