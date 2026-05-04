/**
 * Thin AsyncStorage wrapper for typed key/value persistence.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@keyauth-saas:';

export const StorageKeys = {
  session: `${PREFIX}session`,
  authUser: `${PREFIX}authUser`,
  hwid: `${PREFIX}hwid`,
  themePref: `${PREFIX}themePref`,
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];

export async function setItem<T>(key: StorageKey, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getItem<T>(key: StorageKey): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function removeItem(key: StorageKey): Promise<void> {
  await AsyncStorage.removeItem(key);
}

export async function clearAll(): Promise<void> {
  await Promise.all(
    Object.values(StorageKeys).map((k) => AsyncStorage.removeItem(k))
  );
}
