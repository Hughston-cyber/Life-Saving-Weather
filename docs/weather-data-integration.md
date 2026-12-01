# BOM observation integration

## Endpoint

`GET /api/weather/summary`

Implemented as a Cloudflare Pages Function at `functions/api/weather/summary.ts`.

## Source

The endpoint retrieves the Bureau of Meteorology's Victorian station JSON product for **Moorabbin Airport**, station 086077:

- [Official station observations](https://www.bom.gov.au/products/IDV60901/IDV60901.94870.shtml)
- [Official JSON product](https://www.bom.gov.au/fwo/IDV60901/IDV60901.94870.json)

Moorabbin Airport is a nearby inland station, not an Elwood Beach sensor. The dashboard must make that clear. Automated observations are not normally quality controlled.

## Normalised response

```json
{
  "location": "Elwood, Victoria",
  "stationName": "Moorabbin Airport (nearby inland station)",
  "observedAt": "2026-12-01T02:30:00.000Z",
  "temperatureC": 21.1,
  "apparentTemperatureC": 18.8,
  "windSpeedKmh": 9,
  "windGustKmh": 17,
  "windDirection": "S",
  "rainfallSince9amMm": 0,
  "humidityPercent": 46,
  "pressureHpa": 1018.5,
  "forecastSummary": null,
  "forecastUpdatedAt": null,
  "sourceName": "Bureau of Meteorology",
  "sourceUrl": "https://www.bom.gov.au/products/IDV60901/IDV60901.94870.shtml",
  "qualityNote": "Automatic station observations are not normally quality controlled. Moorabbin Airport is inland and does not measure conditions at Elwood Beach."
}
```

The sample values above illustrate the response shape only; they are not a current observation. The actual endpoint uses the latest record and preserves its UTC observation time.

Important: BOM's `rain_trace` is **rain since 9 am**, not a rolling 24-hour rainfall total. Do not label it as 24-hour rainfall.

## Club access protection

The function requires a Cloudflare Access JWT in `Cf-Access-Jwt-Assertion` and validates:
- RS256 signature using Cloudflare Access public keys
- issuer
- audience tag
- expiry and not-before claims

Required Pages environment variables:
- `CF_ACCESS_TEAM_DOMAIN`: team domain, e.g. `your-team.cloudflareaccess.com` (domain only)
- `CF_ACCESS_AUD`: the Access application's audience tag

A Cloudflare Access application must protect the **entire site hostname**, with an allow policy limited to authorised club members. The API JWT check is an additional server-side safeguard. Do not use a public site or expose raw observation responses outside the club.

## Freshness and failure handling

- Rejects observations older than 75 minutes or more than five minutes in the future.
- Returns HTTP 503 for unavailable, malformed or stale upstream data.
- Returns HTTP 401 when the club Access JWT is absent or invalid.
- Does not fabricate or reuse stale readings.
- Sends private, no-store responses.

## Licensing

BOM's anonymous FTP terms state that users may use the data within their organisation, but may not supply it to any other person or use it commercially. This deployment is therefore intended for authorised club members only. If the app is later opened to the public or shared with external parties, stop redistributing this feed and obtain the appropriate BOM permission or registered-user arrangement first.

Official references:
- [BOM Anonymous FTP Service user guide](https://www.bom.gov.au/catalogue/Bureau_of_Meteorology_Anonymous_FTP_Service_user_guide.pdf)
- [BOM data access and licence conditions](https://www.bom.gov.au/metadata/catalogue/license.shtml)
- [BOM weather data services](https://www.bom.gov.au/catalogue/data-feeds.shtml)

## Not yet connected

The endpoint currently supplies observations only. Forecasts, rainfall totals beyond since-9am, radar, warnings, EPA water quality and beach-condition feeds remain separate future integrations.
