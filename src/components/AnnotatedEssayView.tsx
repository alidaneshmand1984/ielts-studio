import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { triggerHaptic } from '../services/speech';
import { AppTheme } from '../theme/tokens';
import {
  SentenceQuality,
  WritingAnnotation,
  WritingAnnotationCategory,
  WritingEvaluation,
} from '../types/ielts';
import { Card, Pill } from './CommonUI';

interface AnnotatedEssayViewProps {
  text: string;
  evaluation: WritingEvaluation;
  hintMode: boolean;
  onToggleHintMode: () => void;
  onApplyFix?: (annotation: WritingAnnotation) => void;
  theme: AppTheme;
}

function getCategoryStyle(category: WritingAnnotationCategory, theme: AppTheme) {
  switch (category) {
    case 'grammar':
    case 'spelling':
      return { color: theme.colors.rose, bg: theme.colors.roseSoft, label: category === 'spelling' ? 'Spelling' : 'Grammar' };
    case 'vocabulary':
      return { color: theme.colors.violet, bg: theme.colors.violetSoft, label: 'Band 8+ Vocab' };
    case 'register':
      return { color: theme.colors.amber, bg: theme.colors.amberSoft, label: 'Register' };
    default:
      return { color: theme.colors.sky, bg: theme.colors.skySoft, label: 'Cohesion' };
  }
}

function getSentenceBarColor(quality: SentenceQuality, theme: AppTheme): string {
  if (quality === 'strong') return theme.colors.emerald;
  if (quality === 'improve') return theme.colors.amber;
  return theme.colors.rose;
}

