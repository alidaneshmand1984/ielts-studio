import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { computeProgressAnalytics, createSeededDemoState } from '../engine/analytics';
import { loadApiKey, loadAppState, saveApiKey, saveAppState } from '../services/storage';
import { AppTheme, darkTheme, lightTheme } from '../theme/tokens';
import {
  AIProvider,
  AppStateData,
  ProgressAnalytics,
  SpeakingAttempt,
  UserProfile,
  WritingDraft,
  WritingPrompt,
  WritingSession,
} from '../types/ielts';

interface AppContextValue {
  state: AppStateData;
  analytics: ProgressAnalytics;
  theme: AppTheme;
  isHydrated: boolean;
  apiKeys: { gemini: string; openai: string };
  updateProfile: (patch: Partial<UserProfile>) => void;
  setProviderApiKey: (provider: Exclude<AIProvider, 'offline'>, value: string) => Promise<void>;
  addSpeakingAttempt: (attempt: SpeakingAttempt) => void;
  saveWritingDraft: (prompt: WritingPrompt, draft: Omit<WritingDraft, 'draftNumber'>) => {
    session: WritingSession;
    draftNumber: number;
  };
  toggleRoadmapDay: (day: number) => void;
  toggleBookmarkWord: (wordId: string) => void;
  resetWithDemoData: () => void;
  clearAllPracticeData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function updateStreak(prev: AppStateData): { streakDays: number; lastPracticeDateISO: string } {
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  if (!prev.lastPracticeDateISO) {
    return { streakDays: Math.max(1, prev.streakDays), lastPracticeDateISO: now.toISOString() };
  }
  const lastKey = prev.lastPracticeDateISO.slice(0, 10);
  if (lastKey === todayKey) {
    return { streakDays: Math.max(1, prev.streakDays), lastPracticeDateISO: now.toISOString() };
  }
  const diffDays = Math.round(
    (new Date(todayKey).getTime() - new Date(lastKey).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 1) {
    return { streakDays: prev.streakDays + 1, lastPracticeDateISO: now.toISOString() };
  }
  return { streakDays: 1, lastPracticeDateISO: now.toISOString() };
}

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppStateData>(() => createSeededDemoState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [apiKeys, setApiKeys] = useState<{ gemini: string; openai: string }>({
    gemini: '',
    openai: '',
  });

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [stored, geminiKey, openaiKey] = await Promise.all([
        loadAppState(),
        loadApiKey('gemini'),
        loadApiKey('openai'),
      ]);
      if (!active) return;
      if (stored) setState(stored);
      setApiKeys({ gemini: geminiKey, openai: openaiKey });
      setIsHydrated(true);
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void saveAppState(state);
  }, [state, isHydrated]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const setProviderApiKey = useCallback(
    async (provider: Exclude<AIProvider, 'offline'>, value: string) => {
      await saveApiKey(provider, value);
      setApiKeys((prev) => ({ ...prev, [provider]: value.trim() }));
    },
    []
  );

  const addSpeakingAttempt = useCallback((attempt: SpeakingAttempt) => {
    setState((prev) => ({
      ...prev,
      speakingAttempts: [...prev.speakingAttempts, attempt],
      ...updateStreak(prev),
    }));
  }, []);

  const saveWritingDraft = useCallback(
    (prompt: WritingPrompt, draftInput: Omit<WritingDraft, 'draftNumber'>) => {
      let resultingSession!: WritingSession;
      let resultingDraftNumber = 1;

      setState((prev) => {
        const existingIndex = prev.writingSessions.findIndex((s) => s.promptId === prompt.id);
        const nowISO = draftInput.createdAt;

        if (existingIndex >= 0) {
          const existing = prev.writingSessions[existingIndex];
          resultingDraftNumber = existing.drafts.length + 1;
          const nextDraft: WritingDraft = {
            ...draftInput,
            draftNumber: resultingDraftNumber,
          };
          resultingSession = {
            ...existing,
            updatedAt: nowISO,
            drafts: [...existing.drafts, nextDraft],
          };
          const updatedSessions = [...prev.writingSessions];
          updatedSessions[existingIndex] = resultingSession;
          return {
            ...prev,
            writingSessions: updatedSessions,
            ...updateStreak(prev),
          };
        }

        resultingDraftNumber = 1;
        const firstDraft: WritingDraft = { ...draftInput, draftNumber: 1 };
        resultingSession = {
          id: `wrt-${Date.now()}`,
          promptId: prompt.id,
          promptTitle: prompt.title,
          taskType: prompt.taskType,
          createdAt: nowISO,
          updatedAt: nowISO,
          drafts: [firstDraft],
        };
        return {
          ...prev,
          writingSessions: [...prev.writingSessions, resultingSession],
          ...updateStreak(prev),
        };
      });

      return { session: resultingSession, draftNumber: resultingDraftNumber };
    },
    []
  );

  const toggleRoadmapDay = useCallback((day: number) => {
    setState((prev) => {
      const exists = prev.completedRoadmapDays.includes(day);
      const nextDays = exists
        ? prev.completedRoadmapDays.filter((d) => d !== day)
        : [...prev.completedRoadmapDays, day].sort((a, b) => a - b);
      return { ...prev, completedRoadmapDays: nextDays };
    });
  }, []);

  const toggleBookmarkWord = useCallback((wordId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedWordIds.includes(wordId);
      return {
        ...prev,
        bookmarkedWordIds: exists
          ? prev.bookmarkedWordIds.filter((id) => id !== wordId)
          : [...prev.bookmarkedWordIds, wordId],
      };
    });
  }, []);

  const resetWithDemoData = useCallback(() => {
    setState(createSeededDemoState());
  }, []);

  const clearAllPracticeData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      speakingAttempts: [],
      writingSessions: [],
      completedRoadmapDays: [],
      streakDays: 0,
      lastPracticeDateISO: null,
    }));
  }, []);

  const analytics = useMemo(() => computeProgressAnalytics(state), [state]);
  const theme = state.profile.darkMode ? darkTheme : lightTheme;

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      analytics,
      theme,
      isHydrated,
      apiKeys,
      updateProfile,
      setProviderApiKey,
      addSpeakingAttempt,
      saveWritingDraft,
      toggleRoadmapDay,
      toggleBookmarkWord,
      resetWithDemoData,
      clearAllPracticeData,
    }),
    [
      state,
      analytics,
      theme,
      isHydrated,
      apiKeys,
      updateProfile,
      setProviderApiKey,
      addSpeakingAttempt,
      saveWritingDraft,
      toggleRoadmapDay,
      toggleBookmarkWord,
      resetWithDemoData,
      clearAllPracticeData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
