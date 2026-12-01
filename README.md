# Life Saving Weather

A coastal weather and environmental awareness dashboard for Elwood Beach and Port Phillip Bay.

## Current development

- React + TypeScript + Vite dashboard
- Cloudflare Worker serving the static app and a same-origin weather endpoint
- Open-Meteo current model data for a fixed Elwood Beach reference point
- Source attribution, model timestamps, freshness checks and data-quality notes
- No fabricated readings when data is missing or stale

## Weather data integration

The endpoint `GET /api/weather/summary` retrieves current model output from Open-Meteo for a reference point near Elwood Beach (latitude -37.88, longitude 144.98).

**These are model estimates, not direct observations from a weather station.** The dashboard must keep that distinction clear. Wind, temperature and precipitation can differ from actual beach conditions. Precipitation is for the current model hour, not rainfall since 9 am or a rolling 24-hour total.

The endpoint rejects model timestamps outside its freshness window and returns an unavailable response rather than inventing readings. Responses are cached to reduce upstream requests.

### Licence and attribution

The free Open-Meteo API is limited to non-commercial use. Open-Meteo's API data is provided under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence. The dashboard links to Open-Meteo wherever its data is displayed.

This setup is intended for non-commercial community / club use without advertising or subscriptions. If the project becomes commercial, includes advertising or paid access, or is used for promotional activity, stop using the free API until the appropriate Open-Meteo commercial plan or permission is arranged. Follow the current terms:
- [Open-Meteo terms](https://open-meteo.com/en/terms)
- [Open-Meteo data licence](https://open-meteo.com/en/license)
- [Open-Meteo API documentation](https://open-meteo.com/en/docs)

No credit card or API key is required for the free non-commercial API.

## Cloudflare deployment

The Cloudflare Worker serves the built Vite application from `dist` and forwards `/api/weather/summary` to the Worker-side handler in `functions/api/weather/summary.ts`.

No Cloudflare Access team, Access application, JWT, or weather API secret is required for this Open-Meteo integration. The API endpoint only returns the limited weather summary used by the dashboard.

Build command: `npm run build`

Deploy command: `npx wrangler deploy`

## Other planned integrations

- Official BOM forecasts, radar and warnings, subject to the appropriate data-use permissions
- EPA Victoria beach water-quality reports
- BeachSafe / Life Saving Victoria beach information
- AI assistant grounded in official, timestamped data
- Club notifications and historical records

Do not republish BOM anonymous-feed data through a public endpoint. BOM's anonymous FTP terms permit use within an organisation but prohibit supplying the material to other people or commercial use unless the appropriate registered-user or licensing arrangement applies. See:
- [BOM anonymous FTP products and copyright terms](https://www.bom.gov.au/catalogue/anon-ftp.shtml)
- [BOM copyright](https://www.bom.gov.au/copyright)

## Safety and data integrity

This platform is an information aid, not an operational authority. It must never independently declare a beach safe for swimming or replace BOM warnings, EPA advice, BeachSafe information, club procedures or lifeguard instructions. All data must show its source, model/station type, timestamp and freshness. Stale or unavailable data must be shown as unavailable.
