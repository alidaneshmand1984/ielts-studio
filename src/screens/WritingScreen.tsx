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
import { AnnotatedEssayView } from '../components/AnnotatedEssayView';
import { BandRing } from '../components/BandRing';
import { IterationProgressChart, Task1DataVisual } from '../components/Charts';
import {
  Card,
  CriterionBar,
  MetricBox,
  ModelComparisonCard,
  Pill,
  SectionHeader,
} from '../components/CommonUI';
import { WRITING_PROMPTS } from '../data/prompts';
import { evaluateWritingHybrid } from '../engine/aiService';
import { formatBand, formatBandDelta } from '../engine/bandMath';
import { compareWritingDrafts } from '../engine/writingAnalyzer';
import { useAppStore } from '../hooks/useAppStore';
import { triggerHaptic } from '../services/speech';
import {
  WritingAnnotation,
  WritingDraft,
  WritingPrompt,
  WritingTaskType,
} from '../types/ielts';

interface WritingScreenProps {
  initialPromptId?: string | null;
  onConsumeInitialPrompt?: () => void;
}

const TASK_FILTERS: Array<{ key: 'all' | WritingTaskType; label: string }> = [
  { key: 'all', label: 'All Workbooks' },
  { key: 'task2', label: 'Task 2 Essays' },
  { key: 'academic_task1', label: 'Academic Task 1' },
  { key: 'general_task1', label: 'General Letter' },
];

