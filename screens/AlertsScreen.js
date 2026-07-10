import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { fetchFloodAlerts, getSeverityColor } from '../utils/floodApi';

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState(null);

  const loadAlerts = async () => {
    try {
      setError(null);
      const data = await fetchFloodAlerts();
      setAlerts(data);
      setIsDemo(data.length > 0 && data[0].id.startsWith('demo_'));
    } catch (e) {
      setError('Failed to load alerts. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadAlerts();
  };

  const renderAlert = ({ item }) => (
    <View style={[styles.card, { borderLeftColor: getSeverityColor(item.severityLevel) }]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.severity, { color: getSeverityColor(item.severityLevel) }]}>
          {item.severity}
        </Text>
        {item.isTidal && <Text style={styles.tidalBadge}>Tidal</Text>}
      </View>
      <Text style={styles.description}>{item.description}</Text>
      <Text style={styles.area}>📍 {item.eaAreaName}, {item.eaRegionName}</Text>
      {item.timeRaised ? (
        <Text style={styles.time}>
          🕐 {new Date(item.timeRaised).toLocaleString()}
        </Text>
      ) : null}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={styles.loadingText}>Fetching flood alerts...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadAlerts}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🌊 Flood Alerts</Text>
        <Text style={styles.subtitle}>
          {isDemo ? '⚠️ Demo data — no live alerts currently active' : `${alerts.length} active alert(s)`}
        </Text>
      </View>
      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        renderItem={renderAlert}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
      />
      <Text style={styles.attribution}>
        This uses Environment Agency flood and river level data from the real-time data API (Beta)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { backgroundColor: '#0066cc', padding: 16, paddingTop: 50 },
  title: { fontSize: 22, fontWeight: 'bold', color: 'white' },
  subtitle: { fontSize: 13, color: '#cce0ff', marginTop: 4 },
  list: { padding: 12 },
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 5,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  severity: { fontSize: 14, fontWeight: 'bold' },
  tidalBadge: { backgroundColor: '#e0f0ff', color: '#0066cc', fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  description: { fontSize: 15, color: '#333', marginBottom: 6 },
  area: { fontSize: 13, color: '#666', marginBottom: 2 },
  time: { fontSize: 12, color: '#999' },
  loadingText: { marginTop: 12, color: '#666', fontSize: 14 },
  errorText: { color: '#cc0000', fontSize: 15, textAlign: 'center', marginBottom: 16 },
  retryButton: { backgroundColor: '#0066cc', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 6 },
  retryText: { color: 'white', fontWeight: 'bold' },
  attribution: { fontSize: 10, color: '#aaa', textAlign: 'center', padding: 8 },
});
