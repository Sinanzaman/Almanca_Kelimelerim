import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useWords } from '../context/WordsContext';
import { colors } from '../styles/colors';

const normalize = (value = '') => value.replace(/[;,]+$/g, '').trim();

const filterPairs = (pairs, lang, query) => {
  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');
  if (!normalizedQuery) {
    return [];
  }
  return pairs.filter((pair) => {
    const { word, sentence } = pair[lang];
    const haystack = `${word} ${sentence}`.toLocaleLowerCase('tr-TR');
    return haystack.includes(normalizedQuery);
  });
};

const SourceTag = ({ source }) => (
  <View style={[styles.tag, source === 'user' ? styles.tagUser : styles.tagBase]}>
    <Text style={styles.tagText}>{source === 'user' ? 'Benim' : 'Hazır'}</Text>
  </View>
);

const WordManagerScreen = () => {
  const { allPairs, addPair, removePair } = useWords();
  const [deWord, setDeWord] = useState('');
  const [deSentence, setDeSentence] = useState('');
  const [trWord, setTrWord] = useState('');
  const [trSentence, setTrSentence] = useState('');
  const [deQuery, setDeQuery] = useState('');
  const [trQuery, setTrQuery] = useState('');
  const [feedback, setFeedback] = useState('');

  const germanResults = useMemo(
    () => filterPairs(allPairs, 'de', deQuery),
    [allPairs, deQuery]
  );

  const turkishResults = useMemo(
    () => filterPairs(allPairs, 'tr', trQuery),
    [allPairs, trQuery]
  );

  const resetForm = () => {
    setDeWord('');
    setDeSentence('');
    setTrWord('');
    setTrSentence('');
  };

  const handleAddPair = () => {
    const cleanDe = normalize(deWord);
    const cleanTr = normalize(trWord);

    if (!cleanDe || !cleanTr) {
      setFeedback('Lütfen Almanca ve Türkçe kelime alanlarını doldurun.');
      return;
    }

    const duplicate = allPairs.some(
      (pair) =>
        pair.de.word.toLocaleLowerCase('tr-TR') === cleanDe.toLocaleLowerCase('tr-TR') ||
        pair.tr.word.toLocaleLowerCase('tr-TR') === cleanTr.toLocaleLowerCase('tr-TR')
    );

    if (duplicate) {
      setFeedback('Bu kelime zaten kayıtlı görünüyor.');
      return;
    }

    addPair({
      deWord: cleanDe,
      deSentence: normalize(deSentence),
      trWord: cleanTr,
      trSentence: normalize(trSentence),
    });

    setFeedback('Kelime çifti eklendi.');
    resetForm();
  };

  const renderResult = (pair, langKey) => {
    const lang = pair[langKey];
    const translation = langKey === 'de' ? pair.tr : pair.de;

    return (
      <View key={`${langKey}-${pair.id}`} style={styles.resultCard}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultWord}>{lang.word}</Text>
          <SourceTag source={pair.source} />
        </View>
        {lang.sentence ? (
          <Text style={styles.sentence}>{lang.sentence}</Text>
        ) : null}
        <Text style={styles.translationLabel}>
          {langKey === 'de' ? 'Türkçe karşılığı:' : 'Almanca karşılığı:'}
        </Text>
        <Text style={styles.translationWord}>{translation.word}</Text>
        {translation.sentence ? (
          <Text style={styles.translationSentence}>{translation.sentence}</Text>
        ) : null}
        {pair.source === 'user' ? (
          <Pressable
            style={styles.deleteButton}
            onPress={() => removePair(pair.id)}
          >
            <Text style={styles.deleteText}>Sil</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  const handleChangeDeWord = (value) => {
    setDeWord(value);
    setFeedback('');
  };

  const handleChangeTrWord = (value) => {
    setTrWord(value);
    setFeedback('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Yeni Kelime Çifti Ekle</Text>
          <Text style={styles.sectionSubtitle}>
            Her iki dilde kelimeleri ve varsa örnek cümleyi girin.
          </Text>

          <View style={styles.row}>
            <View style={[styles.column, styles.columnSpacing]}>
              <Text style={styles.label}>Almanca kelime</Text>
              <TextInput
                value={deWord}
                onChangeText={handleChangeDeWord}
                placeholder="Ornek: Auto"
                style={styles.input}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.label}>Türkçe kelime</Text>
              <TextInput
                value={trWord}
                onChangeText={handleChangeTrWord}
                placeholder="Ornek: Araba"
                style={styles.input}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.column, styles.columnSpacing]}>
              <Text style={styles.label}>Almanca cümle (opsiyonel)</Text>
              <TextInput
                value={deSentence}
                onChangeText={setDeSentence}
                placeholder="Ornek: Ich habe ein Auto"
                style={[styles.input, styles.multiline]}
                multiline
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.label}>Türkçe cümle (opsiyonel)</Text>
              <TextInput
                value={trSentence}
                onChangeText={setTrSentence}
                placeholder="Ornek: Arabam var"
                style={[styles.input, styles.multiline]}
                multiline
              />
            </View>
          </View>

          <Pressable style={styles.addButton} onPress={handleAddPair}>
            <Text style={styles.addButtonText}>Kelimeyi Kaydet</Text>
          </Pressable>
          {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Almanca Arama</Text>
          <TextInput
            value={deQuery}
            onChangeText={setDeQuery}
            placeholder="Almanca kelime veya cümle"
            style={styles.input}
            autoCapitalize="none"
          />
          {deQuery ? (
            germanResults.length ? (
              germanResults.map((pair) => renderResult(pair, 'de'))
            ) : (
              <Text style={styles.emptyState}>Sonuç bulunamadı.</Text>
            )
          ) : (
            <Text style={styles.helper}>Sonuç görmek için arama yapın.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Türkçe Arama</Text>
          <TextInput
            value={trQuery}
            onChangeText={setTrQuery}
            placeholder="Türkçe kelime veya cümle"
            style={styles.input}
            autoCapitalize="none"
          />
          {trQuery ? (
            turkishResults.length ? (
              turkishResults.map((pair) => renderResult(pair, 'tr'))
            ) : (
              <Text style={styles.emptyState}>Sonuç bulunamadı.</Text>
            )
          ) : (
            <Text style={styles.helper}>Sonuç görmek için arama yapın.</Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: 20,
    backgroundColor: colors.background,
    paddingBottom: 32,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  column: {
    flex: 1,
  },
  columnSpacing: {
    marginRight: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  addButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  feedback: {
    marginTop: 10,
    fontSize: 13,
    color: colors.textSecondary,
  },
  resultCard: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    backgroundColor: '#fff',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  resultWord: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sentence: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  translationLabel: {
    marginTop: 10,
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
  },
  translationWord: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  translationSentence: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  deleteButton: {
    marginTop: 12,
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.danger,
  },
  deleteText: {
    color: '#fff',
    fontWeight: '600',
  },
  helper: {
    marginTop: 8,
    fontSize: 13,
    color: colors.muted,
  },
  emptyState: {
    marginTop: 12,
    fontSize: 14,
    color: colors.textSecondary,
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

export default WordManagerScreen;
