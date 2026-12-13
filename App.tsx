import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppStoreProvider, useAppStore } from './src/hooks/useAppStore';
import { AppTab, DashboardScreen } from './src/screens/DashboardScreen';
import { ProgressScreen } from './src/screens/ProgressScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SpeakingScreen } from './src/screens/SpeakingScreen';
import { WritingScreen } from './src/screens/WritingScreen';
import { triggerHaptic } from './src/services/speech';

const TABS: Array<{
  key: AppTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'speaking', label: 'Speaking', icon: 'mic-outline', activeIcon: 'mic' },
  { key: 'writing', label: 'Writing', icon: 'create-outline', activeIcon: 'create' },
  { key: 'progress', label: 'Progress', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  { key: 'settings', label: 'Settings', icon: 'settings-outline', activeIcon: 'settings' },
];

const AppShell: React.FC = () => {
  const { theme } = useAppStore();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [pendingSpeakingPromptId, setPendingSpeakingPromptId] = useState<string | null>(null);
  const [pendingWritingPromptId, setPendingWritingPromptId] = useState<string | null>(null);

  const handleNavigate = (tab: AppTab, promptId?: string) => {
    triggerHaptic('light');
    if (promptId) {
      if (tab === 'speaking') setPendingSpeakingPromptId(promptId);
      if (tab === 'writing') setPendingWritingPromptId(promptId);
    }
    setActiveTab(tab);
  };

  return (
    <View style={[styles.outerBackdrop, { backgroundColor: theme.isDark ? '#060A15' : '#E9EEF7' }]}>
      <SafeAreaView
        style={[
          styles.appFrame,
          {
            backgroundColor: theme.colors.bg,
            borderColor: theme.colors.border,
          },
        ]}
        edges={['top', 'bottom']}
      >
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />

        {/* Screen Content */}
        <View style={{ flex: 1 }}>
          {activeTab === 'home' ? <DashboardScreen onNavigate={handleNavigate} /> : null}
          {activeTab === 'speaking' ? (
            <SpeakingScreen
              initialPromptId={pendingSpeakingPromptId}
              onConsumeInitialPrompt={() => setPendingSpeakingPromptId(null)}
            />
          ) : null}
          {activeTab === 'writing' ? (
            <WritingScreen
              initialPromptId={pendingWritingPromptId}
              onConsumeInitialPrompt={() => setPendingWritingPromptId(null)}
            />
          ) : null}
          {activeTab === 'progress' ? <ProgressScreen onNavigate={handleNavigate} /> : null}
          {activeTab === 'settings' ? <SettingsScreen /> : null}
        </View>

        {/* Bottom Tab Bar */}
        <View
          style={[
            styles.tabBar,
            {
              backgroundColor: theme.colors.tabBarBg,
              borderTopColor: theme.colors.border,
            },
          ]}
        >
          {TABS.map((tab) => {
            const focused = activeTab === tab.key;
            const color = focused ? theme.colors.primary : theme.colors.textMuted;
            return (
              <TouchableOpacity
                key={tab.key}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                onPress={() => handleNavigate(tab.key)}
                style={styles.tabItem}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.tabPill,
                    focused && { backgroundColor: theme.colors.primarySoft },
                  ]}
                >
                  <Ionicons name={focused ? tab.activeIcon : tab.icon} size={20} color={color} />
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    { color, fontWeight: focused ? '800' : '600' },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <AppShell />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerBackdrop: {
    flex: 1,
    alignItems: 'center',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 500 : undefined,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 7,
    paddingBottom: Platform.OS === 'ios' ? 4 : 8,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tabLabel: {
    fontSize: 10.5,
  },
});
