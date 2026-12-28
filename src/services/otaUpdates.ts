import { Platform } from 'react-native';
import * as Updates from 'expo-updates';

export interface OtaMeta {
  version: string;
  channel: string;
  runtimeVersion: string;
  updateId: string;
  isEnabled: boolean;
}

export interface ManualUpdateResult {
  status: 'updated' | 'up-to-date' | 'unavailable' | 'error';
  message: string;
}

let isChecking = false;

export function getOtaMeta(): OtaMeta {
  return {
    version: '1.0.0',
    channel: Updates.channel || 'production',
    runtimeVersion: Updates.runtimeVersion || '1.0.0',
    updateId: Updates.updateId ? Updates.updateId.slice(0, 8) : 'asosiy',
    isEnabled: Updates.isEnabled,
  };
}

/**
 * Silently checks EAS Update in the background, downloads any new update,
 * and reloads the JS bundle automatically so the user never downloads an APK again.
 */
export async function checkAndApplySilentUpdate(reloadImmediately = true): Promise<void> {
  if (__DEV__ || Platform.OS === 'web' || !Updates.isEnabled || isChecking) {
    return;
  }
  isChecking = true;
  try {
    const check = await Updates.checkForUpdateAsync();
    if (check.isAvailable) {
      const fetch = await Updates.fetchUpdateAsync();
      if (fetch.isNew && reloadImmediately) {
        await Updates.reloadAsync();
      }
    }
  } catch {
    // Silent fallback when offline or server temporarily unreachable
  } finally {
    isChecking = false;
  }
}

/**
 * Manual update check triggered from Settings.
 */
export async function checkUpdateManually(): Promise<ManualUpdateResult> {
  if (__DEV__ || Platform.OS === 'web') {
    return {
      status: 'unavailable',
      message: "Yangilanishlarni tekshirish faqat o'rnatilgan ilovada ishlaydi.",
    };
  }
  if (!Updates.isEnabled) {
    return {
      status: 'unavailable',
      message: "Ushbu ilovada avtomatik OTA yangilanish hali yoqilmagan.",
    };
  }
  if (isChecking) {
    return {
      status: 'unavailable',
      message: 'Tekshiruv davom etmoqda, biroz kuting...',
    };
  }
  isChecking = true;
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up-to-date',
        message: "Sizda eng so'nggi versiya o'rnatilgan.",
      };
    }
    const fetch = await Updates.fetchUpdateAsync();
    if (fetch.isNew) {
      await Updates.reloadAsync();
      return {
        status: 'updated',
        message: 'Yangi versiya yuklandi va ilova qayta ishga tushirilmoqda.',
      };
    }
    return {
      status: 'up-to-date',
      message: "Sizda eng so'nggi versiya o'rnatilgan.",
    };
  } catch {
    return {
      status: 'error',
      message: "Yangilanishni tekshirib bo'lmadi. Internet aloqasini tekshiring.",
    };
  } finally {
    isChecking = false;
  }
}
