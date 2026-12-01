interface Context { request: Request }
type WarningItem = { title: string; link: string; issuedAt: string | null }
function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=180, s-maxage=300',
    'X-Content-Type-Options': 'nosniff',
  }})
}
function decodeXml(value: string): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim()
}
function tag(item: string, name: string): string {
  const match = item.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'i'))
  return match ? decodeXml(match[1]) : ''
}
export async function onRequest({ request }: Context): Promise<Response> {
  if (request.method !== 'GET') return json({ error: 'Method not allowed.' }, 405)
  try {
    const upstream = await fetch('https://www.bom.gov.au/fwo/IDZ00059.warnings_vic.xml', {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      cf: { cacheTtl: 180, cacheEverything: true },
    } as RequestInit)
    if (!upstream.ok) return json({ error: 'BOM warnings feed is temporarily unavailable.' }, 503)
    const xml = await upstream.text()
    if (!xml.includes('<rss') && !xml.includes('<feed')) return json({ error: 'BOM returned an unexpected warnings format.' }, 503)
    const items = [...xml.matchAll(/<item(?:\\s[^>]*)?>([\\s\\S]*?)<\\/item>/gi)].map(match => {
      const item = match[1]
      const title = tag(item, 'title')
      const link = tag(item, 'link')
      const pubDate = tag(item, 'pubDate')
      if (!title || !/^https?:\\/\\/www\\.bom\\.gov\\.au\\//i.test(link)) return null
      return { title, link, issuedAt: pubDate && !Number.isNaN(Date.parse(pubDate)) ? new Date(pubDate).toISOString() : null }
    }).filter((item): item is WarningItem => item !== null)
    return json({
      sourceName: 'Bureau of Meteorology',
      sourceUrl: 'https://www.bom.gov.au/vic/',
      feedUpdatedAt: new Date().toISOString(),
      advisory: 'This feed is supplementary only. Check the official BOM warnings page and VicEmergency during warning events.',
      warnings: items,
    })
  } catch {
    return json({ error: 'Could not retrieve Victorian warnings from the Bureau of Meteorology.' }, 503)
  }
}
