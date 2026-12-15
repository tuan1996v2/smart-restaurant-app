import axios from 'axios';
import { Platform } from 'react-native';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapPlace {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface SearchResponse {
  places: MapPlace[];
  errorSummary?: string;
  allFailed: boolean;
}

export type TravelMode = 'driving' | 'cycling' | 'foot';

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  coordinates: [number, number][]; // [lat, lng] pairs for Leaflet
}

const PHOTON_BASE = 'https://photon.komoot.io/api/';
const PHOTON_REVERSE = 'https://photon.komoot.io/reverse';
const NOMINATIM_SEARCH = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_REVERSE = 'https://nominatim.openstreetmap.org/reverse';
const OPEN_METEO_SEARCH = 'https://geocoding-api.open-meteo.com/v1/search';
const OSRM_DEMO_BASE = 'https://router.project-osrm.org/route/v1';
const OSRM_FOSSGIS_BASE = 'https://routing.openstreetmap.de';

// Photon & Nominatim chặn User-Agent mặc định của Android (okhttp/4.x) bằng HTTP 403
const OSM_USER_AGENT =
  'TuanCoreRNTemplate/1.0 (https://github.com/tuan1996v2/react-native-template-best-performance)';

const stripVietnameseAccents = (str: string): string =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

const getJsonWithTimeout = async <T>(
  url: string,
  signal?: AbortSignal,
  timeoutMs = 7000,
  extraHeaders?: Record<string, string>,
): Promise<{ status: number; data: T }> => {
  // Dùng axios (XMLHttpRequest native) thay cho fetch() để tránh lỗi "Property 'ReadableStream' doesn't exist"
  // trên React Native 0.88 Hermes, đồng thời tự động ghi nhận request vào Requests Inspector.
  const res = await axios.get<T>(url, {
    timeout: timeoutMs,
    signal,
    headers: { Accept: 'application/json', ...extraHeaders },
    validateStatus: () => true,
  });
  return { status: res.status, data: res.data };
};

/**
 * Tính khoảng cách đường chim bay (Haversine) bằng mét — 100% offline, 0ms.
 */
export const haversineDistanceMeters = (a: LatLng, b: LatLng): number => {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

export const formatDistance = (meters: number): string => {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
};

export const formatDuration = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 phút';
  const totalMin = Math.max(1, Math.round(seconds / 60));
  if (totalMin < 60) return `${totalMin} phút`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}g ${m}p` : `${h} giờ`;
};

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

interface NominatimItem {
  place_id?: number;
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
}

interface OpenMeteoPlace {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  country?: string;
}

interface ProviderOutcome {
  provider: string;
  ok: boolean;
  places: MapPlace[];
  reason: string;
}

const mapPhotonFeatures = (features: PhotonFeature[]): MapPlace[] =>
  features
    .filter(f => Array.isArray(f.geometry?.coordinates) && f.geometry!.coordinates!.length >= 2)
    .map((f, idx) => {
      const [lng, lat] = f.geometry!.coordinates!;
      const p = f.properties ?? {};
      const name = p.name || p.street || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      const parts = [p.housenumber, p.street, p.district, p.city || p.state, p.country].filter(
        Boolean,
      );
      const address = parts.length > 0 ? parts.join(', ') : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      return { id: `ph_${p.osm_id ?? idx}_${lat}_${lng}`, name, address, lat, lng };
    });

const tryParseLatLng = (query: string): MapPlace | null => {
  // Hỗ trợ: "21.0285, 105.8542", "@21.0285,105.8542", hoặc link Google/Apple Maps chứa toạ độ
  const cleaned = query.trim();
  const directMatch = cleaned.match(/^@?\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  const embeddedMatch = cleaned.match(
    /@(-?\d+\.\d+),(-?\d+\.\d+)|[?&](?:q|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/,
  );

  let latStr: string | undefined;
  let lngStr: string | undefined;
  if (directMatch) {
    latStr = directMatch[1];
    lngStr = directMatch[2];
  } else if (embeddedMatch) {
    latStr = embeddedMatch[1] ?? embeddedMatch[3];
    lngStr = embeddedMatch[2] ?? embeddedMatch[4];
  }

  if (!latStr || !lngStr) return null;
  const lat = Number(latStr);
  const lng = Number(lngStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return {
    id: `coord_${lat}_${lng}`,
    name: `Toạ độ ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    address: 'Chạm để ghim trực tiếp toạ độ này',
    lat,
    lng,
  };
};

