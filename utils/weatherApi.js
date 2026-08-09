const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

// Rough thresholds for flagging "special attention" weather — not
// official warning levels, just simple values reasonable for a UK
// context (heavy rain / high wind).
const HEAVY_RAIN_MM = 20;
const STRONG_WIND_KMH = 50;

// WMO weather codes (used by Open-Meteo) mapped to a simple icon and
// label. Not exhaustive — covers the common cases.
const WEATHER_CODES = {
  0: { icon: '☀️', label: 'Clear sky' },
  1: { icon: '🌤️', label: 'Mainly clear' },
  2: { icon: '⛅', label: 'Partly cloudy' },
  3: { icon: '☁️', label: 'Overcast' },
  45: { icon: '🌫️', label: 'Fog' },
  48: { icon: '🌫️', label: 'Fog' },
  51: { icon: '🌦️', label: 'Light drizzle' },
  53: { icon: '🌦️', label: 'Drizzle' },
  55: { icon: '🌦️', label: 'Heavy drizzle' },
  61: { icon: '🌧️', label: 'Light rain' },
  63: { icon: '🌧️', label: 'Rain' },
  65: { icon: '🌧️', label: 'Heavy rain' },
  71: { icon: '🌨️', label: 'Light snow' },
  73: { icon: '🌨️', label: 'Snow' },
  75: { icon: '🌨️', label: 'Heavy snow' },
  80: { icon: '🌦️', label: 'Rain showers' },
  81: { icon: '🌧️', label: 'Rain showers' },
  82: { icon: '🌧️', label: 'Violent rain showers' },
  95: { icon: '⛈️', label: 'Thunderstorm' },
  96: { icon: '⛈️', label: 'Thunderstorm with hail' },
  99: { icon: '⛈️', label: 'Thunderstorm with hail' },
};

function describeWeatherCode(code) {
  return WEATHER_CODES[code] || { icon: '🌡️', label: 'Unknown' };
}

export async function fetchWeather(latitude, longitude) {
  const url = `${WEATHER_API_URL}?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=precipitation_sum,windspeed_10m_max&timezone=auto`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Weather API request failed');
  }
  const data = await response.json();

  const { icon, label } = describeWeatherCode(data.current_weather.weathercode);
  const todayRain = data.daily.precipitation_sum[0];
  const todayWind = data.daily.windspeed_10m_max[0];

  const isSevere = todayRain >= HEAVY_RAIN_MM || todayWind >= STRONG_WIND_KMH;
  let severityMessage = null;
  if (todayRain >= HEAVY_RAIN_MM && todayWind >= STRONG_WIND_KMH) {
    severityMessage = 'Heavy rain and strong winds expected today — take extra care.';
  } else if (todayRain >= HEAVY_RAIN_MM) {
    severityMessage = 'Heavy rain expected today — watch for local flooding.';
  } else if (todayWind >= STRONG_WIND_KMH) {
    severityMessage = 'Strong winds expected today — secure loose outdoor items.';
  }

  return {
    temperature: Math.round(data.current_weather.temperature),
    icon,
    label,
    todayRain,
    todayWind,
    isSevere,
    severityMessage,
  };
}