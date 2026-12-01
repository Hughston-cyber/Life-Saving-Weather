interface OpenMeteoCurrent {
  time?: unknown
  temperature_2m?: unknown
  apparent_temperature?: unknown
  precipitation?: unknown
  wind_speed_10m?: unknown
  wind_gusts_10m?: unknown
  wind_direction_10m?: unknown
  relative_humidity_2m?: unknown
  surface_pressure?: unknown
}

interface OpenMeteoResponse {
  current?: OpenMeteoCurrent
  hourly?: { time?: unknown; uv_index?: unknown }
}

interface PagesContext {
  request: Request
}

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function timestampUtc(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value)) return null
  const date = new Date(`${value}Z`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function compassDirection(degrees: number | null): string | null {
  if (degrees === null) return null
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return directions[Math.round(degrees / 22.5) % 16]
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function onRequest({ request }: PagesContext): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed.' }, 405)
  }

  try {
    // Fixed Elwood Beach reference point. These are model estimates, not a beach weather station.
    const url = new URL('https://api.open-meteo.com/v1/forecast')
    url.search = new URLSearchParams({
      latitude: '-37.88',
      longitude: '144.98',
      hourly: 'uv_index',
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'precipitation',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'surface_pressure',
      ].join(','),
      timezone: 'GMT',
      forecast_days: '1',
    }).toString()

    const upstream = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 600, cacheEverything: true },
    } as RequestInit)

    if (!upstream.ok) {
      return json({ error: `Weather provider returned HTTP ${upstream.status}.` }, 503)
    }

    const payload = await upstream.json() as OpenMeteoResponse
    const current = payload.current
    if (!current) return json({ error: 'No current model data was available.' }, 503)

    const observedAt = timestampUtc(current.time)
    if (!observedAt) return json({ error: 'Weather provider did not return a valid model timestamp.' }, 503)

    const ageMinutes = (Date.now() - new Date(observedAt).getTime()) / 60000
    if (ageMinutes < -30 || ageMinutes > 180) {
      return json({ error: 'The latest model update is outside the freshness window.' }, 503)
    }

    const hourlyTimes = payload.hourly?.time
    const hourlyUv = payload.hourly?.uv_index
    let uvIndex: number | null = null
    if (Array.isArray(hourlyTimes) && Array.isArray(hourlyUv)) {
      let bestIndex = -1
      let bestDifference = Number.POSITIVE_INFINITY
      for (let i = 0; i < hourlyTimes.length; i++) {
        const time = timestampUtc(hourlyTimes[i])
        if (!time) continue
        const difference = Math.abs(new Date(time).getTime() - new Date(observedAt).getTime())
        if (difference < bestDifference) { bestDifference = difference; bestIndex = i }
      }
      if (bestIndex >= 0 && bestDifference <= 90 * 60 * 1000) uvIndex = numeric(hourlyUv[bestIndex])
    }

    const summary = {
      location: 'Elwood, Victoria',
      stationName: 'Elwood Beach (model grid point)',
      observedAt,
      temperatureC: numeric(current.temperature_2m),
      apparentTemperatureC: numeric(current.apparent_temperature),
      windSpeedKmh: numeric(current.wind_speed_10m),
      windGustKmh: numeric(current.wind_gusts_10m),
      windDirection: compassDirection(numeric(current.wind_direction_10m)),
      precipitationMm: numeric(current.precipitation),
      humidityPercent: numeric(current.relative_humidity_2m),
      pressureHpa: numeric(current.surface_pressure),
      uvIndex,
      forecastSummary: null,
      forecastUpdatedAt: null,
      sourceName: 'Open-Meteo',
      sourceUrl: 'https://open-meteo.com/',
      qualityNote: 'These are weather-model estimates for a grid point near Elwood Beach, not direct measurements from a local weather station. Check official BOM warnings and local beach advice separately.',
    }

    return json(summary)
  } catch {
    return json({ error: 'Unable to retrieve the latest weather model data.' }, 503)
  }
}
