import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BandTrendChart, CriteriaRadarChart } from '../components/Charts';
import { Card, MetricBox, Pill, SectionHeader } from '../components/CommonUI';
import { ROADMAP_21_DAYS } from '../data/roadmap';
import { formatBand } from '../engine/bandMath';
import { useAppStore } from '../hooks/useAppStore';
import { triggerHaptic } from '../services/speech';
import { getBandColor, getBandSoftBg } from '../theme/tokens';
import { AppTab } from './DashboardScreen';

interface ProgressScreenProps {
  onNavigate: (tab: AppTab, promptId?: string) => void;
}

export const ProgressScreen: React.FC<ProgressScreenProps> = ({ onNavigate }) => {
  const { state, analytics, theme, toggleRoadmapDay } = useAppStore();
  const [subTab, setSubTab] = useState<'analytics' | 'roadmap' | 'history'>('analytics');

  const combinedHistory = [
    ...state.speakingAttempts.map((a) => ({
      id: a.id,
      skill: 'speaking' as const,
      title: a.promptTitle,
      promptId: a.promptId,
      dateISO: a.createdAt,
      band: a.evaluation.overallBand,
      meta: `${a.evaluation.wpm} WPM · ${a.evaluation.fillerTotal} fillers · ${a.durationSeconds}s`,
    })),
    ...state.writingSessions.map((ws) => {
      const latest = ws.drafts[ws.drafts.length - 1];
      const first = ws.drafts[0];
      const lift =
        ws.drafts.length > 1
          ? latest.evaluation.overallBand - first.evaluation.overallBand
          : 0;
      return {
        id: ws.id,
        skill: 'writing' as const,
        title: ws.promptTitle,
        promptId: ws.promptId,
        dateISO: ws.updatedAt,
        band: latest.evaluation.overallBand,
        meta: `${ws.drafts.length} draft${ws.drafts.length > 1 ? 's' : ''} · ${latest.evaluation.wordCount} words${
          lift > 0 ? ` · +${lift.toFixed(1)} lift` : ''
        }`,
      };
    }),
  ].sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Progress Hub</Text>
        <Text style={[styles.sub, { color: theme.colors.textMuted }]}>
          Band trajectory · 8-criterion diagnostics · Error log · 21-day roadmap
        </Text>
      </View>

      {/* Segmented Switcher */}
      <View style={[styles.segmentWrap, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        {(
          [
            { key: 'analytics', label: 'Analytics' },
            { key: 'roadmap', label: `21-Day Plan (${state.completedRoadmapDays.length}/21)` },
            { key: 'history', label: `History (${combinedHistory.length})` },
          ] as const
        ).map((item) => {
          const active = subTab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => setSubTab(item.key)}
              style={[
                styles.segmentBtn,
                active && { backgroundColor: theme.colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? '#FFFFFF' : theme.colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {subTab === 'analytics' ? (
        <View style={{ gap: 16 }}>
          {/* Summary Band Cards */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <MetricBox
              theme={theme}
              label="Overall"
              value={formatBand(analytics.overallBand)}
              sublabel={`Goal ${state.profile.targetBand.toFixed(1)}`}
              accentColor={getBandColor(analytics.overallBand || 6.5, theme)}
            />
            <MetricBox
              theme={theme}
              label="Speaking"
              value={formatBand(analytics.speakingBand)}
              sublabel={`${analytics.totalSpeakingMinutes} min spoken`}
              accentColor={theme.colors.accent}
            />
            <MetricBox
              theme={theme}
              label="Writing"
              value={formatBand(analytics.writingBand)}
              sublabel={`${analytics.totalWordsWritten} words`}
              accentColor={theme.colors.emerald}
            />
          </View>

          {/* Band Score Trajectory Line Chart */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="Band Score Trajectory"
              subtitle="Speaking & Writing progression against your Target Band line"
            />
            <BandTrendChart
              points={analytics.trend}
              targetBand={state.profile.targetBand}
              theme={theme}
            />
          </Card>

          {/* 8-Axis Criteria Radar */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="8-Axis IELTS Criteria Radar"
              subtitle="4 Speaking criteria (blue) & 4 Writing criteria (green) vs. Target"
            />
            <CriteriaRadarChart
              criteria={analytics.criteriaBreakdown}
              targetBand={state.profile.targetBand}
              theme={theme}
            />

            <View style={styles.criteriaGrid}>
              {analytics.criteriaBreakdown.map((c) => (
                <View
                  key={c.key}
                  style={[styles.critChip, { backgroundColor: theme.colors.surfaceAlt }]}
                >
                  <Text style={[styles.critLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                    {c.shortLabel}
                  </Text>
                  <Text
                    style={[
                      styles.critVal,
                      {
                        color:
                          c.average > 0
                            ? getBandColor(c.average, theme)
                            : theme.colors.textMuted,
                      },
                    ]}
                  >
                    {formatBand(c.average)}
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Recurring Error Log (Cambridge Write & Improve + Stimuler Coaching) */}
          <Card theme={theme}>
            <SectionHeader
              theme={theme}
              title="Recurring Error & Habit Log"
              subtitle="Patterns spotted across your Speaking & Writing submissions"
            />
            {analytics.topErrors.length === 0 ? (
              <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>
                No recurring errors logged yet — complete a Speaking or Writing practice to populate your personal error tracker.
              </Text>
            ) : (
              <View style={{ gap: 10 }}>
                {analytics.topErrors.map((err) => (
                  <View
                    key={err.category}
                    style={[
                      styles.errorCard,
                      {
                        backgroundColor: theme.colors.surfaceAlt,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <View style={styles.errorTop}>
                      <Text style={[styles.errorTitle, { color: theme.colors.text }]}>
                        {err.label}
                      </Text>
                      <Pill
                        label={`${err.count}× logged`}
                        color={theme.colors.rose}
                        bg={theme.colors.roseSoft}
                      />
                    </View>
                    <Text style={[styles.errorAdvice, { color: theme.colors.textSecondary }]}>
                      {err.advice}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </View>
      ) : null}

      {subTab === 'roadmap' ? (
        <View style={{ gap: 12 }}>
          {(['Foundation & Diagnostics', 'Precision & Range', 'Exam Mastery'] as const).map(
            (phase) => {
              const items = ROADMAP_21_DAYS.filter((r) => r.phase === phase);
              return (
                <Card key={phase} theme={theme}>
                  <SectionHeader
                    theme={theme}
                    title={phase}
                    subtitle={`Days ${items[0].day}–${items[items.length - 1].day}`}
                  />
                  <View style={{ gap: 10 }}>
                    {items.map((item) => {
                      const done = state.completedRoadmapDays.includes(item.day);
                      return (
                        <View
                          key={item.day}
                          style={[
                            styles.roadmapRow,
                            {
                              backgroundColor: theme.colors.surfaceAlt,
                              borderColor: done ? theme.colors.emerald : theme.colors.border,
                            },
                          ]}
                        >
                          <TouchableOpacity
                            onPress={() => {
                              triggerHaptic('light');
                              toggleRoadmapDay(item.day);
                            }}
                            style={[
                              styles.checkCircle,
                              {
                                backgroundColor: done
                                  ? theme.colors.emerald
                                  : theme.colors.surface,
                                borderColor: done
                                  ? theme.colors.emerald
                                  : theme.colors.borderStrong,
                              },
                            ]}
                          >
                            {done ? (
                              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                            ) : (
                              <Text style={[styles.dayNum, { color: theme.colors.textMuted }]}>
                                {item.day}
                              </Text>
                            )}
                          </TouchableOpacity>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.rmTitle,
                                {
                                  color: theme.colors.text,
                                  textDecorationLine: done ? 'line-through' : 'none',
                                  opacity: done ? 0.7 : 1,
                                },
                              ]}
                            >
                              {item.title}
                            </Text>
                            <Text style={[styles.rmDesc, { color: theme.colors.textMuted }]}>
                              {item.description}
                            </Text>
                          </View>

                          <TouchableOpacity
                            onPress={() => {
                              const tab = item.linkedPromptId.startsWith('spk-')
                                ? 'speaking'
                                : 'writing';
                              onNavigate(tab, item.linkedPromptId);
                            }}
                            style={[styles.goBtn, { backgroundColor: theme.colors.primarySoft }]}
                          >
                            <Ionicons name="arrow-forward" size={14} color={theme.colors.primary} />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </Card>
              );
            }
          )}
        </View>
      ) : null}

      {subTab === 'history' ? (
        <View style={{ gap: 10 }}>
          {combinedHistory.length === 0 ? (
            <Card theme={theme}>
              <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>
                No completed Speaking or Writing sessions yet. Launch a 60s Speaking Sprint or Writing Lab task to start tracking progress!
              </Text>
            </Card>
          ) : (
            combinedHistory.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.82}
                onPress={() => onNavigate(item.skill, item.promptId)}
              >
                <Card theme={theme}>
                  <View style={styles.histRow}>
                    <View
                      style={[
                        styles.histIcon,
                        {
                          backgroundColor:
                            item.skill === 'speaking'
                              ? theme.colors.accentSoft
                              : theme.colors.emeraldSoft,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.skill === 'speaking' ? 'mic' : 'document-text'}
                        size={18}
                        color={
                          item.skill === 'speaking' ? theme.colors.accent : theme.colors.emerald
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.histTitle, { color: theme.colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.histMeta, { color: theme.colors.textMuted }]}>
                        {item.meta} · {new Date(item.dateISO).toLocaleDateString()}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.bandPill,
                        { backgroundColor: getBandSoftBg(item.band, theme) },
                      ]}
                    >
                      <Text
                        style={[styles.bandPillText, { color: getBandColor(item.band, theme) }]}
                      >
                        {formatBand(item.band)}
                      </Text>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </View>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '800',
  },
  criteriaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  critChip: {
    width: '23%',
    minWidth: 70,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  critLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  critVal: {
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
  },
  errorCard: {
    borderWidth: 1,
    borderRadius: 13,
    padding: 12,
  },
  errorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 5,
  },
  errorTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    flex: 1,
  },
  errorAdvice: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    paddingVertical: 14,
  },
  roadmapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 11,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 11,
    fontWeight: '800',
  },
  rmTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  rmDesc: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  goBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  histIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  histMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  bandPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  bandPillText: {
    fontSize: 14,
    fontWeight: '900',
  },
});
