import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { fetchNearbyFacilities, getFacilityIcon, getFacilityColor } from '../utils/hospitalApi';

const DEFAULT_CITY = 'Richmond, London';
const DEFAULT_LATITUDE = 51.4613;
const DEFAULT_LONGITUDE = -0.3037;

async function geocodeCity(cityName) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cityName)}&format=json&limit=1`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'DisasterPrepApp/1.0' },
  });
  const data = await response.json();
  if (data.length === 0) throw new Error('City not found');
  return {
    latitude: parseFloat(data[0].lat),
    longitude: parseFloat(data[0].lon),
    displayName: data[0].display_name.split(',').slice(0, 2).join(','),
  };
}

export default function ResourceScreen() {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(null);
  const [selectedType, setSelectedType] = useState('all');
  const [cityInput, setCityInput] = useState('');
  const [currentCity, setCurrentCity] = useState(DEFAULT_CITY);
  const [region, setRegion] = useState({
    latitude: DEFAULT_LATITUDE,
    longitude: DEFAULT_LONGITUDE,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  });

  const loadFacilities = async (lat, lon) => {
    try {
      setError(null);
      const data = await fetchNearbyFacilities(lat, lon);
      setFacilities(data);
    } catch (e) {
      setError('Failed to load facilities. Please try again.');
    } finally {
      setLoading(false);
      setSearching(false);
      setLocating(false);
    }
  };

  useEffect(() => {
    loadFacilities(DEFAULT_LATITUDE, DEFAULT_LONGITUDE);
  }, []);

  const handleSearch = async () => {
    if (!cityInput.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const { latitude, longitude, displayName } = await geocodeCity(cityInput);
      setCurrentCity(displayName);
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      });
      await loadFacilities(latitude, longitude);
    } catch (e) {
      setError('City not found. Please try again.');
      setSearching(false);
    }
  };

  const handleUseMyLocation = async () => {
    setLocating(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied.');
        setLocating(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Reverse geocode to get city name
      const geocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      const place = geocode[0];
      const displayName = [place.city || place.region, place.country]
        .filter(Boolean)
        .join(', ');

      setCurrentCity(displayName || 'Current Location');
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      });
      await loadFacilities(latitude, longitude);
    } catch (e) {
      setError('Could not get your location. Please try again.');
      setLocating(false);
    }
  };

  const filteredFacilities = selectedType === 'all'
    ? facilities
    : facilities.filter(f => f.type === selectedType);

  const filterButtons = [
    { type: 'all', label: 'All', icon: '📍' },
    { type: 'hospital', label: 'Hospital', icon: '🏥' },
    { type: 'police', label: 'Police', icon: '🚓' },
    { type: 'fire_station', label: 'Fire', icon: '🚒' },
    { type: 'clinic', label: 'Clinic', icon: '🏥' },
    { type: 'pharmacy', label: 'Pharmacy', icon: '💊' },
  ];

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#cc0000" />
        <Text style={styles.loadingText}>Finding nearby emergency facilities...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🏥 Emergency Facilities</Text>
        <Text style={styles.subtitle}>
          {filteredFacilities.length} facilities found · {currentCity}
        </Text>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Enter a city (e.g. Manchester)"
          placeholderTextColor="#999"
          value={cityInput}
          onChangeText={setCityInput}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
          disabled={searching}
        >
          {searching
            ? <ActivityIndicator size="small" color="white" />
            : <Text style={styles.searchButtonText}>Search</Text>
          }
        </TouchableOpacity>
      </View>

      {/* Use My Location button */}
      <TouchableOpacity
        style={styles.locationButton}
        onPress={handleUseMyLocation}
        disabled={locating}
      >
        {locating
          ? <ActivityIndicator size="small" color="white" />
          : <Text style={styles.locationButtonText}>📍 Use My Location</Text>
        }
      </TouchableOpacity>

      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}

      {/* Filter buttons */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={filterButtons}
          keyExtractor={item => item.type}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterButton,
                selectedType === item.type && styles.filterButtonActive,
              ]}
              onPress={() => setSelectedType(item.type)}
            >
              <Text style={[
                styles.filterButtonText,
                selectedType === item.type && styles.filterButtonTextActive,
              ]}>
                {item.icon} {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Map */}
      <MapView
        style={styles.map}
        region={region}
      >
        {filteredFacilities.map(facility => (
          <Marker
            key={facility.id}
            coordinate={{
              latitude: facility.latitude,
              longitude: facility.longitude,
            }}
            pinColor={getFacilityColor(facility.type)}
          >
            <Callout>
              <View style={styles.callout}>
                <Text style={styles.calloutIcon}>{getFacilityIcon(facility.type)}</Text>
                <Text style={styles.calloutName}>{facility.name}</Text>
                <Text style={styles.calloutType}>{facility.type.replace('_', ' ')}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      <Text style={styles.attribution}>Data © OpenStreetMap contributors</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { backgroundColor: '#cc0000', padding: 16, paddingTop: 50 },
  title: { fontSize: 22, fontWeight: 'bold', color: 'white' },
  subtitle: { fontSize: 13, color: '#ffcccc', marginTop: 4 },
  searchContainer: {
    flexDirection: 'row',
    padding: 8,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    marginRight: 8,
    backgroundColor: '#fafafa',
  },
  searchButton: {
    backgroundColor: '#cc0000',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 70,
  },
  searchButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  locationButton: {
    backgroundColor: '#0066cc',
    margin: 8,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  locationButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  errorText: { color: '#cc0000', fontSize: 13, textAlign: 'center', padding: 8, backgroundColor: '#fff0f0' },
  filterContainer: {
    backgroundColor: 'white',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 4,
  },
  filterButtonActive: { backgroundColor: '#cc0000' },
  filterButtonText: { fontSize: 13, color: '#333' },
  filterButtonTextActive: { color: 'white' },
  map: { flex: 1 },
  callout: { padding: 8, minWidth: 150 },
  calloutIcon: { fontSize: 20, textAlign: 'center' },
  calloutName: { fontSize: 13, fontWeight: 'bold', textAlign: 'center', marginTop: 4 },
  calloutType: { fontSize: 11, color: '#666', textAlign: 'center', marginTop: 2 },
  attribution: { fontSize: 10, color: '#aaa', textAlign: 'center', padding: 8 },
});
