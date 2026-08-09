import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { CATEGORIES, calculateProgress, getAllItemIds } from '../utils/preparednessData';
import { loadCompletedItems } from '../utils/preparednessStorage';
import { fetchWeather } from '../utils/weatherApi';
import ReadAloudButton from '../components/ReadAloudButton';

export default function HomeScreen() {
  const navigation = useNavigation();
  const [progress, setProgress] = useState(0);
  const [incompleteCount, setIncompleteCount] = useState(0);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(false);

  // Weather is fetched once on mount (not on every focus like the
  // preparedness data below) — the forecast doesn't change often
  // enough to justify re-fetching every time this tab is opened.
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setWeatherError(true);
          return;
        }
        const location = await Location.getCurrentPositionAsync({});
        const data = await fetchWeather(location.coords.latitude, location.coords.longitude);
        setWeather(data);
      } catch (e) {
        setWeatherError(true);
      }
    })();
  }, []);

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
        <View style={styles.headerTextBlock}>
          <Text style={styles.title}>🏠 DisasterPrep</Text>
          <Text style={styles.subtitle}>Your local disaster preparedness hub</Text>
        </View>
        <ReadAloudButton
          compact
          text={
            (incompleteCount > 0
              ? `Preparedness score: ${progress} percent. ${incompleteCount} preparedness ${incompleteCount === 1 ? 'task' : 'tasks'} remaining.`
              : `Preparedness score: ${progress} percent. All preparedness tasks are complete.`) +
            (weather
              ? ` Today's weather at your current location: ${weather.label}, ${weather.temperature} degrees.` +
                (weather.severityMessage ? ` ${weather.severityMessage}` : '')
              : '')
          }
        />
      </View>

      <View style={styles.scoreCard}>
        <Text style={styles.scoreLabel}>Preparedness Score</Text>
        <Text style={styles.scoreValue}>{progress}%</Text>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
      </View>

    {weather?.isSevere && (
      <View style={styles.severeWeatherBanner}>
        <Ionicons name="warning" size={22} color="white" />
        <Text style={styles.severeWeatherText}>{weather.severityMessage}</Text>
      </View>
    )}
    {weather && (
      <>
        <Text style={styles.sectionLabel}>📍 Current Location</Text>
        <View style={styles.weatherCard}>
          <Text style={styles.weatherIcon}>{weather.icon}</Text>
          <View style={styles.weatherInfo}>
            <Text style={styles.weatherTemp}>{weather.temperature}°C</Text>
            <Text style={styles.weatherLabel}>{weather.label}</Text>
          </View>
        </View>
      </>
    )}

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
  severeWeatherBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#cc0000',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
  },
  severeWeatherText: { flex: 1, marginLeft: 8, fontSize: 13, color: 'white', fontWeight: 'bold' },
  weatherSectionLabel: { fontSize: 12, fontWeight: 'bold', color: '#888', marginLeft: 16, marginBottom: 4 },
  weatherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 4,
    padding: 16,
    borderRadius: 10,
    elevation: 1,
  },
  weatherIcon: { fontSize: 36, marginRight: 14 },
  weatherInfo: { flex: 1 },
  weatherTemp: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  weatherLabel: { fontSize: 13, color: '#666', marginTop: 2 },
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