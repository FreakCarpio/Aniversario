export const release = Date.parse("2026-12-02T00:00:00-06:00")
const start = Date.parse("2026-11-25T00:00:00-06:00")
const digits = (value: number) => String(Math.floor(value)).padStart(2, "0")

export function readClock(now: number) {
  const remaining = Math.max(0, Math.ceil((release - now) / 1000))
  return {
    days: digits(remaining / 86400),
    hours: digits((remaining / 3600) % 24),
    minutes: digits((remaining / 60) % 60),
    seconds: digits(remaining % 60),
    progress: Math.max(0, Math.min(100, 100 * (now - start) / (release - start))),
    released: now >= release,
  }
}
