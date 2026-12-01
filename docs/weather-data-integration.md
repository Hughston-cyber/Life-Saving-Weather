# Weather data integration contract

## Frontend endpoint

The dashboard calls:

`GET /api/weather/summary`

The endpoint must be served by the same origin (for example, a Cloudflare Worker route). The browser must never contain private service credentials.

## Expected JSON response

```json
{
  "location": "Elwood, Victoria",
  "stationName": "Name of the approved observation station",
  "observedAt": "2026-12-01T08:30:00+11:00",
  "temperatureC": 21.4,
  "apparentTemperatureC": 22.1,
  "windSpeedKmh": 18,
  "windGustKmh": 26,
  "windDirection": "SW",
  "rainfall24hMm": 1.2,
  "humidityPercent": 62,
  "pressureHpa": 1014.8,
  "forecastSummary": "Partly cloudy",
  "forecastUpdatedAt": "2026-12-01T05:00:00+11:00",
  "sourceName": "Bureau of Meteorology",
  "sourceUrl": "https://www.bom.gov.au/"
}
```

All numeric readings may be `null` when the upstream source does not provide them. Do not substitute estimates or stale values without clearly labelling them. Timestamps must include a timezone offset.

## Required server behaviour

1. Fetch data only from an approved source and under its applicable licence.
2. Normalise upstream values into the response contract above.
3. Include the actual observation station and source URL.
4. Preserve the source issue/observation time. Do not relabel a forecast as an observation.
5. Return HTTP 503 when the upstream service is unavailable, and never return fabricated readings.
6. Keep credentials in Cloudflare Worker secrets or another server-side secret store.
7. Apply sensible caching and request limits.

## Bureau of Meteorology access and licensing

The BOM catalogue describes public anonymous data feeds and registered-user data services. The anonymous FTP service is free to access but its user guide states it is not for commercial use and limits redistribution. The project must confirm the correct permission for a public-facing service before publishing BOM-sourced readings to other users. Do not build a production feed around undocumented app endpoints.

Useful official references:

- [BOM Weather Data Services](https://www.bom.gov.au/catalogue/data-feeds.shtml)
- [BOM Anonymous FTP Service user guide](https://www.bom.gov.au/catalogue/Bureau_of_Meteorology_Anonymous_FTP_Service_user_guide.pdf)
- [BOM Registered User Services](https://reg.bom.gov.au/reguser/)
- [BOM latest observations information](https://www.bom.gov.au/resources/observation-network/about-latest-observations)

## Current status

The React client adapter is implemented. The secure server endpoint and an approved upstream data source are not yet configured, so the dashboard correctly remains in its no-data state.
