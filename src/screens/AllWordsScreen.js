import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useWords } from '../context/WordsContext';
import { colors } from '../styles/colors';

const FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'base', label: 'Hazır' },
  { id: 'user', label: 'Benim' },
];

const SourceTag = ({ source }) => (
  <View style={[styles.tag, source === 'user' ? styles.tagUser : styles.tagBase]}>
    <Text style={styles.tagText}>{source === 'user' ? 'Benim' : 'Hazır'}</Text>
  </View>
);

const AllWordsScreen = () => {
  const { allPairs } = useWords();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const filteredPairs = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');
    return allPairs
      .filter((pair) => (activeFilter === 'all' ? true : pair.source === activeFilter))
      .filter((pair) => {
        if (!normalizedQuery) {
          return true;
        }
        const combined = `${pair.de.word} ${pair.de.sentence} ${pair.tr.word} ${pair.tr.sentence}`
          .toLocaleLowerCase('tr-TR');
        return combined.includes(normalizedQuery);
      })
      .sort((a, b) => a.de.word.localeCompare(b.de.word, 'tr'));
  }, [allPairs, activeFilter, query]);

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.wordPrimary}>{item.de.word}</Text>
        <SourceTag source={item.source} />
      </View>
      {item.de.sentence ? (
        <Text style={styles.sentence}>{item.de.sentence}</Text>
      ) : null}
      <View style={styles.divider} />
      <Text style={styles.label}>Türkçe</Text>
      <Text style={styles.wordSecondary}>{item.tr.word}</Text>
      {item.tr.sentence ? (
        <Text style={styles.sentence}>{item.tr.sentence}</Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kelime Listesi</Text>
      <Text style={styles.subtitle}>Hazır ve eklediğiniz tüm kelimeler burada.</Text>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Kelime veya cümle arayın"
        style={styles.searchInput}
        autoCapitalize="none"
      />

      <View style={styles.filters}>
        {FILTERS.map((filter) => {
          const isActive = filter.id === activeFilter;
          return (
            <Pressable
              key={filter.id}
              style={[styles.filterChip, isActive ? styles.filterChipActive : null]}
              onPress={() => setActiveFilter(filter.id)}
            >
              <Text style={[styles.filterText, isActive ? styles.filterTextActive : null]}>
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filteredPairs}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyState}>Gösterilecek kelime bulunamadı.</Text>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  filters: {
    flexDirection: 'row',
    marginTop: 14,
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 10,
    backgroundColor: '#fff',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingBottom: 40,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wordPrimary: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  wordSecondary: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  sentence: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  emptyState: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 32,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagBase: {
    backgroundColor: colors.tagBase,
  },
  tagUser: {
    backgroundColor: colors.tagUser,
  },
  tagText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default AllWordsScreen;
