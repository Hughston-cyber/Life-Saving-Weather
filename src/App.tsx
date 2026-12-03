import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Activity, AlertTriangle, ArrowUpRight, Bot, CalendarDays, ClipboardList, Cloud, CloudRain, Compass, Droplets, ExternalLink, Flag, FlaskConical, Gauge, MapPin, Menu, Printer, RefreshCw, Search, Settings, ShieldAlert, Waves, Wind, X } from 'lucide-react'
import { formatReading, formatUpdatedAt, loadWeatherSummary, loadWeatherForecast, loadVictorianWarnings, weatherCodeLabel, type WeatherResult, type ForecastResult, type WarningsResult, loadMarineConditions, compassFromDegrees, type MarineResult, loadTidePredictions, type TideResult } from './services/weather'

type Section = 'Overview' | 'Weather' | 'Rainfall & radar' | 'Water quality' | 'Beach conditions' | 'Patrol roster' | 'Patrol signage' | 'Warnings' | 'AI assistant' | 'Settings'
const nav: {label: Section; icon: typeof Cloud}[] = [
  { label: 'Overview', icon: Activity }, { label: 'Weather', icon: Cloud },
  { label: 'Rainfall & radar', icon: CloudRain }, { label: 'Water quality', icon: FlaskConical },
  { label: 'Beach conditions', icon: Waves }, { label: 'Patrol roster', icon: CalendarDays }, { label: 'Patrol signage', icon: ClipboardList }, { label: 'Warnings', icon: ShieldAlert },
  { label: 'AI assistant', icon: Bot },
]

