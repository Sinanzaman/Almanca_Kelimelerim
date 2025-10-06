import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useWords } from '../context/WordsContext';
import { colors } from '../styles/colors';

const pickRandomPair = (pairs, previousId) => {
  if (!pairs.length) {
    return null;
  }
  if (pairs.length === 1) {
    return pairs[0];
  }
  let candidate = pairs[Math.floor(Math.random() * pairs.length)];
  let attempts = 0;
  while (candidate.id === previousId && attempts < 5) {
    candidate = pairs[Math.floor(Math.random() * pairs.length)];
    attempts += 1;
  }
  return candidate;
};

const createCard = (pairs, previousId) => {
  const pair = pickRandomPair(pairs, previousId);
  if (!pair) {
    return null;
  }
  const frontLang = Math.random() < 0.5 ? 'de' : 'tr';
  const backLang = frontLang === 'de' ? 'tr' : 'de';
  return {
    pair,
    frontLang,
    backLang,
  };
};

const FlashcardsScreen = () => {
  const { allPairs } = useWords();
  const [card, setCard] = useState(null);
  const [showBack, setShowBack] = useState(false);
  const previousIdRef = useRef(null);

  useEffect(() => {
    if (!allPairs.length) {
      setCard(null);
      previousIdRef.current = null;
      return;
    }

    if (!card || !allPairs.some((pair) => pair.id === card.pair.id)) {
      const next = createCard(allPairs, previousIdRef.current);
      setCard(next);
      previousIdRef.current = next?.pair?.id ?? null;
      setShowBack(false);
    }
  }, [allPairs, card]);

  const handleFlip = useCallback(() => {
    setShowBack((prev) => !prev);
  }, []);

  const handleNext = useCallback(() => {
    const next = createCard(allPairs, previousIdRef.current);
    if (!next) {
      setCard(null);
      previousIdRef.current = null;
      return;
    }
    setCard(next);
    previousIdRef.current = next.pair.id;
    setShowBack(false);
  }, [allPairs]);

  if (!allPairs.length) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Henüz kelime yok</Text>
        <Text style={styles.emptySubtitle}>Önce kelime ekleyerek başlayın.</Text>
      </View>
    );
  }

  if (!card) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Kart yükleniyor...</Text>
      </View>
    );
  }

  const front = card.pair[card.frontLang];
  const back = card.pair[card.backLang];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kart Çalışması</Text>
      <Text style={styles.subtitle}>Kartı çevirerek diğer dili öğrenin.</Text>

      <Pressable style={styles.card} onPress={handleFlip}>
        <Text style={styles.cardLabel}>{showBack ? 'Çeviri' : 'Kelime'}</Text>
        <Text style={styles.cardWord}>{showBack ? back.word : front.word}</Text>
        {(showBack ? back.sentence : front.sentence) ? (
          <Text style={styles.cardSentence}>
            {showBack ? back.sentence : front.sentence}
          </Text>
        ) : null}
        <Text style={styles.cardHint}>(Kartı çevirmek için dokunun)</Text>
      </Pressable>

      <View style={styles.actions}>
        <Pressable style={styles.flipButton} onPress={handleFlip}>
          <Text style={styles.flipText}>{showBack ? 'Ön Yüzü Göster' : 'Kartı Çevir'}</Text>
        </Pressable>
        <Pressable style={styles.nextButton} onPress={handleNext}>
          <Text style={styles.nextText}>Sonraki Kart</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    minHeight: 250,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  cardWord: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 12,
    textAlign: 'center',
  },
  cardSentence: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 16,
    textAlign: 'center',
  },
  cardHint: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 24,
  },
  actions: {
    marginTop: 28,
  },
  flipButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  flipText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  nextButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default FlashcardsScreen;
