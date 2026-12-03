interface MarineTidePayload {
  hourly?: { time?: unknown; sea_level_height_msl?: unknown }
}
interface Context { request: Request }
type TideExtreme = { time: string; heightM: number }
function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=1800, s-maxage=1800',
    'X-Content-Type-Options': 'nosniff'
  }})
}
export async function onRequest({ request }: Context): Promise<Response> {
  if (request.method !== 'GET') return json({ error: 'Method not allowed.' }, 405)
  const date = new URL(request.url).searchParams.get('date') || ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z'))) {
    return json({ error: 'A valid date in YYYY-MM-DD format is required.' }, 400)
  }
  try {
    const url = new URL('https://marine-api.open-meteo.com/v1/marine')
    url.search = new URLSearchParams({
      latitude: '-37.88',
      longitude: '144.98',
      hourly: 'sea_level_height_msl',
      timezone: 'Australia/Melbourne',
      start_date: date,
      end_date: date,
      cell_selection: 'sea'
    }).toString()
    const upstream = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 1800, cacheEverything: true }
    } as RequestInit)
    if (!upstream.ok) return json({ error: `Marine tide model returned HTTP ${upstream.status}.` }, 503)
    const payload = await upstream.json() as MarineTidePayload
    const times = payload.hourly?.time
    const heights = payload.hourly?.sea_level_height_msl
    if (!Array.isArray(times) || !Array.isArray(heights) || times.length !== heights.length || times.length < 4) {
      return json({ error: 'No sea-level model data is available for this date.' }, 503)
    }
    const points = times.map((time, index) => ({
      time: typeof time === 'string' ? time : '',
      height: typeof heights[index] === 'number' && Number.isFinite(heights[index]) ? heights[index] as number : null
    })).filter(point => point.time.startsWith(date) && point.height !== null)
    if (points.length < 4) return json({ error: 'Not enough model data is available to estimate the tide turns for this date.' }, 503)
    const highs: TideExtreme[] = []
    const lows: TideExtreme[] = []
    for (let i = 1; i < points.length - 1; i++) {
      const before = points[i - 1].height as number
      const current = points[i].height as number
      const after = points[i + 1].height as number
      if (current >= before && current > after) highs.push({ time: points[i].time, heightM: current })
      if (current <= before && current < after) lows.push({ time: points[i].time, heightM: current })
    }
    if (!highs.length || !lows.length) return json({ error: 'The model did not provide clear high and low tide turns for this date.' }, 503)
    return json({
      date,
      highTides: highs,
      lowTides: lows,
      sourceName: 'Open-Meteo Marine',
      sourceUrl: 'https://open-meteo.com/en/docs/marine-weather-api',
      qualityNote: 'Approximate turning points derived from hourly modelled sea level, which includes tides and atmospheric effects. Times have hourly resolution, heights are relative to global mean sea level (not local chart datum), and coastal accuracy is limited. Verify against official tide information; not for navigation or safety-critical use.'
    })
  } catch {
    return json({ error: 'Unable to retrieve the marine tide model.' }, 503)
  }
}
