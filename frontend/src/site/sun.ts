const DAY_MS = 86_400_000
/** Middagen den 1 januari 2000 (J2000), som formlerna räknar från. */
const J2000 = Date.UTC(2000, 0, 1, 12)
const STOCKHOLM = { latitude: 59.33, longitude: 18.07 }
/** Solens överkant syns lite innan mitten når horisonten, och luften böjer ljuset. */
const SUNRISE_ELEVATION = -0.833

const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180)
const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180)
const toDegrees = (radians: number) => (radians * 180) / Math.PI

/** Solens höjd över horisonten i Stockholm, i grader. Astronomical Almanacs korta formel, fel på högst någon minut. */
export function sunElevation(time: number): number {
  const days = (time - J2000) / DAY_MS
  const meanLongitude = 280.46 + 0.9856474 * days
  const anomaly = 357.528 + 0.9856003 * days
  const longitude = meanLongitude + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly)
  const tilt = 23.439 - 0.0000004 * days
  const ascension = toDegrees(Math.atan2(cos(tilt) * sin(longitude), cos(longitude)))
  const declination = toDegrees(Math.asin(sin(tilt) * sin(longitude)))
  const siderealTime = 280.46062 + 360.98564737 * days
  const hourAngle = siderealTime + STOCKHOLM.longitude - ascension
  return toDegrees(Math.asin(
    sin(STOCKHOLM.latitude) * sin(declination) + cos(STOCKHOLM.latitude) * cos(declination) * cos(hourAngle),
  ))
}

export const isSunUp = (time: number): boolean => sunElevation(time) > SUNRISE_ELEVATION
