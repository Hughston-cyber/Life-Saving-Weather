interface ForecastResponse {
  daily?: {
    time?: unknown
    weather_code?: unknown
    temperature_2m_max?: unknown
    temperature_2m_min?: unknown
    precipitation_probability_max?: unknown
    precipitation_sum?: unknown
    wind_speed_10m_max?: unknown
    uv_index_max?: unknown
  }
}
interface Context { request: Request }
function json(data: unknown, status=200): Response {
  return new Response(JSON.stringify(data), { status, headers: {
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'public, max-age=900, s-maxage=1800',
    'X-Content-Type-Options':'nosniff'
  }})
}
function numberAt(values: unknown, index: number): number | null {
  if (!Array.isArray(values)) return null
  if (values[index] === null || values[index] === undefined || values[index] === '') return null
  const n=Number(values[index])
  return Number.isFinite(n) ? n : null
}
function textAt(values: unknown, index: number): string | null {
  return Array.isArray(values) && typeof values[index]==='string' ? values[index] as string : null
}
export async function onRequest({request}: Context): Promise<Response> {
  if (request.method!=='GET') return json({error:'Method not allowed.'},405)
  try {
    const url=new URL('https://api.open-meteo.com/v1/forecast')
    url.search=new URLSearchParams({
      latitude:'-37.88', longitude:'144.98',
      daily:['weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max','precipitation_sum','wind_speed_10m_max','uv_index_max'].join(','),
      timezone:'Australia/Melbourne', forecast_days:'7'
    }).toString()
    const upstream=await fetch(url.toString(),{headers:{Accept:'application/json'},cf:{cacheTtl:1800,cacheEverything:true}} as RequestInit)
    if(!upstream.ok) return json({error:`Weather provider returned HTTP ${upstream.status}.`},503)
    const payload=await upstream.json() as ForecastResponse
    const d=payload.daily
    if(!d || !Array.isArray(d.time) || d.time.length<1) return json({error:'No daily forecast is available.'},503)
    const days=d.time.map((_,i)=>({
      date:textAt(d.time,i),
      weatherCode:numberAt(d.weather_code,i),
      maxC:numberAt(d.temperature_2m_max,i),
      minC:numberAt(d.temperature_2m_min,i),
      precipitationProbabilityPercent:numberAt(d.precipitation_probability_max,i),
      precipitationMm:numberAt(d.precipitation_sum,i),
      windMaxKmh:numberAt(d.wind_speed_10m_max,i),
      maxUV:numberAt(d.uv_index_max,i)
    }))
    return json({location:'Elwood, Victoria',sourceName:'Open-Meteo',sourceUrl:'https://open-meteo.com/',updatedAt:new Date().toISOString(),qualityNote:'Seven-day forecast from a weather model for a grid point near Elwood Beach. It is not a beach-station observation or an official warning.',days})
  } catch { return json({error:'Unable to retrieve the forecast.'},503) }
}
