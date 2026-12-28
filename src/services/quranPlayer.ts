import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { QuranAyah } from './quranApi';
import { isSafeHttpsUrl } from './security';

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1.0, 1.25] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

export const SLEEP_TIMER_OPTIONS = [0, 10, 15, 30] as const;
export type SleepTimerMinutes = (typeof SLEEP_TIMER_OPTIONS)[number];

export interface QuranPlayerState {
  active: boolean;
  playing: boolean;
  buffering: boolean;
  surahNumber: number | null;
  surahName: string;
  ayahIndex: number;
  ayahNumberInSurah: number;
  totalAyahs: number;
  speed: PlaybackSpeed;
  sleepTimerMinutes: SleepTimerMinutes;
  sleepEndsAt: number | null;
}

const INITIAL_STATE: QuranPlayerState = {
  active: false,
  playing: false,
  buffering: false,
  surahNumber: null,
  surahName: '',
  ayahIndex: 0,
  ayahNumberInSurah: 1,
  totalAyahs: 0,
  speed: 1.0,
  sleepTimerMinutes: 0,
  sleepEndsAt: null,
};

class QuranPlayerService {
  private player: AudioPlayer | null = null;
  private isConfigured = false;
  private queue: QuranAyah[] = [];
  private state: QuranPlayerState = { ...INITIAL_STATE };
  private listeners = new Set<(s: QuranPlayerState) => void>();
  private advancing = false;
  private sleepTimeout: ReturnType<typeof setTimeout> | null = null;

  subscribe(listener: (state: QuranPlayerState) => void): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(partial?: Partial<QuranPlayerState>) {
    if (partial) {
      this.state = { ...this.state, ...partial };
    }
    const snapshot = { ...this.state };
    for (const l of this.listeners) {
      l(snapshot);
    }
  }

  private async ensureAudioMode() {
    if (this.isConfigured) return;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
      });
      this.isConfigured = true;
    } catch {
      // Safe fallback
    }
  }

  private applySpeedToPlayer(rate: PlaybackSpeed) {
    if (!this.player) return;
    try {
      this.player.shouldCorrectPitch = true;
      this.player.setPlaybackRate(rate, 'high');
    } catch {
      try {
        this.player.playbackRate = rate;
      } catch {
        // Ignore on unsupported runtimes
      }
    }
  }

  async playAyah(
    surahNumber: number,
    surahName: string,
    ayahs: QuranAyah[],
    ayahIndex: number
  ): Promise<void> {
    if (!ayahs[ayahIndex]) return;
    const ayah = ayahs[ayahIndex];
    if (!isSafeHttpsUrl(ayah.audioUrl, ['cdn.islamic.network'])) return;

    await this.ensureAudioMode();
    this.queue = ayahs;
    this.advancing = false;

    this.emit({
      active: true,
      buffering: true,
      playing: true,
      surahNumber,
      surahName,
      ayahIndex,
      ayahNumberInSurah: ayah.numberInSurah,
      totalAyahs: ayahs.length,
    });

    try {
      if (!this.player) {
        this.player = createAudioPlayer(ayah.audioUrl, { updateInterval: 400 });
        this.player.shouldCorrectPitch = true;
        this.player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish && !this.advancing) {
            this.advancing = true;
            if (this.state.ayahIndex + 1 < this.queue.length && this.state.surahNumber !== null) {
              void this.playAyah(
                this.state.surahNumber,
                this.state.surahName,
                this.queue,
                this.state.ayahIndex + 1
              );
            } else {
              this.emit({ playing: false, buffering: false });
              this.advancing = false;
            }
            return;
          }
          if (this.state.active) {
            this.emit({
              playing: Boolean(status.playing),
              buffering: Boolean(status.isBuffering),
            });
          }
        });
      } else {
        this.player.replace(ayah.audioUrl);
      }

      this.player.volume = 1.0;
      this.applySpeedToPlayer(this.state.speed);
      this.player.play();
      // Re-apply after play() so Android ExoPlayer retains selected speed across tracks
      this.applySpeedToPlayer(this.state.speed);
    } catch {
      this.emit({ playing: false, buffering: false });
    }
  }

  togglePlayPause(): void {
    if (!this.player || !this.state.active) return;
    try {
      if (this.player.playing) {
        this.player.pause();
        this.emit({ playing: false });
      } else {
        this.applySpeedToPlayer(this.state.speed);
        this.player.play();
        this.emit({ playing: true });
      }
    } catch {
      // Ignore
    }
  }

  playNext(): void {
    if (!this.state.active || this.state.surahNumber === null) return;
    if (this.state.ayahIndex + 1 < this.queue.length) {
      void this.playAyah(
        this.state.surahNumber,
        this.state.surahName,
        this.queue,
        this.state.ayahIndex + 1
      );
    }
  }

  playPrev(): void {
    if (!this.state.active || this.state.surahNumber === null) return;
    if (this.state.ayahIndex > 0) {
      void this.playAyah(
        this.state.surahNumber,
        this.state.surahName,
        this.queue,
        this.state.ayahIndex - 1
      );
    }
  }

  setSpeed(rate: PlaybackSpeed): void {
    this.emit({ speed: rate });
    this.applySpeedToPlayer(rate);
  }

  cycleSpeed(): void {
    const idx = PLAYBACK_SPEEDS.indexOf(this.state.speed);
    const next = PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    this.setSpeed(next);
  }

  private clearSleepTimeout(): void {
    if (this.sleepTimeout) {
      clearTimeout(this.sleepTimeout);
      this.sleepTimeout = null;
    }
  }

  setSleepTimer(minutes: SleepTimerMinutes): void {
    this.clearSleepTimeout();
    if (minutes <= 0) {
      this.emit({ sleepTimerMinutes: 0, sleepEndsAt: null });
      return;
    }
    const endsAt = Date.now() + minutes * 60 * 1000;
    this.emit({ sleepTimerMinutes: minutes, sleepEndsAt: endsAt });
    this.sleepTimeout = setTimeout(() => {
      this.stop();
    }, minutes * 60 * 1000);
  }

  cycleSleepTimer(): void {
    const idx = SLEEP_TIMER_OPTIONS.indexOf(this.state.sleepTimerMinutes);
    const next = SLEEP_TIMER_OPTIONS[(idx + 1) % SLEEP_TIMER_OPTIONS.length];
    this.setSleepTimer(next);
  }

  stop(): void {
    this.clearSleepTimeout();
    try {
      if (this.player) {
        this.player.pause();
        void this.player.seekTo(0);
      }
    } catch {
      // Ignore
    }
    this.queue = [];
    this.advancing = false;
    this.emit({
      active: false,
      playing: false,
      buffering: false,
      surahNumber: null,
      surahName: '',
      ayahIndex: 0,
      ayahNumberInSurah: 1,
      totalAyahs: 0,
      sleepTimerMinutes: 0,
      sleepEndsAt: null,
    });
  }
}

export const quranPlayer = new QuranPlayerService();