export const AnnotatedEssayView: React.FC<AnnotatedEssayViewProps> = ({
  text,
  evaluation,
  hintMode,
  onToggleHintMode,
  onApplyFix,
  theme,
}) => {
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(
    evaluation.annotations[0]?.id ?? null
  );
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const selectedAnnotation = useMemo(() => {
    return (
      evaluation.annotations.find((a) => a.id === selectedAnnId) ??
      evaluation.annotations[0] ??
      null
    );
  }, [evaluation.annotations, selectedAnnId]);

  const counts = useMemo(() => {
    let strong = 0;
    let improve = 0;
    let attention = 0;
    for (const s of evaluation.sentences) {
      if (s.quality === 'strong') strong += 1;
      else if (s.quality === 'improve') improve += 1;
      else attention += 1;
    }
    return { strong, improve, attention };
  }, [evaluation.sentences]);

  const isFixVisible = selectedAnnotation
    ? !hintMode || Boolean(revealedIds[selectedAnnotation.id])
    : false;

  return (
    <Card theme={theme}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Interactive Essay Markup
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            Cambridge Write & Improve–style sentence heat-bars & tappable coaching spans
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            onToggleHintMode();
          }}
          style={[
            styles.hintToggle,
            {
              backgroundColor: hintMode ? theme.colors.primarySoft : theme.colors.surfaceAlt,
              borderColor: hintMode ? theme.colors.primary : theme.colors.border,
            },
          ]}
        >
          <Ionicons
            name={hintMode ? 'eye-off-outline' : 'eye-outline'}
            size={13}
            color={hintMode ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.hintToggleText,
              { color: hintMode ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            {hintMode ? 'Hint Mode' : 'Show Fixes'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sentence Quality Legend */}
      <View style={styles.legendStrip}>
        <View style={styles.legendChip}>
          <View style={[styles.heatDot, { backgroundColor: theme.colors.emerald }]} />
          <Text style={[styles.legendText, { color: theme.colors.textSecondary }]}>
            {counts.strong} Strong
          </Text>
        </View>
        <View style={styles.legendChip}>
          <View style={[styles.heatDot, { backgroundColor: theme.colors.amber }]} />
          <Text style={[styles.legendText, { color: theme.colors.textSecondary }]}>
            {counts.improve} Can Upgrade
          </Text>
        </View>
        <View style={styles.legendChip}>
          <View style={[styles.heatDot, { backgroundColor: theme.colors.rose }]} />
          <Text style={[styles.legendText, { color: theme.colors.textSecondary }]}>
            {counts.attention} Needs Attention
          </Text>
        </View>
      </View>

      {/* Sentence-by-sentence Interactive Markup */}
      <View style={{ gap: 8, marginTop: 10 }}>
        {evaluation.sentences.map((sent) => {
          const sentAnns = evaluation.annotations.filter(
            (a) => a.start >= sent.start && a.end <= sent.end
          );

          const fragments: Array<{ text: string; ann?: WritingAnnotation }> = [];
          let cursor = sent.start;
          for (const ann of sentAnns) {
            if (ann.start > cursor) {
              fragments.push({ text: text.slice(cursor, ann.start) });
            }
            fragments.push({ text: text.slice(ann.start, ann.end), ann });
            cursor = ann.end;
          }
          if (cursor < sent.end) {
            fragments.push({ text: text.slice(cursor, sent.end) });
          }

          return (
            <View
              key={sent.index}
              style={[
                styles.sentenceRow,
                {
                  backgroundColor: theme.colors.surfaceAlt,
                  borderLeftColor: getSentenceBarColor(sent.quality, theme),
                },
              ]}
            >
              <Text style={[styles.sentenceText, { color: theme.colors.text }]}>
                {fragments.map((frag, fi) => {
                  if (!frag.ann) return <Text key={fi}>{frag.text}</Text>;
                  const catStyle = getCategoryStyle(frag.ann.category, theme);
                  const isActive = selectedAnnotation?.id === frag.ann.id;
                  return (
                    <Text
                      key={frag.ann.id}
                      onPress={() => {
                        triggerHaptic('light');
                        setSelectedAnnId(frag.ann!.id);
                      }}
                      style={{
                        backgroundColor: catStyle.bg,
                        color: catStyle.color,
                        fontWeight: '800',
                        textDecorationLine: isActive ? 'underline' : 'none',
                      }}
                    >
                      {frag.text}
                    </Text>
                  );
                })}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Selected Span Self-Discovery Coaching Inspector */}
      {selectedAnnotation ? (
        <View
          style={[
            styles.inspector,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: getCategoryStyle(selectedAnnotation.category, theme).color,
            },
          ]}
        >
          <View style={styles.inspectorTop}>
            <Pill
              label={getCategoryStyle(selectedAnnotation.category, theme).label}
              color={getCategoryStyle(selectedAnnotation.category, theme).color}
              bg={getCategoryStyle(selectedAnnotation.category, theme).bg}
            />
            <Text style={[styles.inspectorCount, { color: theme.colors.textMuted }]}>
              Tap highlighted words above ({evaluation.annotations.length} total)
            </Text>
          </View>

          <Text style={[styles.ruleTitle, { color: theme.colors.text }]}>
            {selectedAnnotation.ruleTitle}: "{selectedAnnotation.matchedText}"
          </Text>
          <Text style={[styles.hintBody, { color: theme.colors.textSecondary }]}>
            {selectedAnnotation.hint}
          </Text>

          {isFixVisible ? (
            <View style={[styles.fixBox, { backgroundColor: theme.colors.emeraldSoft }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fixLabel, { color: theme.colors.emerald }]}>
                  SUGGESTED REVISION
                </Text>
                <Text style={[styles.fixValue, { color: theme.colors.text }]}>
                  "{selectedAnnotation.suggestion}"
                </Text>
              </View>
              {onApplyFix ? (
                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic('medium');
                    onApplyFix(selectedAnnotation);
                  }}
                  style={[styles.applyBtn, { backgroundColor: theme.colors.emerald }]}
                >
                  <Text style={styles.applyBtnText}>Apply to Draft</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => {
                triggerHaptic('light');
                setRevealedIds((prev) => ({ ...prev, [selectedAnnotation.id]: true }));
              }}
              style={[styles.revealBtn, { backgroundColor: theme.colors.primarySoft }]}
            >
              <Ionicons name="bulb-outline" size={15} color={theme.colors.primary} />
              <Text style={[styles.revealBtnText, { color: theme.colors.primary }]}>
                Try fixing it yourself first — or tap to Reveal Suggestion
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={[styles.cleanBanner, { backgroundColor: theme.colors.emeraldSoft }]}>
          <Ionicons name="checkmark-done-circle" size={18} color={theme.colors.emerald} />
          <Text style={[styles.cleanBannerText, { color: theme.colors.emerald }]}>
            Clean pass! No common grammar, spelling, or informal-register errors spotted in this draft.
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  hintToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  hintToggleText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  legendStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heatDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  sentenceRow: {
    borderLeftWidth: 4,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  sentenceText: {
    fontSize: 14,
    lineHeight: 22,
  },
  inspector: {
    marginTop: 14,
    borderWidth: 1.4,
    borderRadius: 14,
    padding: 13,
  },
  inspectorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  inspectorCount: {
    fontSize: 11,
    fontWeight: '600',
  },
  ruleTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  hintBody: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 10,
  },
  fixBox: {
    borderRadius: 11,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fixLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  fixValue: {
    fontSize: 13.5,
    fontWeight: '800',
    marginTop: 2,
  },
  applyBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 11,
  },
  revealBtnText: {
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
  cleanBanner: {
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cleanBannerText: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    lineHeight: 18,
  },
});
