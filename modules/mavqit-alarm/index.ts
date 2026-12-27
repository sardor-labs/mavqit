import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export type NativeAlarmMode = 'alarm' | 'prayer' | 'reminder';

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

interface MavqitAlarmNativeModule {
  isAvailable(): boolean;
  scheduleAlarm(
    id: string,
    timestamp: number,
    title: string,
    body: string,
    soundName: string,
    mode: string,
    vibrate: boolean,
    loop: boolean,
    fullScreen: boolean
  ): Promise<boolean>;
  cancelAlarm(id: string): Promise<boolean>;
  cancelAllAlarms(): Promise<boolean>;
  stopRinging(): Promise<boolean>;
  getScheduledAlarms(): Promise<NativeAlarmSpec[]>;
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
  return NativeMavqitAlarm.scheduleAlarm(
    spec.id,
    spec.timestamp,
    spec.title,
    spec.body,
    spec.soundName,
    spec.mode,
    spec.vibrate,
    spec.loop,
    spec.fullScreen
  );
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
