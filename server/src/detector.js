// L'ESP32 envoie : ax,ay,az,gx,gy,gz,température (m/s², rad/s, °C).
export function parseReading(text) {
  const parts = String(text).trim().split(',')
  const values = parts.map(Number)
  if (parts.length !== 7 || parts.some((p) => p.trim() === '') || !values.every(Number.isFinite)) return null
  const [ax, ay, az, gx, gy, gz, temperature] = values
  return { ax, ay, az, gx, gy, gz, temperature }
}

export const magnitude = ({ ax, ay, az }) => Math.hypot(ax, ay, az)

// Au repos, l'accélération vaut environ 9,8 m/s². Un choc dépasse largement cette valeur.
// Après une alerte, le même capteur est ignoré pendant `cooldownMs`.
export class SensorDetector {
  constructor({ threshold = 20, cooldownMs = 30_000, history = 20 } = {}) {
    Object.assign(this, { threshold, cooldownMs, history })
    this.people = new Map()
  }

  add(personId, reading, now = Date.now()) {
    const state = this.people.get(personId) ?? { readings: [], lastFall: -Infinity }
    this.people.set(personId, state)
    state.readings.push({ ...reading, at: new Date(now) })
    if (state.readings.length > this.history) state.readings.shift()

    if (magnitude(reading) < this.threshold || now - state.lastFall < this.cooldownMs) return null
    state.lastFall = now
    return [...state.readings]
  }
}
