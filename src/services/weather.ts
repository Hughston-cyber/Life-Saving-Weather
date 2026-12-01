export type WeatherSummary = {
  location: string
  stationName: string
  observedAt: string
  temperatureC: number | null
  apparentTemperatureC: number | null
  windSpeedKmh: number | null
  windGustKmh: number | null
  windDirection: string | null
  rainfallSince9amMm: number | null
  humidityPercent: number | null
  pressureHpa: number | null
  forecastSummary: string | null
  forecastUpdatedAt: string | null
  sourceName: string
  sourceUrl: string
  qualityNote: string
}

export type WeatherResult =
  | { status: 'connected'; data: WeatherSummary }
  | { status: 'not-configured'; message: string }
  | { status: 'unavailable'; message: string }

const SUMMARY_ENDPOINT = '/api/weather/summary'

function isNullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isWeatherSummary(value: unknown): value is WeatherSummary {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.location === 'string'
    && typeof item.stationName === 'string'
    && typeof item.observedAt === 'string'
    && !Number.isNaN(new Date(item.observedAt).getTime())
    && isNullableNumber(item.temperatureC)
    && isNullableNumber(item.apparentTemperatureC)
    && isNullableNumber(item.windSpeedKmh)
    && isNullableNumber(item.windGustKmh)
    && isNullableString(item.windDirection)
    && isNullableNumber(item.rainfallSince9amMm)
    && isNullableNumber(item.humidityPercent)
    && isNullableNumber(item.pressureHpa)
    && isNullableString(item.forecastSummary)
    && isNullableString(item.forecastUpdatedAt)
    && typeof item.sourceName === 'string'
    && typeof item.sourceUrl === 'string'
    && typeof item.qualityNote === 'string'
}

export async function loadWeatherSummary(): Promise<WeatherResult> {
  try {
    const response = await fetch(SUMMARY_ENDPOINT, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })

    if (response.status === 404 || response.status === 501) {
      return {
        status: 'not-configured',
        message: 'The secure weather service has not been configured yet.',
      }
    }

    if (!response.ok) {
      return {
        status: 'unavailable',
        message: `Weather service returned HTTP ${response.status}.`,
      }
    }

    const payload: unknown = await response.json()
    if (!isWeatherSummary(payload)) {
      return {
        status: 'unavailable',
        message: 'The weather service returned an unexpected data format.',
      }
    }

    return { status: 'connected', data: payload }
  } catch {
    return {
      status: 'not-configured',
      message: 'No weather service is connected. Displaying no readings rather than estimated values.',
    }
  }
}

export function formatReading(value: number | null | undefined, digits = 0): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? value.toFixed(digits)
    : '—'
}

export function formatUpdatedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Update time unavailable'
  return date.toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Australia/Melbourne',
  })
}
