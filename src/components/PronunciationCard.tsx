import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { speakPronunciation, triggerHaptic } from '../services/speech';
import { AppTheme } from '../theme/tokens';
import { PronunciationItem } from '../types/ielts';
import { Card, Pill } from './CommonUI';

interface PronunciationCardProps {
  items: PronunciationItem[];
  theme: AppTheme;
}

export const PronunciationCard: React.FC<PronunciationCardProps> = ({ items, theme }) => {
  if (items.length === 0) return null;

  return (
    <Card theme={theme}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            FlexCheck Pronunciation Spotter
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            Compare UK & US native stress patterns and shadow each word aloud
          </Text>
        </View>
        <Pill
          label={`${items.length} words`}
          color={theme.colors.sky}
          bg={theme.colors.skySoft}
          icon="ear-outline"
        />
      </View>

      <View style={{ gap: 10, marginTop: 10 }}>
        {items.map((item) => (
          <View
            key={item.word}
            style={[
              styles.row,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[styles.word, { color: theme.colors.text }]}>{item.word}</Text>
                  <Pill
                    label={item.difficulty === 'high' ? 'Tricky Stress' : 'Key Term'}
                    color={item.difficulty === 'high' ? theme.colors.amber : theme.colors.accent}
                    bg={item.difficulty === 'high' ? theme.colors.amberSoft : theme.colors.accentSoft}
                  />
                </View>
                <Text style={[styles.stress, { color: theme.colors.accent }]}>
                  {item.syllableStress}
                </Text>
              </View>

              <View style={styles.audioBtns}>
                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic('light');
                    speakPronunciation(item.word, 'en-GB', 0.85);
                  }}
                  style={[styles.accentBtn, { backgroundColor: theme.colors.primarySoft }]}
                >
                  <Ionicons name="volume-medium" size={14} color={theme.colors.primary} />
                  <Text style={[styles.accentBtnText, { color: theme.colors.primary }]}>UK</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic('light');
                    speakPronunciation(item.word, 'en-US', 0.85);
                  }}
                  style={[styles.accentBtn, { backgroundColor: theme.colors.accentSoft }]}
                >
                  <Ionicons name="volume-medium" size={14} color={theme.colors.accent} />
                  <Text style={[styles.accentBtnText, { color: theme.colors.accent }]}>US</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.ipaRow}>
              <Text style={[styles.ipa, { color: theme.colors.textMuted }]}>UK {item.ipaUK}</Text>
              <Text style={[styles.ipa, { color: theme.colors.textMuted }]}>·</Text>
              <Text style={[styles.ipa, { color: theme.colors.textMuted }]}>US {item.ipaUS}</Text>
            </View>

            <Text style={[styles.tip, { color: theme.colors.textSecondary }]}>{item.tip}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  header: {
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
  row: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  word: {
    fontSize: 16,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  stress: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  audioBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  accentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
  },
  accentBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  ipaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  ipa: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  tip: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 5,
  },
});