function App() {
  const [section, setSection] = useState<Section>('Overview')
  const [localNow, setLocalNow] = useState(() => new Date())
  useEffect(() => { const timer = window.setInterval(() => setLocalNow(new Date()), 1000); return () => window.clearInterval(timer) }, [])
  const [mobileNav, setMobileNav] = useState(false)
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([{ id: 1, role: 'assistant', text: 'Welcome to Patrol Intelligence. I can summarise the weather, marine model, Victorian warnings and the published patrol roster using the information currently loaded in this dashboard. Select an operations report below to generate a summary.' }])
  const [search, setSearch] = useState('')
  const [weather, setWeather] = useState<WeatherResult>({ status: 'not-configured', message: 'Weather service has not been configured.' })
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [forecast, setForecast] = useState<ForecastResult>({ status: 'unavailable', message: 'Forecast has not loaded yet.' })
  const [marine, setMarine] = useState<MarineResult>({ status: 'unavailable', message: 'Marine forecast has not loaded yet.' })
  const [marineLoading, setMarineLoading] = useState(false)
  const [warnings, setWarnings] = useState<WarningsResult>({ status: 'unavailable', message: 'Warnings have not loaded yet.' })
  const [warningsLoading, setWarningsLoading] = useState(false)
  const refreshWeather = useCallback(async () => {
    setWeatherLoading(true)
    const result = await loadWeatherSummary()
    setWeather(result)
    setWeatherLoading(false)
  }, [])
  const refreshMarine = useCallback(async () => { setMarineLoading(true); const result = await loadMarineConditions(); setMarine(result); setMarineLoading(false) }, [])
  const refreshWarnings = useCallback(async () => {
    setWarningsLoading(true)
    const result = await loadVictorianWarnings()
    setWarnings(result)
    setWarningsLoading(false)
  }, [])
  useEffect(() => { void refreshWeather(); void loadWeatherForecast().then(setForecast); void refreshWarnings(); void refreshMarine() }, [refreshWeather, refreshWarnings, refreshMarine])
  const live = weather.status === 'connected' ? weather.data : null
  const connectedServices = [weather.status === 'connected', forecast.status === 'connected', marine.status === 'connected', warnings.status === 'connected'].filter(Boolean).length
  const sendAssistantQuestion = (rawQuestion: string) => {
    const trimmed = rawQuestion.trim()
    if (!trimmed) return
    const reply = buildAssistantReply(trimmed, weather, forecast, marine, warnings, localNow)
    const id = Date.now()
    setAssistantMessages(previous => [...previous, { id, role: 'user', text: trimmed }, { id: id + 1, role: 'assistant', text: reply.text, sources: reply.sources }])
  }
  const title = section === 'Overview' ? 'Coastal overview' : section === 'Settings' ? 'Settings & data sources' : section

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark"><Waves size={23}/></div><div><strong>LIFE SAVING</strong><span>WEATHER</span></div><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="location-switch"><MapPin size={15}/><div><small>MONITORING AREA</small><strong>Elwood, Victoria</strong></div><span className="chevron">⌄</span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={section === item.label ? 'nav-item active' : 'nav-item'} onClick={() => {setSection(item.label);setMobileNav(false)}}><Icon size={18}/><span>{item.label}</span>{item.label === 'Warnings' && <i className="nav-dot"/>}</button> })}</nav>
      <div className="sidebar-bottom"><div className="status-card"><span className={connectedServices === 4 ? "status-pulse" : "status-pulse status-pulse-warning"}/><div><strong>Data services</strong><small>{connectedServices} of 4 connected</small></div></div><button className={section === 'Settings' ? 'nav-item settings active' : 'nav-item settings'} onClick={() => {setSection('Settings');setMobileNav(false)}}><Settings size={18}/>Settings</button><div className="version">LIFE SAVING WEATHER <span>V1 · REDESIGN PREVIEW</span></div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div></div><div className="top-actions"><div className="search-box"><Search size={16}/><input placeholder="Find a section..." aria-label="Find a section" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){const match=nav.find(item=>item.label.toLowerCase().includes(search.trim().toLowerCase()));if(match){setSection(match.label);setSearch('')}}}}/></div><button className="icon-button" aria-label="Alerts" onClick={()=>setSection('Warnings')}><AlertTriangle size={18}/><i/></button><div className="avatar">LS</div></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="live-dot"/> COASTAL MONITORING <span className="eyebrow-divider">/</span> PORT PHILLIP BAY</div><h1>{title}</h1><p>Weather, water and coastal intelligence for Elwood Beach.</p></div><div className="heading-date"><span>MONITORING LOCATION</span><strong><MapPin size={15}/> Elwood Beach, VIC</strong><small>Victoria, Australia</small></div></div>
        <div className={weather.status === 'connected' ? "data-banner connected" : "data-banner"}>{weather.status === 'connected' ? <Activity size={17}/> : <AlertTriangle size={17}/>}<div><strong>{weather.status === 'connected' ? "Weather model connected" : "Weather model not connected"}</strong><span>{weather.status === 'connected' ? `Source: ${weather.data.sourceName} · ${weather.data.stationName} · Model time ${formatUpdatedAt(weather.data.observedAt)}. ${weather.data.qualityNote}` : `${weather.message} No current model readings are available. Check BOM for official warnings.`}</span></div><button className="refresh-button" onClick={() => void refreshWeather()} disabled={weatherLoading}><RefreshCw size={14} className={weatherLoading ? "spinning" : ""}/>{weatherLoading ? "Checking" : "Refresh"}</button></div>
        {section === 'Settings' ? <section className="settings-page">
          <section className="panel settings-intro">
            <div className="panel-heading"><div><span className="eyebrow">APPLICATION CONFIGURATION</span><h3>Life Saving Weather</h3><p>Monitoring configuration and trusted information sources.</p></div><Settings size={22}/></div>
            <div className="settings-summary-grid">
              <div><span>MONITORING LOCATION</span><strong>Elwood Beach</strong><small>Victoria, Australia · Fixed reference area</small></div>
              <div><span>TIME ZONE</span><strong>Australia / Melbourne</strong><small>Dates and times use local Melbourne time</small></div>
              <div><span>APPLICATION VERSION</span><strong>V1 redesign preview</strong><small>Development build · Not a safety authority</small></div>
            </div>
          </section>
          <section className="panel settings-sources">
            <div className="panel-heading"><div><h3>Data sources</h3><p>Open the original source for the latest official information.</p></div><ExternalLink size={20}/></div>
            <div className="settings-source-list">
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer"><span><Cloud size={17}/> Weather & forecast</span><strong>Open-Meteo <ExternalLink size={13}/></strong></a>
              <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer"><span><CloudRain size={17}/> Rain radar</span><strong>RainViewer <ExternalLink size={13}/></strong></a>
              <a href="https://www.bom.gov.au/vic/" target="_blank" rel="noreferrer"><span><ShieldAlert size={17}/> Official warnings</span><strong>Bureau of Meteorology <ExternalLink size={13}/></strong></a>
              <a href="https://www.epa.vic.gov.au/check-air-and-water-quality?site=water%7CElwood&tab=map" target="_blank" rel="noreferrer"><span><FlaskConical size={17}/> Water quality</span><strong>EPA Victoria <ExternalLink size={13}/></strong></a>
              <a href="https://beachsafe.org.au/beach/vic/port-phillip/elwood/elwood" target="_blank" rel="noreferrer"><span><Waves size={17}/> Beach information</span><strong>BeachSafe <ExternalLink size={13}/></strong></a>
            </div>
          </section>
           
        </section> : section === 'Weather' ? <section className="weather-page">
          <div className="section-head"><div><h2>Current weather</h2><p>{live ? `Model time · ${formatUpdatedAt(live.observedAt)} · ${live.sourceName}` : 'Waiting for the latest model data'}</p></div><button className="outline-button" onClick={() => void refreshWeather()} disabled={weatherLoading}><RefreshCw size={14} className={weatherLoading ? 'spinning' : ''}/>{weatherLoading ? 'Refreshing' : 'Refresh weather'}</button></div>
          <div className="metrics-grid">
            <Metric icon={<Cloud size={19}/>} label="AIR TEMPERATURE" value={formatReading(live?.temperatureC)} unit="°C" note="Modelled air temperature" tone="blue"/>
            <Metric icon={<Activity size={19}/>} label="FEELS LIKE" value={formatReading(live?.apparentTemperatureC)} unit="°C" note="Modelled apparent temperature" tone="cyan"/>
            <Metric icon={<Wind size={19}/>} label="WIND SPEED" value={formatReading(live?.windSpeedKmh)} unit="km/h" note={live?.windDirection ? `Direction ${live.windDirection}` : 'Direction unavailable'} tone="purple"/>
            <Metric icon={<Wind size={19}/>} label="WIND GUSTS" value={formatReading(live?.windGustKmh)} unit="km/h" note="Modelled gust estimate" tone="teal"/>
            <Metric icon={<Droplets size={19}/>} label="PRECIPITATION · CURRENT HOUR" value={formatReading(live?.precipitationMm,1)} unit="mm" note="Not a daily rainfall total" tone="cyan"/>
            <Metric icon={<Activity size={19}/>} label="UV INDEX" value={formatReading(live?.uvIndex,1)} unit="" note="Modelled UV estimate" tone="purple"/>
            <Metric icon={<Droplets size={19}/>} label="HUMIDITY" value={formatReading(live?.humidityPercent)} unit="%" note="Modelled relative humidity" tone="blue"/>
            <Metric icon={<Gauge size={19}/>} label="PRESSURE" value={formatReading(live?.pressureHpa)} unit="hPa" note="Modelled surface pressure" tone="teal"/>
          </div>
          <section className="panel forecast-panel"><div className="panel-heading"><div><h3>Seven-day outlook</h3><p>Daily forecast for the Elwood reference point</p></div><CalendarDays size={20}/></div>{forecast.status === 'connected' ? <><div className="forecast-days">{forecast.days.map((day,index)=><div className="forecast-day" key={day.date}><div className="forecast-date">{index===0?'Today':new Date(day.date+'T12:00:00').toLocaleDateString('en-AU',{weekday:'short',timeZone:'Australia/Melbourne'})}<small>{new Date(day.date+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',timeZone:'Australia/Melbourne'})}</small></div><div className="forecast-condition">{weatherCodeLabel(day.weatherCode)}</div><div className="forecast-rain">{day.precipitationProbabilityPercent===null?'—':day.precipitationProbabilityPercent+'%'}<small>Rain chance</small></div><div className="forecast-temp"><strong>{formatReading(day.maxC)}°</strong><span>{formatReading(day.minC)}°</span></div></div>)}</div><p className="forecast-disclaimer">{forecast.qualityNote}</p></> : <div className="forecast-empty"><div className="weather-art"><Cloud size={38}/></div><strong>Forecast unavailable</strong><span>{forecast.message}</span></div>}<div className="panel-footer"><span>Source: {forecast.status==='connected'?forecast.sourceName:'Open-Meteo'}</span><span className="muted-tag">{forecast.status==='connected'?'CONNECTED':'NO DATA'}</span></div></section>
        </section> : section === 'Water quality' ? <section className="epa-page">
          <section className="panel epa-hero">
            <div className="panel-heading"><div><span className="epa-eyebrow">OFFICIAL WATER QUALITY SOURCE</span><h3>EPA Victoria · Beach Report</h3><p>Recreational water quality for Elwood Beach and Port Phillip Bay</p></div><FlaskConical size={22}/></div>
            <div className="epa-status-block"><div className="epa-status-icon"><Droplets size={27}/></div><div><span className="epa-status-label">LIVE EPA FORECAST</span><strong>Check the latest EPA assessment</strong><p>EPA's Beach Report forecast is not currently available through a public developer API, so this dashboard won't display an unverified or outdated rating.</p></div></div>
            <a className="epa-primary-link" href="https://www.epa.vic.gov.au/check-air-and-water-quality?site=water%7CElwood&tab=map" target="_blank" rel="noreferrer">Open EPA Victoria water quality <ExternalLink size={15}/></a>
            <div className="epa-meta-grid"><div><span>FORECAST SCHEDULE</span><strong>10:00 am and 3:00 pm</strong><small>EPA says forecasts are issued twice daily.</small></div><div><span>AREA COVERAGE</span><strong>36 Port Phillip Bay beaches</strong><small>Includes Elwood Beach.</small></div></div>
          </section>
          <section className="panel epa-info-panel">
            <div className="panel-heading"><div><h3>Understanding EPA ratings</h3><p>Use the official rating and its advice, not an estimate.</p></div><Waves size={20}/></div>
            <div className="epa-rating-list"><div><i className="epa-good"/> <div><strong>Good</strong><span>Generally suitable for swimming, subject to local conditions and official advice.</span></div></div><div><i className="epa-fair"/> <div><strong>Fair</strong><span>Usually follows rainfall; stormwater pollution may be present.</span></div></div><div><i className="epa-poor"/> <div><strong>Poor</strong><span>Avoid contact with the water.</span></div></div></div>
             
            <div className="panel-footer"><span>Source: Environment Protection Authority Victoria</span><a href="https://www.epa.vic.gov.au/how-we-monitor-water-quality" target="_blank" rel="noreferrer">How EPA monitors water <ExternalLink size={12}/></a></div>
          </section>
        </section> : section === 'Patrol roster' ? <PatrolRoster now={localNow}/> : section === 'Patrol signage' ? <PatrolSignage forecast={forecast}/> : section === 'Beach conditions' ? <section className="beach-conditions-page">
          <section className="panel beach-conditions-hero">
            <div className="panel-heading"><div><span className="beach-eyebrow">ELWOOD BEACH · PORT PHILLIP BAY</span><h3>Beach conditions overview</h3><p>Weather model readings alongside official beach information</p></div><Waves size={22}/></div>
            <div className="beach-live-strip"><span className={live ? 'beach-data-dot connected' : 'beach-data-dot'}/><div><strong>{live ? 'WEATHER MODEL CONNECTED' : 'WEATHER DATA UNAVAILABLE'}</strong><small>{live ? `Updated/model time: ${formatUpdatedAt(live.observedAt)} · ${live.sourceName}` : 'Current wind and weather readings are not available.'}</small></div></div>
            <div className="beach-metrics">
              <div><Wind size={18}/><span>WIND SPEED</span><strong>{live ? `${formatReading(live.windSpeedKmh)} km/h` : '—'}</strong><small>{live?.windDirection ? live.windDirection : 'Direction unavailable'}</small></div>
              <div><Activity size={18}/><span>WIND GUSTS</span><strong>{live ? `${formatReading(live.windGustKmh)} km/h` : '—'}</strong><small>Modelled gust estimate</small></div>
              <div><Activity size={18}/><span>UV INDEX</span><strong>{live?.uvIndex != null ? formatReading(live.uvIndex, 1) : '—'}</strong><small>Modelled UV index</small></div>
              <div><Cloud size={18}/><span>AIR TEMPERATURE</span><strong>{live ? `${formatReading(live.temperatureC)}°C` : '—'}</strong><small>Modelled air temperature</small></div>
              <div><Droplets size={18}/><span>RAIN · CURRENT HOUR</span><strong>{live ? `${formatReading(live.precipitationMm, 1)} mm` : '—'}</strong><small>Modelled precipitation</small></div>
            </div>
            <p className="beach-data-note">Open-Meteo model grid data · local conditions may vary along the beach.</p>
          </section>
          <div className="beach-conditions-grid">
            <section className="panel beach-official-panel">
              <div className="panel-heading"><div><h3>Official beach status</h3><p>Patrol information, beach hazards and hazard rating</p></div><ShieldAlert size={20}/></div>
              <div className="beach-official-status"><div className="beach-official-icon"><ShieldAlert size={23}/></div><div><strong>Check BeachSafe before entering the water</strong><span>Use the live Elwood Beach page for current patrol information, flags, hazards and the general hazard rating.</span></div></div>
              <a className="beach-primary-link" href="https://beachsafe.org.au/beach/vic/port-phillip/elwood/elwood" target="_blank" rel="noreferrer">Open Elwood Beach on BeachSafe <ExternalLink size={15}/></a>
               
            </section>
            <section className="panel beach-marine-panel">
              <div className="panel-heading"><div><h3>Marine conditions</h3><p>Wave, swell and tide information</p></div><Waves size={20}/></div>
              <div className="beach-marine-toolbar"><span className={marine.status === 'connected' ? 'warning-feed-status connected' : 'warning-feed-status'}>{marine.status === 'connected' ? 'MARINE MODEL CONNECTED' : 'MARINE DATA UNAVAILABLE'}</span><button className="outline-button" onClick={() => void refreshMarine()} disabled={marineLoading}><RefreshCw size={13} className={marineLoading ? 'spinning' : ''}/>{marineLoading ? 'Checking' : 'Refresh'}</button></div>
              {marine.status === 'connected' ? <div className="beach-marine-values">
                <div><Waves size={16}/><span>Significant wave height</span><strong>{formatReading(marine.data.waveHeightM, 1)} m</strong></div>
                <div><Compass size={16}/><span>Wave direction</span><strong>{compassFromDegrees(marine.data.waveDirectionDeg)}{marine.data.waveDirectionDeg !== null ? ` · ${Math.round(marine.data.waveDirectionDeg)}°` : ''}</strong></div>
                <div><Activity size={16}/><span>Wave period</span><strong>{formatReading(marine.data.wavePeriodS, 0)} s</strong></div>
                <div><Waves size={16}/><span>Swell height</span><strong>{formatReading(marine.data.swellHeightM, 1)} m</strong></div>
                <div><Compass size={16}/><span>Swell direction</span><strong>{compassFromDegrees(marine.data.swellDirectionDeg)}{marine.data.swellDirectionDeg !== null ? ` · ${Math.round(marine.data.swellDirectionDeg)}°` : ''}</strong></div>
                <div><Gauge size={16}/><span>Swell period</span><strong>{formatReading(marine.data.swellPeriodS, 0)} s</strong></div>
                <div><Droplets size={16}/><span>Sea surface temperature</span><strong>{formatReading(marine.data.seaSurfaceTempC, 1)}°C</strong></div>
                <div><Gauge size={16}/><span>Modelled sea level · MSL</span><strong>{formatReading(marine.data.seaLevelMslM, 2)} m</strong></div>
              </div> : <div className="beach-marine-error"><AlertTriangle size={17}/><span>{marine.message}. Refresh to try again.</span></div>}
              <p className="beach-small-note">{marine.status === 'connected' ? `Model time: ${marine.data.modelTime} · ${marine.data.sourceName}. ${marine.data.qualityNote}` : 'Marine forecast data has not loaded. No values are invented.'}</p>
            </section>
          </div>
          <section className="panel beach-hazards-panel">
            <div className="panel-heading"><div><h3>Elwood beach hazards</h3><p>General hazards identified in the official BeachSafe beach profile</p></div><AlertTriangle size={20}/></div>
            <div className="beach-hazard-cards"><div><Waves size={19}/><strong>Topographic rips</strong><span>Sandbanks and channels can create changing water movement.</span></div><div><Wind size={19}/><strong>Winds</strong><span>Wind direction and strength can affect surface conditions and activities on the water.</span></div></div>
            <div className="beach-safety-footer"><strong>Important:</strong> This is general beach information, not a live hazard report or a declaration that the beach is safe. Conditions change. Check the flags, signs, BeachSafe and local lifesavers before entering the water.
              <div className="beach-source-links"><a href="https://lsv.com.au/" target="_blank" rel="noreferrer">Life Saving Victoria <ExternalLink size={12}/></a><a href="https://www.police.vic.gov.au/beach-and-waterways-safety" target="_blank" rel="noreferrer">Victorian beach safety advice <ExternalLink size={12}/></a></div>
            </div>
          </section>
        </section> : section === 'AI assistant' ? <section className="assistant-panel">
            <div className="assistant-intro">
              <div className="assistant-icon"><Bot size={27}/></div>
              <div className="assistant-title-copy"><span className="eyebrow">ELWOOD BEACH · PATROL INTELLIGENCE</span><h2>Patrol Intelligence Assistant</h2><p>Generate operational reports from the latest information loaded in Life Saving Weather.</p></div>
              <span className="assistant-mode">FREE · NO AI API</span>
            </div>
            <div className="assistant-data-strip"><span className={weather.status === 'connected' ? 'assistant-data-dot connected' : 'assistant-data-dot'}/><span>Weather {weather.status === 'connected' ? 'connected' : 'unavailable'}</span><span className={marine.status === 'connected' ? 'assistant-data-dot connected' : 'assistant-data-dot'}/><span>Marine {marine.status === 'connected' ? 'connected' : 'unavailable'}</span><span className={warnings.status === 'connected' ? 'assistant-data-dot connected' : 'assistant-data-dot'}/><span>BOM warnings {warnings.status === 'connected' ? 'connected' : 'unavailable'}</span></div>
            <div className="assistant-chat-log" aria-live="polite">
              {assistantMessages.map(message => <article className={message.role === 'user' ? 'assistant-message user' : 'assistant-message bot'} key={message.id}>
                {message.role === 'assistant' && <Bot size={17}/>}
                <div className="assistant-message-content"><p>{message.text}</p>{message.sources?.length ? <div className="assistant-message-sources">{message.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}<ExternalLink size={11}/></a>)}</div> : null}</div>
              </article>)}
            </div>
            <div className="assistant-suggestions assistant-operations">
              <div className="assistant-operations-heading"><span>OPERATIONS REPORTS</span><small>Select a report to generate from the latest loaded dashboard data.</small></div>
              <div className="assistant-action-grid">
                <button type="button" onClick={() => sendAssistantQuestion('Give me a patrol briefing')}><strong><Flag size={16}/> Patrol briefing</strong><small>Combined weather, marine, warnings and next patrol</small></button>
                <button type="button" onClick={() => sendAssistantQuestion('What is the weather today?')}><strong><Cloud size={16}/> Weather report</strong><small>Current readings and today's forecast</small></button>
                <button type="button" onClick={() => sendAssistantQuestion('What are the marine conditions?')}><strong><Waves size={16}/> Marine report</strong><small>Wave and swell model information</small></button>
                <button type="button" onClick={() => sendAssistantQuestion('Are there any Victorian warnings?')}><strong><ShieldAlert size={16}/> Warning report</strong><small>Latest available BOM warning feed</small></button>
                <button type="button" onClick={() => sendAssistantQuestion('When is the next patrol?')}><strong><CalendarDays size={16}/> Patrol schedule</strong><small>Next date, team and countdown</small></button>
                <button type="button" onClick={() => sendAssistantQuestion('What is the EPA water quality status?')}><strong><Droplets size={16}/> Water quality</strong><small>EPA source status and official report link</small></button>
              </div>
            </div>
            <div className="assistant-footer-actions"><span>Rule-based reports · no AI subscription or API key.</span><button type="button" onClick={() => { void refreshWeather(); void loadWeatherForecast().then(setForecast); void refreshWarnings(); void refreshMarine() }}><RefreshCw size={13}/> Refresh all data</button></div>
            <p className="assistant-operational-note">Information support only. This assistant does not assess whether a beach is safe or replace flags, local observation, patrol procedures or official emergency advice.</p>
          </section>: section === 'Warnings' ? <section className="panel official-warnings-panel">
          <div className="panel-heading"><div><h3>Victorian weather warnings</h3><p>Latest available information from the Bureau of Meteorology</p></div><ShieldAlert size={20}/></div>
          <div className="warning-toolbar"><span className={warnings.status === 'connected' ? 'warning-feed-status connected' : 'warning-feed-status'}>{warnings.status === 'connected' ? 'FEED CONNECTED' : 'FEED UNAVAILABLE'}</span><button className="outline-button" onClick={() => void refreshWarnings()} disabled={warningsLoading}><RefreshCw size={14} className={warningsLoading ? 'spinning' : ''}/>{warningsLoading ? 'Checking' : 'Refresh warnings'}</button></div>
          {warnings.status === 'connected' ? <><p className="warning-advisory">{warnings.advisory}</p>{warnings.warnings.length ? <div className="warning-list">{warnings.warnings.map((warning, index) => <article className="warning-item" key={warning.link + index}><div><strong>{warning.title}</strong><small>{warning.issuedAt ? 'Issued/updated ' + formatUpdatedAt(warning.issuedAt) : 'Issue time not supplied in feed'}</small></div><a href={warning.link} target="_blank" rel="noreferrer">Read official warning <ExternalLink size={13}/></a></article>)}</div> : <div className="warnings-empty"><ShieldAlert size={25}/><strong>No warnings are listed in the latest feed.</strong><span>This is not an all-clear. Check the official BOM and VicEmergency pages for the latest situation.</span></div>}<p className="warning-updated">Feed checked: {formatUpdatedAt(warnings.feedUpdatedAt)}</p></> : <div className="warnings-empty"><AlertTriangle size={25}/><strong>Warnings feed unavailable</strong><span>{warnings.message}. Use the official links below instead.</span></div>}
          <div className="official-links"><a href="https://www.bom.gov.au/vic/" target="_blank" rel="noreferrer">BOM Victoria warnings <ExternalLink size={13}/></a><a href="https://emergency.vic.gov.au/respond/" target="_blank" rel="noreferrer">VicEmergency <ExternalLink size={13}/></a></div>
        </section> : section === 'Rainfall & radar' ? <section className="panel radar-page-panel">
          <div className="panel-heading"><div><h3>Elwood rainfall radar</h3><p>Interactive precipitation map centred on Elwood, Victoria</p></div><CloudRain size={20}/></div>
          <RadarViewer />
          <p className="radar-disclaimer">Radar imagery: recent observed precipitation · not a forecast.</p>
        </section> : <>
          <section className="patrol-command">
            <div className="patrol-command-top">
              <div className="patrol-command-brand"><span className="patrol-flag-mark"><Flag size={23}/></span><div><span>ELWOOD BEACH</span><strong>PATROL OPERATIONS</strong></div></div>
              <div className="patrol-command-date"><span>LOCAL TIME · MELBOURNE</span><strong>{localNow.toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Melbourne'})}</strong><small>{localNow.toLocaleTimeString('en-AU',{hour:'2-digit',minute:'2-digit',timeZone:'Australia/Melbourne'})}</small></div>
            </div>
            <div className="patrol-command-bottom">
              <div className="patrol-schedule-block"><span className="patrol-kicker">SEASONAL PATROL SCHEDULE</span><strong>{patrolHoursFor(melbourneDateKey())}</strong><small>{melbourneDateKey() >= '2026-11-14' && melbourneDateKey() <= '2026-12-24' ? 'Pre-peak period' : melbourneDateKey() >= '2026-12-25' && melbourneDateKey() <= '2027-02-21' ? 'Peak period' : melbourneDateKey() >= '2027-02-22' && melbourneDateKey() <= '2027-04-11' ? 'Post-peak period' : 'Outside the configured patrol season'}</small></div>
              <div className="patrol-command-note"><ShieldAlert size={19}/><span>Check the club roster, beach flags and local conditions for the actual patrol status. This dashboard displays scheduled hours only.</span></div>
            </div>
          </section>
          <div className="patrol-quick-actions">
            <button onClick={()=>setSection('Beach conditions')}><Waves size={17}/><span>Beach conditions</span><ArrowUpRight size={14}/></button>
            <button onClick={()=>setSection('Warnings')}><ShieldAlert size={17}/><span>Warnings</span><ArrowUpRight size={14}/></button>
            <button onClick={()=>setSection('Water quality')}><Droplets size={17}/><span>Water quality</span><ArrowUpRight size={14}/></button>
            <button onClick={()=>setSection('Patrol signage')}><ClipboardList size={17}/><span>Patrol signage</span><ArrowUpRight size={14}/></button>
          </div>
          <section className="section-head"><div><h2>Conditions snapshot</h2><p>{live ? `Latest model data · ${live.stationName}` : "Modelled conditions appear when the weather service is available"}</p></div><div className="section-actions"><a className="outline-button" href="https://www.bom.gov.au/catalogue/data-feeds.shtml" target="_blank" rel="noreferrer">BOM data services <ExternalLink size={13}/></a><button className="outline-button" onClick={()=>setSection('Weather')}><Compass size={15}/> View conditions</button></div></section>
          <div className="metrics-grid">
            <Metric icon={<Cloud size={19}/>} label="AIR TEMPERATURE" value={formatReading(live?.temperatureC)} unit="°C" note={live ? `Model time ${formatUpdatedAt(live.observedAt)}` : "Awaiting weather model data"} tone="blue"/>
            <Metric icon={<Droplets size={19}/>} label="PRECIPITATION · CURRENT HOUR" value={formatReading(live?.precipitationMm, 1)} unit="mm" note={live ? "Modelled precipitation for current hour" : "Awaiting model data"} tone="cyan"/>
            <Metric icon={<Wind size={19}/>} label="WIND SPEED" value={formatReading(live?.windSpeedKmh)} unit="km/h" note={live?.windDirection ? `Direction ${live.windDirection}` : "Awaiting model data"} tone="purple"/>
            <Metric icon={<Waves size={19}/>} label="WIND GUSTS" value={formatReading(live?.windGustKmh)} unit="km/h" note={live ? "Modelled current wind gusts" : "Awaiting model data"} tone="teal"/>
          </div>
          <div className="dashboard-grid">
            <section className="panel forecast-panel"><div className="panel-heading"><div><h3>7-day weather outlook</h3><p>Elwood Beach · Model grid point</p></div><Cloud size={20}/></div>{forecast.status === 'connected' ? <><div className="forecast-days">{forecast.days.map((day, index) => <div className="forecast-day" key={day.date}><div className="forecast-date">{index === 0 ? 'Today' : new Date(day.date + 'T12:00:00').toLocaleDateString('en-AU',{weekday:'short',timeZone:'Australia/Melbourne'})}<small>{new Date(day.date + 'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',timeZone:'Australia/Melbourne'})}</small></div><div className="forecast-condition">{weatherCodeLabel(day.weatherCode)}</div><div className="forecast-rain">{day.precipitationProbabilityPercent === null ? '—' : day.precipitationProbabilityPercent + '%'}<small>Rain chance</small></div><div className="forecast-temp"><strong>{formatReading(day.maxC)}°</strong><span>{formatReading(day.minC)}°</span></div></div>)}</div><p className="forecast-disclaimer">{forecast.qualityNote}</p></> : <div className="forecast-empty"><div className="weather-art"><Cloud size={38}/></div><strong>Forecast unavailable</strong><span>{forecast.message}</span></div>}<div className="panel-footer"><span>Source: {forecast.status === 'connected' ? forecast.sourceName : 'Open-Meteo'}</span><span className="muted-tag">{forecast.status === 'connected' ? 'CONNECTED' : 'NO DATA'}</span></div></section>
            <section className="panel water-panel"><div className="panel-heading"><div><h3>Beach water quality</h3><p>EPA Victoria · Elwood Beach</p></div><FlaskConical size={20}/></div><div className="water-status"><div className="water-icon"><Droplets size={25}/></div><div><strong>Check latest EPA forecast</strong><span>Live rating is available from EPA Victoria</span></div></div><div className="quality-note"><AlertTriangle size={16}/><span>EPA does not currently provide a public API for Beach Report forecasts. We won't show a stale rating as current.</span></div><button className="epa-card-button" onClick={()=>setSection('Water quality')}>View EPA water quality <ArrowUpRight size={14}/></button><div className="panel-footer"><span>Source: EPA Victoria</span><span className="muted-tag">OFFICIAL LINK</span></div></section>
            <section className="panel marine-summary-panel"><div className="panel-heading"><div><h3>Marine conditions</h3><p>Open-Meteo Marine · Elwood sea grid</p></div><Waves size={20}/></div>{marine.status === 'connected' ? <div className="marine-summary-grid"><div><span>WAVE HEIGHT</span><strong>{formatReading(marine.data.waveHeightM,1)} m</strong></div><div><span>SWELL HEIGHT</span><strong>{formatReading(marine.data.swellHeightM,1)} m</strong></div><div><span>SEA TEMPERATURE</span><strong>{formatReading(marine.data.seaSurfaceTempC,1)}°C</strong></div><div><span>WAVE PERIOD</span><strong>{formatReading(marine.data.wavePeriodS,0)} s</strong></div></div> : <div className="forecast-empty"><Waves size={30}/><strong>Marine data unavailable</strong><span>{marine.message}</span></div>}<div className="panel-footer"><span>{marine.status === 'connected' ? `Model time ${marine.data.modelTime}` : 'No marine readings available'}</span><button className="text-action" onClick={()=>setSection('Beach conditions')}>View details <ArrowUpRight size={13}/></button></div></section>
            <section className="panel radar-summary-panel"><div className="panel-heading"><div><h3>Rainfall radar</h3><p>Recent precipitation around Elwood</p></div><CloudRain size={20}/></div><div className="radar-summary-art"><CloudRain size={34}/><span>Interactive radar map</span><small>Recent radar imagery · Not a forecast</small></div><div className="panel-footer"><span>Source: RainViewer</span><button className="text-action" onClick={()=>setSection('Rainfall & radar')}>Open radar <ArrowUpRight size={13}/></button></div></section>
          </div>
          <section className="alert-strip"><div className="alert-symbol"><ShieldAlert size={20}/></div><div><strong>Victorian warnings</strong><span>{warnings.status === 'connected' ? warnings.warnings.length ? `${warnings.warnings.length} warning item(s) listed in the latest feed. Check the official warning details.` : 'No warning items are listed in the latest feed. This is not an all-clear.' : 'The warnings feed is currently unavailable. Check BOM and VicEmergency directly.'}</span></div><button onClick={()=>setSection('Warnings')}>View warnings <ArrowUpRight size={15}/></button></section>
        </>}
        <footer className="footer"><span>© 2026 Life Saving Weather</span><span>Coastal awareness for Elwood, Victoria</span><span>V1 redesign preview</span></footer>
      </div>
    </main>
  </div>
}



type AssistantSource = { label: string; url: string }
type AssistantMessage = { id: number; role: 'user' | 'assistant'; text: string; sources?: AssistantSource[] }
type AssistantReply = { text: string; sources: AssistantSource[] }

function buildAssistantReply(
  question: string,
  weather: WeatherResult,
  forecast: ForecastResult,
  marine: MarineResult,
  warnings: WarningsResult,
  now: Date,
): AssistantReply {
  const q = question.toLowerCase()
  const sources: AssistantSource[] = []
  const addSource = (label: string, url: string) => { if (!sources.some(source => source.url === url)) sources.push({ label, url }) }
  const weatherData = weather.status === 'connected' ? weather.data : null
  const marineData = marine.status === 'connected' ? marine.data : null
  const forecastToday = forecast.status === 'connected' ? forecast.days[0] : null
  const nextPatrol = patrolEntries.find(entry => entry.date >= melbourneDateKey(now))
  const dateLabel = (value: string) => new Date(value + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Melbourne' })
  const value = (number: number | null | undefined, unit = '', digits = 0) => number == null ? 'Unavailable' : formatReading(number, digits) + unit
  const weatherLines = () => {
    if (!weatherData) return ['Current weather model data is unavailable. Refresh the dashboard or check the Bureau of Meteorology.']
    addSource('Open-Meteo weather data', weatherData.sourceUrl)
    return [
      'Air temperature: ' + value(weatherData.temperatureC, ' °C'),
      'Feels like: ' + value(weatherData.apparentTemperatureC, ' °C'),
      'Wind: ' + value(weatherData.windSpeedKmh, ' km/h') + (weatherData.windDirection ? ' from ' + weatherData.windDirection : ''),
      'Wind gusts: ' + value(weatherData.windGustKmh, ' km/h'),
      'UV index: ' + value(weatherData.uvIndex, '', 1),
      'Precipitation this hour: ' + value(weatherData.precipitationMm, ' mm', 1),
      'Model time: ' + formatUpdatedAt(weatherData.observedAt),
    ]
  }
  const marineLines = () => {
    if (!marineData) return ['Marine model data is unavailable. Check BeachSafe and local observations for current beach information.']
    addSource('Open-Meteo Marine model', marineData.sourceUrl)
    return [
      'Significant wave height: ' + value(marineData.waveHeightM, ' m', 2),
      'Wave direction: ' + (marineData.waveDirectionDeg == null ? 'Unavailable' : compassFromDegrees(marineData.waveDirectionDeg)),
      'Wave period: ' + value(marineData.wavePeriodS, ' s', 1),
      'Swell height: ' + value(marineData.swellHeightM, ' m', 2),
      'Swell direction: ' + (marineData.swellDirectionDeg == null ? 'Unavailable' : compassFromDegrees(marineData.swellDirectionDeg)),
      'Swell period: ' + value(marineData.swellPeriodS, ' s', 1),
      'Marine model time: ' + marineData.modelTime,
      'Sea-level model values are not tide predictions and must not be used for navigation.',
    ]
  }
  const warningLines = () => {
    addSource('BOM Victoria warnings', 'https://www.bom.gov.au/vic/')
    addSource('VicEmergency', 'https://emergency.vic.gov.au/respond/')
    if (warnings.status !== 'connected') return ['The Victorian warnings feed is unavailable. Check BOM and VicEmergency directly.']
    if (!warnings.warnings.length) return ['No warning items are listed in the latest BOM feed. This is not an all-clear. Check the official warning map and VicEmergency.']
    return warnings.warnings.slice(0, 8).map(item => {
      if (item.link) addSource('BOM warning: ' + item.title, item.link)
      return '• ' + item.title + (item.issuedAt ? ' · ' + formatUpdatedAt(item.issuedAt) : '')
    })
  }
  const rosterLines = () => {
    addSource('Patrol roster tab', window.location.origin)
    if (!nextPatrol) return ['There are no remaining patrol dates in the published 2026–27 roster.']
    return [
      'Next scheduled patrol: ' + dateLabel(nextPatrol.date),
      'Allocated team: Team ' + nextPatrol.team,
      'Countdown: ' + patrolCountdown(nextPatrol.date, now),
      nextPatrol.publicHoliday ? 'This date is marked as a public holiday.' : 'This date is not marked as a public holiday.',
      'The public roster contains team allocations only, not individual patroller details.',
    ]
  }

  let heading = ''
  let lines: string[] = []
  if (q.includes('brief') || q.includes('morning') || q.includes('snapshot') || q.includes('overview')) {
    heading = 'ELWOOD PATROL BRIEFING'
    lines = [
      'Generated ' + now.toLocaleString('en-AU', { timeZone: 'Australia/Melbourne' }) + ' (Melbourne time).',
      '',
      'WEATHER',
      ...weatherLines(),
      '',
      'MARINE MODEL',
      ...marineLines(),
      '',
      'VICTORIAN WARNINGS',
      ...warningLines(),
      '',
      'NEXT SCHEDULED PATROL',
      ...rosterLines(),
      '',
      'WATER QUALITY: No live EPA rating is integrated into this dashboard. Check the official EPA Beach Report before relying on a water-quality assessment.',
    ]
    addSource('EPA Victoria Beach Report · Elwood', 'https://www.epa.vic.gov.au/check-air-and-water-quality?site=water%7CElwood&tab=map')
    addSource('Elwood BeachSafe', 'https://beachsafe.org.au/beach/vic/port-phillip/elwood/elwood')
  } else if (q.includes('warning') || q.includes('bom') || q.includes('emergency')) {
    heading = 'VICTORIAN WARNINGS'
    lines = warningLines()
  } else if (q.includes('roster') || q.includes('next patrol') || q.includes('patrol date') || q.includes('team allocation')) {
    heading = 'PATROL ROSTER'
    lines = rosterLines()
  } else if (q.includes('marine') || q.includes('wave') || q.includes('swell') || q.includes('sea level')) {
    heading = 'MARINE CONDITIONS'
    lines = marineLines()
    lines.push('These are model estimates for a selected sea grid cell, not direct beach measurements.')
    addSource('Elwood BeachSafe', 'https://beachsafe.org.au/beach/vic/port-phillip/elwood/elwood')
  } else if (q.includes('water quality') || q.includes('epa') || q.includes('swimming water')) {
    heading = 'WATER QUALITY'
    lines = ['A live EPA water-quality rating is not currently connected to Life Saving Weather.', 'Open EPA Victoria’s official Elwood Beach report for the latest Good, Fair or Poor assessment.', 'Do not infer a water-quality rating from rainfall or weather data alone.']
    addSource('EPA Victoria Beach Report · Elwood', 'https://www.epa.vic.gov.au/check-air-and-water-quality?site=water%7CElwood&tab=map')
  } else if (q.includes('rain') || q.includes('radar')) {
    heading = 'RAINFALL & RADAR'
    lines = weatherData ? ['Modelled precipitation for the current hour: ' + value(weatherData.precipitationMm, ' mm', 1), 'This is not a daily rainfall total. Radar imagery shows recent observed precipitation, not a forecast.'] : ['Current-hour precipitation data is unavailable.', 'Open the radar page for the latest available radar imagery.']
    addSource('RainViewer radar', 'https://www.rainviewer.com/')
    addSource('Open-Meteo weather data', 'https://open-meteo.com/')
  } else if (q.includes('weather') || q.includes('wind') || q.includes('uv') || q.includes('temperature') || q.includes('forecast')) {
    heading = 'ELWOOD WEATHER'
    lines = weatherLines()
    if (forecastToday) {
      lines.push('', 'TODAY’S FORECAST', 'Conditions: ' + weatherCodeLabel(forecastToday.weatherCode), 'Maximum / minimum: ' + value(forecastToday.maxC, ' °C') + ' / ' + value(forecastToday.minC, ' °C'), 'Rain probability: ' + value(forecastToday.precipitationProbabilityPercent, '%'), 'Maximum wind: ' + value(forecastToday.windMaxKmh, ' km/h'), 'Maximum UV: ' + value(forecastToday.maxUV, '', 1))
      addSource('Open-Meteo seven-day forecast', 'https://open-meteo.com/')
    } else lines.push('', 'The seven-day forecast is currently unavailable.')
  } else {
    heading = 'WHAT I CAN HELP WITH'
    lines = ['Try asking me about:', '• Today’s Elwood weather and forecast', '• Wind, UV and rainfall', '• Waves and swell model data', '• Current Victorian BOM warning feed', '• Next patrol date and team allocation', '• EPA water-quality information', '• A combined patrol briefing', '', 'I use fixed rules and the dashboard data. I do not generate open-ended AI answers.']
  }

  lines.push('', 'Operational note: this is an information summary, not a beach safety assessment. Follow local observation, club procedures, flags and official emergency advice.')
  return { text: heading + '\n' + lines.join('\n'), sources }
}

type PatrolEntry = { date: string; team: number; publicHoliday?: boolean }
const patrolEntries: PatrolEntry[] = [
  { date: '2026-11-14', team: 1 }, { date: '2026-11-15', team: 2 },
  { date: '2026-11-21', team: 3 }, { date: '2026-11-22', team: 4 },
  { date: '2026-11-28', team: 1 }, { date: '2026-11-29', team: 5 },
  { date: '2026-12-05', team: 3 }, { date: '2026-12-06', team: 2 },
  { date: '2026-12-12', team: 5 }, { date: '2026-12-13', team: 4 },
  { date: '2026-12-19', team: 1 }, { date: '2026-12-20', team: 2 },
  { date: '2026-12-26', team: 3 }, { date: '2026-12-27', team: 4 },
  { date: '2026-12-28', team: 5, publicHoliday: true },
  { date: '2027-01-01', team: 1, publicHoliday: true }, { date: '2027-01-02', team: 3 },
  { date: '2027-01-03', team: 2 }, { date: '2027-01-09', team: 4 },
  { date: '2027-01-10', team: 5 }, { date: '2027-01-16', team: 1 },
  { date: '2027-01-17', team: 2 }, { date: '2027-01-23', team: 3 },
  { date: '2027-01-24', team: 4 }, { date: '2027-01-26', team: 5, publicHoliday: true },
  { date: '2027-01-30', team: 1 }, { date: '2027-01-31', team: 2 },
  { date: '2027-02-06', team: 3 }, { date: '2027-02-07', team: 5 },
  { date: '2027-02-13', team: 1 }, { date: '2027-02-14', team: 4 },
  { date: '2027-02-20', team: 3 }, { date: '2027-02-21', team: 2 },
  { date: '2027-02-27', team: 5 }, { date: '2027-02-28', team: 4 },
  { date: '2027-03-06', team: 1 }, { date: '2027-03-07', team: 3 },
  { date: '2027-03-08', team: 2, publicHoliday: true }, { date: '2027-03-13', team: 5 },
  { date: '2027-03-14', team: 4 }, { date: '2027-03-20', team: 1 },
  { date: '2027-03-21', team: 5 }, { date: '2027-03-26', team: 3, publicHoliday: true },
  { date: '2027-03-27', team: 4 }, { date: '2027-03-28', team: 1 },
  { date: '2027-03-29', team: 2, publicHoliday: true },
  { date: '2027-04-03', team: 3 }, { date: '2027-04-04', team: 2 },
  { date: '2027-04-10', team: 1 }, { date: '2027-04-11', team: 5 },
  { date: '2027-04-25', team: 4, publicHoliday: true },
]
function PatrolRoster({ now }: { now: Date }) {
  const today = melbourneDateKey(now)
  const nextPatrol = patrolEntries.find(entry => entry.date >= today)
  const months = ['November 2026', 'December 2026', 'January 2027', 'February 2027', 'March 2027', 'April 2027']
  return <section className="panel patrol-roster-panel">
    <div className="panel-heading"><div><span className="patrol-kicker">2026–27 PATROL SEASON</span><h3>Patrol roster</h3><p>Team allocation calendar · Elwood Beach</p></div><CalendarDays size={20}/></div>
    {nextPatrol ? <div className="next-patrol-banner"><div><span>NEXT SCHEDULED PATROL</span><strong>{new Date(nextPatrol.date + 'T12:00:00').toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Melbourne'})}</strong></div><b>TEAM {nextPatrol.team}</b>{nextPatrol.publicHoliday && <i>PUBLIC HOLIDAY</i>}<small className="next-patrol-countdown">{patrolCountdown(nextPatrol.date, now)}</small></div> : <div className="next-patrol-banner"><div><span>NEXT SCHEDULED PATROL</span><strong>No remaining dates in this season</strong></div></div>}
    <div className="roster-legend"><span><i className="roster-team-dot"/> Team allocation</span><span><i className="roster-holiday-dot"/> Public holiday</span></div>
    <div className="roster-month-grid">{months.map(month => {
      const monthKey = month === 'November 2026' ? '2026-11' : month === 'December 2026' ? '2026-12' : month === 'January 2027' ? '2027-01' : month === 'February 2027' ? '2027-02' : month === 'March 2027' ? '2027-03' : '2027-04'
      const entries = patrolEntries.filter(entry => entry.date.startsWith(monthKey))
      return <div className="roster-month" key={month}><h4>{month}</h4><div className="roster-date-list">{entries.map(entry => <div className={entry.publicHoliday ? 'roster-date public-holiday' : 'roster-date'} key={entry.date}><span>{new Date(entry.date + 'T12:00:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short',timeZone:'Australia/Melbourne'})}</span><strong>Team {entry.team}</strong><small className="roster-countdown">{patrolCountdown(entry.date, now)}</small>{entry.publicHoliday && <i>Public holiday</i>}</div>)}</div></div>
    })}</div>
    <div className="roster-privacy-note"><ShieldAlert size={15}/><span>Public dashboard schedule only. Individual patroller names, qualifications and contact details are not displayed.</span></div>
  </section>
}


function patrolCountdown(date: string, now: Date): string {
  const [year, month, day] = date.split('-').map(Number)
  const localNoonAsUtc = Date.UTC(year, month - 1, day, 12, 0, 0)
  const offsetLabel = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', timeZoneName: 'shortOffset' }).formatToParts(new Date(localNoonAsUtc)).find(part => part.type === 'timeZoneName')?.value ?? 'GMT+11'
  const offsetMatch = offsetLabel.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/)
  const offsetMinutes = offsetMatch ? (offsetMatch[1] === '-' ? -1 : 1) * (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3] ?? 0)) : 660
  const patrolStart = localNoonAsUtc - offsetMinutes * 60_000
  const difference = patrolStart - now.getTime()
  const today = melbourneDateKey(now)
  if (date < today) return 'COMPLETED'
  if (date === today && difference <= 0) return 'PATROL TODAY'
  const seconds = Math.max(0, Math.floor(difference / 1000))
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  const clock = [hours, minutes, remainingSeconds].map(value => String(value).padStart(2, '0')).join(':')
  return date === today ? 'TODAY · ' + clock : days > 0 ? days + 'd · ' + clock : 'IN · ' + clock
}

function melbourneDateKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  return get('year') + '-' + get('month') + '-' + get('day')
}
function patrolHoursFor(date: string): string {
  if (date >= '2026-11-14' && date <= '2026-12-24') return '12:00 pm – 5:00 pm'
  if (date >= '2026-12-25' && date <= '2027-02-21') return '12:00 pm – 6:00 pm'
  if (date >= '2027-02-22' && date <= '2027-04-11') return '12:00 pm – 5:00 pm'
  return 'No scheduled patrol period'
}
function PatrolSignage({ forecast }: { forecast: ForecastResult }) {
  const [date, setDate] = useState(melbourneDateKey())
  const [created, setCreated] = useState(false)
  const [tides, setTides] = useState<TideResult>({ status: 'unavailable', message: 'Tide model has not loaded yet.' })
  const [tidesLoading, setTidesLoading] = useState(false)
  const day = forecast.status === 'connected' ? forecast.days.find(item => item.date === date) : undefined
  useEffect(() => {
    let active = true
    setTidesLoading(true)
    void loadTidePredictions(date).then(result => { if (active) { setTides(result); setTidesLoading(false) } })
    return () => { active = false }
  }, [date])
  const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Melbourne' })
  const tideText = (items: { time: string; heightM: number }[]) => items.map(item => {
    const time = new Date(item.time).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Australia/Melbourne' })
    return time + ' · ' + item.heightM.toFixed(2) + ' m'
  }).join(' / ')
  return <section className="patrol-signage-page">
    <section className="panel patrol-builder">
      <div className="panel-heading"><div><span className="beach-eyebrow">ELWOOD LIFE SAVING CLUB</span><h3>Patrol sign builder</h3><p>Build a daily patrol information sign using the latest available forecast and marine model.</p></div><ClipboardList size={22}/></div>
      <div className="patrol-controls">
        <label>Patrol date<input type="date" value={date} onChange={event => { setDate(event.target.value); setCreated(false) }}/></label>
      </div>
      <div className="patrol-tide-source"><Waves size={16}/><div><strong>{tidesLoading ? 'Loading tide estimates…' : tides.status === 'connected' ? 'Automatic tide estimates loaded' : 'Tide estimates unavailable'}</strong><span>{tides.status === 'connected' ? tides.qualityNote : tidesLoading ? 'Retrieving modelled sea-level data for the selected date.' : tides.message}</span></div><a href="https://www.bom.gov.au/australia/tides/" target="_blank" rel="noreferrer">Check official BOM tides <ExternalLink size={13}/></a></div>
      <div className="patrol-period-note"><CalendarDays size={16}/><span>Patrol hours for this date: <strong>{patrolHoursFor(date)}</strong></span></div>
      <button className="patrol-create-button" onClick={() => setCreated(true)}><ClipboardList size={17}/> Create the sign</button>
      {created && <p className="patrol-ready-note">Sign generated below. Review the model estimates and confirm conditions using official information before printing.</p>}
    </section>
    {created && <section className="patrol-sign-preview">
      <div className="patrol-sign-brand"><span>ELWOOD LIFE SAVING CLUB</span><strong>PATROL INFORMATION</strong></div>
      <div className="patrol-sign-date">{dateLabel}</div>
      <div className="patrol-sign-grid">
        <div><span>MAX TEMP</span><strong>{day?.maxC != null ? formatReading(day.maxC) + '°C' : 'Unavailable'}</strong></div>
        <div><span>MAX UV INDEX</span><strong>{day?.maxUV != null ? formatReading(day.maxUV, 1) : 'Unavailable'}</strong></div>
        <div><span>PATROL TIMES</span><strong>{patrolHoursFor(date)}</strong></div>
        <div><span>HIGH TIDES · MODEL ESTIMATE</span><strong>{tides.status === 'connected' ? tideText(tides.highTides) : 'Unavailable'}</strong></div>
        <div><span>LOW TIDES · MODEL ESTIMATE</span><strong>{tides.status === 'connected' ? tideText(tides.lowTides) : 'Unavailable'}</strong></div>
      </div>
      <div className="patrol-sign-footer"><span>Weather forecast: {forecast.status === 'connected' ? forecast.sourceName + ' · ' + formatUpdatedAt(forecast.updatedAt) : 'Unavailable'}</span><span>Tide source: {tides.status === 'connected' ? tides.sourceName : 'Unavailable'} · Verify official tide information.</span></div>
      <p className="patrol-sign-disclaimer">{tides.status === 'connected' ? tides.qualityNote : 'Tide estimates could not be loaded. Check official BOM tide predictions.'} UV is a forecast maximum for the selected date, not a live UV observation.</p>
      <div className="patrol-print-actions"><button className="patrol-create-button" onClick={() => window.print()}><Printer size={16}/> Print sign</button></div>
    </section>}
  </section>
}
type RadarFrame = { time: number; path: string }
type RadarApiResponse = { host: string; generated: number; radar?: { past?: RadarFrame[] } }
declare global { interface Window { L?: any } }

