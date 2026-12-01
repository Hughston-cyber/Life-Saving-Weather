interface Env {
  CF_ACCESS_TEAM_DOMAIN: string
  CF_ACCESS_AUD: string
}

interface PagesContext {
  request: Request
  env: Env
}

type BomObservation = Record<string, unknown>

type AccessJwk = JsonWebKey & { kid?: string }

let cachedKeys: { expiresAt: number; keys: AccessJwk[] } | null = null

function decodeBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function decodeJwtPart(value: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value))) as Record<string, unknown>
}

async function getAccessKeys(domain: string): Promise<AccessJwk[]> {
  if (cachedKeys && cachedKeys.expiresAt > Date.now()) return cachedKeys.keys
  const response = await fetch(`https://${domain}/cdn-cgi/access/certs`, {
    headers: { Accept: 'application/json' },
    cf: { cacheTtl: 300, cacheEverything: true },
  } as RequestInit)
  if (!response.ok) throw new Error('Unable to retrieve Cloudflare Access signing keys.')
  const payload = await response.json() as { keys?: AccessJwk[] }
  if (!Array.isArray(payload.keys) || payload.keys.length === 0) throw new Error('Cloudflare Access returned no signing keys.')
  cachedKeys = { keys: payload.keys, expiresAt: Date.now() + 5 * 60 * 1000 }
  return payload.keys
}

async function verifyClubAccess(request: Request, env: Env): Promise<boolean> {
  if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) return false
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  if (!token) return false

  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false
    const header = decodeJwtPart(parts[0])
    const claims = decodeJwtPart(parts[1])
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return false
    const issuer = `https://${env.CF_ACCESS_TEAM_DOMAIN}`
    if (claims.iss !== issuer) return false
    if (!Array.isArray(claims.aud) || !claims.aud.includes(env.CF_ACCESS_AUD)) return false
    if (typeof claims.exp !== 'number' || claims.exp <= Date.now() / 1000) return false
    if (typeof claims.nbf === 'number' && claims.nbf > Date.now() / 1000) return false

    const keys = await getAccessKeys(env.CF_ACCESS_TEAM_DOMAIN)
    const jwk = keys.find((key) => key.kid === header.kid)
    if (!jwk) return false
    const publicKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    )
    const signedContent = new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, decodeBase64Url(parts[2]), signedContent)
  } catch {
    return false
  }
}

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === '' || value === '-') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function textValue(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed && trimmed !== '-' ? trimmed : null
}

function utcTimestamp(value: unknown): string | null {
  const raw = textValue(value)
  if (!raw) return null
  const match = raw.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/)
  if (!match) return null
  const [, year, month, day, hour, minute, second] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second)))
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed.' }, 405)
  }

  if (!await verifyClubAccess(request, env)) {
    return json({ error: 'Club access required.' }, 401)
  }

  try {
    // Moorabbin Airport is a nearby inland observation station, not an Elwood Beach sensor.
    const sourceUrl = 'https://www.bom.gov.au/fwo/IDV60901/IDV60901.94870.json'
    const upstream = await fetch(sourceUrl, {
      headers: { Accept: 'application/json', 'User-Agent': 'Life-Saving-Weather/0.1 (club coastal awareness)' },
      cf: { cacheTtl: 300, cacheEverything: true },
    } as RequestInit)

    if (!upstream.ok) {
      return json({ error: `BOM observations returned HTTP ${upstream.status}.` }, 503)
    }

    const payload = await upstream.json() as {
      observations?: { data?: BomObservation[]; header?: Array<Record<string, unknown>> }
    }
    const observation = payload.observations?.data?.[0]
    if (!observation) return json({ error: 'No current BOM observation was available.' }, 503)

    const observedAt = utcTimestamp(observation.aifstime_utc)
    if (!observedAt) return json({ error: 'BOM observation did not include a valid UTC timestamp.' }, 503)

    const ageMinutes = (Date.now() - new Date(observedAt).getTime()) / 60000
    if (ageMinutes < -5 || ageMinutes > 75) {
      return json({ error: 'The latest BOM observation is outside the freshness window.' }, 503)
    }

    const summary = {
      location: 'Elwood, Victoria',
      stationName: 'Moorabbin Airport (nearby inland station)',
      observedAt,
      temperatureC: numeric(observation.air_temp),
      apparentTemperatureC: numeric(observation.apparent_t),
      windSpeedKmh: numeric(observation.wind_spd_kmh),
      windGustKmh: numeric(observation.gust_kmh),
      windDirection: textValue(observation.wind_dir),
      rainfallSince9amMm: numeric(observation.rain_trace),
      humidityPercent: numeric(observation.rel_hum),
      pressureHpa: numeric(observation.press_msl),
      forecastSummary: null,
      forecastUpdatedAt: null,
      sourceName: 'Bureau of Meteorology',
      sourceUrl: 'https://www.bom.gov.au/products/IDV60901/IDV60901.94870.shtml',
      qualityNote: 'Automatic station observations are not normally quality controlled. Moorabbin Airport is inland and does not measure conditions at Elwood Beach.',
    }

    return json(summary, 200)
  } catch {
    return json({ error: 'Unable to retrieve the latest BOM observation.' }, 503)
  }
}
