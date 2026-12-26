import * as Location from 'expo-location';
import { CURATED_CITIES } from '../data/cities';
import { City } from '../types';
import { isSafeHttpsUrl, sanitizeSearchQuery } from './security';

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/['‘’`ʻʼ´]/g, '')
    .replace(/[\s\-_]+/g, ' ')
    .trim();
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function filterCuratedCities(query: string): City[] {
  const q = normalizeText(query);
  if (!q) return CURATED_CITIES;
  return CURATED_CITIES.filter((c) => {
    const fields = [c.uzName, c.name, c.country, c.admin1 ?? '', ...(c.aliases ?? [])];
    return fields.some((f) => normalizeText(f).includes(q));
  });
}

interface OpenMeteoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

export async function searchCitiesWorldwide(query: string): Promise<City[]> {
  const trimmed = sanitizeSearchQuery(query);
  const localMatches = filterCuratedCities(trimmed);
  if (trimmed.length < 2) {
    return localMatches;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=15&language=en&format=json`;
    if (!isSafeHttpsUrl(url, ['geocoding-api.open-meteo.com'])) {
      return localMatches;
    }
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return localMatches;

    const json = (await res.json()) as { results?: OpenMeteoResult[] };
    const remoteRaw = (json.results ?? []).slice();

    // Prioritize larger cities for ambiguous queries
    remoteRaw.sort((a, b) => (b.population ?? 0) - (a.population ?? 0));

    const combined: City[] = [...localMatches];
    for (const item of remoteRaw) {
      const isDuplicate = combined.some(
        (existing) =>
          haversineKm(existing.latitude, existing.longitude, item.latitude, item.longitude) < 25 &&
          normalizeText(existing.name) === normalizeText(item.name)
      );
      if (!isDuplicate) {
        combined.push({
          id: `om-${item.id}`,
          name: item.name,
          uzName: item.name,
          country: item.country || '',
          admin1: item.admin1,
          latitude: item.latitude,
          longitude: item.longitude,
          timezone: item.timezone,
        });
      }
    }

    return combined.slice(0, 25);
  } catch {
    return localMatches;
  } finally {
    clearTimeout(timer);
  }
}

export interface DetectLocationResult {
  city: City | null;
  error?: string;
}

export async function detectCurrentCity(): Promise<DetectLocationResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        city: null,
        error: "Joylashuvga ruxsat berilmadi. Shaharni qidiruv orqali tanlang.",
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const { latitude, longitude } = pos.coords;

    let cityName = 'Mening joylashuvim';
    let countryName = '';
    let admin1: string | undefined;

    try {
      const geo = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geo.length > 0) {
        const g = geo[0];
        cityName = g.city || g.subregion || g.region || cityName;
        countryName = g.country || '';
        admin1 = g.region || undefined;
      }
    } catch {
      // Fallback to nearest curated city if reverse geocode fails offline
      let nearest: City | null = null;
      let minDist = Infinity;
      for (const c of CURATED_CITIES) {
        const d = haversineKm(latitude, longitude, c.latitude, c.longitude);
        if (d < minDist) {
          minDist = d;
          nearest = c;
        }
      }
      if (nearest && minDist < 60) {
        return {
          city: {
            ...nearest,
            latitude,
            longitude,
            id: `gps-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
          },
        };
      }
    }

    return {
      city: {
        id: `gps-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
        name: cityName,
        uzName: cityName,
        country: countryName,
        admin1,
        latitude,
        longitude,
      },
    };
  } catch {
    return {
      city: null,
      error: "GPS joylashuvni aniqlab bo'lmadi. Internet yoki GPS yoqilganini tekshiring.",
    };
  }
}
