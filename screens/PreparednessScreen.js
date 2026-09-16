import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { CATEGORIES, isCategoryComplete, calculateProgress } from '../utils/preparednessData';
import { loadCompletedItems, toggleItemCompletion } from '../utils/preparednessStorage';
import ReadAloudButton from '../components/ReadAloudButton';
import CelebrationOverlay from '../components/CelebrationOverlay';
import { playCheerSound } from '../utils/celebrationSound';
import * as Speech from 'expo-speech';
import DailyQuiz from '../components/DailyQuiz';

const CELEBRATION_MESSAGE = "You've earned all badges! Mission accomplished!";

function buildReadAloudText(completedIds, progress) {
  const parts = [`Preparedness checklist. Overall progress: ${progress} percent.`];
  CATEGORIES.forEach((cat) => {
    parts.push(`${cat.title}.`);
    cat.items.forEach((item) => {
      const status = completedIds.includes(item.id) ? 'done' : 'not done';
      parts.push(`${item.label}, ${status}.`);
    });
  });
  return parts.join(' ');
}

export default function PreparednessScreen() {
  const [completedIds, setCompletedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const prevProgressRef = useRef(0);

  // Reload from storage every time this screen comes into focus,
  // so progress stays in sync if it was changed elsewhere (or on relaunch).
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        const stored = await loadCompletedItems();
        if (isActive) {
          setCompletedIds(stored);
          prevProgressRef.current = calculateProgress(stored);
          setLoading(false);
        }
      })();
      return () => { isActive = false; };
    }, [])
  );

  const handleToggle = async (itemId) => {
    // Reflect the change immediately, then persist.
    const wasCompleted = completedIds.includes(itemId);
    const nextIds = wasCompleted
      ? completedIds.filter((id) => id !== itemId)
      : [...completedIds, itemId];
    setCompletedIds(nextIds);
    await toggleItemCompletion(itemId);


    // Celebrate only on the moment progress *becomes* 100% — not every
    // time the screen re-renders while already at 100%.
    const newProgress = calculateProgress(nextIds);
    if (newProgress === 100 && prevProgressRef.current < 100) {
      setShowCelebration(true);
      playCheerSound();
      setTimeout(() => {
        Speech.speak(CELEBRATION_MESSAGE, { language: 'en-US' });
      }, 1000);
    }
    prevProgressRef.current = newProgress;
  };

  const progress = calculateProgress(completedIds);

  return (
    <>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.headerTextBlock}>
          <Text style={styles.title}>✅ Preparedness</Text>
          <Text style={styles.subtitle}>Complete tasks to earn badges</Text>
        </View>
       <ReadAloudButton compact text={buildReadAloudText(completedIds, progress)} />
     </View>

      <View style={styles.progressCard}>
        <Text style={styles.progressLabel}>Overall Progress</Text>
        <Text style={styles.progressValue}>{progress}%</Text>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
      </View>

      <DailyQuiz />

      {CATEGORIES.map((cat) => {
        const earned = !loading && isCategoryComplete(cat, completedIds);
        return (
          <View key={cat.key} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>{cat.icon} {cat.title}</Text>
              {earned && (
                <View style={styles.badgePill}>
                  <Text style={styles.badgePillText}>{cat.badgeIcon} Badge earned</Text>
                </View>
              )}
            </View>

            {cat.items.map((item) => {
              const checked = completedIds.includes(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.itemRow}
                  onPress={() => handleToggle(item.id)}
                  activeOpacity={0.6}
                >
                  <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                    {checked && <Ionicons name="checkmark" size={14} color="white" />}
                  </View>
                  <Text style={[styles.itemText, checked && styles.itemTextChecked]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );
      })}

      <View style={styles.galleryCard}>
        <Text style={styles.galleryTitle}>🏆 Achievement Gallery</Text>
        <View style={styles.galleryRow}>
          {CATEGORIES.map((cat) => {
            const earned = !loading && isCategoryComplete(cat, completedIds);
            return (
              <View key={cat.key} style={styles.galleryBadgeWrap}>
                <Text style={[styles.galleryBadgeIcon, !earned && styles.galleryBadgeLocked]}>
                  {earned ? cat.badgeIcon : '🔒'}
                </Text>
                <Text style={styles.galleryBadgeLabel}>{cat.title}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
    <CelebrationOverlay
      visible={showCelebration}
      onFinished={() => setShowCelebration(false)}
      message={CELEBRATION_MESSAGE}
    />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { paddingBottom: 32 },
  header: {
    backgroundColor: '#cc0000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  headerTextBlock: { flex: 1 },
  title: { fontSize: 22, fontWeight: 'bold', color: 'white' },
  subtitle: { fontSize: 13, color: '#ffcccc', marginTop: 4 },
  progressCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
  },
  progressLabel: { fontSize: 14, color: '#666' },
  progressValue: { fontSize: 32, fontWeight: 'bold', color: '#cc0000', marginTop: 4 },
  progressBarTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#eee',
    borderRadius: 4,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressBarFill: { height: '100%', backgroundColor: '#cc0000' },
  card: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  badgePill: {
    backgroundColor: '#fff0d6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgePillText: { fontSize: 11, color: '#b56b00', fontWeight: 'bold' },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#cc0000',
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#cc0000' },
  itemText: { fontSize: 14, color: '#333', flex: 1 },
  itemTextChecked: { color: '#999', textDecorationLine: 'line-through' },
  galleryCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 1,
  },
  galleryTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  galleryRow: { flexDirection: 'row', justifyContent: 'space-around' },
  galleryBadgeWrap: { alignItems: 'center', flex: 1 },
  galleryBadgeIcon: { fontSize: 32 },
  galleryBadgeLocked: { opacity: 0.4 },
  galleryBadgeLabel: { fontSize: 11, color: '#666', textAlign: 'center', marginTop: 4 },
});