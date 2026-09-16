import React, { useEffect, useState, useRef, useMemo } from 'react';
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
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { fetchNearbyFacilities, getFacilityIcon, getFacilityColor, getCooldownRemainingMs, cacheInitialLocation, getCachedFallback } from '../utils/hospitalApi';
import ReadAloudButton from '../components/ReadAloudButton';
import { Ionicons } from '@expo/vector-icons';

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
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [selectedFacility, setSelectedFacility] = useState(null);

  const [lastCoords, setLastCoords] = useState({ latitude: DEFAULT_LATITUDE, longitude: DEFAULT_LONGITUDE });
  const [region, setRegion] = useState({
    latitude: DEFAULT_LATITUDE,
    longitude: DEFAULT_LONGITUDE,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  });

  // Ticks every second so the cooldown countdown (and the disabled
  // state of the search/location buttons) stays up to date.
  useEffect(() => {
    const interval = setInterval(() => {
      setCooldownSeconds(Math.ceil(getCooldownRemainingMs() / 1000));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Applies a cached result to the screen: the map view and place
  // name must follow the cache's own location (not whatever was being
  // searched for when it failed), otherwise the markers end up plotted outside the visible map area.
  const showCachedResults = (cached, reasonPrefix) => {
    setFacilities(cached.facilities);
    if (cached.cachedLatitude != null && cached.cachedLongitude != null) {
      setRegion({
        latitude: cached.cachedLatitude,
        longitude: cached.cachedLongitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      });
    }
    setCurrentCity(cached.cachedLabel ? `${cached.cachedLabel} (saved)` : 'Your area (saved)');

    const minutesAgo = Math.max(0, Math.round((Date.now() - cached.cachedAt) / 60000));
    const ageText = minutesAgo < 1 ? 'less than a minute ago' : `${minutesAgo} min ago`;
    setError(`${reasonPrefix} Showing your saved area from ${ageText} instead.`);
  };

  const loadFacilities = async (lat, lon) => {
    setLastCoords({ latitude: lat, longitude: lon });
    try {
      setError(null);
      const {
          facilities: data, isFallback, isCached, cachedAt,
          cachedLatitude, cachedLongitude, cachedLabel,
        } = await fetchNearbyFacilities(lat, lon);
      setFacilities(data);
      if (isFallback && isCached) {
        showCachedResults(
            { facilities: data, cachedAt, cachedLatitude, cachedLongitude, cachedLabel },
            'Unable to retrieve live facility data.'
          );
      } else if (isFallback) {
        setError('Unable to retrieve live facility data. Please retry.');
      }
      return { facilities: data, isFallback };
    } catch (e) {
      setError('Failed to load facilities. Please try again.');
      return null;
    } finally {
      setLoading(false);
      setSearching(false);
      setLocating(false);
    }
  };

  const handleRetry = () => {
    setLoading(true);
    loadFacilities(lastCoords.latitude, lastCoords.longitude);
  };

  // On launch, try to centre the map on the user's actual current
  // location instead of a hardcoded default city, falling back to a
  // default city if permission is denied or location is unavailable.
  useEffect(() => {
    (async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({});
          const { latitude, longitude } = location.coords;

          let displayName = 'Current Location';
          try {
            const geocode = await Location.reverseGeocodeAsync({ latitude, longitude });
            const place = geocode[0];
            displayName = [place?.city || place?.region, place?.country]
              .filter(Boolean)
              .join(', ') || displayName;
          } catch (geocodeError) {
            // Intentionally empty: swallow the error here so it doesn't
            // propagate to the outer catch block, which would otherwise
            // abort the whole flow before loadFacilities() runs below.
          }

          setCurrentCity(displayName);
          setRegion({
            latitude,
            longitude,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          });
          const result = await loadFacilities(latitude, longitude);
          // This is the one and only place the cache is written: the
          // app's very first, initial location fetch on launch —
          // and only if that fetch actually succeeded.
          if (result && !result.isFallback) {
            await cacheInitialLocation(result.facilities, latitude, longitude, displayName);
          }
          return;
        }
      } catch (e) {
        // Fall through to the default city below.
      }

      await loadFacilities(DEFAULT_LATITUDE, DEFAULT_LONGITUDE);
    })();
  }, []);

  const handleSearch = async () => {
    if (!cityInput.trim()) return;
    if (getCooldownRemainingMs() > 0) return;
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
      // Geocoding itself failed (e.g. offline) before a facility
      // request was even attempted — fall back to the cached area
      // rather than just saying "not found".
      const cached = await getCachedFallback();
      if (cached) {
        showCachedResults(cached, `Could not search for "${cityInput}" (no connection?).`);
      } else {
        setError('City not found. Please try again.');
      }
      setSearching(false);
    }
  };

  const handleUseMyLocation = async () => {
    if (getCooldownRemainingMs() > 0) return;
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

  const filteredFacilities = useMemo(
    () => (selectedType === 'all' ? facilities : facilities.filter(f => f.type === selectedType)),
    [facilities, selectedType]
  );

  const markerCoordinates = useMemo(() => {
    const map = {};
    filteredFacilities.forEach((f) => {
      map[f.id] = { latitude: f.latitude, longitude: f.longitude };
    });
    return map;
  }, [filteredFacilities]);

  const filterButtons = [
    { type: 'all', label: 'All', icon: '📍' },
    { type: 'hospital', label: 'Hospital', icon: '🏥' },
    { type: 'police', label: 'Police', icon: '🚓' },
    { type: 'fire_station', label: 'Fire', icon: '🚒' },
    { type: 'clinic', label: 'Clinic', icon: '🏥' },
    { type: 'pharmacy', label: 'Pharmacy', icon: '💊' },
  ];

  const onCooldown = cooldownSeconds > 0;

  const nearestFacility = filteredFacilities.length > 0
    ? [...filteredFacilities].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))[0]
    : null;

  const readAloudText = nearestFacility
    ? `Showing ${filteredFacilities.length} facilities near ${currentCity}. Nearest is ${nearestFacility.name}, ${nearestFacility.type.replace('_', ' ')}, ${nearestFacility.distance.toFixed(1)} kilometres away.`
    : `No facilities found near ${currentCity}.`;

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
      <View style={styles.header}>

      <View style={styles.headerTextBlock}>
        <Text style={styles.title}>🏥 Emergency Facilities</Text>
        <Text style={styles.subtitle}>
          {filteredFacilities.length} nearest · {currentCity}
        </Text>
      </View>
      <ReadAloudButton text={readAloudText} compact />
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
          editable={!onCooldown}
      />

        <TouchableOpacity
          style={[styles.searchButton, onCooldown && styles.buttonDisabled]}
          onPress={handleSearch}
          disabled={searching || onCooldown}
        >
          {searching
            ? <ActivityIndicator size="small" color="white" />
            : <Text style={styles.searchButtonText}>{onCooldown ? `${cooldownSeconds}s` : 'Search'}</Text>
          }
        </TouchableOpacity>
          {error && (
          <TouchableOpacity style={styles.retryButton} onPress={handleRetry} activeOpacity={0.7}>
            <Ionicons name="refresh" size={16} color="white" style={styles.retryIcon} />
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
     )}
      </View>

    {/* Use My Location — full width, but short, to keep the map area large. */}
    <TouchableOpacity
      style={[styles.locationButton, onCooldown && styles.buttonDisabled]}
      onPress={handleUseMyLocation}
      disabled={locating || onCooldown}
    >
      {locating
      ? <ActivityIndicator size="small" color="white" />
      : <Text style={styles.locationButtonText}>📍 Use My Location</Text>
      }
    </TouchableOpacity>

      {onCooldown && !error && (
        <Text style={styles.cooldownText}>
          To respect the free Overpass API's usage limits, please wait {cooldownSeconds}s between searches.
        </Text>
      )}

      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}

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

      <MapView
        style={styles.map}
        region={region}
        onPress={(e) => {
          // iOS fires this right after a Marker's onPress on the same
          // tap, so only clear the selection when it's an actual tap
          // on empty map — otherwise it wipes out the marker just picked.
          if (e.nativeEvent.action !== 'marker-press') {
            setSelectedFacility(null);
          }
        }}
      >
        {filteredFacilities.map(facility => (
          <Marker
            key={facility.id}
            coordinate={{
              latitude: facility.latitude,
              longitude: facility.longitude,
            }}

            onPress={() => {
              setSelectedFacility(facility);
            }}
          >
            <View
              style={[
                styles.customMarker,
                { backgroundColor: getFacilityColor(facility.type) },
              ]}
            />
          </Marker>
        ))}

       {/* A separate marker added on top of the selected facility,
           rather than recolouring the existing one — recolouring an
           existing marker was found to occasionally render on the
           wrong (overlapping) marker after a short delay, on iOS. */}
       {selectedFacility && markerCoordinates[selectedFacility.id] && (
         <Marker
           coordinate={markerCoordinates[selectedFacility.id]}
           tracksViewChanges={false}
           zIndex={999}
         >
         <View
           style={[
             styles.selectionRing,
             { backgroundColor: getFacilityColor(selectedFacility.type) },
           ]}
           />
         </Marker>
       )}


      </MapView>

      {/* Plain view instead of react-native-maps' <Callout>, which
          doesn't render its content on Android in this setup. */}
      {selectedFacility && (
        <View style={styles.infoCard}>
          <TouchableOpacity
            style={styles.infoCardClose}
            onPress={() => setSelectedFacility(null)}
          >
            <Text style={styles.infoCardCloseText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.infoCardIcon}>{getFacilityIcon(selectedFacility.type)}</Text>
          <Text style={styles.infoCardName}>{selectedFacility.name}</Text>
          <Text style={styles.infoCardType}>{selectedFacility.type.replace('_', ' ')}</Text>
          {selectedFacility.distance != null && (
            <Text style={styles.infoCardDistance}>{selectedFacility.distance.toFixed(1)} km away</Text>
          )}

          {selectedFacility.phone ? (
            <Text style={styles.infoCardPhone}>📞 {selectedFacility.phone}</Text>
          ) : (
            <Text style={styles.infoCardNoPhone}>Phone number not available</Text>
          )}
        </View>
      )}

      <Text style={styles.attribution}>Data © OpenStreetMap contributors</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: {
    backgroundColor: '#cc0000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 10,
  },
  headerTextBlock: { flex: 1 },
  title: { fontSize: 18, fontWeight: 'bold', color: 'white' },
  subtitle: { fontSize: 12, color: '#ffcccc', marginTop: 4 },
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
  buttonDisabled: { backgroundColor: '#aaa' },
  searchButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  locationButton: {
    backgroundColor: '#0066cc',
    marginHorizontal: 16,
    marginBottom: 6,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  locationButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  cooldownText: { color: '#996600', fontSize: 12, textAlign: 'center', padding: 6, backgroundColor: '#fff8e6' },
  errorText: { color: '#cc0000', fontSize: 13, textAlign: 'center', padding: 8, backgroundColor: '#fff0f0' },
  retryButton: {
    flexDirection: 'row',
    backgroundColor: '#ff6600',
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 78,
    marginLeft: 6,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  retryIcon: { marginRight: 4 },
  retryButtonText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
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
  customMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'white',
  },
  selectionRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: 'white',
  },
  infoCard: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  infoCardClose: {
    position: 'absolute',
    top: 8,
    right: 10,
    padding: 4,
  },
  infoCardCloseText: { fontSize: 16, color: '#999', fontWeight: 'bold' },
  infoCardIcon: { fontSize: 28 },
  infoCardName: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 4, textAlign: 'center' },
  infoCardType: { fontSize: 13, color: '#666', marginTop: 2, textTransform: 'capitalize' },
  infoCardDistance: { fontSize: 13, color: '#0066cc', fontWeight: 'bold', marginTop: 4 },
  infoCardPhone: { fontSize: 14, color: '#333', fontWeight: 'bold', marginTop: 8 },
  infoCardNoPhone: { fontSize: 12, color: '#999', fontStyle: 'italic', marginTop: 8 },
  attribution: { fontSize: 10, color: '#aaa', textAlign: 'center', padding: 8 },
});