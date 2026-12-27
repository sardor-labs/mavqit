import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export type NativeAlarmMode = 'alarm' | 'prayer' | 'reminder' | 'checkin';

export interface NativeAlarmSpec {
  id: string;
  timestamp: number;
  title: string;
  body: string;
  soundName: string;
  mode: NativeAlarmMode;
  vibrate: boolean;
  loop: boolean;
  fullScreen: boolean;
}

export interface NativeCheckinEntry {
  dateKey: string;
  prayerKey: string;
  status: 'yes' | 'no';
}

interface MavqitAlarmNativeModule {
  isAvailable(): boolean;
  scheduleAlarm(spec: NativeAlarmSpec): Promise<boolean>;
  cancelAlarm(id: string): Promise<boolean>;
  cancelAllAlarms(): Promise<boolean>;
  stopRinging(): Promise<boolean>;
  getScheduledAlarms(): Promise<NativeAlarmSpec[]>;
  getPendingCheckins(): Promise<string>;
  clearPendingCheckins(): Promise<boolean>;
}

const NativeMavqitAlarm =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<MavqitAlarmNativeModule>('MavqitAlarm')
    : null;

export function isNativeAlarmAvailable(): boolean {
  if (Platform.OS !== 'android' || !NativeMavqitAlarm) return false;
  try {
    return Boolean(NativeMavqitAlarm.isAvailable());
  } catch {
    return false;
  }
}

export async function scheduleNativeAlarm(spec: NativeAlarmSpec): Promise<boolean> {
  if (!NativeMavqitAlarm) return false;
  return NativeMavqitAlarm.scheduleAlarm(spec);
}

export async function cancelNativeAlarm(id: string): Promise<boolean> {
  if (!NativeMavqitAlarm) return false;
  return NativeMavqitAlarm.cancelAlarm(id);
}

export async function cancelAllNativeAlarms(): Promise<boolean> {
  if (!NativeMavqitAlarm) return false;
  return NativeMavqitAlarm.cancelAllAlarms();
}

export async function stopRingingAlarm(): Promise<boolean> {
  if (!NativeMavqitAlarm) return false;
  return NativeMavqitAlarm.stopRinging();
}

export async function getScheduledNativeAlarms(): Promise<NativeAlarmSpec[]> {
  if (!NativeMavqitAlarm) return [];
  try {
    return await NativeMavqitAlarm.getScheduledAlarms();
  } catch {
    return [];
  }
}

export async function consumeNativeCheckins(): Promise<NativeCheckinEntry[]> {
  if (!NativeMavqitAlarm) return [];
  try {
    const raw = await NativeMavqitAlarm.getPendingCheckins();
    const parsed = JSON.parse(raw) as unknown;
    await NativeMavqitAlarm.clearPendingCheckins();
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NativeCheckinEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as NativeCheckinEntry).dateKey === 'string' &&
        typeof (item as NativeCheckinEntry).prayerKey === 'string' &&
        ((item as NativeCheckinEntry).status === 'yes' ||
          (item as NativeCheckinEntry).status === 'no')
    );
  } catch {
    return [];
  }
}
