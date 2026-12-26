import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { AdhanSoundKey } from '../types';
import { isSafeHttpsUrl } from './security';

export interface AdhanSoundOption {
  key: AdhanSoundKey;
  label: string;
  subtitle: string;
  remoteUrl?: string;
}

export const ADHAN_SOUNDS: AdhanSoundOption[] = [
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
  {
    key: 'chime',
    label: 'Sokin eslatma (Oflayn)',
    subtitle: 'Ilova ichidagi mayin tovush',
  },
];

// Bundled offline fallback sound
const LOCAL_CHIME = require('../../assets/sounds/adhan.wav');

class AdhanPlayerService {
  private player: AudioPlayer | null = null;
  private isConfigured = false;
  private currentKey: AdhanSoundKey | null = null;
  private listeners = new Set<(state: { playing: boolean; key: AdhanSoundKey | null }) => void>();

  subscribe(listener: (state: { playing: boolean; key: AdhanSoundKey | null }) => void): () => void {
    this.listeners.add(listener);
    listener({ playing: Boolean(this.player?.playing), key: this.currentKey });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(playing: boolean, key: AdhanSoundKey | null) {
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

  async play(soundKey: AdhanSoundKey): Promise<void> {
    try {
      await this.ensureAudioMode();

      const option = ADHAN_SOUNDS.find((o) => o.key === soundKey);
      const safeRemote =
        soundKey !== 'chime' &&
        option?.remoteUrl &&
        isSafeHttpsUrl(option.remoteUrl, ['www.islamcan.com'])
          ? option.remoteUrl
          : null;
      const source = safeRemote ?? LOCAL_CHIME;

      // Toggle off if already playing same sound
      if (this.player && this.player.playing && this.currentKey === soundKey) {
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
      // Fallback to local offline chime if streaming fails
      if (soundKey !== 'chime') {
        await this.play('chime');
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
