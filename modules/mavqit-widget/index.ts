import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export interface WidgetDayPayload {
  dateKey: string;
  hijriShort: string;
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface WidgetSyncPayload {
  cityName: string;
  days: WidgetDayPayload[];
}

interface MavqitWidgetNativeModule {
  isAvailable(): boolean;
  syncWidgetData(payloadJson: string): Promise<boolean>;
  setLiveBarEnabled(enabled: boolean): Promise<boolean>;
}

const NativeMavqitWidget =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<MavqitWidgetNativeModule>('MavqitWidget')
    : null;

export async function syncPrayerWidget(payload: WidgetSyncPayload): Promise<boolean> {
  if (Platform.OS !== 'android' || !NativeMavqitWidget) return false;
  try {
    return await NativeMavqitWidget.syncWidgetData(JSON.stringify(payload));
  } catch {
    return false;
  }
}

export async function setLivePrayerBarEnabled(enabled: boolean): Promise<boolean> {
  if (Platform.OS !== 'android' || !NativeMavqitWidget) return false;
  try {
    return await NativeMavqitWidget.setLiveBarEnabled(enabled);
  } catch {
    return false;
  }
}