function RadarViewer() {
  const mapElement = useRef<HTMLDivElement | null>(null)
  const mapInstance = useRef<any>(null)
  const radarLayer = useRef<any>(null)
  const [frames, setFrames] = useState<RadarFrame[]>([])
  const [host, setHost] = useState('')
  const [selected, setSelected] = useState(0)
  const [loading, setLoading] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [mapReady, setMapReady] = useState(false)

  const refreshRadar = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' })
      if (!response.ok) throw new Error('Radar service returned an error')
      const data: RadarApiResponse = await response.json()
      const available = data.radar?.past ?? []
      if (!data.host || available.length === 0) throw new Error('No radar frames are currently available')
      setHost(data.host)
      setFrames(available)
      setSelected(available.length - 1)
      setUpdatedAt(data.generated * 1000)
      setError('')
    } catch {
      setError('Radar imagery is temporarily unavailable. Please try refreshing in a moment.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshRadar()
    const timer = window.setInterval(() => void refreshRadar(), 300000)
    return () => window.clearInterval(timer)
  }, [refreshRadar])

  useEffect(() => {
    let cancelled = false
    let map: any = null

    const initialiseMap = async () => {
      if (!mapElement.current) return
      if (!window.L) {
        await new Promise<void>((resolve, reject) => {
          const existing = document.querySelector<HTMLScriptElement>('script[data-leaflet-loader]')
          const script = existing ?? document.createElement('script')
          const timeout = window.setTimeout(() => reject(new Error('Map library timed out')), 12000)
          script.addEventListener('load', () => { window.clearTimeout(timeout); resolve() }, { once: true })
          script.addEventListener('error', () => { window.clearTimeout(timeout); reject(new Error('Map library failed to load')) }, { once: true })
          if (!existing) {
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
            script.async = true
            script.dataset.leafletLoader = 'true'
            document.head.appendChild(script)
          }
        })
      }
      if (cancelled || !mapElement.current || !window.L) return
      const L = window.L
      map = L.map(mapElement.current, { scrollWheelZoom: true }).setView([-37.88, 144.98], 8)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
      }).addTo(map)
      mapInstance.current = map
      setMapReady(true)
    }

    void initialiseMap().catch(() => {
      if (!cancelled) setError('The interactive map could not load. Check your connection and refresh the radar.')
    })

    return () => {
      cancelled = true
      if (map) map.remove()
      mapInstance.current = null
      radarLayer.current = null
      setMapReady(false)
    }
  }, [])

  useEffect(() => {
    const map = mapInstance.current
    const L = window.L
    const frame = frames[selected]
    if (!mapReady || !map || !L || !frame || !host) return
    if (radarLayer.current) map.removeLayer(radarLayer.current)
    radarLayer.current = L.tileLayer(`${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`, {
      opacity: 0.78,
      maxNativeZoom: 7,
      maxZoom: 12,
      attribution: 'Radar data &copy; <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">RainViewer</a>'
    }).addTo(map)
  }, [frames, host, selected, mapReady])

  useEffect(() => {
    if (!playing || frames.length < 2) return
    const timer = window.setInterval(() => setSelected(current => (current + 1) % frames.length), 900)
    return () => window.clearInterval(timer)
  }, [playing, frames.length])

  const frame = frames[selected]
  const frameTime = frame ? new Date(frame.time * 1000).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', timeZone: 'Australia/Melbourne' }) : 'Waiting for data'

  return <div className="radar-viewer">
    <div className="radar-map" ref={mapElement} aria-label="Interactive rainfall radar map centred on Elwood" />
    <div className="radar-controls">
      <div className="radar-control-top">
        <span className={frames.length ? 'radar-feed-status connected' : 'radar-feed-status'}>{loading ? 'UPDATING' : frames.length ? 'RADAR AVAILABLE' : 'NO RADAR DATA'}</span>
        <button className="outline-button" onClick={() => void refreshRadar()} disabled={loading}><RefreshCw size={13} className={loading ? 'spinning' : ''}/>{loading ? 'Updating' : 'Refresh'}</button>
      </div>
      <div className="radar-timeline-label"><span>Past radar</span><strong>{frameTime} Melbourne time</strong></div>
      <input className="radar-timeline" type="range" min="0" max={Math.max(0, frames.length - 1)} value={selected} disabled={!frames.length} onChange={event => { setPlaying(false); setSelected(Number(event.target.value)) }} aria-label="Radar time" />
      <div className="radar-playback">
        <button onClick={() => { setPlaying(false); setSelected(current => Math.max(0, current - 1)) }} disabled={!frames.length || selected === 0}>Previous</button>
        <button className="radar-play-button" onClick={() => setPlaying(value => !value)} disabled={frames.length < 2}>{playing ? 'Pause' : 'Play loop'}</button>
        <button onClick={() => { setPlaying(false); setSelected(current => Math.min(frames.length - 1, current + 1)) }} disabled={!frames.length || selected >= frames.length - 1}>Next</button>
      </div>
      <div className="radar-meta">
        <span>{frames.length ? `${frames.length} recent frames · 10-minute intervals` : error || 'Waiting for radar frames'}</span>
        <span>{updatedAt ? `Feed checked ${new Date(updatedAt).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', timeZone: 'Australia/Melbourne' })}` : ''}</span>
      </div>
      {error && <p className="radar-error">{error}</p>}
      {!window.L && <p className="radar-error">The map library did not load. Check your internet connection and refresh the page.</p>}
      <div className="radar-attribution">Map © OpenStreetMap contributors · Weather radar by <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">RainViewer</a></div>
    </div>
  </div>
}

function Metric({icon,label,value,unit,note,tone}:{icon:ReactNode;label:string;value:string;unit:string;note:string;tone:string}) {return <div className="metric-card"><div className="metric-top"><span className={'metric-icon '+tone}>{icon}</span><span>{label}</span></div><div className="metric-value">{value}<small>{unit}</small></div><div className="metric-note">{note}</div></div>}
export default App
