import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { getSimulatedAlertContent } from '../utils/notifications';
import { playAlertPing } from '../utils/alertSound';
import ReadAloudButton from '../components/ReadAloudButton';

const DEMO_ALERTS = [
  {
    id: 'alert_001',
    severity: 'Amber',
    description: 'River levels rising following heavy rainfall.',
    area: 'Richmond upon Thames',
    time: '08:15',
    guidance: 'Move valuables and electrical items to higher ground. Avoid walking or driving through floodwater.',
  },
  {
    id: 'alert_002',
    severity: 'Yellow',
    description: 'Strong winds expected overnight.',
    area: 'Greater London',
    time: 'Yesterday, 21:40',
    guidance: 'Secure loose outdoor items. Avoid unnecessary travel, especially in high-sided vehicles.',
  },
  {
    id: 'alert_003',
    severity: 'Red',
    description: 'Severe flood warning — immediate danger to life.',
    area: 'Manchester',
    time: '14:02',
    guidance: 'Evacuate immediately if instructed to do so. Move to higher ground and avoid all contact with floodwater.',
  },
];

const SEVERITY_COLORS = {
  Red: '#cc0000',
  Amber: '#ff8800',
  Yellow: '#e0c200',
};

const BANNER_DURATION_MS = 4000;
const FADE_IN_MS = 300;
const FADE_STEP_MS = 30;

function buildReadAloudText() {
  const parts = ['Current alerts.'];
  DEMO_ALERTS.forEach((alert) => {
    parts.push(`${alert.severity} alert for ${alert.area}. ${alert.description}`);
    if (alert.guidance) {
      parts.push(`What to do: ${alert.guidance}`);
    }
  });
  return parts.join(' ');
}

export default function AlertsScreen() {
  const [activeBanner, setActiveBanner] = useState(null);
  const [bannerOpacity, setBannerOpacity] = useState(0);
  const fadeIntervalRef = useRef(null);
  const dismissTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, []);

  const handleSendAlert = (alert) => {
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);

    setActiveBanner(getSimulatedAlertContent(alert));
    playAlertPing();

    // Hand-rolled fade-in: raise opacity a little every FADE_STEP_MS,
    // rather than using the Animated API, which was found not to
    // render reliably in this Expo/React Native setup.
    setBannerOpacity(0);
    const steps = FADE_IN_MS / FADE_STEP_MS;
    let currentStep = 0;
    fadeIntervalRef.current = setInterval(() => {
      currentStep += 1;
      setBannerOpacity(Math.min(1, currentStep / steps));
      if (currentStep >= steps) {
        clearInterval(fadeIntervalRef.current);
      }
    }, FADE_STEP_MS);

    dismissTimerRef.current = setTimeout(() => setActiveBanner(null), BANNER_DURATION_MS);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTextBlock}>
          <Text style={styles.title}>⚠️ Alerts</Text>
          <Text style={styles.subtitle}>Simulated local emergency alerts</Text>
        </View>
        <ReadAloudButton compact text={buildReadAloudText()} />
      </View>

      <FlatList
        data={DEMO_ALERTS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={[styles.severityBadge, { backgroundColor: SEVERITY_COLORS[item.severity] || '#888' }]}>
              <Text style={styles.severityText}>{item.severity}</Text>
            </View>
            <Text style={styles.description}>{item.description}</Text>
            <Text style={styles.meta}>{item.area} · {item.time}</Text>

            {item.guidance && (
              <View style={styles.guidanceBox}>
                <Text style={styles.guidanceLabel}>What to do</Text>
                <Text style={styles.guidanceText}>{item.guidance}</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => handleSendAlert(item)}
            >
              <Text style={styles.sendButtonText}>🔔 Send Alert</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      {activeBanner && (
        <View style={styles.overlay} pointerEvents="none">
          <View style={[styles.banner, { opacity: bannerOpacity }]}>
            <Text style={styles.bannerTitle}>{activeBanner.title}</Text>
            <Text style={styles.bannerBody}>{activeBanner.body}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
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
  list: { padding: 16 },
  card: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 8,
  },
  severityText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
  description: { fontSize: 14, color: '#333', marginBottom: 6 },
  meta: { fontSize: 12, color: '#888', marginBottom: 12 },
  guidanceBox: {
    backgroundColor: '#fff8e6',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#e0a300',
  },
  guidanceLabel: { fontSize: 11, fontWeight: 'bold', color: '#996600', marginBottom: 2 },
  guidanceText: { fontSize: 13, color: '#5a4400', lineHeight: 18 },
  sendButton: {
    backgroundColor: '#0066cc',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  sendButtonText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  banner: {
    backgroundColor: 'rgba(0,0,0,0.9)',
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 28,
    marginHorizontal: 24,
    minWidth: '80%',
    alignItems: 'center',
  },
  bannerTitle: { color: 'white', fontWeight: 'bold', fontSize: 22, marginBottom: 12, textAlign: 'center' },
  bannerBody: { color: '#eee', fontSize: 17, textAlign: 'center', lineHeight: 24 },
});