const DIAGNOSTIC_SAMPLE_BY_TYPE: Record<WritingTaskType, string> = {
  task2:
    "Nowadays, a lot of companies let staff work from home. I think it's a very good idea although there is many challenges for teams. First, workers don't have to commute every morning so they save time and stress! In the other hand, some employees feel lonely and discuss about communication problems with managers. Despite of these things, the enviroment gets better because fewer cars drive downtown. In conclusion, remote work is more better for society and kids can spend time with parents.",
  academic_task1:
    "The chart shows renewable electricity in four countries in 2010, 2018 and 2025. Spain was 33% in 2010 and Germany was 17%. Japan was 10% and UK was 7%. In 2018, Germany increased to 35% and UK went up a lot of percent to 33%. In 2025, Germany was the highest at 58% and Spain was 56%. Japan didn't reach 30% and stayed very bad compared to Europe. There is many differences between the countries.",
  general_task1:
    "Dear Manager,\n\nI'm writing to complain about a big problem at your hotel during our workshop. We booked a conference room with projector and Wi-Fi, however things didn't work well! During the morning session, the projector stopped and there is many delays. In the other hand, the lunch didn't have vegetarian food even though we sent informations earlier. I think you should to give us a refund and make sure equipment is checked next time.\n\nThanks,\nAlex",
};

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const WritingScreen: React.FC<WritingScreenProps> = ({
  initialPromptId,
  onConsumeInitialPrompt,
}) => {
  const { state, theme, apiKeys, saveWritingDraft, updateProfile } = useAppStore();

  const [filter, setFilter] = useState<'all' | WritingTaskType>('all');
  const [selectedPromptId, setSelectedPromptId] = useState<string>(WRITING_PROMPTS[0].id);
  const [essayText, setEssayText] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(WRITING_PROMPTS[0].recommendedMinutes * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [activeDraftIndex, setActiveDraftIndex] = useState<number | null>(null);
  const [showToolkit, setShowToolkit] = useState<boolean>(false);
  const [showModels, setShowModels] = useState<boolean>(false);
  const [appliedToast, setAppliedToast] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (initialPromptId) {
      const match = WRITING_PROMPTS.find((p) => p.id === initialPromptId);
      if (match) {
        selectPrompt(match);
        setFilter('all');
      }
      onConsumeInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPromptId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const filteredPrompts = useMemo(() => {
    if (filter === 'all') return WRITING_PROMPTS;
    return WRITING_PROMPTS.filter((p) => p.taskType === filter);
  }, [filter]);

  const activePrompt: WritingPrompt = useMemo(() => {
    return (
      WRITING_PROMPTS.find((p) => p.id === selectedPromptId) ??
      filteredPrompts[0] ??
      WRITING_PROMPTS[0]
    );
  }, [filteredPrompts, selectedPromptId]);

  const existingSession = useMemo(() => {
    return state.writingSessions.find((s) => s.promptId === activePrompt.id) ?? null;
  }, [activePrompt.id, state.writingSessions]);

  const displayedDraft: WritingDraft | null = useMemo(() => {
    if (!existingSession || existingSession.drafts.length === 0) return null;
    const idx =
      activeDraftIndex !== null && activeDraftIndex < existingSession.drafts.length
        ? activeDraftIndex
        : existingSession.drafts.length - 1;
    return existingSession.drafts[idx] ?? null;
  }, [activeDraftIndex, existingSession]);

  const previousDraft: WritingDraft | null = useMemo(() => {
    if (!existingSession || !displayedDraft || displayedDraft.draftNumber <= 1) return null;
    return existingSession.drafts[displayedDraft.draftNumber - 2] ?? null;
  }, [displayedDraft, existingSession]);

  const draftDelta = useMemo(() => {
    if (!previousDraft || !displayedDraft) return null;
    return compareWritingDrafts(previousDraft, displayedDraft);
  }, [previousDraft, displayedDraft]);

  const selectPrompt = (prompt: WritingPrompt) => {
    triggerHaptic('light');
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerRunning(false);
    setSelectedPromptId(prompt.id);
    setSecondsLeft(prompt.recommendedMinutes * 60);
    setFallbackNotice(null);
    setAppliedToast(null);
    const session = state.writingSessions.find((s) => s.promptId === prompt.id);
    if (session && session.drafts.length > 0) {
      const latest = session.drafts[session.drafts.length - 1];
      setEssayText(latest.text);
      setActiveDraftIndex(session.drafts.length - 1);
    } else {
      setEssayText('');
      setActiveDraftIndex(null);
    }
  };

  // Sync initial essay text for first-loaded seeded prompt once
  useEffect(() => {
    if (essayText === '' && existingSession && existingSession.drafts.length > 0) {
      const latest = existingSession.drafts[existingSession.drafts.length - 1];
      setEssayText(latest.text);
      setActiveDraftIndex(existingSession.drafts.length - 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePrompt.id]);

  const toggleTimer = () => {
    if (timerRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setTimerRunning(false);
      return;
    }
    triggerHaptic('light');
    setTimerRunning(true);
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setTimerRunning(false);
          triggerHaptic('success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const resetTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setTimerRunning(false);
    setSecondsLeft(activePrompt.recommendedMinutes * 60);
  };

  const liveWordCount = useMemo(() => {
    const trimmed = essayText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [essayText]);

  const wordProgressPct = Math.min(100, Math.round((liveWordCount / activePrompt.minWords) * 100));
  const meetsMinWords = liveWordCount >= activePrompt.minWords;
  const nextDraftNum = (existingSession?.drafts.length ?? 0) + 1;

  const handleSubmitDraft = async () => {
    const clean = essayText.trim();
    if (clean.length < 30) return;

    setIsEvaluating(true);
    setFallbackNotice(null);
    setAppliedToast(null);
    triggerHaptic('medium');

    const elapsedSeconds = Math.max(
      30,
      activePrompt.recommendedMinutes * 60 - secondsLeft
    );

    const provider = state.profile.aiProvider;
    const activeKey =
      provider === 'gemini' ? apiKeys.gemini : provider === 'openai' ? apiKeys.openai : null;

    const { evaluation, fallbackReason } = await evaluateWritingHybrid(
      clean,
      activePrompt,
      provider,
      activeKey
    );

    const { draftNumber } = saveWritingDraft(activePrompt, {
      createdAt: new Date().toISOString(),
      text: clean,
      durationSeconds: elapsedSeconds,
      evaluation,
    });

    setActiveDraftIndex(draftNumber - 1);
    setFallbackNotice(fallbackReason ?? null);
    setIsEvaluating(false);
    triggerHaptic('success');
  };

  const handleApplyFix = (annotation: WritingAnnotation) => {
    const cleanReplacement = annotation.suggestion.split(' / ')[0].trim();
    // Replace the exact substring in the current editor text safely
    if (essayText.includes(annotation.matchedText)) {
      const updated = essayText.replace(annotation.matchedText, cleanReplacement);
      setEssayText(updated);
      setAppliedToast(
        `Updated "${annotation.matchedText}" → "${cleanReplacement}". Tap "Check Again" to score your revision!`
      );
    }
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.topIntro}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.screenTitle, { color: theme.colors.text }]}>Writing Lab</Text>
          <Text style={[styles.screenSub, { color: theme.colors.textMuted }]}>
            Cambridge Write & Improve markup · Iterative drafts · IELTS rubric
          </Text>
        </View>
        <Pill
          label={state.profile.examType === 'academic' ? 'Academic' : 'General'}
          color={theme.colors.emerald}
          bg={theme.colors.emeraldSoft}
          icon="document-text-outline"
        />
      </View>

      {/* Task Type Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {TASK_FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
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
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Workbook Prompt Cards */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {filteredPrompts.map((p) => {
            const isSelected = p.id === activePrompt.id;
            const sess = state.writingSessions.find((s) => s.promptId === p.id);
            const bestBand =
              sess && sess.drafts.length > 0
                ? Math.max(...sess.drafts.map((d) => d.evaluation.overallBand))
                : null;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => selectPrompt(p)}
                activeOpacity={0.82}
                style={[
                  styles.workbookCard,
                  {
                    backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <View style={styles.wbTop}>
                  <Text
                    style={[
                      styles.wbCategory,
                      { color: isSelected ? '#C7D2FE' : theme.colors.accent },
                    ]}
                    numberOfLines={1}
                  >
                    {p.minWords}+ words · {p.recommendedMinutes}m
                  </Text>
                  {bestBand ? (
                    <View
                      style={[
                        styles.wbBandBadge,
                        { backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : theme.colors.emeraldSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.wbBandText,
                          { color: isSelected ? '#FFFFFF' : theme.colors.emerald },
                        ]}
                      >
                        {formatBand(bestBand)}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.wbTitle,
                    { color: isSelected ? theme.colors.white : theme.colors.text },
                  ]}
                  numberOfLines={2}
                >
                  {p.title}
                </Text>
                <Text
                  style={[
                    styles.wbMeta,
                    { color: isSelected ? '#A5B4FC' : theme.colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {sess ? `${sess.drafts.length} draft${sess.drafts.length > 1 ? 's' : ''} saved` : p.difficulty}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Active Task Prompt + Academic Chart Visual */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={styles.promptTopBar}>
          <Pill
            label={activePrompt.category}
            color={theme.colors.accent}
            bg={theme.colors.accentSoft}
          />
          <View style={styles.timerGroup}>
            <TouchableOpacity
              onPress={toggleTimer}
              style={[
                styles.timerBtn,
                { backgroundColor: timerRunning ? theme.colors.amber : theme.colors.primarySoft },
              ]}
            >
              <Ionicons
                name={timerRunning ? 'pause' : 'timer-outline'}
                size={13}
                color={timerRunning ? '#FFFFFF' : theme.colors.primary}
              />
              <Text
                style={[
                  styles.timerBtnText,
                  { color: timerRunning ? '#FFFFFF' : theme.colors.primary },
                ]}
              >
                {formatTimer(secondsLeft)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={resetTimer}
              style={[styles.resetTiny, { backgroundColor: theme.colors.surfaceAlt }]}
            >
              <Ionicons name="refresh" size={14} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.promptInstruction, { color: theme.colors.text }]}>
          {activePrompt.instruction}
        </Text>

        {activePrompt.chartData ? (
          <Task1DataVisual dataset={activePrompt.chartData} theme={theme} />
        ) : null}

        {/* Expandable Examiner Checklist & Phrases */}
        <TouchableOpacity
          onPress={() => setShowToolkit((v) => !v)}
          style={[styles.toolkitToggle, { borderTopColor: theme.colors.border }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="list-outline" size={15} color={theme.colors.accent} />
            <Text style={[styles.toolkitToggleText, { color: theme.colors.accent }]}>
              {showToolkit ? 'Hide Exam Checklist & Band 8+ Starters' : 'Show Exam Checklist & Band 8+ Starters'}
            </Text>
          </View>
          <Ionicons
            name={showToolkit ? 'chevron-up' : 'chevron-down'}
            size={15}
            color={theme.colors.accent}
          />
        </TouchableOpacity>

        {showToolkit ? (
          <View style={[styles.toolkitBody, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text style={[styles.toolkitLabel, { color: theme.colors.text }]}>
              Examiner Checklist:
            </Text>
            {activePrompt.keyChecklist.map((c, idx) => (
              <Text key={idx} style={[styles.toolkitItem, { color: theme.colors.textSecondary }]}>
                ✓ {c}
              </Text>
            ))}
            <Text style={[styles.toolkitLabel, { color: theme.colors.text, marginTop: 8 }]}>
              Band 8+ Sentence Starters (tap to insert):
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {activePrompt.usefulPhrases.map((ph) => (
                <TouchableOpacity
                  key={ph}
                  onPress={() => {
                    triggerHaptic('light');
                    setEssayText((prev) => (prev ? `${prev}\n${ph} ` : `${ph} `));
                  }}
                  style={[styles.starterChip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <Text style={[styles.starterChipText, { color: theme.colors.accent }]}>{ph}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}
      </Card>

      {/* Essay Editor Card with IELTS Minimum Word Guard */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={styles.editorHeader}>
          <View>
            <Text style={[styles.editorTitle, { color: theme.colors.text }]}>
              Draft Editor · Next: Draft #{nextDraftNum}
            </Text>
            <Text style={[styles.editorSub, { color: theme.colors.textMuted }]}>
              Revise & resubmit as many times as you like to track improvement
            </Text>
          </View>
        </View>

        {/* Word Count Progress Bar */}
        <View style={styles.wordBarWrap}>
          <View style={styles.wordBarTop}>
            <Text
              style={[
                styles.wordCountText,
                { color: meetsMinWords ? theme.colors.emerald : theme.colors.amber },
              ]}
            >
              {liveWordCount} / {activePrompt.minWords} min words
            </Text>
            <Text style={[styles.wordStatusTag, { color: theme.colors.textMuted }]}>
              {meetsMinWords
                ? 'Target length met ✓'
                : `${activePrompt.minWords - liveWordCount} more recommended`}
            </Text>
          </View>
          <View style={[styles.wordTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
            <View
              style={[
                styles.wordFill,
                {
                  width: `${wordProgressPct}%`,
                  backgroundColor: meetsMinWords ? theme.colors.emerald : theme.colors.amber,
                },
              ]}
            />
          </View>
        </View>

        {appliedToast ? (
          <View style={[styles.toastBanner, { backgroundColor: theme.colors.emeraldSoft }]}>
            <Ionicons name="checkmark-circle" size={15} color={theme.colors.emerald} />
            <Text style={[styles.toastText, { color: theme.colors.emerald }]}>{appliedToast}</Text>
          </View>
        ) : null}

        <TextInput
          value={essayText}
          onChangeText={setEssayText}
          placeholder={`Write your ${activePrompt.minWords}+ word IELTS response here. Use clear paragraphs separated by blank lines...`}
          placeholderTextColor={theme.colors.textMuted}
          multiline
          textAlignVertical="top"
          style={[
            styles.essayInput,
            {
              backgroundColor: theme.colors.surfaceAlt,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            },
          ]}
        />

        {/* Quick Practice Loaders */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              setEssayText(DIAGNOSTIC_SAMPLE_BY_TYPE[activePrompt.taskType]);
            }}
            style={[styles.quickBtn, { backgroundColor: theme.colors.amberSoft }]}
          >
            <Ionicons name="construct-outline" size={14} color={theme.colors.amber} />
            <Text style={[styles.quickBtnText, { color: theme.colors.amber }]}>
              Load Band 6 Draft (Try Markup)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              setEssayText(activePrompt.sampleDraft);
            }}
            style={[styles.quickBtn, { backgroundColor: theme.colors.accentSoft }]}
          >
            <Ionicons name="sparkles-outline" size={14} color={theme.colors.accent} />
            <Text style={[styles.quickBtnText, { color: theme.colors.accent }]}>
              Load Band 8+ Sample
            </Text>
          </TouchableOpacity>

          {essayText.length > 0 ? (
            <TouchableOpacity
              onPress={() => setEssayText('')}
              style={[styles.quickBtn, { backgroundColor: theme.colors.surfaceAlt }]}
            >
              <Text style={[styles.quickBtnText, { color: theme.colors.textMuted }]}>Clear</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          onPress={handleSubmitDraft}
          disabled={isEvaluating || essayText.trim().length < 30}
          activeOpacity={0.85}
          style={[
            styles.checkBtn,
            {
              backgroundColor:
                essayText.trim().length >= 30 ? theme.colors.primary : theme.colors.borderStrong,
            },
          ]}
        >
          {isEvaluating ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Ionicons name="checkmark-done-outline" size={19} color="#FFFFFF" />
          )}
          <Text style={styles.checkBtnText}>
            {isEvaluating
              ? 'Scoring Criteria & Annotating Sentences...'
              : existingSession
              ? `Check Again (Save as Draft #${nextDraftNum})`
              : 'Check Writing & Get Instant Feedback'}
          </Text>
        </TouchableOpacity>
      </Card>

      {/* Evaluation Results & Iterative Draft History */}
      {displayedDraft ? (
        <View style={{ gap: 16, marginBottom: 20 }}>
          {fallbackNotice ? (
            <View style={[styles.toastBanner, { backgroundColor: theme.colors.amberSoft }]}>
              <Ionicons name="cloud-offline-outline" size={15} color={theme.colors.amber} />
              <Text style={[styles.toastText, { color: theme.colors.amber }]}>
                {fallbackNotice}
              </Text>
            </View>
          ) : null}

          {/* Cambridge Write & Improve Draft Progress Card */}
          <Card theme={theme}>
            <View style={styles.scoreRow}>
              <BandRing
                band={displayedDraft.evaluation.overallBand}
                targetBand={state.profile.targetBand}
                size={120}
                label={`Draft #${displayedDraft.draftNumber}`}
                theme={theme}
              />
              <View style={{ flex: 1, gap: 8 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Pill
                    label={`Band ${formatBand(displayedDraft.evaluation.overallBand)} · ${displayedDraft.evaluation.cefr}`}
                    color={theme.colors.emerald}
                    bg={theme.colors.emeraldSoft}
                  />
                  <Pill
                    label={`${displayedDraft.evaluation.annotations.length} annotations`}
                    color={
                      displayedDraft.evaluation.annotations.length === 0
                        ? theme.colors.emerald
                        : theme.colors.amber
                    }
                    bg={
                      displayedDraft.evaluation.annotations.length === 0
                        ? theme.colors.emeraldSoft
                        : theme.colors.amberSoft
                    }
                  />
                </View>

                {draftDelta ? (
                  <View
                    style={[
                      styles.deltaBanner,
                      {
                        backgroundColor:
                          draftDelta.bandDelta >= 0
                            ? theme.colors.emeraldSoft
                            : theme.colors.roseSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.deltaTitle,
                        {
                          color:
                            draftDelta.bandDelta >= 0
                              ? theme.colors.emerald
                              : theme.colors.rose,
                        },
                      ]}
                    >
                      vs. Draft #{displayedDraft.draftNumber - 1}:{' '}
                      {formatBandDelta(draftDelta.bandDelta)} Band ·{' '}
                      {draftDelta.annotationDelta <= 0
                        ? `${draftDelta.annotationDelta} alerts`
                        : `+${draftDelta.annotationDelta} alerts`}
                    </Text>
                    <Text style={[styles.deltaSub, { color: theme.colors.textSecondary }]}>
                      {draftDelta.summary}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.firstDraftHint, { color: theme.colors.textSecondary }]}>
                    Edit highlighted spans below and tap "Check Again" to chart your Draft 1 → 2 lift!
                  </Text>
                )}
              </View>
            </View>

            {/* Draft Selector Pills & Curve */}
            {existingSession && existingSession.drafts.length > 0 ? (
              <View style={{ marginTop: 12 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                    {existingSession.drafts.map((d, idx) => {
                      const active = d.draftNumber === displayedDraft.draftNumber;
                      return (
                        <TouchableOpacity
                          key={d.draftNumber}
                          onPress={() => {
                            setActiveDraftIndex(idx);
                            setEssayText(d.text);
                          }}
                          style={[
                            styles.draftPill,
                            {
                              backgroundColor: active
                                ? theme.colors.primary
                                : theme.colors.surfaceAlt,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.draftPillText,
                              { color: active ? '#FFFFFF' : theme.colors.textSecondary },
                            ]}
                          >
                            Draft #{d.draftNumber} · {formatBand(d.evaluation.overallBand)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                {existingSession.drafts.length >= 2 ? (
                  <IterationProgressChart
                    drafts={existingSession.drafts}
                    targetBand={state.profile.targetBand}
                    theme={theme}
                  />
                ) : null}
              </View>
            ) : null}

            {/* Quick Stats Strip */}
            <View style={styles.metricsRow}>
              <MetricBox
                theme={theme}
                label="Words"
                value={`${displayedDraft.evaluation.wordCount}`}
                sublabel={`${displayedDraft.evaluation.paragraphCount} paragraphs`}
                accentColor={
                  displayedDraft.evaluation.meetsWordCount
                    ? theme.colors.emerald
                    : theme.colors.rose
                }
              />
              <MetricBox
                theme={theme}
                label="Academic"
                value={`${Math.round(displayedDraft.evaluation.academicWordRatio * 100)}%`}
                sublabel="AWL/C1 density"
                accentColor={theme.colors.violet}
              />
              <MetricBox
                theme={theme}
                label="Avg Sent."
                value={`${displayedDraft.evaluation.avgSentenceLength}w`}
                sublabel="Goal 16–25w"
                accentColor={theme.colors.accent}
              />
            </View>
          </Card>

          {/* Signature Cambridge Write & Improve Interactive Essay Markup */}
          <AnnotatedEssayView
            text={displayedDraft.text}
            evaluation={displayedDraft.evaluation}
            hintMode={state.profile.selfDiscoveryHintMode}
            onToggleHintMode={() =>
              updateProfile({ selfDiscoveryHintMode: !state.profile.selfDiscoveryHintMode })
            }
            onApplyFix={handleApplyFix}
            theme={theme}
          />

          {/* 4 Official IELTS Writing Criteria */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="4 IELTS Writing Criteria"
              subtitle={`Vertical tick marks your Target Band (${state.profile.targetBand.toFixed(1)})`}
            />
            <CriterionBar
              theme={theme}
              criterion={displayedDraft.evaluation.criteria.task}
              targetBand={state.profile.targetBand}
            />
            <CriterionBar
              theme={theme}
              criterion={displayedDraft.evaluation.criteria.coherence}
              targetBand={state.profile.targetBand}
            />
            <CriterionBar
              theme={theme}
              criterion={displayedDraft.evaluation.criteria.lexical}
              targetBand={state.profile.targetBand}
            />
            <CriterionBar
              theme={theme}
              criterion={displayedDraft.evaluation.criteria.grammar}
              targetBand={state.profile.targetBand}
            />
          </Card>

          {/* Next Revision Checklist */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="What Worked & Next Revision Focus"
              subtitle="Prioritized edits to push your next draft up +0.5 band"
            />
            <View style={{ gap: 8, marginBottom: 12 }}>
              {displayedDraft.evaluation.strengths.map((s, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.emerald} />
                  <Text style={[styles.bulletText, { color: theme.colors.textSecondary }]}>
                    {s}
                  </Text>
                </View>
              ))}
            </View>
            <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
            <View style={{ gap: 8, marginTop: 12 }}>
              {displayedDraft.evaluation.nextRevisionFocus.map((tip, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Ionicons name="create-outline" size={16} color={theme.colors.amber} />
                  <Text style={[styles.bulletText, { color: theme.colors.text }]}>{tip}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => scrollRef.current?.scrollTo({ y: 240, animated: true })}
              style={[styles.reviseCta, { backgroundColor: theme.colors.primarySoft }]}
            >
              <Ionicons name="arrow-up-circle-outline" size={16} color={theme.colors.primary} />
              <Text style={[styles.reviseCtaText, { color: theme.colors.primary }]}>
                Jump Back to Editor & Submit Draft #{nextDraftNum}
              </Text>
            </TouchableOpacity>
          </Card>
        </View>
      ) : null}

      {/* Band 7 vs Band 8.5 Model Study Drawer */}
      <TouchableOpacity
        onPress={() => setShowModels((v) => !v)}
        style={[
          styles.modelToggleBar,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="ribbon-outline" size={18} color={theme.colors.emerald} />
          <Text style={[styles.modelToggleText, { color: theme.colors.text }]}>
            {showModels
              ? 'Hide Band 7.0 vs. Band 8.5 Model Essays'
              : 'Compare Band 7.0 vs. Band 8.5 Model Essays'}
          </Text>
        </View>
        <Ionicons
          name={showModels ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={theme.colors.textMuted}
        />
      </TouchableOpacity>

      {showModels ? (
        <View style={{ marginTop: 10, marginBottom: 26 }}>
          <ModelComparisonCard theme={theme} models={activePrompt.models} />
        </View>
      ) : (
        <View style={{ height: 26 }} />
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
  workbookCard: {
    width: 220,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    justifyContent: 'space-between',
  },
  wbTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 6,
  },
  wbCategory: {
    fontSize: 11,
    fontWeight: '800',
  },
  wbBandBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  wbBandText: {
    fontSize: 11,
    fontWeight: '800',
  },
  wbTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 6,
  },
  wbMeta: {
    fontSize: 11,
    fontWeight: '600',
  },
  promptTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  timerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  timerBtnText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  resetTiny: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptInstruction: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 22,
  },
  toolkitToggle: {
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolkitToggleText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  toolkitBody: {
    marginTop: 10,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  toolkitLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  toolkitItem: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  starterChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  starterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  editorHeader: {
    marginBottom: 10,
  },
  editorTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  editorSub: {
    fontSize: 12,
    marginTop: 2,
  },
  wordBarWrap: {
    marginBottom: 10,
  },
  wordBarTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  wordCountText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  wordStatusTag: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  wordTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  wordFill: {
    height: 7,
    borderRadius: 999,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
    borderRadius: 11,
    marginBottom: 10,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    lineHeight: 17,
  },
  essayInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    minHeight: 195,
    fontSize: 14.5,
    lineHeight: 22,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  quickBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  checkBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  checkBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  deltaBanner: {
    borderRadius: 12,
    padding: 10,
  },
  deltaTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  deltaSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  firstDraftHint: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  draftPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  draftPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletText: {
    fontSize: 13.5,
    lineHeight: 19,
    flex: 1,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  reviseCta: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  reviseCtaText: {
    fontSize: 13,
    fontWeight: '800',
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
