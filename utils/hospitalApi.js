const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter';

const TYPE_PRIORITY = {
  hospital: 1,
  fire_station: 2,
  police: 3,
  clinic: 4,
  pharmacy: 5,
};

export async function fetchNearbyFacilities(latitude, longitude, radius = 10000) {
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
      body: query,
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
    }));

    // Sort by type priority
    facilities.sort((a, b) => 
      (TYPE_PRIORITY[a.type] || 9) - (TYPE_PRIORITY[b.type] || 9)
    );

    return facilities;

  } catch (error) {
    console.log('API error:', error);
    return demoFacilities;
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

export const demoFacilities = [
  {
    id: 'demo_001',
    name: 'Richmond Hospital',
    type: 'hospital',
    latitude: 51.4613,
    longitude: -0.3037,
  },
  {
    id: 'demo_002',
    name: 'Richmond Police Station',
    type: 'police',
    latitude: 51.4600,
    longitude: -0.3020,
  },
  {
    id: 'demo_003',
    name: 'Richmond Fire Station',
    type: 'fire_station',
    latitude: 51.4590,
    longitude: -0.3010,
  },
  {
    id: 'demo_004',
    name: 'Boots Pharmacy',
    type: 'pharmacy',
    latitude: 51.4580,
    longitude: -0.3000,
  },
];
