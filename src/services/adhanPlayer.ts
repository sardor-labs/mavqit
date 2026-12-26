import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { AdhanSoundKey } from '../types';
import { isSafeHttpsUrl } from './security';

export type PreviewSoundKey = AdhanSoundKey | 'drop' | 'chime' | 'soft' | 'alarm';

export interface AdhanSoundOption {
  key: AdhanSoundKey;
  label: string;
  subtitle: string;
  remoteUrl?: string;
}

export const ADHAN_SOUNDS: AdhanSoundOption[] = [
  {
    key: 'modern',
    label: 'Zamonaviy (Oflayn)',
    subtitle: 'Mishary Alafasy studiya azoni',
  },
  {
    key: 'makkah',
    label: 'Makka azoni',
    subtitle: 'Masjidul Harom uslubi (onlayn)',
    remoteUrl: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
  },
  {
    key: 'madinah',
    label: 'Madina azoni',
    subtitle: 'Masjidun Nabaviy uslubi (onlayn)',
    remoteUrl: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
  },
];

// Bundled offline real acoustic notification & preview sounds
const LOCAL_ADHAN_MODERN = require('../../assets/sounds/adhan_modern.mp3');
const LOCAL_ALARM = require('../../assets/sounds/alarm_clock.mp3');
const LOCAL_DROP = require('../../assets/sounds/notif_drop.ogg');
const LOCAL_CHIME = require('../../assets/sounds/notif_chime.ogg');
const LOCAL_SOFT = require('../../assets/sounds/notif_soft.ogg');

class AdhanPlayerService {
  private player: AudioPlayer | null = null;
  private isConfigured = false;
  private currentKey: PreviewSoundKey | null = null;
  private listeners = new Set<
    (state: { playing: boolean; key: PreviewSoundKey | null }) => void
  >();

  subscribe(
    listener: (state: { playing: boolean; key: PreviewSoundKey | null }) => void
  ): () => void {
    this.listeners.add(listener);
    listener({ playing: Boolean(this.player?.playing), key: this.currentKey });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(playing: boolean, key: PreviewSoundKey | null) {
    for (const l of this.listeners) {
      l({ playing, key });
    }
  }

  private async ensureAudioMode() {
    if (this.isConfigured) return;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      });
      this.isConfigured = true;
    } catch {
      // Safe no-op on platforms where audio mode is unsupported
    }
  }

  async play(
    soundKey: PreviewSoundKey,
    options?: { toggleIfSame?: boolean }
  ): Promise<void> {
    try {
      await this.ensureAudioMode();

      let source: string | number;
      if (soundKey === 'alarm') {
        source = LOCAL_ALARM;
      } else if (soundKey === 'drop') {
        source = LOCAL_DROP;
      } else if (soundKey === 'chime') {
        source = LOCAL_CHIME;
      } else if (soundKey === 'soft') {
        source = LOCAL_SOFT;
      } else if (soundKey === 'modern') {
        source = LOCAL_ADHAN_MODERN;
      } else {
        const option = ADHAN_SOUNDS.find((o) => o.key === soundKey);
        const safeRemote =
          option?.remoteUrl &&
          isSafeHttpsUrl(option.remoteUrl, ['www.islamcan.com'])
            ? option.remoteUrl
            : null;
        source = safeRemote ?? LOCAL_ADHAN_MODERN;
      }

      // Toggle off if already playing same sound (default behavior)
      if (
        options?.toggleIfSame !== false &&
        this.player &&
        this.player.playing &&
        this.currentKey === soundKey
      ) {
        this.stop();
        return;
      }

      if (!this.player) {
        this.player = createAudioPlayer(source, { updateInterval: 500 });
        this.player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) {
            this.currentKey = null;
            this.emit(false, null);
          } else {
            this.emit(Boolean(status.playing), this.currentKey);
          }
        });
      } else {
        this.player.replace(source);
      }

      this.currentKey = soundKey;
      this.player.volume = 1.0;
      this.player.play();
      this.emit(true, soundKey);
    } catch {
      // Fallback to local offline modern Adhan if streaming fails
      if (soundKey === 'makkah' || soundKey === 'madinah') {
        await this.play('modern', options);
      } else {
        this.emit(false, null);
      }
    }
  }

  stop(): void {
    try {
      if (this.player) {
        this.player.pause();
        void this.player.seekTo(0);
      }
    } catch {
      // Ignore
    }
    this.currentKey = null;
    this.emit(false, null);
  }
}

export const adhanPlayer = new AdhanPlayerService();

/**
 * Distinct double haptic pulse for previewing vibration-only alerts.
 */
export function previewVibration(): void {
  adhanPlayer.stop();
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  setTimeout(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }, 160);
}