export const buildExternalMapUrl = (
  pinA: LatLng | null,
  pinB: LatLng | null,
  mode: TravelMode = 'driving',
): string | null => {
  if (!pinA && !pinB) return null;

  if (Platform.OS === 'ios') {
    const flag = mode === 'foot' ? 'w' : 'd';
    if (pinA && pinB) {
      return `https://maps.apple.com/?saddr=${pinA.lat},${pinA.lng}&daddr=${pinB.lat},${pinB.lng}&dirflg=${flag}`;
    }
    const target = pinB ?? pinA!;
    return `https://maps.apple.com/?ll=${target.lat},${target.lng}&q=${target.lat},${target.lng}`;
  }

  if (pinA && pinB) {
    const gmMode = mode === 'cycling' ? 'bicycling' : mode === 'foot' ? 'walking' : 'driving';
    return `https://www.google.com/maps/dir/?api=1&origin=${pinA.lat},${pinA.lng}&destination=${pinB.lat},${pinB.lng}&travelmode=${gmMode}`;
  }
  const target = pinB ?? pinA!;
  return `https://www.google.com/maps/search/?api=1&query=${target.lat},${target.lng}`;
};

const queryPhoton = async (
  q: string,
  bias: LatLng | undefined,
  signal: AbortSignal | undefined,
): Promise<ProviderOutcome> => {
  try {
    const biasPart = bias ? `&lat=${bias.lat}&lon=${bias.lng}` : '';
    const url = `${PHOTON_BASE}?q=${encodeURIComponent(q)}&limit=8${biasPart}`;
    const res = await getJsonWithTimeout<{ features?: PhotonFeature[] }>(url, signal, 6000, {
      'User-Agent': OSM_USER_AGENT,
    });
    if (res.status < 200 || res.status >= 300) {
      return { provider: 'Photon', ok: false, places: [], reason: `HTTP ${res.status}` };
    }
    const places = mapPhotonFeatures(res.data?.features ?? []);
    return { provider: 'Photon', ok: true, places, reason: `${places.length} kết quả` };
  } catch (err) {
    return {
      provider: 'Photon',
      ok: false,
      places: [],
      reason: err instanceof Error ? err.message : 'Network error',
    };
  }
};

const queryNominatim = async (
  q: string,
  signal: AbortSignal | undefined,
): Promise<ProviderOutcome> => {
  try {
    const url = `${NOMINATIM_SEARCH}?format=jsonv2&q=${encodeURIComponent(
      q,
    )}&limit=8&accept-language=vi`;
    const res = await getJsonWithTimeout<NominatimItem[]>(url, signal, 6500, {
      'User-Agent': OSM_USER_AGENT,
    });
    if (res.status < 200 || res.status >= 300) {
      return { provider: 'Nominatim', ok: false, places: [], reason: `HTTP ${res.status}` };
    }
    const items = Array.isArray(res.data) ? res.data : [];
    const places = items.map((item, idx) => {
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      const full = item.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      const name = item.name || full.split(',')[0]?.trim() || full;
      return { id: `nom_${item.place_id ?? idx}_${lat}_${lng}`, name, address: full, lat, lng };
    });
    return { provider: 'Nominatim', ok: true, places, reason: `${places.length} kết quả` };
  } catch (err) {
    return {
      provider: 'Nominatim',
      ok: false,
      places: [],
      reason: err instanceof Error ? err.message : 'Network error',
    };
  }
};

const queryOpenMeteo = async (
  q: string,
  signal: AbortSignal | undefined,
): Promise<ProviderOutcome> => {
  const callOnce = async (term: string) => {
    const url = `${OPEN_METEO_SEARCH}?name=${encodeURIComponent(
      term,
    )}&count=8&language=vi&format=json`;
    const res = await getJsonWithTimeout<{ results?: OpenMeteoPlace[] }>(url, signal, 6000);
    if (res.status < 200 || res.status >= 300) {
      return { ok: false, places: [] as MapPlace[], status: res.status };
    }
    const places = (res.data?.results ?? [])
      .filter(r => typeof r.latitude === 'number' && typeof r.longitude === 'number')
      .map((r, idx) => {
        const lat = r.latitude!;
        const lng = r.longitude!;
        const name = r.name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        const address =
          [r.admin3, r.admin2, r.admin1, r.country].filter(Boolean).join(', ') || name;
        return { id: `om_${r.id ?? idx}_${lat}_${lng}`, name, address, lat, lng };
      });
    return { ok: true, places, status: res.status };
  };

  try {
    const first = await callOnce(q);
    if (!first.ok) {
      return { provider: 'OpenMeteo', ok: false, places: [], reason: `HTTP ${first.status}` };
    }
    if (first.places.length > 0) {
      return {
        provider: 'OpenMeteo',
        ok: true,
        places: first.places,
        reason: `${first.places.length} kết quả`,
      };
    }

    const ascii = stripVietnameseAccents(q);
    if (ascii !== q) {
      const second = await callOnce(ascii);
      if (second.ok && second.places.length > 0) {
        return {
          provider: 'OpenMeteo',
          ok: true,
          places: second.places,
          reason: `${second.places.length} kết quả`,
        };
      }
    }

    return { provider: 'OpenMeteo', ok: true, places: [], reason: '0 kết quả' };
  } catch (err) {
    return {
      provider: 'OpenMeteo',
      ok: false,
      places: [],
      reason: err instanceof Error ? err.message : 'Network error',
    };
  }
};

