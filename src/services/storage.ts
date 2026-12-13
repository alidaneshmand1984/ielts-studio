import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AIProvider, AppStateData } from '../types/ielts';

const STATE_KEY = 'ielts_studio_state_v1';
const API_KEY_PREFIX = 'ielts_studio_apikey_';

export async function loadAppState(): Promise<AppStateData | null> {
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppStateData;
    if (!parsed || !parsed.profile) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveAppState(state: AppStateData): Promise<void> {
  try {
    await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Best-effort persistence
  }
}

export async function saveApiKey(provider: Exclude<AIProvider, 'offline'>, key: string): Promise<void> {
  const storageKey = `${API_KEY_PREFIX}${provider}`;
  const trimmed = key.trim();
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (trimmed) window.localStorage.setItem(storageKey, trimmed);
        else window.localStorage.removeItem(storageKey);
      }
      return;
    }
    if (trimmed) {
      await SecureStore.setItemAsync(storageKey, trimmed);
    } else {
      await SecureStore.deleteItemAsync(storageKey);
    }
  } catch {
    // Ignore secure store errors in restricted environments
  }
}

export async function loadApiKey(provider: Exclude<AIProvider, 'offline'>): Promise<string> {
  const storageKey = `${API_KEY_PREFIX}${provider}`;
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(storageKey) ?? '';
      }
      return '';
    }
    return (await SecureStore.getItemAsync(storageKey)) ?? '';
  } catch {
    return '';
  }
}
