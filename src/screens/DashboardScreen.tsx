import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BandRing } from '../components/BandRing';
import { Card, MetricBox, Pill, SectionHeader } from '../components/CommonUI';
import { getTodaysWord } from '../data/linguistics';
import { ROADMAP_21_DAYS } from '../data/roadmap';
import { formatBand, getBandDescriptorLabel } from '../engine/bandMath';
import { useAppStore } from '../hooks/useAppStore';
import { speakPronunciation, triggerHaptic } from '../services/speech';
import { getBandColor } from '../theme/tokens';

export type AppTab = 'home' | 'speaking' | 'writing' | 'progress' | 'settings';

interface DashboardScreenProps {
  onNavigate: (tab: AppTab, promptId?: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigate }) => {
  const { state, analytics, theme, toggleBookmarkWord, toggleRoadmapDay } = useAppStore();
  const wotd = useMemo(() => getTodaysWord(), []);
  const isBookmarked = state.bookmarkedWordIds.includes(wotd.id);

  const daysUntilExam = useMemo(() => {
    const targetMs = new Date(state.profile.examDateISO).getTime();
    const diff = Math.ceil((targetMs - Date.now()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  }, [state.profile.examDateISO]);

  const nextRoadmapTask = useMemo(() => {
    return (
      ROADMAP_21_DAYS.find((d) => !state.completedRoadmapDays.includes(d.day)) ??
      ROADMAP_21_DAYS[ROADMAP_21_DAYS.length - 1]
    );
  }, [state.completedRoadmapDays]);

  const roadmapPct = Math.round(
    (state.completedRoadmapDays.length / ROADMAP_21_DAYS.length) * 100
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Identity Row */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: theme.colors.accent }]}>
            IELTS {state.profile.examType === 'academic' ? 'ACADEMIC' : 'GENERAL TRAINING'}
          </Text>
          <Text style={[styles.greeting, { color: theme.colors.text }]}>
            IELTS Studio
          </Text>
        </View>
        <View style={styles.headerBadges}>
          <View style={[styles.streakPill, { backgroundColor: theme.colors.amberSoft }]}>
            <Ionicons name="flame" size={14} color={theme.colors.amber} />
            <Text style={[styles.streakText, { color: theme.colors.amber }]}>
              {state.streakDays}d streak
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => onNavigate('settings')}
            style={[
              styles.settingsIconBtn,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Ionicons name="options-outline" size={18} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Hero Band Readiness Card (Inspired by IELTS Flex Goal Dashboard) */}
      <Card
        theme={theme}
        style={{
          backgroundColor: theme.isDark ? '#172245' : '#1E2A5E',
          borderColor: 'transparent',
          marginBottom: 16,
          padding: 18,
        }}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.heroRingWrap}>
            <BandRing
              band={analytics.overallBand}
              targetBand={state.profile.targetBand}
              size={122}
              label="Overall"
              theme={{
                ...theme,
                colors: {
                  ...theme.colors,
                  text: '#FFFFFF',
                  textMuted: '#CBD5E1',
                  surfaceAlt: 'rgba(255,255,255,0.14)',
                  surface: '#1E2A5E',
                  primarySoft: 'rgba(255,255,255,0.18)',
                  primary: '#FFFFFF',
                },
              }}
            />
          </View>

          <View style={{ flex: 1, gap: 7 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              <View style={styles.heroChip}>
                <Ionicons name="flag-outline" size={12} color="#FDE68A" />
                <Text style={styles.heroChipText}>
                  Target {state.profile.targetBand.toFixed(1)}
                </Text>
              </View>
              <View style={styles.heroChip}>
                <Ionicons name="calendar-outline" size={12} color="#A5B4FC" />
                <Text style={styles.heroChipText}>{daysUntilExam}d left</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>
              {analytics.overallBand > 0
                ? getBandDescriptorLabel(analytics.overallBand)
                : 'Ready for Diagnostic'}
            </Text>
            <Text style={styles.heroSub}>
              {analytics.bandGapToTarget === 0 && analytics.overallBand > 0
                ? 'On target! Keep sharpening timed Speaking & Writing consistency.'
                : `Estimated ${analytics.bandGapToTarget.toFixed(1)} band to reach your ${state.profile.targetBand.toFixed(1)} goal (${analytics.readinessPercent}% ready).`}
            </Text>
          </View>
        </View>

        <View style={styles.heroSkillsRow}>
          <TouchableOpacity
            onPress={() => onNavigate('speaking')}
            style={styles.heroSkillBox}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="mic" size={15} color="#93C5FD" />
              <Text style={styles.heroSkillLabel}>Speaking</Text>
            </View>
            <Text style={styles.heroSkillBand}>{formatBand(analytics.speakingBand)}</Text>
            <Text style={styles.heroSkillMeta}>
              {state.speakingAttempts.length} session{state.speakingAttempts.length === 1 ? '' : 's'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onNavigate('writing')}
            style={styles.heroSkillBox}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="create" size={15} color="#6EE7B7" />
              <Text style={styles.heroSkillLabel}>Writing</Text>
            </View>
            <Text style={styles.heroSkillBand}>{formatBand(analytics.writingBand)}</Text>
            <Text style={styles.heroSkillMeta}>
              {state.writingSessions.reduce((s, w) => s + w.drafts.length, 0)} draft
              {state.writingSessions.reduce((s, w) => s + w.drafts.length, 0) === 1 ? '' : 's'}
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Quick Practice Launchers */}
      <SectionHeader
        theme={theme}
        title="Practice Studios"
        subtitle="Speaking sprints, full mocks & iterative writing lab"
      />
      <View style={styles.launchGrid}>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            onNavigate('speaking', 'spk-sprint-city');
          }}
          activeOpacity={0.85}
          style={[
            styles.launchCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={[styles.launchIcon, { backgroundColor: theme.colors.accentSoft }]}>
            <Ionicons name="flash" size={20} color={theme.colors.accent} />
          </View>
          <Text style={[styles.launchTitle, { color: theme.colors.text }]}>60s Voice Sprint</Text>
          <Text style={[styles.launchDesc, { color: theme.colors.textMuted }]}>
            Pace, fillers & FlexCheck IPA in 1 min
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            onNavigate('speaking', 'spk-full-mock-1');
          }}
          activeOpacity={0.85}
          style={[
            styles.launchCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={[styles.launchIcon, { backgroundColor: theme.colors.violetSoft }]}>
            <Ionicons name="mic-circle" size={20} color={theme.colors.violet} />
          </View>
          <Text style={[styles.launchTitle, { color: theme.colors.text }]}>3-Part Mock</Text>
          <Text style={[styles.launchDesc, { color: theme.colors.textMuted }]}>
            Part 1, 1-min cue card & Part 3 exam
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            onNavigate('writing', 'wrt-t2-remote');
          }}
          activeOpacity={0.85}
          style={[
            styles.launchCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={[styles.launchIcon, { backgroundColor: theme.colors.emeraldSoft }]}>
            <Ionicons name="document-text" size={20} color={theme.colors.emerald} />
          </View>
          <Text style={[styles.launchTitle, { color: theme.colors.text }]}>Task 2 Essay Lab</Text>
          <Text style={[styles.launchDesc, { color: theme.colors.textMuted }]}>
            Inline markup & Draft 1→2 lift graph
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            onNavigate('writing', 'wrt-at1-energy');
          }}
          activeOpacity={0.85}
          style={[
            styles.launchCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={[styles.launchIcon, { backgroundColor: theme.colors.skySoft }]}>
            <Ionicons name="bar-chart" size={20} color={theme.colors.sky} />
          </View>
          <Text style={[styles.launchTitle, { color: theme.colors.text }]}>Task 1 Charts</Text>
          <Text style={[styles.launchDesc, { color: theme.colors.textMuted }]}>
            Bar/line visuals & overview grading
          </Text>
        </TouchableOpacity>
      </View>

      {/* 21-Day Mastery Roadmap Card (Stimuler + IELTS Flex Study Plan) */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={styles.roadmapTop}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.roadmapEyebrow, { color: theme.colors.accent }]}>
              21-DAY MASTERY ROADMAP · {roadmapPct}% COMPLETE
            </Text>
            <Text style={[styles.roadmapTitle, { color: theme.colors.text }]}>
              Day {nextRoadmapTask.day}: {nextRoadmapTask.title}
            </Text>
          </View>
          <TouchableOpacity onPress={() => onNavigate('progress')}>
            <Text style={[styles.linkText, { color: theme.colors.accent }]}>Full Plan</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.max(5, roadmapPct)}%`, backgroundColor: theme.colors.accent },
            ]}
          />
        </View>

        <Text style={[styles.roadmapDesc, { color: theme.colors.textSecondary }]}>
          {nextRoadmapTask.description}
        </Text>

        <View style={styles.roadmapActions}>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('medium');
              const targetTab =
                nextRoadmapTask.linkedPromptId.startsWith('spk-') ? 'speaking' : 'writing';
              onNavigate(targetTab, nextRoadmapTask.linkedPromptId);
            }}
            style={[styles.primaryCta, { backgroundColor: theme.colors.primary }]}
          >
            <Ionicons name="play" size={14} color="#FFFFFF" />
            <Text style={styles.primaryCtaText}>
              Start Day {nextRoadmapTask.day} ({nextRoadmapTask.durationMinutes}m)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              triggerHaptic('success');
              toggleRoadmapDay(nextRoadmapTask.day);
            }}
            style={[
              styles.outlineBtn,
              { borderColor: theme.colors.borderStrong, backgroundColor: theme.colors.surfaceAlt },
            ]}
          >
            <Ionicons name="checkmark" size={15} color={theme.colors.emerald} />
            <Text style={[styles.outlineBtnText, { color: theme.colors.text }]}>Mark Done</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Weakest Focus Criterion Spotlight */}
      {analytics.weakestCriterion ? (
        <Card theme={theme} style={{ marginBottom: 16 }}>
          <View style={styles.focusRow}>
            <View style={[styles.focusBadge, { backgroundColor: theme.colors.amberSoft }]}>
              <Ionicons name="trending-up" size={20} color={theme.colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.focusEyebrow, { color: theme.colors.amber }]}>
                HIGHEST-LEVERAGE FOCUS CRITERION
              </Text>
              <Text style={[styles.focusTitle, { color: theme.colors.text }]}>
                {analytics.weakestCriterion.label} (Band{' '}
                {formatBand(analytics.weakestCriterion.average)})
              </Text>
              <Text style={[styles.focusSub, { color: theme.colors.textMuted }]}>
                Lifting your lowest criterion by +1.0 raises your overall IELTS score fastest.
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => onNavigate('progress')}
              style={[styles.chevronBtn, { backgroundColor: theme.colors.surfaceAlt }]}
            >
              <Ionicons name="chevron-forward" size={18} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
        </Card>
      ) : null}

      {/* Word of the Day Card (Stimuler AI Inspiration + UK/US FlexCheck Audio) */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={styles.wotdTop}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Pill
                label="Word of the Day"
                color={theme.colors.violet}
                bg={theme.colors.violetSoft}
                icon="sparkles"
              />
              <Pill
                label={wotd.bandTag}
                color={theme.colors.emerald}
                bg={theme.colors.emeraldSoft}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={[styles.wotdWord, { color: theme.colors.text }]}>{wotd.word}</Text>
              <Text style={[styles.wotdPos, { color: theme.colors.textMuted }]}>
                {wotd.partOfSpeech}
              </Text>
            </View>
            <Text style={[styles.wotdIpa, { color: theme.colors.textMuted }]}>
              UK {wotd.ipaUK} · US {wotd.ipaUS}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              toggleBookmarkWord(wotd.id);
            }}
            style={[styles.bookmarkBtn, { backgroundColor: theme.colors.surfaceAlt }]}
          >
            <Ionicons
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isBookmarked ? theme.colors.violet : theme.colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        <Text style={[styles.wotdDef, { color: theme.colors.textSecondary }]}>
          {wotd.definition}
        </Text>

        <View style={styles.audioRow}>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              speakPronunciation(wotd.word, 'en-GB', 0.86);
            }}
            style={[styles.ttsPill, { backgroundColor: theme.colors.primarySoft }]}
          >
            <Ionicons name="volume-high" size={14} color={theme.colors.primary} />
            <Text style={[styles.ttsPillText, { color: theme.colors.primary }]}>Hear UK</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              speakPronunciation(wotd.word, 'en-US', 0.86);
            }}
            style={[styles.ttsPill, { backgroundColor: theme.colors.accentSoft }]}
          >
            <Ionicons name="volume-high" size={14} color={theme.colors.accent} />
            <Text style={[styles.ttsPillText, { color: theme.colors.accent }]}>Hear US</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              speakPronunciation(wotd.speakingExample, state.profile.accent, 0.92);
            }}
            style={[styles.ttsPill, { backgroundColor: theme.colors.surfaceAlt }]}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={14} color={theme.colors.textSecondary} />
            <Text style={[styles.ttsPillText, { color: theme.colors.textSecondary }]}>
              Play Example
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.exampleBox, { backgroundColor: theme.colors.surfaceAlt }]}>
          <Text style={[styles.exampleTag, { color: theme.colors.accent }]}>SPEAKING EXAMPLE</Text>
          <Text style={[styles.exampleText, { color: theme.colors.text }]}>
            "{wotd.speakingExample}"
          </Text>
          <Text style={[styles.exampleTag, { color: theme.colors.emerald, marginTop: 8 }]}>
            ACADEMIC WRITING EXAMPLE
          </Text>
          <Text style={[styles.exampleText, { color: theme.colors.text }]}>
            "{wotd.writingExample}"
          </Text>
        </View>
      </Card>

      {/* Summary Practice Totals */}
      <View style={styles.totalsRow}>
        <MetricBox
          theme={theme}
          label="Sessions"
          value={`${analytics.totalSessions}`}
          sublabel="Graded runs"
          accentColor={theme.colors.primary}
        />
        <MetricBox
          theme={theme}
          label="Written"
          value={`${analytics.totalWordsWritten}`}
          sublabel="Total words"
          accentColor={theme.colors.emerald}
        />
        <MetricBox
          theme={theme}
          label="Roadmap"
          value={`${state.completedRoadmapDays.length}/21`}
          sublabel="Days done"
          accentColor={getBandColor(analytics.overallBand || 7, theme)}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '800',
  },
  settingsIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  heroRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroChipText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
  },
  heroSub: {
    color: '#CBD5E1',
    fontSize: 12.5,
    lineHeight: 18,
  },
  heroSkillsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  heroSkillBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 12,
  },
  heroSkillLabel: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  heroSkillBand: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },
  heroSkillMeta: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  launchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  launchCard: {
    width: '48.3%',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  launchIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  launchTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  launchDesc: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 3,
  },
  roadmapTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  roadmapEyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  roadmapTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    marginTop: 3,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    marginVertical: 10,
  },
  progressFill: {
    height: 7,
    borderRadius: 999,
  },
  roadmapDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  roadmapActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  primaryCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  outlineBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  focusBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  focusTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  focusSub: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  chevronBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wotdTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  wotdWord: {
    fontSize: 22,
    fontWeight: '900',
  },
  wotdPos: {
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  wotdIpa: {
    fontSize: 12,
    marginTop: 2,
  },
  bookmarkBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wotdDef: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 10,
  },
  audioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    marginBottom: 12,
  },
  ttsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  ttsPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  exampleBox: {
    borderRadius: 12,
    padding: 12,
  },
  exampleTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  exampleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  totalsRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
