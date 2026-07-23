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
    }));

    // Sort by type priority first (hospital/fire/police matter most in
    // an emergency), then by distance within each type. No count limit
    // here — capping results (tried earlier, both overall and per-type)
    // just made some facility types disappear in dense areas.
    facilities.sort((a, b) => {
      const priorityDiff = (TYPE_PRIORITY[a.type] || 9) - (TYPE_PRIORITY[b.type] || 9);
      return priorityDiff !== 0 ? priorityDiff : a.distance - b.distance;
    });

    return { facilities, isFallback: false };

  } catch (error) {
    console.log('API error:', error.message);
    return { facilities: [], isFallback: true };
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