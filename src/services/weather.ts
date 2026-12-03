export type WeatherSummary = {
  location: string
  stationName: string
  observedAt: string
  temperatureC: number | null
  apparentTemperatureC: number | null
  windSpeedKmh: number | null
  windGustKmh: number | null
  windDirection: string | null
  precipitationMm: number | null
  humidityPercent: number | null
  pressureHpa: number | null
  uvIndex?: number | null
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
    && isNullableNumber(item.precipitationMm)
    && isNullableNumber(item.humidityPercent)
    && isNullableNumber(item.pressureHpa)
    && (item.uvIndex === undefined || isNullableNumber(item.uvIndex))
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
        message: 'The weather service has not been deployed yet.',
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
      message: 'No weather service is connected. Displaying no readings rather than guessed values.',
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


export type ForecastDay = {
  date: string
  weatherCode: number | null
  maxC: number | null
  minC: number | null
  precipitationProbabilityPercent: number | null
  precipitationMm: number | null
  windMaxKmh: number | null
  maxUV?: number | null
}
export type ForecastResult =
  | { status: 'connected'; days: ForecastDay[]; updatedAt: string; sourceName: string; qualityNote: string }
  | { status: 'unavailable'; message: string }

export async function loadWeatherForecast(): Promise<ForecastResult> {
  try {
    const response = await fetch('/api/weather/forecast', { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) return { status: 'unavailable', message: `Forecast service returned HTTP ${response.status}.` }
    const value: unknown = await response.json()
    if (!value || typeof value !== 'object') return { status: 'unavailable', message: 'Forecast data had an unexpected format.' }
    const data = value as Record<string, unknown>
    if (!Array.isArray(data.days) || typeof data.updatedAt !== 'string' || typeof data.sourceName !== 'string' || typeof data.qualityNote !== 'string') {
      return { status: 'unavailable', message: 'Forecast data had an unexpected format.' }
    }
    const days = data.days.filter((day): day is ForecastDay => {
      if (!day || typeof day !== 'object') return false
      const d = day as Record<string, unknown>
      return typeof d.date === 'string'
        && ['weatherCode','maxC','minC','precipitationProbabilityPercent','precipitationMm','windMaxKmh'].every(key => d[key] === null || (typeof d[key] === 'number' && Number.isFinite(d[key]))) && (d.maxUV === undefined || d.maxUV === null || (typeof d.maxUV === 'number' && Number.isFinite(d.maxUV)))
    })
    if (!days.length) return { status: 'unavailable', message: 'No daily forecast is available.' }
    return { status: 'connected', days, updatedAt: data.updatedAt, sourceName: data.sourceName, qualityNote: data.qualityNote }
  } catch {
    return { status: 'unavailable', message: 'Could not connect to the forecast service.' }
  }
}

export function weatherCodeLabel(code: number | null): string {
  if (code === null) return 'Conditions unavailable'
  if (code === 0) return 'Clear'
  if ([1,2].includes(code)) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if ([45,48].includes(code)) return 'Fog'
  if ([51,53,55,56,57].includes(code)) return 'Drizzle'
  if ([61,63,65,66,67,80,81,82].includes(code)) return 'Rain'
  if ([71,73,75,77,85,86].includes(code)) return 'Snow or hail'
  if ([95,96,99].includes(code)) return 'Thunderstorms'
  return 'Variable conditions'
}


export type WeatherWarning = { title: string; link: string; issuedAt: string | null }
export type WarningsResult =
  | { status: 'connected'; warnings: WeatherWarning[]; feedUpdatedAt: string; advisory: string; sourceName: string; sourceUrl: string }
  | { status: 'unavailable'; message: string }

export async function loadVictorianWarnings(): Promise<WarningsResult> {
  try {
    const response = await fetch('/api/warnings/victoria', { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) return { status: 'unavailable', message: `BOM warnings service returned HTTP ${response.status}.` }
    const value: unknown = await response.json()
    if (!value || typeof value !== 'object') return { status: 'unavailable', message: 'Warnings data had an unexpected format.' }
    const data = value as Record<string, unknown>
    if (!Array.isArray(data.warnings) || typeof data.feedUpdatedAt !== 'string' || typeof data.advisory !== 'string' || typeof data.sourceName !== 'string' || typeof data.sourceUrl !== 'string') {
      return { status: 'unavailable', message: 'Warnings data had an unexpected format.' }
    }
    const warnings = data.warnings.filter((item): item is WeatherWarning => {
      if (!item || typeof item !== 'object') return false
      const warning = item as Record<string, unknown>
      return typeof warning.title === 'string' && typeof warning.link === 'string'
        && /^https:\/\/www\.bom\.gov\.au\//i.test(warning.link)
        && (warning.issuedAt === null || typeof warning.issuedAt === 'string')
    })
    return { status: 'connected', warnings, feedUpdatedAt: data.feedUpdatedAt, advisory: data.advisory, sourceName: data.sourceName, sourceUrl: data.sourceUrl }
  } catch {
    return { status: 'unavailable', message: 'Could not connect to the Victorian warnings feed.' }
  }
}

export type MarineConditions = {
  location: string
  modelTime: string
  waveHeightM: number | null
  waveDirectionDeg: number | null
  wavePeriodS: number | null
  swellHeightM: number | null
  swellDirectionDeg: number | null
  swellPeriodS: number | null
  seaLevelMslM: number | null
  seaSurfaceTempC: number | null
  sourceName: string
  sourceUrl: string
  qualityNote: string
}
export type MarineResult =
  | { status: 'connected'; data: MarineConditions }
  | { status: 'unavailable'; message: string }

export async function loadMarineConditions(): Promise<MarineResult> {
  try {
    const response = await fetch('/api/marine/conditions', { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) return { status: 'unavailable', message: `Marine service returned HTTP ${response.status}.` }
    const value: unknown = await response.json()
    if (!value || typeof value !== 'object') return { status: 'unavailable', message: 'Marine data had an unexpected format.' }
    const data = value as Record<string, unknown>
    const numberKeys = ['waveHeightM','waveDirectionDeg','wavePeriodS','swellHeightM','swellDirectionDeg','swellPeriodS','seaLevelMslM','seaSurfaceTempC']
    if (typeof data.location !== 'string' || typeof data.modelTime !== 'string' || typeof data.sourceName !== 'string' || typeof data.sourceUrl !== 'string' || typeof data.qualityNote !== 'string'
      || !numberKeys.every(key => data[key] === null || (typeof data[key] === 'number' && Number.isFinite(data[key])))) {
      return { status: 'unavailable', message: 'Marine data had an unexpected format.' }
    }
    return { status: 'connected', data: data as unknown as MarineConditions }
  } catch {
    return { status: 'unavailable', message: 'Could not connect to the marine forecast service.' }
  }
}

export function compassFromDegrees(degrees: number | null): string {
  if (degrees === null || !Number.isFinite(degrees)) return '—'
  const directions = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']
  return directions[Math.round(degrees / 22.5) % 16]
}


export type TideExtreme = { time: string; heightM: number }
export type TideResult =
  | { status: 'connected'; date: string; highTides: TideExtreme[]; lowTides: TideExtreme[]; sourceName: string; sourceUrl: string; qualityNote: string }
  | { status: 'unavailable'; message: string }

export async function loadTidePredictions(date: string): Promise<TideResult> {
  try {
    const response = await fetch('/api/marine/tides?date=' + encodeURIComponent(date), {
      headers: { Accept: 'application/json' }, cache: 'no-store'
    })
    const value: unknown = await response.json()
    if (!response.ok || !value || typeof value !== 'object') {
      const message = value && typeof value === 'object' && typeof (value as Record<string, unknown>).error === 'string'
        ? (value as Record<string, unknown>).error as string
        : `Tide service returned HTTP ${response.status}.`
      return { status: 'unavailable', message }
    }
    const data = value as Record<string, unknown>
    const validExtremes = (items: unknown): items is TideExtreme[] => Array.isArray(items) && items.every(item =>
      !!item && typeof item === 'object' && typeof (item as Record<string, unknown>).time === 'string'
      && typeof (item as Record<string, unknown>).heightM === 'number' && Number.isFinite((item as Record<string, unknown>).heightM)
    )
    if (typeof data.date !== 'string' || !validExtremes(data.highTides) || !validExtremes(data.lowTides)
      || typeof data.sourceName !== 'string' || typeof data.sourceUrl !== 'string' || typeof data.qualityNote !== 'string') {
      return { status: 'unavailable', message: 'Tide service returned an unexpected data format.' }
    }
    return { status: 'connected', date: data.date, highTides: data.highTides, lowTides: data.lowTides, sourceName: data.sourceName, sourceUrl: data.sourceUrl, qualityNote: data.qualityNote }
  } catch {
    return { status: 'unavailable', message: 'Could not connect to the tide model.' }
  }
}
