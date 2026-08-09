import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { sendSimulatedAlert } from '../utils/notifications';
import ReadAloudButton from '../components/ReadAloudButton';

// Hardcoded demo data simulating typical UK emergency scenarios.
// Confirmed as an appropriate prototype-stage approach by the project
// supervisor — live data integration
// (Environment Agency Flood Monitoring API) is planned as future work.
const DEMO_ALERTS = [
  {
    id: 'alert_001',
    severity: 'Amber',
    description: 'River levels rising following heavy rainfall.',
    area: 'Richmond upon Thames',
    time: '08:15',
  },
  {
    id: 'alert_002',
    severity: 'Yellow',
    description: 'Strong winds expected overnight.',
    area: 'Greater London',
    time: 'Yesterday, 21:40',
  },
  {
    id: 'alert_003',
    severity: 'Red',
    description: 'Severe flood warning — immediate danger to life.',
    area: 'Manchester',
    time: '14:02',
  },
];

const SEVERITY_COLORS = {
  Red: '#cc0000',
  Amber: '#ff8800',
  Yellow: '#e0c200',
};

function buildReadAloudText() {
  const parts = ['Current alerts.'];
  DEMO_ALERTS.forEach((alert) => {
    parts.push(`${alert.severity} alert for ${alert.area}. ${alert.description}`);
  });
  return parts.join(' ');
}

export default function AlertsScreen() {
  const [sendingId, setSendingId] = useState(null);

  const handleSendAlert = async (alert) => {
    setSendingId(alert.id);
    try {
      await sendSimulatedAlert(alert);
    } catch (error) {
      Alert.alert(
        'Notification permission needed',
        'Please enable notifications for DisasterPrep in your device settings to receive alerts.'
      );
    } finally {
      setSendingId(null);
    }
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

            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => handleSendAlert(item)}
              disabled={sendingId === item.id}
            >
              {sendingId === item.id
                ? <ActivityIndicator size="small" color="white" />
                : <Text style={styles.sendButtonText}>🔔 Send Alert</Text>
              }
            </TouchableOpacity>
          </View>
        )}
      />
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
  sendButton: {
    backgroundColor: '#0066cc',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  sendButtonText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
});