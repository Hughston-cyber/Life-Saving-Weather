interface MarinePayload {
  hourly?: {
    time?: unknown
    wave_height?: unknown
    wave_direction?: unknown
    wave_period?: unknown
    swell_wave_height?: unknown
    swell_wave_direction?: unknown
    swell_wave_period?: unknown
    sea_level_height_msl?: unknown
    sea_surface_temperature?: unknown
  }
}
interface Context { request: Request }
function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=600, s-maxage=900',
    'X-Content-Type-Options': 'nosniff'
  }})
}
function numberAt(values: unknown, index: number): number | null {
  if (!Array.isArray(values)) return null
  if (values[index] === null || values[index] === undefined || values[index] === '') return null
  const n = Number(values[index])
  return Number.isFinite(n) ? n : null
}
function stringAt(values: unknown, index: number): string | null {
  return Array.isArray(values) && typeof values[index] === 'string' ? values[index] as string : null
}
export async function onRequest({ request }: Context): Promise<Response> {
  if (request.method !== 'GET') return json({ error: 'Method not allowed.' }, 405)
  try {
    const url = new URL('https://marine-api.open-meteo.com/v1/marine')
    url.search = new URLSearchParams({
      latitude: '-37.88',
      longitude: '144.98',
      hourly: [
        'wave_height', 'wave_direction', 'wave_period',
        'swell_wave_height', 'swell_wave_direction', 'swell_wave_period',
        'sea_level_height_msl', 'sea_surface_temperature'
      ].join(','),
      timezone: 'Australia/Melbourne',
      forecast_days: '2',
      cell_selection: 'sea'
    }).toString()
    const upstream = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 900, cacheEverything: true }
    } as RequestInit)
    if (!upstream.ok) return json({ error: `Marine provider returned HTTP ${upstream.status}.` }, 503)
    const payload = await upstream.json() as MarinePayload
    const h = payload.hourly
    if (!h || !Array.isArray(h.time) || !h.time.length) return json({ error: 'No marine forecast data was returned.' }, 503)
    const now = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date()).replace(' ', 'T')
    let index = 0
    for (let i = 0; i < h.time.length; i++) {
      const t = stringAt(h.time, i)
      if (t && t <= now) index = i
      if (t && t > now) break
    }
    const modelTime = stringAt(h.time, index)
    if (!modelTime) return json({ error: 'Marine model timestamp was unavailable.' }, 503)
    return json({
      location: 'Elwood Beach, Victoria',
      modelTime,
      waveHeightM: numberAt(h.wave_height, index),
      waveDirectionDeg: numberAt(h.wave_direction, index),
      wavePeriodS: numberAt(h.wave_period, index),
      swellHeightM: numberAt(h.swell_wave_height, index),
      swellDirectionDeg: numberAt(h.swell_wave_direction, index),
      swellPeriodS: numberAt(h.swell_wave_period, index),
      seaLevelMslM: numberAt(h.sea_level_height_msl, index),
      seaSurfaceTempC: numberAt(h.sea_surface_temperature, index),
      sourceName: 'Open-Meteo Marine API',
      sourceUrl: 'https://open-meteo.com/en/docs/marine-weather-api',
      qualityNote: 'Marine model estimates for the nearest selected sea grid cell. Coastal model accuracy is limited. Sea level is relative to global mean sea level, not a local tide-gauge datum, and must not be used for navigation.'
    })
  } catch {
    return json({ error: 'Unable to retrieve marine model data.' }, 503)
  }
}
