import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { LETTER_AUDIO_MAP } from '../data/letterAudio';
import {
  ARABIC_LETTERS,
  ArabicLetter,
  generateMuallimQuiz,
  getAyahAudioUrl,
  MUALLIM_LESSONS,
  MuallimAudioExample,
  MuallimLesson,
  MuallimQuizMode,
  MuallimQuizQuestion,
  TAJVID_RULES,
} from '../data/muallimiSoniy';
import { isSafeHttpsUrl } from '../services/security';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { useTheme } from '../theme/ThemeContext';

type MuallimTab = 'harflar' | 'darslar' | 'tajvid' | 'mashq';
type LetterFilter = 'all' | 'nonConnector' | 'heavy' | 'qalqala';

interface MuallimProgress {
  completedLessons: string[];
  bestQuizScore: number;
}

const DEFAULT_PROGRESS: MuallimProgress = {
  completedLessons: [],
  bestQuizScore: 0,
};

const TABS: ReadonlyArray<{ key: MuallimTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'harflar', label: 'Harflar', icon: 'grid-outline' },
  { key: 'darslar', label: 'Darslar', icon: 'book-outline' },
  { key: 'tajvid', label: 'Tajvid', icon: 'color-wand-outline' },
  { key: 'mashq', label: 'Mashq', icon: 'help-circle-outline' },
];

const LETTER_FILTERS: ReadonlyArray<{ key: LetterFilter; label: string }> = [
  { key: 'all', label: 'Barchasi (28)' },
  { key: 'nonConnector', label: 'Ulanmaydi (6)' },
  { key: 'heavy', label: 'Yo‘g‘on (7)' },
  { key: 'qalqala', label: 'Qalqala (5)' },
];

const QUIZ_MODES: ReadonlyArray<{ key: MuallimQuizMode; label: string }> = [
  { key: 'all', label: 'Aralash' },
  { key: 'letters', label: 'Harflar' },
  { key: 'lessons', label: 'Darslar' },
  { key: 'tajvid', label: 'Tajvid' },
];

