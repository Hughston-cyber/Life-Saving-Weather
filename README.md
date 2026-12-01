# Life Saving Weather

A club-use coastal weather and environmental monitoring platform for Elwood Beach and Port Phillip Bay.

## Current development

- React + TypeScript + Vite dashboard
- BOM observation adapter for Moorabbin Airport
- Club-only API endpoint protected by Cloudflare Access JWT validation
- Source timestamps, freshness checks and observation quality notes
- No fabricated readings when data is missing or stale

## BOM observation integration

The Cloudflare Pages Function at `functions/api/weather/summary.ts` retrieves the official BOM 72-hour station JSON product for Moorabbin Airport and normalises the latest observation.

The station is inland and is **not an Elwood Beach weather sensor**. Its readings are useful regional context only. The station product notes that automated observations are not normally quality controlled. The dashboard labels the station and displays that limitation.

The rainfall field is **rainfall since 9 am**, not a rolling 24-hour total. Forecasts, radar and official warnings are not yet connected by this endpoint.

## Club access and licensing

The app is intended for use within Elwood Life Saving Club only. BOM's anonymous feed terms allow use within an organisation but do not allow supplying the data to people outside that organisation or commercial use. Keep the app and its data behind a Cloudflare Access application restricted to authorised club members. Do not publish the API response, screenshots of raw feeds, or repackaged observations publicly.

A club administrator should confirm the club's intended use and configure Cloudflare Access. The API verifies the Cloudflare Access JWT; it does not rely on a browser-shared password or secret.

## Cloudflare Pages setup

1. Create a Cloudflare Pages project connected to this GitHub repository.
2. Set build command to `npm run build` and output directory to `dist`.
3. Configure a Cloudflare Access self-hosted application covering the entire Pages hostname, with an allow policy limited to approved club members.
4. In Pages environment variables, set:
   - `CF_ACCESS_TEAM_DOMAIN`: your Cloudflare Access team domain, without `https://`.
   - `CF_ACCESS_AUD`: the Access application's audience tag.
5. Deploy Pages. The `functions/api/weather/summary.ts` file is deployed as `/api/weather/summary`.
6. Test while signed in as an authorised club member and confirm an unauthorised session receives HTTP 401.

Do not expose the API endpoint publicly. The Access application should protect the whole site, not only the API route.

## Data sources

- [BOM Moorabbin Airport observations](https://www.bom.gov.au/products/IDV60901/IDV60901.94870.shtml)
- [BOM station JSON product](https://www.bom.gov.au/fwo/IDV60901/IDV60901.94870.json)
- [BOM anonymous FTP service guide](https://www.bom.gov.au/catalogue/Bureau_of_Meteorology_Anonymous_FTP_Service_user_guide.pdf)
- [BOM weather data services](https://www.bom.gov.au/catalogue/data-feeds.shtml)

## Planned next integrations

- BOM forecasts, rainfall and warnings
- BOM radar imagery with source attribution
- EPA Victoria beach water-quality reports
- BeachSafe / Life Saving Victoria beach information
- AI assistant grounded in official, timestamped data
- Club notifications and historical records

## Safety and data integrity

This platform is an information aid, not an operational authority. It must never independently declare a beach safe for swimming or replace BOM warnings, EPA advice, BeachSafe information, club procedures or lifeguard instructions. All data must show its source, station, observation/issue time and freshness. Stale or unavailable data must be shown as unavailable.
