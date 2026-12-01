import { useState } from 'react'
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bot, Cloud, CloudDrizzle, CloudRain, Compass, Droplets, FlaskConical, Gauge, MapPin, Menu, MessageCircle, Search, Settings, ShieldAlert, Waves, Wind, X } from 'lucide-react'

type Section = 'Overview' | 'Weather' | 'Rainfall & radar' | 'Water quality' | 'Beach conditions' | 'Warnings' | 'AI assistant'
const nav: {label: Section; icon: typeof Cloud}[] = [
  { label: 'Overview', icon: Activity }, { label: 'Weather', icon: Cloud },
  { label: 'Rainfall & radar', icon: CloudRain }, { label: 'Water quality', icon: FlaskConical },
  { label: 'Beach conditions', icon: Waves }, { label: 'Warnings', icon: ShieldAlert },
  { label: 'AI assistant', icon: Bot },
]

function App() {
  const [section, setSection] = useState<Section>('Overview')
  const [mobileNav, setMobileNav] = useState(false)
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState(false)
  const [search, setSearch] = useState('')
  const title = section === 'Overview' ? 'Coastal overview' : section

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark"><Waves size={23}/></div><div><strong>LIFE SAVING</strong><span>WEATHER</span></div><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="location-switch"><MapPin size={15}/><div><small>MONITORING AREA</small><strong>Elwood, Victoria</strong></div><span className="chevron">⌄</span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={section === item.label ? 'nav-item active' : 'nav-item'} onClick={() => {setSection(item.label);setMobileNav(false)}}><Icon size={18}/><span>{item.label}</span>{item.label === 'Warnings' && <i className="nav-dot"/>}</button> })}</nav>
      <div className="sidebar-bottom"><div className="status-card"><span className="status-pulse"/><div><strong>System operational</strong><small>Data integrations pending</small></div></div><button className="nav-item settings" onClick={() => setSection('Overview')}><Settings size={18}/>Settings</button><div className="version">LIFE SAVING WEATHER <span>v0.1.0 · PREVIEW</span></div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div></div><div className="top-actions"><div className="search-box"><Search size={16}/><input placeholder="Search locations..." value={search} onChange={e=>setSearch(e.target.value)}/><kbd>⌘ K</kbd></div><button className="icon-button" aria-label="Alerts" onClick={()=>setSection('Warnings')}><AlertTriangle size={18}/><i/></button><div className="avatar">LS</div></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="live-dot"/> COASTAL MONITORING <span className="eyebrow-divider">/</span> PORT PHILLIP BAY</div><h1>{title}</h1><p>Weather, water and coastal intelligence for Elwood Beach.</p></div><div className="heading-date"><span>MONITORING LOCATION</span><strong><MapPin size={15}/> Elwood Beach, VIC</strong><small>Victoria, Australia</small></div></div>
        <div className="demo-banner"><AlertTriangle size={17}/><div><strong>Prototype preview</strong><span>Live data connections are not configured yet. All sample readings below are illustrative and must not be used for beach or patrol decisions.</span></div></div>
        {section === 'AI assistant' ? <section className="assistant-panel"><div className="assistant-intro"><div className="assistant-icon"><Bot size={27}/></div><div><span className="eyebrow">COASTAL INTELLIGENCE</span><h2>Ask Life Saving Weather</h2><p>Your coastal conditions assistant. Live data access will be enabled in a later development stage.</p></div></div><div className="chat-placeholder"><div className="bot-message"><Bot size={18}/><p>Hi! I can help explain weather forecasts, rainfall, EPA water quality reports and beach conditions once the official data sources are connected.</p></div>{asked && <div className="user-message">{question}</div>}</div><form className="ask-form" onSubmit={e=>{e.preventDefault();if(question.trim())setAsked(true)}}><input value={question} onChange={e=>{setQuestion(e.target.value);setAsked(false)}} placeholder="Ask about Elwood's coastal conditions..."/><button type="submit"><MessageCircle size={17}/> Send</button></form><small className="disclaimer">AI responses will be informational and will not replace official warnings or lifeguard instructions.</small></section> : <>
          <section className="section-head"><div><h2>Conditions snapshot</h2><p>Illustrative interface values · not live observations</p></div><button className="outline-button" onClick={()=>setSection('Weather')}><Compass size={15}/> View conditions</button></section>
          <div className="metrics-grid">
            <Metric icon={<Cloud size={19}/>} label="AIR TEMPERATURE" value="—" unit="°C" note="Awaiting BOM connection" tone="blue"/>
            <Metric icon={<Droplets size={19}/>} label="RAINFALL · 24 HRS" value="—" unit="mm" note="Awaiting rainfall data" tone="cyan"/>
            <Metric icon={<Wind size={19}/>} label="WIND SPEED" value="—" unit="km/h" note="Awaiting wind observations" tone="purple"/>
            <Metric icon={<Waves size={19}/>} label="WATER TEMPERATURE" value="—" unit="°C" note="Source data unavailable" tone="teal"/>
          </div>
          <div className="dashboard-grid">
            <section className="panel forecast-panel"><div className="panel-heading"><div><h3>Weather outlook</h3><p>Elwood Beach · forecast feed not connected</p></div><Cloud size={20}/></div><div className="forecast-empty"><div className="weather-art"><Cloud size={38}/></div><strong>Forecast data coming soon</strong><span>BOM forecast and observation integration is planned for the next milestone.</span></div><div className="panel-footer"><span>Source planned: Bureau of Meteorology</span><span className="muted-tag">NOT CONNECTED</span></div></section>
            <section className="panel water-panel"><div className="panel-heading"><div><h3>Beach water quality</h3><p>EPA Victoria beach report</p></div><FlaskConical size={20}/></div><div className="water-status"><div className="water-icon"><Droplets size={25}/></div><div><strong>Awaiting EPA report</strong><span>No current rating loaded</span></div></div><div className="quality-note"><AlertTriangle size={16}/><span>Check EPA Victoria's official beach report before swimming. This prototype cannot assess water safety.</span></div><div className="panel-footer"><span>Source: EPA Victoria</span><span className="muted-tag">NOT CONNECTED</span></div></section>
            <section className="panel rainfall-panel"><div className="panel-heading"><div><h3>Rainfall monitoring</h3><p>Recent rainfall and radar</p></div><CloudDrizzle size={20}/></div><div className="chart-placeholder"><div className="chart-gridlines"><span>30 mm</span><span>20 mm</span><span>10 mm</span><span>0 mm</span></div><div className="chart-empty"><CloudRain size={25}/><span>Rainfall chart will appear when data is connected</span></div></div><div className="panel-footer"><span>Source planned: BOM</span><span className="muted-tag">NO DATA</span></div></section>
            <section className="panel beach-panel"><div className="panel-heading"><div><h3>Beach conditions</h3><p>Coastal observations</p></div><Waves size={20}/></div><div className="condition-list"><Condition icon={<Wind/>} label="Wind & gusts" value="Awaiting data"/><Condition icon={<Waves/>} label="Swell & surf" value="Awaiting data"/><Condition icon={<Gauge/>} label="Tide level" value="Awaiting data"/><Condition icon={<ArrowUpRight/>} label="UV index" value="Awaiting data"/></div><div className="panel-footer"><span>BeachSafe / relevant official sources</span><span className="muted-tag">NOT CONNECTED</span></div></section>
          </div>
          <section className="alert-strip"><div className="alert-symbol"><ShieldAlert size={20}/></div><div><strong>Warnings & beach notices</strong><span>Official BOM, VicEmergency and beach notices will be consolidated here.</span></div><button onClick={()=>setSection('Warnings')}>View alerts <ArrowUpRight size={15}/></button></section>
        </>}
        <footer className="footer"><span>© 2026 Life Saving Weather</span><span>Built for coastal awareness <b>·</b> Elwood, Victoria</span><span>Prototype v0.1.0</span></footer>
      </div>
    </main>
  </div>
}
function Metric({icon,label,value,unit,note,tone}:{icon:React.ReactNode;label:string;value:string;unit:string;note:string;tone:string}) {return <div className="metric-card"><div className="metric-top"><span className={'metric-icon '+tone}>{icon}</span><span>{label}</span></div><div className="metric-value">{value}<small>{unit}</small></div><div className="metric-note">{note}</div></div>}
function Condition({icon,label,value}:{icon:React.ReactNode;label:string;value:string}) {return <div className="condition-row"><span className="condition-icon">{icon}</span><span>{label}</span><strong>{value}</strong></div>}
export default App
