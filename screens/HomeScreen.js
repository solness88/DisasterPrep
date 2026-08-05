import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { CATEGORIES, calculateProgress, getAllItemIds } from '../utils/preparednessData';
import { loadCompletedItems } from '../utils/preparednessStorage';
import ReadAloudButton from '../components/ReadAloudButton';

export default function HomeScreen() {
  const navigation = useNavigation();
  const [progress, setProgress] = useState(0);
  const [incompleteCount, setIncompleteCount] = useState(0);

  // Refreshes every time Home is focused (including on app launch),
  // so the score and the "tasks remaining" banner below always reflect
  // the latest Preparedness checklist state.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        const completedIds = await loadCompletedItems();
        if (!isActive) return;
        setProgress(calculateProgress(completedIds));
        const totalItems = getAllItemIds().length;
        setIncompleteCount(totalItems - completedIds.length);
      })();
      return () => { isActive = false; };
    }, [])
  );

  const quickLinks = [
    { label: 'Preparedness Checklist', icon: 'checkmark-done-circle', target: 'Preparedness' },
    { label: 'View Alerts', icon: 'warning', target: 'Alerts' },
    { label: 'Find Nearby Facilities', icon: 'medkit', target: 'Resources' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>🏠 DisasterPrep</Text>
        <Text style={styles.subtitle}>Your local disaster preparedness hub</Text>
      </View>

      <View style={styles.scoreCard}>
        <Text style={styles.scoreLabel}>Preparedness Score</Text>
        <Text style={styles.scoreValue}>{progress}%</Text>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
      </View>

      <ReadAloudButton
        text={
          incompleteCount > 0
            ? `Preparedness score: ${progress} percent. ${incompleteCount} preparedness ${incompleteCount === 1 ? 'task' : 'tasks'} remaining.`
            : `Preparedness score: ${progress} percent. All preparedness tasks are complete.`
        }
      />

      {incompleteCount > 0 && (
        <TouchableOpacity
          style={styles.reminderBanner}
          onPress={() => navigation.navigate('Preparedness')}
        >
          <Ionicons name="alert-circle" size={22} color="#996600" />
          <Text style={styles.reminderText}>
            {incompleteCount} preparedness {incompleteCount === 1 ? 'task' : 'tasks'} remaining
          </Text>
          <Ionicons name="chevron-forward" size={18} color="#996600" />
        </TouchableOpacity>
      )}

      <Text style={styles.sectionLabel}>Quick Access</Text>
      {quickLinks.map((item) => (
        <TouchableOpacity
          key={item.target}
          style={styles.linkCard}
          onPress={() => navigation.navigate(item.target)}
        >
          <Ionicons name={item.icon} size={24} color="#cc0000" />
          <Text style={styles.linkText}>{item.label}</Text>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { paddingBottom: 32 },
  header: { backgroundColor: '#cc0000', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: 'white' },
  subtitle: { fontSize: 13, color: '#ffcccc', marginTop: 4 },
  scoreCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
  },
  scoreLabel: { fontSize: 14, color: '#666' },
  scoreValue: { fontSize: 36, fontWeight: 'bold', color: '#cc0000', marginTop: 4 },
  progressBarTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#eee',
    borderRadius: 4,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressBarFill: { height: '100%', backgroundColor: '#cc0000' },
  reminderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff8e6',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ffe4a3',
  },
  reminderText: { flex: 1, marginLeft: 8, fontSize: 13, color: '#996600', fontWeight: 'bold' },
  sectionLabel: { fontSize: 14, fontWeight: 'bold', color: '#666', marginLeft: 16, marginTop: 8, marginBottom: 4 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 4,
    padding: 16,
    borderRadius: 10,
    elevation: 1,
  },
  linkText: { flex: 1, marginLeft: 12, fontSize: 15, color: '#333' },
});