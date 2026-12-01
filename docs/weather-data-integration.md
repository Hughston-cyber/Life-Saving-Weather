# Weather data integration

## Endpoint

`GET /api/weather/summary`

The Cloudflare Worker routes this endpoint to `functions/api/weather/summary.ts`. The same handler can also run as a Cloudflare Pages Function.

## Source

The endpoint requests current weather-model output from Open-Meteo:

- [Open-Meteo API documentation](https://open-meteo.com/en/docs)
- [Open-Meteo terms](https://open-meteo.com/en/terms)
- [Open-Meteo data licence](https://open-meteo.com/en/license)

Reference point: latitude -37.88, longitude 144.98, near Elwood Beach, Victoria.

The response is **modelled weather for a grid point**, not a direct observation from an Elwood weather station. Do not label it as a measured beach observation. Actual beach conditions can differ.

## Data fields

The endpoint returns:
- Model timestamp in UTC
- Air temperature and apparent temperature
- Wind speed, gust and compass direction
- Precipitation for the current model hour
- Relative humidity and surface pressure
- Provider name, source link and a quality note

Precipitation is **not** rainfall since 9 am and is **not** a rolling 24-hour total.

## Licence and use

The Open-Meteo free API is for non-commercial use. API data is licensed under CC BY 4.0, which permits sharing and adaptation with appropriate attribution. The app links to Open-Meteo beside the weather data.

This integration is intended for non-commercial community / club use without advertisements or subscriptions. If the app becomes commercial, carries advertising or paid access, or is used for promotional activity, stop using the free API until an appropriate commercial plan or permission is in place. Re-check the provider's current terms before changing the app's use.

The free API requires no API key or credit card, subject to its usage limits.

## Freshness and failure handling

- Rejects model timestamps more than 30 minutes in the future or more than 180 minutes old.
- Returns HTTP 503 when the provider is unavailable, data is malformed or the model timestamp is stale.
- Caches upstream data for 10 minutes to reduce requests.
- Does not fabricate or reuse stale readings.

## Cloudflare configuration

No Cloudflare Access application, Access JWT, team domain, audience tag, API key or secret is required for this integration.

The Worker serves the static application and routes `/api/weather/summary` to the server-side handler. The endpoint exposes only the weather summary required by the dashboard.

## BOM restrictions

Do not proxy or republish BOM anonymous-feed data through a public endpoint. BOM's anonymous FTP terms allow use within an organisation but prohibit supplying the material to other people or commercial use unless the appropriate registered-user or licensing arrangement applies.

Official references:
- [BOM anonymous FTP products and copyright terms](https://www.bom.gov.au/catalogue/anon-ftp.shtml)
- [BOM copyright](https://www.bom.gov.au/copyright)

BOM forecasts, warnings and radar may be integrated later only after confirming the appropriate permissions and distribution model.

## Safety

Weather-model estimates are not a beach safety assessment. Always check official BOM warnings, EPA Victoria water-quality advice, BeachSafe / Life Saving Victoria information, club procedures and lifeguard instructions. The app must never independently declare a beach safe for swimming.
