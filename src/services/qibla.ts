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
 * North (0, +1) -> 0°, East (-1, 0) -> 90°, South (0, -1) -> 180°, West (+1, 0) -> 270°.
 */
export function magnetometerToHeading(x: number, y: number): number {
  return ((Math.atan2(-x, y) * RAD_TO_DEG) + 360) % 360;
}

/**
 * Convert Android expo-sensors DeviceMotion `rotation.alpha` (radians) to heading [0, 360).
 * DeviceMotionModule on Android emits `alpha = -rotationResult[0]` from TYPE_ROTATION_VECTOR.
 */
export function deviceMotionAlphaToHeading(alphaRad: number): number {
  return (((-alphaRad * RAD_TO_DEG) % 360) + 360) % 360;
}

/**
 * Tilt-compensated compass heading from Accelerometer (ax, ay, az) and Magnetometer (mx, my, mz).
 * Matches Android SensorManager.getRotationMatrix + getOrientation cross-product math.
 * Flat phone A=(0,0,1): M=(0,1,-0.5)->0°, M=(-1,0,-0.5)->90°, M=(0,-1,-0.5)->180°, M=(1,0,-0.5)->270°.
 */
export function computeTiltCompensatedHeading(
  ax: number,
  ay: number,
  az: number,
  mx: number,
  my: number,
  mz: number
): number | null {
  const ex = my * az - mz * ay;
  const ey = mz * ax - mx * az;
  const ez = mx * ay - my * ax;

  const normE = Math.hypot(ex, ey, ez);
  const normA = Math.hypot(ax, ay, az);
  if (normE < 1e-4 || normA < 1e-4) {
    return null;
  }

  const exNorm = ex / normE;
  const eyNorm = ey / normE;
  const ezNorm = ez / normE;

  const axNorm = ax / normA;
  const azNorm = az / normA;

  // N = A × E (y component for top-of-phone North projection)
  const ny = azNorm * exNorm - axNorm * ezNorm;
  return ((Math.atan2(eyNorm, ny) * RAD_TO_DEG) + 360) % 360;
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
