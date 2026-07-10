const FLOOD_API_URL = 'https://environment.data.gov.uk/flood-monitoring/id/floods';

export const demoAlerts = [
  {
    id: 'demo_001',
    description: 'River Thames tributaries at Richmond',
    severity: 'Flood Warning',
    severityLevel: 2,
    eaAreaName: 'Richmond',
    eaRegionName: 'Thames',
    timeRaised: new Date().toISOString(),
    isTidal: false,
  },
  {
    id: 'demo_002',
    description: 'Low-lying areas near River Severn',
    severity: 'Flood Alert',
    severityLevel: 3,
    eaAreaName: 'Gloucester',
    eaRegionName: 'Midlands',
    timeRaised: new Date().toISOString(),
    isTidal: false,
  },
  {
    id: 'demo_003',
    description: 'Coastal areas near Brighton',
    severity: 'Severe Flood Warning',
    severityLevel: 1,
    eaAreaName: 'Brighton',
    eaRegionName: 'South East',
    timeRaised: new Date().toISOString(),
    isTidal: true,
  },
];

export async function fetchFloodAlerts() {
  try {
    const response = await fetch(FLOOD_API_URL);
    if (!response.ok) {
      throw new Error('API request failed');
    }
    const data = await response.json();
    const items = data.items || [];

    if (items.length === 0) {
      console.log('No live alerts, using demo data');
      return demoAlerts;
    }

    return items.map((item) => ({
      id: item['@id'] || '',
      description: item.description || 'No description available',
      severity: item.severity || 'Unknown',
      severityLevel: item.severityLevel || 4,
      eaAreaName: item.eaAreaName || 'Unknown area',
      eaRegionName: item.eaRegionName || 'Unknown region',
      timeRaised: item.timeRaised || '',
      isTidal: item.isTidal || false,
    }));
  } catch (error) {
    console.log('API error, using demo data:', error);
    return demoAlerts;
  }
}

export function getSeverityColor(severityLevel) {
  switch (severityLevel) {
    case 1: return '#cc0000';
    case 2: return '#ff6600';
    case 3: return '#ffcc00';
    default: return '#999999';
  }
}
