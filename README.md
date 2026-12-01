# Life Saving Weather

A coastal weather and environmental monitoring platform initially focused on Elwood Beach and Port Phillip Bay.

## Planned capabilities

- Weather forecasts, observations and warnings
- Rainfall radar and rainfall summaries
- EPA Victoria beach water quality information
- Beach conditions, tides, swell and wind
- Coastal alerts and notifications
- AI assistant grounded in sourced data
- Historical weather and water-quality records

## Technology

- React + TypeScript + Vite
- Responsive Progressive Web App
- Capacitor planned for iOS and Android packaging
- Cloudflare Workers planned for server-side integrations
- Supabase planned for accounts and saved preferences

## Weather data integration

The dashboard now has a typed weather-service adapter. It requests a normalised summary from:

`GET /api/weather/summary`

The response contract is documented in [docs/weather-data-integration.md](docs/weather-data-integration.md). The frontend deliberately shows no readings until this endpoint returns validated data. A refresh control retries the request and the dashboard displays the source and observation timestamp when connected.

**The live endpoint is not deployed yet.** The adapter is the application-side foundation, not a live BOM connection.

## Data integrity and safety

The interface must distinguish live observations, forecasts, official warnings, historical records and demonstration content. It must show source attribution and update times. The AI assistant must not independently declare a beach safe for swimming or override official warnings, EPA advice, BeachSafe information or lifeguard instructions.

BOM anonymous data feeds have usage restrictions. Before redistributing BOM data through a public-facing app, confirm the applicable licence or registered-user arrangements with the Bureau. Do not put private credentials in frontend code or commit them to GitHub.

## Development status

- [x] Initial React + TypeScript dashboard
- [x] Typed weather summary adapter and validation
- [x] Empty-state handling, manual refresh and source timestamp display
- [ ] Approved BOM data source and server-side endpoint
- [ ] Forecast, rainfall, radar and warning integrations
- [ ] EPA Victoria and BeachSafe integrations
- [ ] AI assistant backend
- [ ] Mobile packaging and notifications
