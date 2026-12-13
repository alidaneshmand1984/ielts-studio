import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BandRing } from '../components/BandRing';
import {
  Card,
  CriterionBar,
  MetricBox,
  ModelComparisonCard,
  Pill,
  SectionHeader,
} from '../components/CommonUI';
import { PronunciationCard } from '../components/PronunciationCard';
import { WaveformVisualizer } from '../components/WaveformVisualizer';
import { SPEAKING_PROMPTS } from '../data/prompts';
import { evaluateSpeakingHybrid } from '../engine/aiService';
import { formatBand } from '../engine/bandMath';
import { useAppStore } from '../hooks/useAppStore';
import { useVoiceStudio } from '../hooks/useAudioRecorder';
import { speakPronunciation, stopSpeaking, triggerHaptic } from '../services/speech';
import { SpeakingEvaluation, SpeakingPart, SpeakingPrompt } from '../types/ielts';

interface SpeakingScreenProps {
  initialPromptId?: string | null;
  onConsumeInitialPrompt?: () => void;
}

const MODE_FILTERS: Array<{ key: 'all' | SpeakingPart; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'sprint', label: '60s Sprint' },
  { key: 'part2', label: 'Part 2 Cue Card' },
  { key: 'part3', label: 'Part 3' },
  { key: 'full_mock', label: 'Full 3-Part Mock' },
];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const SpeakingScreen: React.FC<SpeakingScreenProps> = ({
  initialPromptId,
  onConsumeInitialPrompt,
}) => {
  const { state, theme, apiKeys, addSpeakingAttempt } = useAppStore();
  const voice = useVoiceStudio();

  const [modeFilter, setModeFilter] = useState<'all' | SpeakingPart>('all');
  const [selectedPromptId, setSelectedPromptId] = useState<string>(SPEAKING_PROMPTS[0].id);
  const [transcript, setTranscript] = useState<string>('');
  const [prepNotes, setPrepNotes] = useState<string>('');
  const [prepRemaining, setPrepRemaining] = useState<number>(0);
  const [isPrepping, setIsPrepping] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [recordedSeconds, setRecordedSeconds] = useState<number>(60);
  const [showModels, setShowModels] = useState<boolean>(false);

  const prepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (initialPromptId) {
      const match = SPEAKING_PROMPTS.find((p) => p.id === initialPromptId);
      if (match) {
        setSelectedPromptId(match.id);
        setModeFilter('all');
        setEvaluation(null);
        setTranscript('');
      }
      onConsumeInitialPrompt?.();
    }
  }, [initialPromptId, onConsumeInitialPrompt]);

  useEffect(() => {
    if (voice.liveTranscript) {
      setTranscript(voice.liveTranscript);
    }
  }, [voice.liveTranscript]);

  useEffect(() => {
    return () => {
      if (prepTimerRef.current) clearInterval(prepTimerRef.current);
      stopSpeaking();
    };
  }, []);

  const filteredPrompts = useMemo(() => {
    if (modeFilter === 'all') return SPEAKING_PROMPTS;
    return SPEAKING_PROMPTS.filter((p) => p.mode === modeFilter);
  }, [modeFilter]);

  const activePrompt: SpeakingPrompt = useMemo(() => {
    return (
      SPEAKING_PROMPTS.find((p) => p.id === selectedPromptId) ??
      filteredPrompts[0] ??
      SPEAKING_PROMPTS[0]
    );
  }, [filteredPrompts, selectedPromptId]);

  const selectPrompt = (prompt: SpeakingPrompt) => {
    triggerHaptic('light');
    stopSpeaking();
    if (prepTimerRef.current) {
      clearInterval(prepTimerRef.current);
      prepTimerRef.current = null;
    }
    setIsPrepping(false);
    setPrepRemaining(0);
    setSelectedPromptId(prompt.id);
    setTranscript('');
    setPrepNotes('');
    setEvaluation(null);
    setFallbackNotice(null);
    setRecordedSeconds(prompt.targetSeconds);
    voice.resetRecording();
  };

  const togglePrepCountdown = () => {
    if (isPrepping) {
      if (prepTimerRef.current) clearInterval(prepTimerRef.current);
      prepTimerRef.current = null;
      setIsPrepping(false);
      return;
    }
    triggerHaptic('medium');
    const total = activePrompt.prepSeconds ?? 60;
    setPrepRemaining(total);
    setIsPrepping(true);
    prepTimerRef.current = setInterval(() => {
      setPrepRemaining((prev) => {
        if (prev <= 1) {
          if (prepTimerRef.current) clearInterval(prepTimerRef.current);
          prepTimerRef.current = null;
          setIsPrepping(false);
          triggerHaptic('success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleRecordPress = async () => {
    if (voice.isRecording) {
      triggerHaptic('medium');
      const result = await voice.stopRecording();
      setRecordedSeconds(result.durationSeconds);
      return;
    }
    triggerHaptic('medium');
    setEvaluation(null);
    setFallbackNotice(null);
    await voice.startRecording(state.profile.accent);
  };

  const handleUseSample = () => {
    triggerHaptic('light');
    setTranscript(activePrompt.sampleTranscript);
    const wordCount = activePrompt.sampleTranscript.trim().split(/\s+/).length;
    setRecordedSeconds(Math.max(30, Math.round((wordCount / 138) * 60)));
  };

  const handleEvaluate = async () => {
    const clean = transcript.trim();
    if (clean.length < 15) return;

    setIsEvaluating(true);
    setFallbackNotice(null);
    triggerHaptic('medium');

    const effectiveDuration =
      voice.durationSeconds >= 5
        ? voice.durationSeconds
        : recordedSeconds > 0
        ? recordedSeconds
        : Math.max(20, Math.round((clean.split(/\s+/).length / 135) * 60));

    const provider = state.profile.aiProvider;
    const activeKey =
      provider === 'gemini' ? apiKeys.gemini : provider === 'openai' ? apiKeys.openai : null;

    const { evaluation: result, fallbackReason } = await evaluateSpeakingHybrid(
      clean,
      effectiveDuration,
      activePrompt,
      provider,
      activeKey
    );

    setEvaluation(result);
    setFallbackNotice(fallbackReason ?? null);
    setIsEvaluating(false);
    triggerHaptic('success');

    addSpeakingAttempt({
      id: `spk-${Date.now()}`,
      promptId: activePrompt.id,
      promptTitle: activePrompt.title,
      mode: activePrompt.mode,
      createdAt: new Date().toISOString(),
      transcript: clean,
      notes: prepNotes.trim() || undefined,
      audioUri: voice.audioUri ?? undefined,
      durationSeconds: effectiveDuration,
      evaluation: result,
    });
  };

  const handleRetrySamePrompt = () => {
    triggerHaptic('light');
    setEvaluation(null);
    setFallbackNotice(null);
    setTranscript('');
    voice.resetRecording();
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Build highlighted filler transcript segments
  const fillerSegments = useMemo(() => {
    if (!evaluation || !transcript) return null;
    const allSpans = evaluation.fillerBreakdown
      .flatMap((f) => f.positions.map((p) => ({ ...p, word: f.word })))
      .sort((a, b) => a.start - b.start);

    const nonOverlapping: Array<{ start: number; end: number; word: string }> = [];
    for (const s of allSpans) {
      if (nonOverlapping.length === 0 || s.start >= nonOverlapping[nonOverlapping.length - 1].end) {
        nonOverlapping.push(s);
      }
    }

    const parts: Array<{ text: string; isFiller: boolean }> = [];
    let cursor = 0;
    for (const span of nonOverlapping) {
      if (span.start > cursor) {
        parts.push({ text: transcript.slice(cursor, span.start), isFiller: false });
      }
      parts.push({ text: transcript.slice(span.start, span.end), isFiller: true });
      cursor = span.end;
    }
    if (cursor < transcript.length) {
      parts.push({ text: transcript.slice(cursor), isFiller: false });
    }
    return parts;
  }, [evaluation, transcript]);

  const paceMeta = useMemo(() => {
    if (!evaluation) return { label: '—', color: theme.colors.textMuted };
    if (evaluation.paceRating === 'ideal') {
      return { label: 'Ideal', color: theme.colors.emerald };
    }
    if (evaluation.paceRating === 'too_slow') {
      return { label: 'Slow', color: theme.colors.amber };
    }
    return { label: 'Fast', color: theme.colors.rose };
  }, [evaluation, theme]);

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Banner */}
      <View style={styles.topIntro}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.screenTitle, { color: theme.colors.text }]}>Speaking Studio</Text>
          <Text style={[styles.screenSub, { color: theme.colors.textMuted }]}>
            Stimuler 60s sprints · Cue card simulator · FlexCheck pronunciation
          </Text>
        </View>
        <Pill
          label={state.profile.accent === 'en-GB' ? 'UK Audio' : 'US Audio'}
          color={theme.colors.primary}
          bg={theme.colors.primarySoft}
          icon="headset-outline"
        />
      </View>

      {/* Mode Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {MODE_FILTERS.map((m) => {
            const active = modeFilter === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                onPress={() => setModeFilter(m.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? theme.colors.white : theme.colors.textSecondary },
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Prompt Picker Horizontal Deck */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {filteredPrompts.map((p) => {
            const isSelected = p.id === activePrompt.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => selectPrompt(p)}
                activeOpacity={0.8}
                style={[
                  styles.promptCardMini,
                  {
                    backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <View style={styles.promptMiniTop}>
                  <Text
                    style={[
                      styles.promptMiniTheme,
                      { color: isSelected ? '#C7D2FE' : theme.colors.accent },
                    ]}
                    numberOfLines={1}
                  >
                    {p.theme}
                  </Text>
                  <Text
                    style={[
                      styles.promptMiniTime,
                      { color: isSelected ? '#E0E7FF' : theme.colors.textMuted },
                    ]}
                  >
                    {p.targetSeconds}s
                  </Text>
                </View>
                <Text
                  style={[
                    styles.promptMiniTitle,
                    { color: isSelected ? theme.colors.white : theme.colors.text },
                  ]}
                  numberOfLines={2}
                >
                  {p.title}
                </Text>
                <Text
                  style={[
                    styles.promptMiniDiff,
                    { color: isSelected ? '#A5B4FC' : theme.colors.textMuted },
                  ]}
                >
                  {p.difficulty}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Active Examiner Prompt Card */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={styles.promptHeaderRow}>
          <Pill
            label={activePrompt.mode.replace('_', ' ').toUpperCase()}
            color={theme.colors.accent}
            bg={theme.colors.accentSoft}
            icon="mic-outline"
          />
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              speakPronunciation(activePrompt.question, state.profile.accent, 0.94);
            }}
            style={[styles.examinerReadBtn, { backgroundColor: theme.colors.surfaceAlt }]}
          >
            <Ionicons name="volume-high" size={14} color={theme.colors.accent} />
            <Text style={[styles.examinerReadText, { color: theme.colors.accent }]}>
              Examiner Read Aloud
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.promptQuestion, { color: theme.colors.text }]}>
          {activePrompt.question}
        </Text>

        {/* Full Mock Part 1 Questions */}
        {activePrompt.part1Questions && activePrompt.part1Questions.length > 0 ? (
          <View style={[styles.subStageBox, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text style={[styles.subStageHeading, { color: theme.colors.accent }]}>
              Part 1 Warm-Up Questions
            </Text>
            {activePrompt.part1Questions.map((q, i) => (
              <Text key={i} style={[styles.bulletItem, { color: theme.colors.textSecondary }]}>
                {i + 1}. {q}
              </Text>
            ))}
          </View>
        ) : null}

        {/* Part 2 Cue Card Bullets + 1-Min Prep Notepad */}
        {activePrompt.cueCardBullets && activePrompt.cueCardBullets.length > 0 ? (
          <View style={[styles.subStageBox, { backgroundColor: theme.colors.surfaceAlt }]}>
            <View style={styles.cueTop}>
              <Text style={[styles.subStageHeading, { color: theme.colors.primary }]}>
                You should say:
              </Text>
              <TouchableOpacity
                onPress={togglePrepCountdown}
                style={[
                  styles.prepBtn,
                  {
                    backgroundColor: isPrepping ? theme.colors.amber : theme.colors.primarySoft,
                  },
                ]}
              >
                <Ionicons
                  name={isPrepping ? 'pause' : 'timer-outline'}
                  size={13}
                  color={isPrepping ? theme.colors.white : theme.colors.primary}
                />
                <Text
                  style={[
                    styles.prepBtnText,
                    { color: isPrepping ? theme.colors.white : theme.colors.primary },
                  ]}
                >
                  {isPrepping ? `Prep ${formatClock(prepRemaining)}` : 'Start 1-Min Prep'}
                </Text>
              </TouchableOpacity>
            </View>
            {activePrompt.cueCardBullets.map((b, i) => (
              <Text key={i} style={[styles.bulletItem, { color: theme.colors.textSecondary }]}>
                • {b}
              </Text>
            ))}

            <TextInput
              value={prepNotes}
              onChangeText={setPrepNotes}
              placeholder="1-minute cue card keyword notes (just like the exam notepad)..."
              placeholderTextColor={theme.colors.textMuted}
              multiline
              style={[
                styles.notepadInput,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.text,
                },
              ]}
            />
          </View>
        ) : null}

        {/* Part 3 Follow-Up Questions */}
        {(activePrompt.part3Questions || activePrompt.followUpQuestions) ? (
          <View style={[styles.subStageBox, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text style={[styles.subStageHeading, { color: theme.colors.violet }]}>
              Part 3 Examiner Follow-Ups
            </Text>
            {(activePrompt.part3Questions ?? activePrompt.followUpQuestions ?? []).map((q, i) => (
              <Text key={i} style={[styles.bulletItem, { color: theme.colors.textSecondary }]}>
                • {q}
              </Text>
            ))}
          </View>
        ) : null}

        {/* Target Band 8+ Vocabulary Strip */}
        <View style={{ marginTop: 12 }}>
          <Text style={[styles.vocabHeading, { color: theme.colors.textMuted }]}>
            TARGET BAND 8+ PHRASES (TAP TO HEAR)
          </Text>
          <View style={styles.vocabRow}>
            {activePrompt.targetVocabulary.map((word) => (
              <TouchableOpacity
                key={word}
                onPress={() => {
                  triggerHaptic('light');
                  speakPronunciation(word, state.profile.accent, 0.88);
                }}
                style={[styles.vocabChip, { backgroundColor: theme.colors.violetSoft }]}
              >
                <Ionicons name="volume-low" size={12} color={theme.colors.violet} />
                <Text style={[styles.vocabChipText, { color: theme.colors.violet }]}>{word}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Card>

      {/* Voice Recording & Transcript Capture Card */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={styles.recorderHeader}>
          <View>
            <Text style={[styles.recorderTitle, { color: theme.colors.text }]}>
              Voice Response Capture
            </Text>
            <Text style={[styles.recorderSub, { color: theme.colors.textMuted }]}>
              Target: {formatClock(activePrompt.targetSeconds)} ·{' '}
              {voice.hasSpeechRecognition
                ? 'Live transcription ready'
                : 'Record audio + review transcript'}
            </Text>
          </View>
          <View
            style={[
              styles.timerBadge,
              {
                backgroundColor: voice.isRecording
                  ? theme.colors.roseSoft
                  : theme.colors.surfaceAlt,
              },
            ]}
          >
            <View
              style={[
                styles.liveDot,
                {
                  backgroundColor: voice.isRecording
                    ? theme.colors.rose
                    : theme.colors.textMuted,
                },
              ]}
            />
            <Text
              style={[
                styles.timerText,
                { color: voice.isRecording ? theme.colors.rose : theme.colors.text },
              ]}
            >
              {formatClock(voice.durationSeconds)} / {formatClock(activePrompt.targetSeconds)}
            </Text>
          </View>
        </View>

        <WaveformVisualizer
          levels={voice.levels}
          isRecording={voice.isRecording}
          theme={theme}
        />

        {voice.permissionError ? (
          <View style={[styles.noticeBanner, { backgroundColor: theme.colors.amberSoft }]}>
            <Ionicons name="information-circle" size={16} color={theme.colors.amber} />
            <Text style={[styles.noticeText, { color: theme.colors.amber }]}>
              {voice.permissionError}
            </Text>
          </View>
        ) : null}

        {/* Primary Mic & Playback Row */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            onPress={handleRecordPress}
            activeOpacity={0.85}
            style={[
              styles.recordMainBtn,
              {
                backgroundColor: voice.isRecording ? theme.colors.rose : theme.colors.primary,
              },
            ]}
          >
            <Ionicons
              name={voice.isRecording ? 'stop' : 'mic'}
              size={20}
              color={theme.colors.white}
            />
            <Text style={styles.recordMainText}>
              {voice.isRecording ? 'Stop Recording' : 'Start Speaking'}
            </Text>
          </TouchableOpacity>

          {voice.audioUri ? (
            <TouchableOpacity
              onPress={voice.togglePlayback}
              style={[
                styles.secondaryIconBtn,
                {
                  backgroundColor: theme.colors.accentSoft,
                  borderColor: theme.colors.accent,
                },
              ]}
            >
              <Ionicons
                name={voice.isPlaying ? 'pause' : 'play'}
                size={18}
                color={theme.colors.accent}
              />
              <Text style={[styles.secondaryBtnText, { color: theme.colors.accent }]}>
                {voice.isPlaying ? 'Pause' : 'Play'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={handleUseSample}
            style={[
              styles.secondaryIconBtn,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons name="sparkles-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.secondaryBtnText, { color: theme.colors.textSecondary }]}>
              Load Sample
            </Text>
          </TouchableOpacity>
        </View>

        {/* Transcript Editor */}
        <View style={{ marginTop: 14 }}>
          <View style={styles.transcriptHeader}>
            <Text style={[styles.vocabHeading, { color: theme.colors.textMuted }]}>
              SPOKEN TRANSCRIPT
            </Text>
            <Text style={[styles.wordCountTiny, { color: theme.colors.textMuted }]}>
              {transcript.trim() ? transcript.trim().split(/\s+/).length : 0} words
            </Text>
          </View>
          <TextInput
            value={transcript}
            onChangeText={setTranscript}
            placeholder="Tap Start Speaking above — or type/dictate your spoken answer to run full Stimuler + IELTS Flex telemetry..."
            placeholderTextColor={theme.colors.textMuted}
            multiline
            textAlignVertical="top"
            style={[
              styles.transcriptInput,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
          />
        </View>

        <TouchableOpacity
          onPress={handleEvaluate}
          disabled={isEvaluating || transcript.trim().length < 15}
          activeOpacity={0.85}
          style={[
            styles.evaluateBtn,
            {
              backgroundColor:
                transcript.trim().length >= 15 ? theme.colors.emerald : theme.colors.borderStrong,
            },
          ]}
        >
          {isEvaluating ? (
            <ActivityIndicator color={theme.colors.white} size="small" />
          ) : (
            <Ionicons name="analytics-outline" size={18} color={theme.colors.white} />
          )}
          <Text style={styles.evaluateBtnText}>
            {isEvaluating ? 'Analyzing Speech & Band Score...' : 'Get Instant IELTS Band Feedback'}
          </Text>
        </TouchableOpacity>
      </Card>

      {/* Instant 360° Speaking Evaluation Report */}
      {evaluation ? (
        <View style={{ gap: 16, marginBottom: 20 }}>
          {fallbackNotice ? (
            <View style={[styles.noticeBanner, { backgroundColor: theme.colors.amberSoft }]}>
              <Ionicons name="cloud-offline-outline" size={16} color={theme.colors.amber} />
              <Text style={[styles.noticeText, { color: theme.colors.amber }]}>
                {fallbackNotice}
              </Text>
            </View>
          ) : null}

          {/* Band Overview + Retry Loop */}
          <Card theme={theme}>
            <View style={styles.scoreOverviewRow}>
              <BandRing
                band={evaluation.overallBand}
                targetBand={state.profile.targetBand}
                size={120}
                label="Speaking"
                theme={theme}
              />
              <View style={{ flex: 1, gap: 8 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Pill
                    label={`Band ${formatBand(evaluation.overallBand)} · ${evaluation.cefr}`}
                    color={theme.colors.emerald}
                    bg={theme.colors.emeraldSoft}
                  />
                  <Pill
                    label={evaluation.source === 'offline' ? 'On-Device Engine' : `${evaluation.source.toUpperCase()} AI`}
                    color={theme.colors.accent}
                    bg={theme.colors.accentSoft}
                  />
                </View>

                <Text style={[styles.overviewHeadline, { color: theme.colors.text }]}>
                  {evaluation.overallBand >= state.profile.targetBand
                    ? `Target Band ${state.profile.targetBand.toFixed(1)} Achieved!`
                    : `${(state.profile.targetBand - evaluation.overallBand).toFixed(1)} band to reach your ${state.profile.targetBand.toFixed(1)} goal`}
                </Text>

                <TouchableOpacity
                  onPress={handleRetrySamePrompt}
                  style={[styles.retryBtn, { backgroundColor: theme.colors.primarySoft }]}
                >
                  <Ionicons name="refresh" size={14} color={theme.colors.primary} />
                  <Text style={[styles.retryBtnText, { color: theme.colors.primary }]}>
                    Re-Record & Beat This Score
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Stimuler 360° Delivery Telemetry */}
            <View style={styles.telemetryGrid}>
              <MetricBox
                theme={theme}
                label="Pace"
                value={`${evaluation.wpm}`}
                sublabel={`WPM · ${paceMeta.label}`}
                accentColor={paceMeta.color}
                icon="speedometer-outline"
              />
              <MetricBox
                theme={theme}
                label="Fillers"
                value={`${evaluation.fillerTotal}`}
                sublabel={`${evaluation.fillerRatePerMin}/min`}
                accentColor={
                  evaluation.fillerTotal <= 1
                    ? theme.colors.emerald
                    : evaluation.fillerTotal <= 3
                    ? theme.colors.amber
                    : theme.colors.rose
                }
                icon="alert-circle-outline"
              />
              <MetricBox
                theme={theme}
                label="Variety"
                value={`${Math.round(evaluation.lexicalDiversity * 100)}%`}
                sublabel={`${evaluation.academicHits.length} Band 7.5+`}
                accentColor={theme.colors.violet}
                icon="book-outline"
              />
            </View>
          </Card>

          {/* Filler Word Radar Inline Highlight */}
          {fillerSegments ? (
            <Card theme={theme}>
              <SectionHeader
                theme={theme}
                title="Filler Word & Fluency Radar"
                subtitle={
                  evaluation.fillerTotal === 0
                    ? 'Zero filler words detected — clean, composed flow!'
                    : `${evaluation.fillerTotal} filler occurrence${evaluation.fillerTotal > 1 ? 's' : ''} highlighted in coral`
                }
              />
              <View style={[styles.radarBox, { backgroundColor: theme.colors.surfaceAlt }]}>
                <Text style={[styles.radarTranscript, { color: theme.colors.textSecondary }]}>
                  {fillerSegments.map((seg, i) =>
                    seg.isFiller ? (
                      <Text
                        key={i}
                        style={{
                          backgroundColor: theme.colors.roseSoft,
                          color: theme.colors.rose,
                          fontWeight: '800',
                        }}
                      >
                        {` ${seg.text} `}
                      </Text>
                    ) : (
                      <Text key={i}>{seg.text}</Text>
                    )
                  )}
                </Text>
              </View>
              {evaluation.fillerBreakdown.length > 0 ? (
                <View style={styles.vocabRow}>
                  {evaluation.fillerBreakdown.map((f) => (
                    <Pill
                      key={f.word}
                      label={`"${f.word}" ×${f.count}`}
                      color={theme.colors.rose}
                      bg={theme.colors.roseSoft}
                    />
                  ))}
                </View>
              ) : null}
            </Card>
          ) : null}

          {/* Official 4 IELTS Speaking Criteria */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="4 IELTS Speaking Criteria"
              subtitle={`Vertical tick marks your Target Band (${state.profile.targetBand.toFixed(1)})`}
            />
            <CriterionBar
              theme={theme}
              criterion={evaluation.criteria.fluency}
              targetBand={state.profile.targetBand}
            />
            <CriterionBar
              theme={theme}
              criterion={evaluation.criteria.lexical}
              targetBand={state.profile.targetBand}
            />
            <CriterionBar
              theme={theme}
              criterion={evaluation.criteria.grammar}
              targetBand={state.profile.targetBand}
            />
            <CriterionBar
              theme={theme}
              criterion={evaluation.criteria.pronunciation}
              targetBand={state.profile.targetBand}
            />
          </Card>

          {/* FlexCheck Pronunciation Spotter */}
          <PronunciationCard items={evaluation.pronunciationSpotter} theme={theme} />

          {/* Strengths & Concrete Action Plan */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="Coach Strengths & Next-Try Plan"
              subtitle="Focus on 1–2 adjustments on your immediate retry"
            />
            <View style={{ gap: 8, marginBottom: 14 }}>
              {evaluation.strengths.map((s, idx) => (
                <View key={idx} style={styles.listRow}>
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.emerald} />
                  <Text style={[styles.listText, { color: theme.colors.textSecondary }]}>{s}</Text>
                </View>
              ))}
            </View>
            <View style={[styles.actionDivider, { backgroundColor: theme.colors.border }]} />
            <View style={{ gap: 8, marginTop: 12 }}>
              {evaluation.actionPlan.map((step, idx) => (
                <View key={idx} style={styles.listRow}>
                  <Ionicons name="arrow-forward-circle" size={16} color={theme.colors.accent} />
                  <Text style={[styles.listText, { color: theme.colors.text }]}>{step}</Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Vocabulary Upgrades */}
          {evaluation.upgrades.length > 0 ? (
            <Card theme={theme}>
              <SectionHeader
                theme={theme}
                title="Band 8+ Lexical Upgrades"
                subtitle="Swap basic spoken expressions for natural high-band phrasing"
              />
              <View style={{ gap: 10 }}>
                {evaluation.upgrades.map((u, idx) => (
                  <View
                    key={idx}
                    style={[styles.upgradeCard, { backgroundColor: theme.colors.surfaceAlt }]}
                  >
                    <View style={styles.upgradeTop}>
                      <Text style={[styles.upgradeOld, { color: theme.colors.rose }]}>
                        "{u.original}"
                      </Text>
                      <Ionicons name="arrow-forward" size={14} color={theme.colors.textMuted} />
                      <Text style={[styles.upgradeNew, { color: theme.colors.emerald }]}>
                        {u.upgrade}
                      </Text>
                    </View>
                    <Text style={[styles.upgradeReason, { color: theme.colors.textMuted }]}>
                      {u.example}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
        </View>
      ) : null}

      {/* Expandable Band 7 vs Band 8.5 Model Answers */}
      <TouchableOpacity
        onPress={() => setShowModels((v) => !v)}
        style={[
          styles.modelToggleBar,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="school-outline" size={18} color={theme.colors.accent} />
          <Text style={[styles.modelToggleText, { color: theme.colors.text }]}>
            {showModels ? 'Hide Band 7.0 vs. 8.5 Model Answers' : 'Study Band 7.0 vs. 8.5 Model Answers'}
          </Text>
        </View>
        <Ionicons
          name={showModels ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={theme.colors.textMuted}
        />
      </TouchableOpacity>

      {showModels ? (
        <View style={{ marginTop: 10, marginBottom: 24 }}>
          <ModelComparisonCard
            theme={theme}
            models={activePrompt.models}
            onSpeakText={(txt) => speakPronunciation(txt, state.profile.accent, 0.94)}
          />
        </View>
      ) : (
        <View style={{ height: 24 }} />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  topIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  screenSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  promptCardMini: {
    width: 215,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    justifyContent: 'space-between',
  },
  promptMiniTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  promptMiniTheme: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    flex: 1,
  },
  promptMiniTime: {
    fontSize: 11,
    fontWeight: '700',
  },
  promptMiniTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 6,
  },
  promptMiniDiff: {
    fontSize: 11,
    fontWeight: '600',
  },
  promptHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  examinerReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  examinerReadText: {
    fontSize: 12,
    fontWeight: '700',
  },
  promptQuestion: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 23,
  },
  subStageBox: {
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
    gap: 6,
  },
  cueTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  subStageHeading: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  prepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  prepBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  bulletItem: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  notepadInput: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 62,
    fontSize: 13,
  },
  vocabHeading: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 7,
  },
  vocabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  vocabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  vocabChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  recorderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  recorderTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  recorderSub: {
    fontSize: 12,
    marginTop: 2,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    marginTop: 10,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    lineHeight: 17,
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  recordMainBtn: {
    flex: 1,
    minWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  recordMainText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  secondaryIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  transcriptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wordCountTiny: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  transcriptInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 112,
    fontSize: 14,
    lineHeight: 20,
  },
  evaluateBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  evaluateBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  scoreOverviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  overviewHeadline: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  retryBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  telemetryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  radarBox: {
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  radarTranscript: {
    fontSize: 14,
    lineHeight: 22,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  listText: {
    fontSize: 13.5,
    lineHeight: 19,
    flex: 1,
  },
  actionDivider: {
    height: 1,
    width: '100%',
  },
  upgradeCard: {
    borderRadius: 12,
    padding: 12,
  },
  upgradeTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  upgradeOld: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'line-through',
  },
  upgradeNew: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  upgradeReason: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  modelToggleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
  },
  modelToggleText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
