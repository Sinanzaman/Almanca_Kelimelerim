import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import basePairsData from '../../data/basePairs.json';

const STORAGE_KEY = 'almanca.words.userPairs.v1';

const BASE_PAIRS = basePairsData.map((item) => ({
  ...item,
  source: 'base',
}));

const WordsContext = createContext(null);

const stripDelimiters = (value = '') => value.replace(/[;,]+$/g, '').trim();

const sanitize = (value = '') => stripDelimiters(value);

const normalizeSentence = (value = '') => stripDelimiters(value);

const createUserPair = ({ deWord, deSentence = '', trWord, trSentence = '' }) => ({
  id: `user-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  source: 'user',
  createdAt: new Date().toISOString(),
  de: {
    word: sanitize(deWord),
    sentence: normalizeSentence(deSentence),
  },
  tr: {
    word: sanitize(trWord),
    sentence: normalizeSentence(trSentence),
  },
});

const parseStoredPairs = (raw) => {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item) => {
        const deWord = sanitize(item?.de?.word ?? '');
        const trWord = sanitize(item?.tr?.word ?? '');
        if (!deWord || !trWord) {
          return null;
        }
        return {
          id:
            item?.id && typeof item.id === 'string'
              ? item.id
              : `user-${Math.random().toString(16).slice(2)}`,
          source: 'user',
          createdAt: item?.createdAt || new Date().toISOString(),
          de: {
            word: deWord,
            sentence: normalizeSentence(item?.de?.sentence ?? ''),
          },
          tr: {
            word: trWord,
            sentence: normalizeSentence(item?.tr?.sentence ?? ''),
          },
        };
      })
      .filter(Boolean);
  } catch (error) {
    console.warn('[WordsContext] Kullanıcı kelimeleri okunamadı:', error);
    return [];
  }
};

export const WordsProvider = ({ children }) => {
  const [userPairs, setUserPairs] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadUserPairs = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setUserPairs(parseStoredPairs(stored));
        }
      } catch (err) {
        console.warn('[WordsContext] Kullanıcı kelimeleri yüklenirken hata:', err);
        setError(err);
      } finally {
        setIsReady(true);
      }
    };

    loadUserPairs();
  }, []);

  const persistUserPairs = useCallback(async (nextPairs) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextPairs));
    } catch (err) {
      console.warn('[WordsContext] Kullanıcı kelimeleri kaydedilemedi:', err);
      setError(err);
    }
  }, []);

  const addPair = useCallback(
    ({ deWord, deSentence = '', trWord, trSentence = '' }) => {
      const newPair = createUserPair({ deWord, deSentence, trWord, trSentence });
      setUserPairs((prev) => {
        const next = [...prev, newPair];
        persistUserPairs(next);
        return next;
      });
      return newPair;
    },
    [persistUserPairs]
  );

  const removePair = useCallback(
    (pairId) => {
      setUserPairs((prev) => {
        const next = prev.filter((item) => item.id !== pairId);
        persistUserPairs(next);
        return next;
      });
    },
    [persistUserPairs]
  );

  const clearError = useCallback(() => setError(null), []);

  const allPairs = useMemo(() => [...BASE_PAIRS, ...userPairs], [userPairs]);

  const value = useMemo(
    () => ({
      basePairs: BASE_PAIRS,
      userPairs,
      allPairs,
      isReady,
      error,
      addPair,
      removePair,
      clearError,
    }),
    [userPairs, allPairs, isReady, error, addPair, removePair, clearError]
  );

  return <WordsContext.Provider value={value}>{children}</WordsContext.Provider>;
};

export const useWords = () => {
  const context = useContext(WordsContext);
  if (!context) {
    throw new Error('useWords hook WordsProvider içinde kullanılmalı.');
  }
  return context;
};
