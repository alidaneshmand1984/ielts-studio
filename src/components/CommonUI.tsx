import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { formatBand } from '../engine/bandMath';
import { AppTheme, getBandColor, getBandSoftBg } from '../theme/tokens';
import { CriterionScore, ModelAnswerComparison } from '../types/ielts';

export const Card: React.FC<{
  theme: AppTheme;
  style?: ViewStyle;
  children: React.ReactNode;
}> = ({ theme, style, children }) => (
  <View
    style={[
      styles.card,
      {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
      },
      style,
    ]}
  >
    {children}
  </View>
);

export const Pill: React.FC<{
  label: string;
  color: string;
  bg: string;
  icon?: keyof typeof Ionicons.glyphMap;
}> = ({ label, color, bg, icon }) => (
  <View style={[styles.pill, { backgroundColor: bg }]}>
    {icon && <Ionicons name={icon} size={12} color={color} style={{ marginRight: 4 }} />}
    <Text style={[styles.pillText, { color }]}>{label}</Text>
  </View>
);

export const SectionHeader: React.FC<{
  theme: AppTheme;
  title: string;
  subtitle?: string;
  rightAction?: { label: string; onPress: () => void };
}> = ({ theme, title, subtitle, rightAction }) => (
  <View style={styles.sectionHeader}>
    <View style={{ flex: 1 }}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>{subtitle}</Text>
      ) : null}
    </View>
    {rightAction ? (
      <TouchableOpacity onPress={rightAction.onPress} activeOpacity={0.7}>
        <Text style={[styles.rightAction, { color: theme.colors.accent }]}>
          {rightAction.label}
        </Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

export const CriterionBar: React.FC<{
  theme: AppTheme;
  criterion: CriterionScore;
  targetBand?: number;
}> = ({ theme, criterion, targetBand = 7.5 }) => {
  const color = getBandColor(criterion.band, theme);
  const pct = Math.min(100, Math.max(8, (criterion.band / 9) * 100));
  const targetPct = Math.min(100, (targetBand / 9) * 100);

  return (
    <View style={styles.criterionRow}>
      <View style={styles.criterionTop}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
          <View style={[styles.shortTag, { backgroundColor: getBandSoftBg(criterion.band, theme) }]}>
            <Text style={[styles.shortTagText, { color }]}>{criterion.shortLabel}</Text>
          </View>
          <Text style={[styles.criterionLabel, { color: theme.colors.text }]} numberOfLines={1}>
            {criterion.label}
          </Text>
        </View>
        <Text style={[styles.criterionBand, { color }]}>{formatBand(criterion.band)}</Text>
      </View>

      <View style={[styles.track, { backgroundColor: theme.colors.surfaceAlt }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
        <View
          style={[
            styles.targetTick,
            { left: `${targetPct}%`, backgroundColor: theme.colors.textMuted },
          ]}
        />
      </View>

      <Text style={[styles.criterionSummary, { color: theme.colors.textSecondary }]}>
        {criterion.summary}
      </Text>
      {criterion.tips[0] ? (
        <View style={styles.tipLine}>
          <Ionicons name="bulb-outline" size={13} color={theme.colors.amber} />
          <Text style={[styles.tipText, { color: theme.colors.textMuted }]}>
            {criterion.tips[0]}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export const MetricBox: React.FC<{
  theme: AppTheme;
  label: string;
  value: string;
  sublabel?: string;
  accentColor?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}> = ({ theme, label, value, sublabel, accentColor, icon }) => (
  <View
    style={[
      styles.metricBox,
      {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
      },
    ]}
  >
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>{label}</Text>
      {icon ? <Ionicons name={icon} size={14} color={accentColor ?? theme.colors.accent} /> : null}
    </View>
    <Text style={[styles.metricValue, { color: accentColor ?? theme.colors.text }]}>{value}</Text>
    {sublabel ? (
      <Text style={[styles.metricSub, { color: theme.colors.textMuted }]} numberOfLines={1}>
        {sublabel}
      </Text>
    ) : null}
  </View>
);

export const ModelComparisonCard: React.FC<{
  theme: AppTheme;
  models: ModelAnswerComparison;
  onSpeakText?: (text: string) => void;
}> = ({ theme, models, onSpeakText }) => {
  const [selected, setSelected] = useState<'band7' | 'band85'>('band85');
  const active = selected === 'band85' ? models.band85 : models.band7;

  return (
    <Card theme={theme} style={{ padding: 16 }}>
      <View style={styles.modelHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.modelTitle, { color: theme.colors.text }]}>
            Band 7.0 vs. Band 8.5 Model Study
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>
            Inspired by IELTS Flex examiner benchmarks
          </Text>
        </View>
        {onSpeakText ? (
          <TouchableOpacity
            onPress={() => onSpeakText(active.text)}
            style={[styles.listenBtn, { backgroundColor: theme.colors.accentSoft }]}
          >
            <Ionicons name="volume-high-outline" size={15} color={theme.colors.accent} />
            <Text style={[styles.listenText, { color: theme.colors.accent }]}>Listen</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={[styles.segmentWrap, { backgroundColor: theme.colors.surfaceAlt }]}>
        <TouchableOpacity
          onPress={() => setSelected('band7')}
          style={[
            styles.segmentBtn,
            selected === 'band7' && { backgroundColor: theme.colors.surface },
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color: selected === 'band7' ? theme.colors.accent : theme.colors.textMuted,
              },
            ]}
          >
            Band 7.0 Model
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setSelected('band85')}
          style={[
            styles.segmentBtn,
            selected === 'band85' && { backgroundColor: theme.colors.surface },
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color: selected === 'band85' ? theme.colors.emerald : theme.colors.textMuted,
              },
            ]}
          >
            Band 8.5+ Model
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.modelBody, { color: theme.colors.textSecondary }]}>{active.text}</Text>

      {selected === 'band85' && models.band85.highlightPhrases.length > 0 ? (
        <View style={styles.phraseRow}>
          {models.band85.highlightPhrases.map((phrase) => (
            <Pill
              key={phrase}
              label={phrase}
              color={theme.colors.violet}
              bg={theme.colors.violetSoft}
            />
          ))}
        </View>
      ) : null}

      <View style={[styles.whyBox, { backgroundColor: theme.colors.surfaceAlt }]}>
        <Text style={[styles.whyHeading, { color: theme.colors.text }]}>
          Why this scores Band {active.band.toFixed(1)}:
        </Text>
        {active.whyScore.map((item, idx) => (
          <View key={idx} style={styles.bulletLine}>
            <Ionicons
              name="checkmark-circle"
              size={14}
              color={selected === 'band85' ? theme.colors.emerald : theme.colors.accent}
            />
            <Text style={[styles.whyText, { color: theme.colors.textSecondary }]}>{item}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  rightAction: {
    fontSize: 13,
    fontWeight: '700',
  },
  criterionRow: {
    marginBottom: 14,
  },
  criterionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  shortTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  shortTagText: {
    fontSize: 11,
    fontWeight: '800',
  },
  criterionLabel: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  criterionBand: {
    fontSize: 16,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'visible',
    position: 'relative',
    marginBottom: 6,
  },
  fill: {
    height: 8,
    borderRadius: 999,
  },
  targetTick: {
    position: 'absolute',
    top: -2,
    width: 2,
    height: 12,
    borderRadius: 2,
    opacity: 0.6,
  },
  criterionSummary: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  tipLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: 4,
  },
  tipText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
  metricBox: {
    flex: 1,
    minWidth: 96,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  metricSub: {
    fontSize: 11,
    marginTop: 2,
  },
  modelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  modelTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  listenText: {
    fontSize: 12,
    fontWeight: '700',
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modelBody: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12,
  },
  phraseRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  whyBox: {
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  whyHeading: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  bulletLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  whyText: {
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
});
