export const KAABA_COORDS = {
  latitude: 21.422487,
  longitude: 39.826206,
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Great-circle initial bearing from (lat, lon) to the Kaaba in degrees [0, 360).
 * 0 = North, 90 = East, 180 = South, 270 = West.
 */
export function calculateQiblaDirection(latitude: number, longitude: number): number {
  const lat1 = latitude * DEG_TO_RAD;
  const lon1 = longitude * DEG_TO_RAD;
  const lat2 = KAABA_COORDS.latitude * DEG_TO_RAD;
  const lon2 = KAABA_COORDS.longitude * DEG_TO_RAD;

  const dLon = lon2 - lon1;
  const y = Math.sin(dLon);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLon);

  const bearingDeg = Math.atan2(y, x) * RAD_TO_DEG;
  return (bearingDeg + 360) % 360;
}

/**
 * Haversine distance in kilometers from (lat, lon) to the Kaaba.
 */
export function calculateDistanceToKaabaKm(latitude: number, longitude: number): number {
  const R = 6371; // Earth mean radius in km
  const dLat = (KAABA_COORDS.latitude - latitude) * DEG_TO_RAD;
  const dLon = (KAABA_COORDS.longitude - longitude) * DEG_TO_RAD;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(latitude * DEG_TO_RAD) *
      Math.cos(KAABA_COORDS.latitude * DEG_TO_RAD) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Circular exponential moving average for angles in degrees [0, 360).
 * Prevents jumps across the 359° <-> 0° boundary.
 */
export function smoothAngle(prevDeg: number, nextDeg: number, alpha = 0.2): number {
  const pRad = prevDeg * DEG_TO_RAD;
  const nRad = nextDeg * DEG_TO_RAD;
  const sin = Math.sin(pRad) * (1 - alpha) + Math.sin(nRad) * alpha;
  const cos = Math.cos(pRad) * (1 - alpha) + Math.cos(nRad) * alpha;
  return (Math.atan2(sin, cos) * RAD_TO_DEG + 360) % 360;
}

/**
 * Convert raw expo-sensors Magnetometer (x, y) to compass heading [0, 360).
 * Assumes portrait phone held flat facing upward.
 */
export function magnetometerToHeading(x: number, y: number): number {
  let angle = Math.atan2(y, x) * RAD_TO_DEG;
  angle = angle >= 0 ? angle : angle + 360;
  // Adjust so top edge pointing North yields 0°
  const heading = (90 - angle + 360) % 360;
  return heading;
}

/**
 * Shortest signed angular difference from heading to target in [-180, 180].
 */
export function shortestAngleDiff(headingDeg: number, targetDeg: number): number {
  return ((targetDeg - headingDeg + 540) % 360) - 180;
}

export function formatDistanceKm(km: number): string {
  return km.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' km';
}

export function cardinalDirectionUz(deg: number): string {
  const dirs = [
    'Shimol',
    'Shimoli-sharq',
    'Sharq',
    'Janubi-sharq',
    'Janub',
    'Janubi-g‘arb',
    'G‘arb',
    'Shimoli-g‘arb',
  ];
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}