export const MuallimiSoniyPanel: React.FC = () => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 36 : 0
  );
  const { colors, isDark } = useTheme();

  const [tab, setTab] = useState<MuallimTab>('harflar');
  const [letterFilter, setLetterFilter] = useState<LetterFilter>('all');
  const [activeLetter, setActiveLetter] = useState<ArabicLetter>(ARABIC_LETTERS[0]);
  const [selectedLetter, setSelectedLetter] = useState<ArabicLetter | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<MuallimLesson | null>(null);
  const [progress, setProgress] = useState<MuallimProgress>(DEFAULT_PROGRESS);

  // Audio playback state (single shared expo-audio player)
  const audioRef = useRef<AudioPlayer | null>(null);
  const audioGenRef = useRef(0);
  const audioModeReadyRef = useRef(false);
  const [audioKey, setAudioKey] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);

  // Quiz state
  const [quizMode, setQuizMode] = useState<MuallimQuizMode>('all');
  const [quizQuestions, setQuizQuestions] = useState<MuallimQuizQuestion[]>(() =>
    generateMuallimQuiz(10, 'all')
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  useEffect(() => {
    let mounted = true;
    readJSON<Partial<MuallimProgress> | null>(STORAGE_KEYS.MUALLIM_PROGRESS, null).then(
      (saved) => {
        if (!mounted || !saved) return;
        const completed = Array.isArray(saved.completedLessons)
          ? saved.completedLessons.filter((id): id is string => typeof id === 'string')
          : [];
        const best =
          typeof saved.bestQuizScore === 'number' && Number.isFinite(saved.bestQuizScore)
            ? Math.max(0, Math.min(10, Math.round(saved.bestQuizScore)))
            : 0;
        setProgress({ completedLessons: completed, bestQuizScore: best });
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  const ensureAudioMode = useCallback(async () => {
    if (audioModeReadyRef.current) return;
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
    audioModeReadyRef.current = true;
  }, []);

  const stopAudio = useCallback(() => {
    audioGenRef.current += 1;
    const p = audioRef.current;
    audioRef.current = null;
    if (p) {
      try {
        p.pause();
      } catch {
        // Ignore
      }
      try {
        p.remove();
      } catch {
        // Ignore
      }
    }
    setAudioKey(null);
    setAudioLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const handleToggleAudio = useCallback(
    async (key: string, example: MuallimAudioExample) => {
      if (audioKey === key) {
        stopAudio();
        return;
      }
      const url = getAyahAudioUrl(example.surah, example.ayah);
      if (!isSafeHttpsUrl(url, ['cdn.islamic.network'])) return;

      stopAudio();
      const gen = ++audioGenRef.current;
      setAudioKey(key);
      setAudioLoading(true);
      try {
        await ensureAudioMode();
        if (gen !== audioGenRef.current) return;
        const player = createAudioPlayer(url, { updateInterval: 300 });
        audioRef.current = player;
        player.addListener('playbackStatusUpdate', (status) => {
          if (audioRef.current !== player) return;
          if (status.didJustFinish) {
            stopAudio();
            return;
          }
          if (status.playing) {
            setAudioLoading(false);
          }
        });
        player.volume = 1.0;
        player.play();
      } catch {
        if (gen === audioGenRef.current) {
          stopAudio();
        }
      }
    },
    [audioKey, stopAudio, ensureAudioMode]
  );

  const handlePlayLetterAudio = useCallback(
    async (letterId: string) => {
      const asset = LETTER_AUDIO_MAP[letterId];
      if (!asset) return;
      const key = `letter-${letterId}`;
      stopAudio();
      const gen = ++audioGenRef.current;
      setAudioKey(key);
      setAudioLoading(false);
      try {
        await ensureAudioMode();
        if (gen !== audioGenRef.current) return;
        const player = createAudioPlayer(asset, { updateInterval: 200 });
        audioRef.current = player;
        player.addListener('playbackStatusUpdate', (status) => {
          if (audioRef.current !== player) return;
          if (status.didJustFinish) {
            stopAudio();
          }
        });
        player.volume = 1.0;
        player.play();
      } catch {
        if (gen === audioGenRef.current) {
          stopAudio();
        }
      }
    },
    [stopAudio, ensureAudioMode]
  );

  // Auto-play letter pronunciation when an audio-listening quiz question appears
  useEffect(() => {
    if (tab !== 'mashq' || quizFinished) return;
    const q = quizQuestions[quizIndex];
    if (q?.letterAudioId && quizSelected === null) {
      void handlePlayLetterAudio(q.letterAudioId);
    }
  }, [tab, quizFinished, quizQuestions, quizIndex, quizSelected, handlePlayLetterAudio]);

  const persistProgress = useCallback((next: MuallimProgress) => {
    setProgress(next);
    void writeJSON(STORAGE_KEYS.MUALLIM_PROGRESS, next);
  }, []);

  const toggleLessonDone = useCallback(
    (lessonId: string) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const exists = progress.completedLessons.includes(lessonId);
      const nextLessons = exists
        ? progress.completedLessons.filter((id) => id !== lessonId)
        : [...progress.completedLessons, lessonId];
      persistProgress({ ...progress, completedLessons: nextLessons });
    },
    [progress, persistProgress]
  );

  const filteredLetters = useMemo(() => {
    if (letterFilter === 'nonConnector') return ARABIC_LETTERS.filter((l) => l.nonConnector);
    if (letterFilter === 'heavy') return ARABIC_LETTERS.filter((l) => l.isHeavy);
    if (letterFilter === 'qalqala') return ARABIC_LETTERS.filter((l) => l.isQalqala);
    return ARABIC_LETTERS;
  }, [letterFilter]);

  const handleStepLetter = useCallback(
    (delta: number) => {
      if (!selectedLetter) return;
      const idx = ARABIC_LETTERS.findIndex((l) => l.id === selectedLetter.id);
      if (idx === -1) return;
      const nextIdx = (idx + delta + ARABIC_LETTERS.length) % ARABIC_LETTERS.length;
      void Haptics.selectionAsync();
      const nextLetter = ARABIC_LETTERS[nextIdx];
      setSelectedLetter(nextLetter);
      setActiveLetter(nextLetter);
      void handlePlayLetterAudio(nextLetter.id);
    },
    [selectedLetter, handlePlayLetterAudio]
  );

  const handleStepLesson = useCallback(
    (delta: number) => {
      if (!selectedLesson) return;
      const idx = MUALLIM_LESSONS.findIndex((l) => l.id === selectedLesson.id);
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= MUALLIM_LESSONS.length) return;
      stopAudio();
      void Haptics.selectionAsync();
      setSelectedLesson(MUALLIM_LESSONS[nextIdx]);
    },
    [selectedLesson, stopAudio]
  );

  const handleAnswerQuiz = (optionIdx: number) => {
    if (quizSelected !== null) return;
    const current = quizQuestions[quizIndex];
    const isCorrect = optionIdx === current.correctIndex;
    setQuizSelected(optionIdx);
    if (isCorrect) {
      setQuizScore((s) => s + 1);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizFinished(true);
      if (quizScore > progress.bestQuizScore) {
        persistProgress({ ...progress, bestQuizScore: quizScore });
      }
      return;
    }
    setQuizIndex((i) => i + 1);
    setQuizSelected(null);
  };

  const handleRestartQuiz = (nextMode: MuallimQuizMode = quizMode) => {
    void Haptics.selectionAsync();
    stopAudio();
    setQuizMode(nextMode);
    setQuizQuestions(generateMuallimQuiz(10, nextMode));
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const glassBorder = isDark ? 'rgba(153, 246, 228, 0.22)' : 'rgba(6, 95, 70, 0.16)';
  const accentBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';
  const accentBorder = isDark ? 'rgba(153, 246, 228, 0.45)' : 'rgba(6, 95, 70, 0.35)';
  const accentText = isDark ? '#99F6E4' : '#065F46';

  const completedCount = progress.completedLessons.length;
  const progressPct = Math.round((completedCount / MUALLIM_LESSONS.length) * 100);
  const currentQ = quizQuestions[quizIndex];

  return (
    <View style={styles.root}>
      {/* Compact Learning Progress Strip */}
      <View
        style={[
          styles.progressCard,
          {
            backgroundColor: isDark ? 'rgba(12, 28, 32, 0.85)' : colors.surface,
            borderColor: glassBorder,
          },
        ]}
      >
        <View style={styles.progressTopRow}>
          <Text style={[styles.progressTitle, { color: colors.text }]}>
            {completedCount} / {MUALLIM_LESSONS.length} dars tugatildi
          </Text>
          <Text style={[styles.progressMeta, { color: colors.goldText }]}>
            {progress.bestQuizScore > 0
              ? `Eng yaxshi mashq: ${progress.bestQuizScore}/10`
              : `${progressPct}%`}
          </Text>
        </View>
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(6,95,70,0.10)' },
          ]}
        >
          <LinearGradient
            colors={['#34D399', '#E5B94C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressFill, { width: `${Math.max(4, progressPct)}%` }]}
          />
        </View>
      </View>

      {/* 4 Sub-Tabs: Harflar | Darslar | Tajvid | Mashq */}
      <View
        style={[
          styles.subTabBar,
          {
            backgroundColor: isDark ? 'rgba(10, 24, 28, 0.85)' : colors.surface,
            borderColor: glassBorder,
          },
        ]}
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              activeOpacity={0.8}
              onPress={() => {
                void Haptics.selectionAsync();
                stopAudio();
                setTab(t.key);
              }}
              style={[
                styles.subTabBtn,
                active && {
                  backgroundColor: accentBg,
                  borderColor: accentBorder,
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons
                name={t.icon}
                size={14}
                color={active ? accentText : colors.textMuted}
              />
              <Text
                style={[
                  styles.subTabText,
                  { color: active ? accentText : colors.textMuted },
                ]}
                numberOfLines={1}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Tab Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 112 + insets.bottom },
        ]}
      >
        {tab === 'harflar' && (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {LETTER_FILTERS.map((f) => {
                const active = letterFilter === f.key;
                return (
                  <TouchableOpacity
                    key={f.key}
                    activeOpacity={0.8}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setLetterFilter(f.key);
                    }}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? accentBg : colors.surface,
                        borderColor: active ? accentBorder : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? accentText : colors.textMuted },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Instant Letter Audio & Forms Quick Preview Bar */}
            <View
              style={[
                styles.quickLetterBar,
                {
                  backgroundColor: isDark ? 'rgba(12, 30, 34, 0.90)' : colors.surface,
                  borderColor: audioKey === `letter-${activeLetter.id}` ? '#34D399' : glassBorder,
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => {
                  void Haptics.selectionAsync();
                  void handlePlayLetterAudio(activeLetter.id);
                }}
                style={[styles.quickGlyphBtn, { backgroundColor: accentBg, borderColor: accentBorder }]}
              >
                <Text style={[styles.quickGlyphText, { color: accentText }]}>
                  {activeLetter.arabic}
                </Text>
              </TouchableOpacity>
              <View style={{ flex: 1, paddingHorizontal: 10 }}>
                <Text style={[styles.quickLetterTitle, { color: colors.text }]} numberOfLines={1}>
                  {activeLetter.order}. {activeLetter.name}
                </Text>
                <Text style={[styles.quickLetterSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {activeLetter.harakat.reading} · {activeLetter.makhrajGroup}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  void Haptics.selectionAsync();
                  void handlePlayLetterAudio(activeLetter.id);
                }}
                style={[styles.quickSpeakBtn, { backgroundColor: '#065F46', borderColor: '#34D399' }]}
              >
                <Ionicons
                  name={audioKey === `letter-${activeLetter.id}` ? 'volume-high' : 'volume-medium-outline'}
                  size={17}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setSelectedLetter(activeLetter);
                }}
                style={[styles.quickMoreBtn, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
              >
                <Text style={[styles.quickMoreText, { color: colors.goldText }]}>Batafsil</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.letterGrid}>
              {filteredLetters.map((letter) => {
                const isSelected = activeLetter.id === letter.id;
                const isSpeaking = audioKey === `letter-${letter.id}`;
                return (
                  <TouchableOpacity
                    key={letter.id}
                    activeOpacity={0.78}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setActiveLetter(letter);
                      void handlePlayLetterAudio(letter.id);
                    }}
                    onLongPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setActiveLetter(letter);
                      setSelectedLetter(letter);
                    }}
                    style={[
                      styles.letterTile,
                      {
                        backgroundColor: isSpeaking
                          ? isDark
                            ? 'rgba(52, 211, 153, 0.20)'
                            : 'rgba(6, 95, 70, 0.12)'
                          : colors.surface,
                        borderColor: isSpeaking || isSelected
                          ? '#34D399'
                          : letter.nonConnector
                          ? 'rgba(245, 158, 11, 0.42)'
                          : letter.isHeavy
                          ? 'rgba(229, 185, 76, 0.42)'
                          : colors.border,
                        borderWidth: isSpeaking || isSelected ? 1.5 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.letterOrder, { color: colors.textMuted }]}>
                      {letter.order}
                    </Text>
                    {isSpeaking && (
                      <Ionicons
                        name="volume-high"
                        size={11}
                        color="#34D399"
                        style={styles.tileSpeakerIcon}
                      />
                    )}
                    <Text style={[styles.letterGlyph, { color: colors.text }]}>
                      {letter.arabic}
                    </Text>
                    <Text
                      style={[styles.letterName, { color: colors.goldText }]}
                      numberOfLines={1}
                    >
                      {letter.name.replace(/\s*\([^)]*\)/, '')}
                    </Text>
                    <View style={styles.traitDots}>
                      {letter.nonConnector && (
                        <View style={[styles.traitDot, { backgroundColor: '#F59E0B' }]} />
                      )}
                      {letter.isHeavy && (
                        <View style={[styles.traitDot, { backgroundColor: '#E5B94C' }]} />
                      )}
                      {letter.isQalqala && (
                        <View style={[styles.traitDot, { backgroundColor: '#34D399' }]} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={[
                styles.legendCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.legendItem}>
                <View style={[styles.traitDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>
                  Chapdan ulanmaydi (6)
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.traitDot, { backgroundColor: '#E5B94C' }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>
                  Yo‘g‘on (7)
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.traitDot, { backgroundColor: '#34D399' }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>
                  Qalqala (5)
                </Text>
              </View>
            </View>
          </>
        )}

        {tab === 'darslar' && (
          <View style={styles.lessonsList}>
            {MUALLIM_LESSONS.map((lesson) => {
              const done = progress.completedLessons.includes(lesson.id);
              return (
                <TouchableOpacity
                  key={lesson.id}
                  activeOpacity={0.82}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedLesson(lesson);
                  }}
                  style={[
                    styles.lessonCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: done ? '#34D399' : colors.border,
                      borderWidth: done ? 1.3 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.lessonNumBox,
                      {
                        backgroundColor: done ? '#34D399' : colors.goldSoft,
                        borderColor: done ? '#34D399' : colors.border,
                      },
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={18} color="#050507" />
                    ) : (
                      <Text style={[styles.lessonNumText, { color: colors.goldText }]}>
                        {lesson.number}
                      </Text>
                    )}
                  </View>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={[styles.lessonTitle, { color: colors.text }]}>
                      {lesson.title}
                    </Text>
                    <Text
                      style={[styles.lessonSub, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {lesson.subtitle}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.gold} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {tab === 'tajvid' && (
          <View style={styles.tajvidList}>
            {TAJVID_RULES.map((rule) => {
              const key = `tajvid-${rule.id}`;
              const isPlayingThis = audioKey === key;
              return (
                <View
                  key={rule.id}
                  style={[
                    styles.tajvidCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isPlayingThis ? rule.color : colors.border,
                      borderLeftWidth: 3.5,
                      borderLeftColor: rule.color,
                    },
                  ]}
                >
                  <View style={styles.tajvidHeader}>
                    <Text style={[styles.tajvidTitle, { color: colors.text }]}>
                      {rule.title}
                    </Text>
                    <View
                      style={[
                        styles.tajvidBadge,
                        { backgroundColor: `${rule.color}22`, borderColor: `${rule.color}66` },
                      ]}
                    >
                      <Text style={[styles.tajvidBadgeText, { color: rule.color }]}>
                        {rule.badge}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.ruleLettersRow}>
                    {rule.letters.map((ch, idx) => (
                      <View
                        key={`${rule.id}-${idx}`}
                        style={[
                          styles.ruleLetterChip,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255,255,255,0.06)'
                              : colors.surfaceAlt,
                            borderColor: `${rule.color}44`,
                          },
                        ]}
                      >
                        <Text style={[styles.ruleLetterText, { color: colors.text }]}>
                          {ch}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <Text style={[styles.tajvidExp, { color: colors.textMuted }]}>
                    {rule.explanation}
                  </Text>

                  <View
                    style={[
                      styles.exampleBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(229, 185, 76, 0.06)'
                          : colors.surfaceAlt,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.exampleTop}>
                      <Text style={[styles.exampleLabel, { color: colors.goldText }]}>
                        {rule.example.label}
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => void handleToggleAudio(key, rule.example)}
                        style={[
                          styles.audioPill,
                          {
                            backgroundColor: isPlayingThis
                              ? rule.color
                              : accentBg,
                            borderColor: isPlayingThis ? rule.color : accentBorder,
                          },
                        ]}
                      >
                        {isPlayingThis && audioLoading ? (
                          <ActivityIndicator size="small" color="#050507" />
                        ) : (
                          <Ionicons
                            name={isPlayingThis ? 'stop' : 'volume-high-outline'}
                            size={13}
                            color={isPlayingThis ? '#050507' : accentText}
                          />
                        )}
                        <Text
                          style={[
                            styles.audioPillText,
                            { color: isPlayingThis ? '#050507' : accentText },
                          ]}
                        >
                          {isPlayingThis ? 'To‘xtatish' : 'Tinglash'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.exampleArabic, { color: colors.text }]}>
                      {rule.example.arabic}
                    </Text>
                    <Text style={[styles.exampleReading, { color: colors.textMuted }]}>
                      {rule.example.reading}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'mashq' && (
          <>
            {/* 4 Quiz Modes: Aralash | Harflar | Darslar | Tajvid */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {QUIZ_MODES.map((m) => {
                const active = quizMode === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    activeOpacity={0.8}
                    onPress={() => handleRestartQuiz(m.key)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? accentBg : colors.surface,
                        borderColor: active ? accentBorder : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? accentText : colors.textMuted },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View
              style={[
                styles.quizCard,
                { backgroundColor: colors.surface, borderColor: glassBorder },
              ]}
            >
              {quizFinished ? (
                <View style={styles.quizDoneWrap}>
                  <View style={styles.quizTrophy}>
                    <Ionicons name="ribbon" size={34} color="#E5B94C" />
                  </View>
                  <Text style={[styles.quizDoneTitle, { color: colors.text }]}>
                    Barakalloh! Mashq tugadi
                  </Text>
                  <Text style={[styles.quizScoreBig, { color: colors.goldText }]}>
                    {quizScore} / {quizQuestions.length}
                  </Text>
                  <Text style={[styles.quizDoneSub, { color: colors.textMuted }]}>
                    {quizScore >= 8
                      ? 'Ajoyib natija! Qoidalarni yaxshi o‘zlashtirdingiz.'
                      : 'Yana bir marta takrorlasangiz, yanada mustahkam bo‘ladi.'}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => handleRestartQuiz(quizMode)}
                    style={[styles.primaryBtn, { backgroundColor: '#065F46', borderColor: '#34D399' }]}
                  >
                    <Ionicons name="refresh" size={16} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Yangi mashq boshlash</Text>
                  </TouchableOpacity>
                </View>
              ) : currentQ ? (
                <>
                  <View style={styles.quizMetaRow}>
                    <Text style={[styles.quizStep, { color: accentText }]}>
                      Savol {quizIndex + 1} / {quizQuestions.length}
                    </Text>
                    <Text style={[styles.quizStep, { color: colors.goldText }]}>
                      To‘g‘ri: {quizScore}
                    </Text>
                  </View>

                  <Text style={[styles.quizPrompt, { color: colors.text }]}>
                    {currentQ.prompt}
                  </Text>

                  {currentQ.letterAudioId ? (
                    <TouchableOpacity
                      activeOpacity={0.82}
                      onPress={() => void handlePlayLetterAudio(currentQ.letterAudioId!)}
                      style={[
                        styles.quizAudioBtn,
                        {
                          backgroundColor:
                            audioKey === `letter-${currentQ.letterAudioId}`
                              ? '#065F46'
                              : accentBg,
                          borderColor:
                            audioKey === `letter-${currentQ.letterAudioId}`
                              ? '#34D399'
                              : accentBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name="volume-high"
                        size={26}
                        color={
                          audioKey === `letter-${currentQ.letterAudioId}`
                            ? '#FFFFFF'
                            : accentText
                        }
                      />
                      <Text
                        style={[
                          styles.quizAudioBtnText,
                          {
                            color:
                              audioKey === `letter-${currentQ.letterAudioId}`
                                ? '#FFFFFF'
                                : accentText,
                          },
                        ]}
                      >
                        Talaffuzni tinglash
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {currentQ.arabic ? (
                    <View
                      style={[
                        styles.quizArabicBox,
                        {
                          backgroundColor: isDark
                            ? 'rgba(229, 185, 76, 0.08)'
                            : colors.surfaceAlt,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.quizArabicText, { color: colors.goldText }]}>
                        {currentQ.arabic}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.quizOptions}>
                    {currentQ.options.map((opt, idx) => {
                      const answered = quizSelected !== null;
                      const isPicked = quizSelected === idx;
                      const isRight = idx === currentQ.correctIndex;
                      let bg = isDark ? 'rgba(255,255,255,0.05)' : colors.surfaceAlt;
                      let border = colors.border;
                      let txtColor = colors.text;

                      if (answered && isRight) {
                        bg = 'rgba(52, 211, 153, 0.18)';
                        border = '#34D399';
                        txtColor = isDark ? '#A7F3D0' : '#065F46';
                      } else if (answered && isPicked && !isRight) {
                        bg = 'rgba(245, 158, 11, 0.18)';
                        border = '#F59E0B';
                        txtColor = isDark ? '#FDE68A' : '#92400E';
                      }

                      return (
                        <TouchableOpacity
                          key={`${currentQ.id}-${idx}`}
                          activeOpacity={0.8}
                          disabled={answered}
                          onPress={() => handleAnswerQuiz(idx)}
                          style={[
                            styles.quizOptionBtn,
                            { backgroundColor: bg, borderColor: border },
                          ]}
                        >
                          <Text
                            style={[
                              styles.quizOptionText,
                              { color: txtColor },
                              /[\u0600-\u06FF]/.test(opt) && styles.quizOptionArabic,
                            ]}
                          >
                            {opt}
                          </Text>
                          {answered && isRight && (
                            <Ionicons name="checkmark-circle" size={18} color="#34D399" />
                          )}
                          {answered && isPicked && !isRight && (
                            <Ionicons name="close-circle" size={18} color="#F59E0B" />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {quizSelected !== null && (
                    <>
                      <View
                        style={[
                          styles.explainBox,
                          { backgroundColor: accentBg, borderColor: accentBorder },
                        ]}
                      >
                        <Text style={[styles.explainText, { color: colors.text }]}>
                          {currentQ.explanation}
                        </Text>
                      </View>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleNextQuiz}
                        style={[
                          styles.primaryBtn,
                          { backgroundColor: '#065F46', borderColor: '#34D399', marginTop: 12 },
                        ]}
                      >
                        <Text style={styles.primaryBtnText}>
                          {quizIndex + 1 >= quizQuestions.length
                            ? 'Natijani ko‘rish'
                            : 'Keyingi savol'}
                        </Text>
                        <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </>
                  )}
                </>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      {/* Letter Detail Modal */}
      <Modal
        visible={Boolean(selectedLetter)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedLetter(null)}
      >
        {selectedLetter && (
          <View
            style={[
              styles.modalRoot,
              {
                backgroundColor: colors.bg,
                paddingTop: topInset + 10,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {selectedLetter.order}. {selectedLetter.name}
              </Text>
              <TouchableOpacity
                onPress={() => setSelectedLetter(null)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  void Haptics.selectionAsync();
                  void handlePlayLetterAudio(selectedLetter.id);
                }}
                style={[
                  styles.heroGlyphCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor:
                      audioKey === `letter-${selectedLetter.id}` ? '#34D399' : colors.gold,
                  },
                ]}
              >
                <Text style={[styles.heroGlyph, { color: colors.goldText }]}>
                  {selectedLetter.arabic}
                </Text>
                <View style={[styles.heroAudioPill, { backgroundColor: '#065F46', borderColor: '#34D399' }]}>
                  <Ionicons name="volume-high" size={15} color="#FFFFFF" />
                  <Text style={styles.heroAudioPillText}>Talaffuzni tinglash</Text>
                </View>
                <View style={styles.heroBadges}>
                  <View style={[styles.infoBadge, { backgroundColor: accentBg, borderColor: accentBorder }]}>
                    <Text style={[styles.infoBadgeText, { color: accentText }]}>
                      {selectedLetter.makhrajGroup}
                    </Text>
                  </View>
                  {selectedLetter.nonConnector && (
                    <View style={[styles.infoBadge, { backgroundColor: 'rgba(245,158,11,0.16)', borderColor: '#F59E0B' }]}>
                      <Text style={[styles.infoBadgeText, { color: '#F59E0B' }]}>
                        Chapdan ulanmaydi
                      </Text>
                    </View>
                  )}
                  {selectedLetter.isHeavy && (
                    <View style={[styles.infoBadge, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
                      <Text style={[styles.infoBadgeText, { color: colors.goldText }]}>
                        Yo‘g‘on (Tafxim)
                      </Text>
                    </View>
                  )}
                  {selectedLetter.isQalqala && (
                    <View style={[styles.infoBadge, { backgroundColor: 'rgba(52,211,153,0.16)', borderColor: '#34D399' }]}>
                      <Text style={[styles.infoBadgeText, { color: '#34D399' }]}>
                        Qalqala
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>

              {/* 4 Positional Forms */}
              <Text style={[styles.modalSectionLbl, { color: colors.textMuted }]}>
                Yozilish shakllari
              </Text>
              <View style={styles.fourGrid}>
                {[
                  { label: 'Alohida', val: selectedLetter.isolated },
                  { label: 'Boshi', val: selectedLetter.initial },
                  { label: 'O‘rtasi', val: selectedLetter.medial },
                  { label: 'Oxiri', val: selectedLetter.final },
                ].map((f) => (
                  <View
                    key={f.label}
                    style={[
                      styles.formTile,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.formArabic, { color: colors.text }]}>
                      {f.val}
                    </Text>
                    <Text style={[styles.formLabel, { color: colors.textMuted }]}>
                      {f.label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* 4 Harakat Tiles */}
              <Text style={[styles.modalSectionLbl, { color: colors.textMuted }]}>
                Harakatlar bilan ({selectedLetter.harakat.reading})
              </Text>
              <View style={styles.fourGrid}>
                {[
                  { label: 'Fatha', val: selectedLetter.harakat.fatha },
                  { label: 'Kasra', val: selectedLetter.harakat.kasra },
                  { label: 'Zamma', val: selectedLetter.harakat.zamma },
                  { label: 'Sukun', val: selectedLetter.harakat.sukun },
                ].map((h) => (
                  <View
                    key={h.label}
                    style={[
                      styles.formTile,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.formArabic, { color: colors.goldText }]}>
                      {h.val}
                    </Text>
                    <Text style={[styles.formLabel, { color: colors.textMuted }]}>
                      {h.label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Makhraj & Example */}
              <View
                style={[
                  styles.detailCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.detailHeading, { color: accentText }]}>
                  Maxraj (talaffuz qilinishi)
                </Text>
                <Text style={[styles.detailText, { color: colors.text }]}>
                  {selectedLetter.makhrajUz}
                </Text>
              </View>

              <View
                style={[
                  styles.detailCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.detailHeading, { color: colors.goldText }]}>
                  Qur’ondan misol
                </Text>
                <Text style={[styles.exampleArabicLarge, { color: colors.text }]}>
                  {selectedLetter.example.arabic}
                </Text>
                <Text style={[styles.detailText, { color: colors.textMuted, textAlign: 'center' }]}>
                  {selectedLetter.example.reading} — {selectedLetter.example.meaning}
                </Text>
              </View>

              {/* Prev / Next Navigation */}
              <View style={styles.navRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleStepLetter(-1)}
                  style={[
                    styles.navBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="chevron-back" size={16} color={colors.gold} />
                  <Text style={[styles.navBtnText, { color: colors.text }]}>Oldingi harf</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleStepLetter(1)}
                  style={[
                    styles.navBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.navBtnText, { color: colors.text }]}>Keyingi harf</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.gold} />
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Lesson Reader Modal */}
      <Modal
        visible={Boolean(selectedLesson)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          stopAudio();
          setSelectedLesson(null);
        }}
      >
        {selectedLesson && (() => {
          const isDone = progress.completedLessons.includes(selectedLesson.id);
          const hasNext = selectedLesson.number < MUALLIM_LESSONS.length;
          return (
            <View
              style={[
                styles.modalRoot,
                {
                  backgroundColor: colors.bg,
                  paddingTop: topInset + 10,
                  paddingBottom: Math.max(insets.bottom, 20),
                },
              ]}
            >
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={1}>
                  {selectedLesson.number}-dars · {selectedLesson.title}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    stopAudio();
                    setSelectedLesson(null);
                  }}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalScroll}
              >
                <View
                  style={[
                    styles.detailCard,
                    { backgroundColor: colors.surface, borderColor: glassBorder },
                  ]}
                >
                  <Text style={[styles.detailHeading, { color: accentText }]}>
                    {selectedLesson.subtitle}
                  </Text>
                  <Text style={[styles.detailText, { color: colors.text }]}>
                    {selectedLesson.summary}
                  </Text>
                </View>

                <Text style={[styles.modalSectionLbl, { color: colors.textMuted }]}>
                  O‘qish mashqlari
                </Text>
                <View style={styles.drillGrid}>
                  {selectedLesson.drills.map((d, idx) => (
                    <View
                      key={`${selectedLesson.id}-d-${idx}`}
                      style={[
                        styles.drillTile,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.drillArabic, { color: colors.goldText }]}>
                        {d.arabic}
                      </Text>
                      <Text style={[styles.drillReading, { color: colors.text }]}>
                        {d.reading}
                      </Text>
                      {d.note ? (
                        <Text style={[styles.drillNote, { color: colors.textMuted }]}>
                          {d.note}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>

                {selectedLesson.audioExamples && selectedLesson.audioExamples.length > 0 && (
                  <>
                    <Text style={[styles.modalSectionLbl, { color: colors.textMuted }]}>
                      Audio tilovat namunalari
                    </Text>
                    {selectedLesson.audioExamples.map((ex, idx) => {
                      const aKey = `lesson-${selectedLesson.id}-${idx}`;
                      const isPlayingThis = audioKey === aKey;
                      return (
                        <View
                          key={aKey}
                          style={[
                            styles.exampleBox,
                            {
                              backgroundColor: colors.surface,
                              borderColor: isPlayingThis ? '#34D399' : colors.border,
                              marginBottom: 10,
                            },
                          ]}
                        >
                          <View style={styles.exampleTop}>
                            <Text style={[styles.exampleLabel, { color: colors.goldText }]}>
                              {ex.label}
                            </Text>
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => void handleToggleAudio(aKey, ex)}
                              style={[
                                styles.audioPill,
                                {
                                  backgroundColor: isPlayingThis ? '#34D399' : accentBg,
                                  borderColor: isPlayingThis ? '#34D399' : accentBorder,
                                },
                              ]}
                            >
                              {isPlayingThis && audioLoading ? (
                                <ActivityIndicator size="small" color="#050507" />
                              ) : (
                                <Ionicons
                                  name={isPlayingThis ? 'stop' : 'volume-high-outline'}
                                  size={13}
                                  color={isPlayingThis ? '#050507' : accentText}
                                />
                              )}
                              <Text
                                style={[
                                  styles.audioPillText,
                                  { color: isPlayingThis ? '#050507' : accentText },
                                ]}
                              >
                                {isPlayingThis ? 'To‘xtatish' : 'Tinglash'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                          <Text style={[styles.exampleArabic, { color: colors.text }]}>
                            {ex.arabic}
                          </Text>
                          <Text style={[styles.exampleReading, { color: colors.textMuted }]}>
                            {ex.reading}
                          </Text>
                        </View>
                      );
                    })}
                  </>
                )}

                <View
                  style={[
                    styles.tipCard,
                    { backgroundColor: colors.goldSoft, borderColor: colors.gold },
                  ]}
                >
                  <Ionicons name="bulb-outline" size={18} color={colors.gold} />
                  <Text style={[styles.tipText, { color: colors.text }]}>
                    {selectedLesson.tip}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => toggleLessonDone(selectedLesson.id)}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: isDone ? colors.surface : '#065F46',
                      borderColor: isDone ? '#34D399' : '#34D399',
                      marginTop: 14,
                    },
                  ]}
                >
                  <Ionicons
                    name={isDone ? 'checkmark-circle' : 'checkmark-circle-outline'}
                    size={18}
                    color={isDone ? '#34D399' : '#FFFFFF'}
                  />
                  <Text
                    style={[
                      styles.primaryBtnText,
                      { color: isDone ? '#34D399' : '#FFFFFF' },
                    ]}
                  >
                    {isDone ? 'Tugatilgan ✓' : 'Darsni tugatdim ✓'}
                  </Text>
                </TouchableOpacity>

                {hasNext && (
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => handleStepLesson(1)}
                    style={[
                      styles.navBtn,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        marginTop: 10,
                      },
                    ]}
                  >
                    <Text style={[styles.navBtnText, { color: colors.text }]}>
                      Keyingi dars ({selectedLesson.number + 1}-dars)
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.gold} />
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          );
        })()}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  progressCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 10,
  },
  progressTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  progressTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  progressMeta: {
    fontSize: 11.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  subTabBar: {
    marginHorizontal: 16,
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 10,
  },
  subTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
  },
  subTabText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 2,
  },
  filterRow: {
    gap: 7,
    paddingBottom: 10,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  letterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 9,
  },
  letterTile: {
    width: '23.3%',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    position: 'relative',
  },
  letterOrder: {
    position: 'absolute',
    top: 5,
    left: 7,
    fontSize: 9.5,
    fontWeight: '700',
  },
  tileSpeakerIcon: {
    position: 'absolute',
    top: 5,
    right: 6,
  },
  quickLetterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginBottom: 10,
  },
  quickGlyphBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickGlyphText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 30,
    lineHeight: 42,
    includeFontPadding: true,
  },
  quickLetterTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  quickLetterSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  quickSpeakBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },
  quickMoreBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
  },
  quickMoreText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  quizAudioBtn: {
    borderRadius: 16,
    borderWidth: 1.2,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 14,
  },
  quizAudioBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  quizOptionArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 44,
    includeFontPadding: true,
  },
  heroAudioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    marginBottom: 10,
  },
  heroAudioPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  letterGlyph: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 32,
    lineHeight: 46,
    includeFontPadding: true,
  },
  letterName: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 1,
  },
  traitDots: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
    minHeight: 6,
  },
  traitDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendCard: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
  },
  lessonsList: {
    gap: 9,
  },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  lessonNumBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  lessonNumText: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  lessonTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  lessonSub: {
    fontSize: 12,
    marginTop: 1,
  },
  tajvidList: {
    gap: 11,
  },
  tajvidCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  tajvidHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  tajvidTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    flex: 1,
  },
  tajvidBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    borderWidth: 1,
  },
  tajvidBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  ruleLettersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 9,
  },
  ruleLetterChip: {
    minWidth: 32,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleLetterText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 22,
    lineHeight: 34,
    includeFontPadding: true,
  },
  tajvidExp: {
    fontSize: 12.5,
    lineHeight: 19,
    marginBottom: 10,
  },
  exampleBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  exampleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  exampleLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  audioPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  exampleArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 25,
    lineHeight: 46,
    textAlign: 'right',
    writingDirection: 'rtl',
    includeFontPadding: true,
  },
  exampleReading: {
    fontSize: 11.5,
    marginTop: 2,
    fontStyle: 'italic',
  },
  quizCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  quizMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quizStep: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quizPrompt: {
    fontSize: 16.5,
    fontWeight: '800',
    lineHeight: 23,
    marginBottom: 12,
  },
  quizArabicBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginBottom: 14,
  },
  quizArabicText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 38,
    lineHeight: 60,
    includeFontPadding: true,
    textAlign: 'center',
  },
  quizOptions: {
    gap: 9,
  },
  quizOptionBtn: {
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quizOptionText: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    paddingRight: 8,
  },
  explainBox: {
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  explainText: {
    fontSize: 12.5,
    lineHeight: 19,
    fontWeight: '600',
  },
  quizDoneWrap: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  quizTrophy: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(229, 185, 76, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  quizDoneTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  quizScoreBig: {
    fontSize: 36,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quizDoneSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 10,
  },
  primaryBtn: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 18,
    width: '100%',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalRoot: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
    paddingRight: 10,
  },
  closeBtn: { padding: 4 },
  modalScroll: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  heroGlyphCard: {
    borderRadius: 22,
    borderWidth: 1.4,
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  heroGlyph: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 74,
    lineHeight: 104,
    includeFontPadding: true,
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
    marginTop: 6,
  },
  infoBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  infoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  modalSectionLbl: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 4,
  },
  fourGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  formTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  formArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 30,
    lineHeight: 46,
    includeFontPadding: true,
  },
  formLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
  },
  detailCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  detailHeading: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  detailText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  exampleArabicLarge: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 36,
    lineHeight: 60,
    textAlign: 'center',
    includeFontPadding: true,
    marginVertical: 4,
  },
  navRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  navBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  navBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  drillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 9,
    marginBottom: 14,
  },
  drillTile: {
    width: '31.5%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  drillArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 46,
    includeFontPadding: true,
  },
  drillReading: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  drillNote: {
    fontSize: 10,
    marginTop: 1,
    textAlign: 'center',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18.5,
    fontWeight: '600',
  },
});