/**
 * Tìm kiếm địa điểm song song trên 3 nguồn miễn phí (0 API key):
 * Toạ độ trực tiếp (Offline) → Nominatim OSM + Photon OSM + Open-Meteo Geocoding.
 */
export const searchPlaces = async (
  query: string,
  bias?: LatLng,
  signal?: AbortSignal,
): Promise<SearchResponse> => {
  const q = query.trim();
  if (q.length < 2) return { places: [], allFailed: false };

  const directCoord = tryParseLatLng(q);
  if (directCoord) return { places: [directCoord], allFailed: false };

  const outcomes = await Promise.all([
    queryNominatim(q, signal),
    queryPhoton(q, bias, signal),
    queryOpenMeteo(q, signal),
  ]);

  if (signal?.aborted) {
    throw new Error('Aborted');
  }

  // Gộp kết quả ưu tiên Nominatim -> Photon -> Open-Meteo, khử trùng theo toạ độ gần nhau
  const merged: MapPlace[] = [];
  const seenKeys = new Set<string>();
  for (const out of outcomes) {
    for (const p of out.places) {
      const key = `${p.lat.toFixed(3)}_${p.lng.toFixed(3)}_${p.name.toLowerCase()}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        merged.push(p);
      }
    }
  }

  const anyOk = outcomes.some(o => o.ok);
  const errorSummary = outcomes.map(o => `${o.provider}: ${o.reason}`).join(' | ');

  return {
    places: merged.slice(0, 10),
    errorSummary,
    allFailed: !anyOk,
  };
};

/**
 * Lấy tên địa chỉ từ toạ độ (Reverse Geocoding) qua Nominatim / Photon miễn phí.
 */
export const reverseGeocode = async (
  coord: LatLng,
  signal?: AbortSignal,
): Promise<{ name: string; address: string }> => {
  // 1. Nominatim Reverse
  try {
    const url = `${NOMINATIM_REVERSE}?format=jsonv2&lat=${coord.lat}&lon=${coord.lng}&accept-language=vi`;
    const res = await getJsonWithTimeout<{ name?: string; display_name?: string }>(
      url,
      signal,
      5500,
      { 'User-Agent': OSM_USER_AGENT },
    );
    if (res.status >= 200 && res.status < 300) {
      const full = res.data?.display_name || `${coord.lat.toFixed(5)}, ${coord.lng.toFixed(5)}`;
      const firstPart = res.data?.name || full.split(',')[0]?.trim() || 'Vị trí đã ghim';
      return { name: firstPart, address: full };
    }
  } catch {
    // Fallback
  }

  // 2. Photon Reverse
  try {
    const res = await getJsonWithTimeout<{ features?: PhotonFeature[] }>(
      `${PHOTON_REVERSE}?lat=${coord.lat}&lon=${coord.lng}`,
      signal,
      5000,
      { 'User-Agent': OSM_USER_AGENT },
    );
    if (res.status >= 200 && res.status < 300) {
      const list = mapPhotonFeatures(res.data?.features ?? []);
      if (list[0]) {
        return { name: list[0].name, address: list[0].address };
      }
    }
  } catch {
    // Fallback
  }

  const fallback = `${coord.lat.toFixed(5)}, ${coord.lng.toFixed(5)}`;
  return { name: 'Vị trí đã ghim', address: fallback };
};

interface OsrmJson {
  routes?: {
    distance: number;
    duration: number;
    geometry?: { coordinates?: [number, number][] };
  }[];
}

const parseOsrmJson = (json: OsrmJson | undefined): RouteResult | null => {
  const route = json?.routes?.[0];
  if (!route?.geometry?.coordinates?.length) return null;

  // OSRM trả [lng, lat], Leaflet cần [lat, lng]
  const coordinates: [number, number][] = route.geometry.coordinates.map(([lng, lat]) => [
    lat,
    lng,
  ]);
  return {
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    coordinates,
  };
};

/**
 * Tìm đường đi thực tế giữa 2 điểm qua OSRM (hỗ trợ cả 3 phương tiện + fallback 2 cụm server Free).
 */
export const fetchRoute = async (
  from: LatLng,
  to: LatLng,
  mode: TravelMode = 'driving',
  signal?: AbortSignal,
): Promise<RouteResult | null> => {
  const fossgisProfile =
    mode === 'cycling' ? 'routed-bike' : mode === 'foot' ? 'routed-foot' : 'routed-car';

  const endpoints = [
    `${OSRM_FOSSGIS_BASE}/${fossgisProfile}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
    `${OSRM_DEMO_BASE}/${mode}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
  ];

  let lastError: unknown = null;
  for (const url of endpoints) {
    if (signal?.aborted) break;
    try {
      const res = await getJsonWithTimeout<OsrmJson>(url, signal, 6500, {
        'User-Agent': OSM_USER_AGENT,
      });
      if (res.status >= 200 && res.status < 300) {
        const parsed = parseOsrmJson(res.data);
        if (parsed) return parsed;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (lastError && !signal?.aborted) {
    throw lastError;
  }
  return null;
};
