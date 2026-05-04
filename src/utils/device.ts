/**
 * Device fingerprinting helpers.
 *
 * KeyAuth requires a stable HWID per device. On native we use
 * `expo-application` getAndroidId / getIosIdForVendorAsync. On web we
 * fall back to a randomly generated UUID persisted in AsyncStorage.
 */
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { StorageKeys, getItem, setItem } from './storage';

export interface DeviceInfo {
  hwid: string;
  brand: string | null;
  modelName: string | null;
  osName: string | null;
  osVersion: string | null;
  platform: typeof Platform.OS;
}

async function generatePersistentHwid(): Promise<string> {
  const stored = await getItem<string>(StorageKeys.hwid);
  if (stored) return stored;
  const fresh = Crypto.randomUUID();
  await setItem<string>(StorageKeys.hwid, fresh);
  return fresh;
}

export async function getDeviceInfo(): Promise<DeviceInfo> {
  let hwid: string | null = null;

  try {
    if (Platform.OS === 'android') {
      hwid = Application.getAndroidId();
    } else if (Platform.OS === 'ios') {
      hwid = await Application.getIosIdForVendorAsync();
    }
  } catch {
    hwid = null;
  }

  if (!hwid) hwid = await generatePersistentHwid();

  return {
    hwid,
    brand: Device.brand,
    modelName: Device.modelName,
    osName: Device.osName,
    osVersion: Device.osVersion,
    platform: Platform.OS,
  };
}

/** Mask a license key for display — keeps first/last 4 chars. */
export function maskLicense(key: string | undefined | null): string {
  if (!key) return '••••-••••-••••-••••';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return trimmed.replace(/.(?=.{2})/g, '•');
  return `${trimmed.slice(0, 4)}-••••-••••-${trimmed.slice(-4)}`;
}
