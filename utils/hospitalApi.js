import AsyncStorage from '@react-native-async-storage/async-storage';

const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter';

const TYPE_PRIORITY = {
  hospital: 1,
  fire_station: 2,
  police: 3,
  clinic: 4,
  pharmacy: 5,
};

// Overpass allows only 2 requests at once per IP (checked via its
// /api/status page). Searching city after city too fast can trip that
// limit, even though a single search on its own works fine.
// REQUEST_COOLDOWN_MS just spaces requests out enough to avoid that.
const REQUEST_COOLDOWN_MS = 60000;
let lastRequestAt = 0;

// Returns how many milliseconds remain before another request is
// allowed. 0 means a request can be made right now.
export function getCooldownRemainingMs() {
  return Math.max(0, REQUEST_COOLDOWN_MS - (Date.now() - lastRequestAt));
}

// Cache: holds only the result of the app's very first, initial
// location fetch on launch (see cacheInitialLocation below). Nothing
// else ever writes to it — searching a different city, or pressing
// "Use My Location" again later, does not update this cache. If any
// later search fails, the app falls back to showing this one saved
// result, so there is always something relevant to the user's own
// area available, even fully offline.
const CACHE_KEY = 'disasterprep_facility_cache';

// Called explicitly, once, by the screen after its first successful
// location fetch on app launch.
export async function cacheInitialLocation(facilities, latitude, longitude, label) {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({
      facilities, latitude, longitude, label, timestamp: Date.now(),
    }));
    console.log(`Initial-location cache saved: ${facilities.length} facilities near ${label || 'unknown location'}.`);
  } catch (error) {
    console.log('Failed to save initial location cache:', error.message);
  }
}

async function loadHomeCache() {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) {
        console.log('No initial-location cache found.');
        return null;
      }
      console.log('Using initial-location cache as fallback.');
      return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

// Exported so the screen can fall back directly to the cache when it
// can't even resolve a search into coordinates in the first place
// (e.g. city-name geocoding failing while offline) — there is no
// point attempting the facility request itself in that situation.
export async function getCachedFallback() {
  const cached = await loadHomeCache();
  if (!cached) return null;
  return {
    facilities: cached.facilities,
    cachedAt: cached.timestamp,
    cachedLatitude: cached.latitude,
    cachedLongitude: cached.longitude,
    cachedLabel: cached.label,
  };
}

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

// Haversine formula: calculates the straight-line distance (in km)
// between two lat/lon coordinates on Earth's surface.
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function fetchNearbyFacilities(latitude, longitude, radius = 3000) {
  lastRequestAt = Date.now();

  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="hospital"](around:${radius},${latitude},${longitude});
      node["amenity"="fire_station"](around:${radius},${latitude},${longitude});
      node["amenity"="police"](around:${radius},${latitude},${longitude});
      node["amenity"="clinic"](around:${radius},${latitude},${longitude});
      node["amenity"="pharmacy"](around:${radius},${latitude},${longitude});
    );
    out body;
  `;

  try {
    const response = await fetch(OVERPASS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': '*/*',
        'User-Agent': 'DisasterPrepApp/1.0',
      },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (!response.ok) {
      throw new Error('Overpass API request failed');
    }

    const data = await response.json();

    const facilities = data.elements.map((el) => ({
      id: el.id.toString(),
      name: el.tags?.name || 'Unnamed facility',
      type: el.tags?.amenity || 'unknown',
      latitude: el.lat,
      longitude: el.lon,
      distance: calculateDistanceKm(latitude, longitude, el.lat, el.lon),
      phone: el.tags?.phone || el.tags?.['contact:phone'] || null,
    }));

    // Sort by type priority first (hospital/fire/police matter most in
    // an emergency), then by distance within each type. No count limit
    // here — capping results (tried earlier, both overall and per-type)
    // just made some facility types disappear in dense areas.
    facilities.sort((a, b) => {
      const priorityDiff = (TYPE_PRIORITY[a.type] || 9) - (TYPE_PRIORITY[b.type] || 9);
      return priorityDiff !== 0 ? priorityDiff : a.distance - b.distance;
    });

    // Caching is not done here — see cacheInitialLocation() below,
    // which is called explicitly, only once, right after the app's
    // very first location fetch on launch.
    return { facilities, isFallback: false, isCached: false };

  } catch (error) {
    console.log('API error:', error.message);

    const cached = await loadHomeCache();
    if (cached) {
      return {
        facilities: cached.facilities,
        isFallback: true,
        isCached: true,
        cachedAt: cached.timestamp,
        cachedLatitude: cached.latitude,
        cachedLongitude: cached.longitude,
        cachedLabel: cached.label,
      };
    }

    return { facilities: [], isFallback: true, isCached: false };
  }
}

export function getFacilityIcon(type) {
  switch (type) {
    case 'hospital': return '🏥';
    case 'clinic': return '🏥';
    case 'fire_station': return '🚒';
    case 'police': return '🚓';
    case 'pharmacy': return '💊';
    default: return '📍';
  }
}

export function getFacilityColor(type) {
  switch (type) {
    case 'hospital': return '#cc0000';
    case 'clinic': return '#ff6600';
    case 'fire_station': return '#ff4400';
    case 'police': return '#0000cc';
    case 'pharmacy': return '#00aa00';
    default: return '#666666';
  }
}