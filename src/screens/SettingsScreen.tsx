import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Card, Pill, SectionHeader } from '../components/CommonUI';
import { useAppStore } from '../hooks/useAppStore';
import { triggerHaptic } from '../services/speech';
import { AccentPreference, AIProvider, ExamType } from '../types/ielts';

const TARGET_BANDS = [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];

export const SettingsScreen: React.FC = () => {
  const {
    state,
    analytics,
    theme,
    apiKeys,
    updateProfile,
    setProviderApiKey,
    resetWithDemoData,
    clearAllPracticeData,
  } = useAppStore();

  const [geminiDraft, setGeminiDraft] = useState(apiKeys.gemini);
  const [openaiDraft, setOpenaiDraft] = useState(apiKeys.openai);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [exportPreview, setExportPreview] = useState<string | null>(null);

  const handleSaveKey = async (provider: Exclude<AIProvider, 'offline'>) => {
    const val = provider === 'gemini' ? geminiDraft : openaiDraft;
    await setProviderApiKey(provider, val);
    triggerHaptic('success');
    setSavedBanner(
      val.trim()
        ? `${provider.toUpperCase()} API key saved securely on this device.`
        : `${provider.toUpperCase()} API key cleared.`
    );
  };

  const handleExportReport = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      app: 'IELTS Studio',
      profile: {
        examType: state.profile.examType,
        targetBand: state.profile.targetBand,
        accent: state.profile.accent,
      },
      summary: {
        overallBand: analytics.overallBand,
        speakingBand: analytics.speakingBand,
        writingBand: analytics.writingBand,
        totalSessions: analytics.totalSessions,
        totalWordsWritten: analytics.totalWordsWritten,
        roadmapCompletedDays: state.completedRoadmapDays.length,
      },
      topErrors: analytics.topErrors,
    };
    setExportPreview(JSON.stringify(report, null, 2));
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings & AI Engine</Text>
        <Text style={[styles.sub, { color: theme.colors.textMuted }]}>
          Configure your IELTS goal, accent, pedagogy mode, and optional cloud AI
        </Text>
      </View>

      {/* Exam Profile Card */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <SectionHeader
          theme={theme}
          title="IELTS Exam Profile"
          subtitle="Calibrates Writing workbooks, Band Ring targets, and readiness metrics"
        />

        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>Exam Module</Text>
        <View style={styles.chipRow}>
          {(
            [
              { key: 'academic', label: 'IELTS Academic' },
              { key: 'general', label: 'General Training' },
            ] as Array<{ key: ExamType; label: string }>
          ).map((opt) => {
            const active = state.profile.examType === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => updateProfile({ examType: opt.key })}
                style={[
                  styles.choiceBtn,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surfaceAlt,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Text style={[styles.choiceText, { color: active ? '#FFFFFF' : theme.colors.text }]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary, marginTop: 14 }]}>
          Target Band Score
        </Text>
        <View style={styles.bandRow}>
          {TARGET_BANDS.map((b) => {
            const active = state.profile.targetBand === b;
            return (
              <TouchableOpacity
                key={b}
                onPress={() => {
                  triggerHaptic('light');
                  updateProfile({ targetBand: b });
                }}
                style={[
                  styles.bandPill,
                  {
                    backgroundColor: active ? theme.colors.emerald : theme.colors.surfaceAlt,
                  },
                ]}
              >
                <Text style={[styles.bandPillText, { color: active ? '#FFFFFF' : theme.colors.text }]}>
                  {b.toFixed(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary, marginTop: 14 }]}>
          Preferred Reference Accent (Examiner & FlexCheck)
        </Text>
        <View style={styles.chipRow}>
          {(
            [
              { key: 'en-GB', label: 'British English (UK)' },
              { key: 'en-US', label: 'American English (US)' },
            ] as Array<{ key: AccentPreference; label: string }>
          ).map((opt) => {
            const active = state.profile.accent === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => updateProfile({ accent: opt.key })}
                style={[
                  styles.choiceBtn,
                  {
                    backgroundColor: active ? theme.colors.accent : theme.colors.surfaceAlt,
                    borderColor: active ? theme.colors.accent : theme.colors.border,
                  },
                ]}
              >
                <Text style={[styles.choiceText, { color: active ? '#FFFFFF' : theme.colors.text }]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      {/* Learning Experience Preferences */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <SectionHeader theme={theme} title="Study Experience" />

        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.switchTitle, { color: theme.colors.text }]}>
              Self-Discovery Hint Mode (Cambridge Style)
            </Text>
            <Text style={[styles.switchSub, { color: theme.colors.textMuted }]}>
              Shows grammar/vocabulary clues first so you revise independently before revealing fixes.
            </Text>
          </View>
          <Switch
            value={state.profile.selfDiscoveryHintMode}
            onValueChange={(val) => updateProfile({ selfDiscoveryHintMode: val })}
            trackColor={{ false: theme.colors.borderStrong, true: theme.colors.emerald }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.switchTitle, { color: theme.colors.text }]}>Dark Appearance</Text>
            <Text style={[styles.switchSub, { color: theme.colors.textMuted }]}>
              Comfortable evening study palette across all screens and charts.
            </Text>
          </View>
          <Switch
            value={state.profile.darkMode}
            onValueChange={(val) => updateProfile({ darkMode: val })}
            trackColor={{ false: theme.colors.borderStrong, true: theme.colors.accent }}
          />
        </View>
      </Card>

      {/* Hybrid AI Feedback Engine */}
      <Card theme={theme} style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
            Hybrid AI Feedback Engine
          </Text>
          <Pill
            label={state.profile.aiProvider.toUpperCase()}
            color={theme.colors.accent}
            bg={theme.colors.accentSoft}
          />
        </View>
        <Text style={[styles.switchSub, { color: theme.colors.textMuted, marginBottom: 12 }]}>
          Works 100% offline with our built-in IELTS Rubric Engine. Optionally add a Google Gemini or OpenAI key (stored locally via SecureStore) for live LLM examiner commentary with automatic offline fallback.
        </Text>

        <View style={styles.chipRow}>
          {(
            [
              { key: 'offline', label: 'On-Device (Free)' },
              { key: 'gemini', label: 'Gemini 2.5 Flash' },
              { key: 'openai', label: 'OpenAI GPT-4o-mini' },
            ] as Array<{ key: AIProvider; label: string }>
          ).map((opt) => {
            const active = state.profile.aiProvider === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => updateProfile({ aiProvider: opt.key })}
                style={[
                  styles.providerChip,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surfaceAlt,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.providerText,
                    { color: active ? '#FFFFFF' : theme.colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {state.profile.aiProvider === 'gemini' ? (
          <View style={{ marginTop: 12 }}>
            <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
              Google Gemini API Key
            </Text>
            <View style={styles.keyRow}>
              <TextInput
                value={geminiDraft}
                onChangeText={setGeminiDraft}
                secureTextEntry
                placeholder="AIza..."
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.keyInput,
                  {
                    backgroundColor: theme.colors.surfaceAlt,
                    borderColor: theme.colors.border,
                    color: theme.colors.text,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={() => void handleSaveKey('gemini')}
                style={[styles.saveKeyBtn, { backgroundColor: theme.colors.emerald }]}
              >
                <Text style={styles.saveKeyText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {state.profile.aiProvider === 'openai' ? (
          <View style={{ marginTop: 12 }}>
            <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
              OpenAI API Key
            </Text>
            <View style={styles.keyRow}>
              <TextInput
                value={openaiDraft}
                onChangeText={setOpenaiDraft}
                secureTextEntry
                placeholder="sk-..."
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.keyInput,
                  {
                    backgroundColor: theme.colors.surfaceAlt,
                    borderColor: theme.colors.border,
                    color: theme.colors.text,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={() => void handleSaveKey('openai')}
                style={[styles.saveKeyBtn, { backgroundColor: theme.colors.emerald }]}
              >
                <Text style={styles.saveKeyText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {savedBanner ? (
          <View style={[styles.banner, { backgroundColor: theme.colors.emeraldSoft }]}>
            <Ionicons name="shield-checkmark" size={15} color={theme.colors.emerald} />
            <Text style={[styles.bannerText, { color: theme.colors.emerald }]}>{savedBanner}</Text>
          </View>
        ) : null}
      </Card>

      {/* Data Management & Export */}
      <Card theme={theme}>
        <SectionHeader
          theme={theme}
          title="Progress Data & Export"
          subtitle="Stored locally on your iPhone / Android device"
        />

        <View style={{ gap: 10 }}>
          <TouchableOpacity
            onPress={handleExportReport}
            style={[styles.actionBtn, { backgroundColor: theme.colors.primarySoft }]}
          >
            <Ionicons name="download-outline" size={17} color={theme.colors.primary} />
            <Text style={[styles.actionBtnText, { color: theme.colors.primary }]}>
              Generate JSON Progress Snapshot
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              triggerHaptic('medium');
              resetWithDemoData();
              setSavedBanner('Restored sample IELTS practice journey.');
            }}
            style={[styles.actionBtn, { backgroundColor: theme.colors.surfaceAlt }]}
          >
            <Ionicons name="refresh-outline" size={17} color={theme.colors.textSecondary} />
            <Text style={[styles.actionBtnText, { color: theme.colors.textSecondary }]}>
              Load Demo Practice Journey
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              triggerHaptic('medium');
              clearAllPracticeData();
              setSavedBanner('Cleared all Speaking & Writing history.');
            }}
            style={[styles.actionBtn, { backgroundColor: theme.colors.roseSoft }]}
          >
            <Ionicons name="trash-outline" size={17} color={theme.colors.rose} />
            <Text style={[styles.actionBtnText, { color: theme.colors.rose }]}>
              Clear All Practice History
            </Text>
          </TouchableOpacity>
        </View>

        {exportPreview ? (
          <View style={[styles.jsonBox, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text style={[styles.jsonText, { color: theme.colors.textSecondary }]} selectable>
              {exportPreview}
            </Text>
          </View>
        ) : null}
      </Card>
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
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceBtn: {
    flex: 1,
    minWidth: 135,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  choiceText: {
    fontSize: 13,
    fontWeight: '800',
  },
  bandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  bandPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  bandPillText: {
    fontSize: 13,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  switchSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  providerChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  providerText: {
    fontSize: 12,
    fontWeight: '800',
  },
  keyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  saveKeyBtn: {
    paddingHorizontal: 16,
    borderRadius: 11,
    justifyContent: 'center',
  },
  saveKeyText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  banner: {
    marginTop: 10,
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  jsonBox: {
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
  },
  jsonText: {
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
  },
});
