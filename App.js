import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { WordsProvider, useWords } from './src/context/WordsContext';
import AllWordsScreen from './src/screens/AllWordsScreen';
import FlashcardsScreen from './src/screens/FlashcardsScreen';
import WordManagerScreen from './src/screens/WordManagerScreen';
import { colors } from './src/styles/colors';

const TABS = [
  { key: 'manage', label: 'Yönetim', component: WordManagerScreen },
  { key: 'all', label: 'Tüm Kelimeler', component: AllWordsScreen },
  { key: 'flash', label: 'Kartlar', component: FlashcardsScreen },
];

const TabNavigator = () => {
  const [activeTab, setActiveTab] = useState('manage');
  const { isReady, error, clearError } = useWords();

  const CurrentScreen = useMemo(() => {
    const active = TABS.find((tab) => tab.key === activeTab);
    return active ? active.component : WordManagerScreen;
  }, [activeTab]);

  return (
    <View style={styles.flex}>
      {error ? (
        <Pressable style={styles.errorBanner} onPress={clearError}>
          <Text style={styles.errorTitle}>Kaydetme sırasında bir hata oluştu.</Text>
          <Text style={styles.errorSubtitle}>Tekrar denemek için dokunun.</Text>
        </Pressable>
      ) : null}
      <View style={styles.contentArea}>
        {isReady ? (
          <CurrentScreen />
        ) : (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Veriler hazırlanıyor...</Text>
          </View>
        )}
      </View>
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              style={[styles.tabButton, isActive ? styles.tabButtonActive : null]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, isActive ? styles.tabTextActive : null]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export default function App() {
  return (
    <WordsProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <TabNavigator />
      </SafeAreaView>
    </WordsProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  errorBanner: {
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 4,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontSize: 12,
    color: colors.danger,
    textAlign: 'center',
    marginTop: 4,
  },
  contentArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 14,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: '#fff',
  },
});
