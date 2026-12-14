import { useState, useEffect, useCallback } from "react"
import { supabase } from "../lib/supabase"
import { C, font, mono } from "../styles/theme"

// ─── Helpers ─────────────────────────────────────────────
const formatDate = (d) => d ? new Date(d).toLocaleDateString("en-PK", { day:"numeric", month:"short", year:"numeric" }) : "—"
const daysUntil = (dateStr) => {
  const today = new Date(); today.setHours(0,0,0,0)
  const d = new Date(dateStr); d.setHours(0,0,0,0)
  return Math.ceil((d - today) / 86400000)
}

// ─── Icons ───────────────────────────────────────────────
const Icon = ({ d, size=20, color="currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>
)
const I = {
  home: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M9 22V12h6v10",
  users: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2 M23 21v-2a4 4 0 00-3-3.87 M9 7a4 4 0 100-8 4 4 0 000 8 M16 3.13a4 4 0 010 7.75",
  dollar: "M12 1v22 M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
  send: "M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z",
  wifi: "M5 12.55a11 11 0 0114.08 0 M1.42 9a16 16 0 0121.16 0 M8.53 16.11a6 6 0 016.95 0 M12 20h.01",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18 M6 6l12 12",
  alert: "M12 9v4 M12 17h.01 M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
  search: "M11 3a8 8 0 100 16 8 8 0 000-16z M21 21l-4.35-4.35",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z M12 9a3 3 0 100 6 3 3 0 000-6z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  bar: "M18 20V10 M12 20V4 M6 20v-6",
  zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  play: "M5 3l14 9-14 9V3z",
  pause: "M6 4h4v16H6V4z M14 4h4v16h-4V4z",
  logout: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4 M16 17l5-5-5-5 M21 12H9",
  refresh: "M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0114.85-3.36L23 10 M1 14l4.64 4.36A9 9 0 0020.49 15",
}

// ─── Colors ──────────────────────────────────────────────
const globalCSS = `
  *{margin:0;padding:0;box-sizing:border-box}
  body{color:${C.text};font-family:${font}}
  h1,h2,h3{letter-spacing:-0.04em}
  input,select,textarea{font-family:${font}}
  @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  .fu{animation:fadeUp .35s ease forwards}
  .a-drawer{position:fixed;top:0;left:0;bottom:0;width:248px;background:rgba(17,23,34,0.94);backdrop-filter:blur(18px);border-right:1px solid ${C.border};z-index:500;display:flex;flex-direction:column;padding:22px 14px;transition:transform .3s ease;transform:translateX(-248px)}
  .a-drawer.open{transform:translateX(0)}
  .a-overlay{display:none;position:fixed;inset:0;background:rgba(4,6,10,0.62);z-index:499}
  .a-overlay.open{display:block}
  .a-topbar{display:flex;position:fixed;top:0;left:0;right:0;height:58px;background:rgba(17,23,34,0.9);backdrop-filter:blur(16px);border-bottom:1px solid ${C.border};align-items:center;padding:0 16px;gap:12px;z-index:300}
  .a-content{margin-left:0!important;padding:78px 14px 28px;min-width:0;min-height:100vh;width:100%}
  .a-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:18px}
  .a-two-col{display:grid;grid-template-columns:1fr;gap:12px}
  .a-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
  table{width:100%;border-collapse:collapse;min-width:600px}
  thead th{background:${C.card}}
  .a-page-header{display:flex;flex-direction:column;gap:12px;margin-bottom:20px}
  .a-page-header h2{font-size:28px;font-weight:800}
  .a-filter-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
  .a-filter-btn{padding:7px 12px;border-radius:999px;font-size:12px;font-weight:650;cursor:pointer;font-family:${font};white-space:nowrap}
  .nav-btn{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;border:none;cursor:pointer;font-size:13px;font-weight:560;font-family:${font};text-align:left;width:100%;transition:background .15s,color .15s}
  @media(min-width:600px){
    .a-grid{grid-template-columns:repeat(3,1fr);gap:12px}
    .a-page-header{flex-direction:row;justify-content:space-between;align-items:flex-start}
  }
  @media(min-width:1100px){
    .a-drawer{transform:translateX(0)!important}
    .a-topbar{display:none!important}
    .a-content{margin-left:248px!important;padding:36px!important;width:auto}
    .a-grid{grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:22px}
    .a-two-col{grid-template-columns:1.4fr 1fr;gap:14px}
  }
`

// ─── Components ──────────────────────────────────────────
const Badge = ({ children, color=C.accent }) => (
  <span style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"4px 10px", borderRadius:999, fontSize:11, fontWeight:700, letterSpacing:.4, color, background:color+"22", border:`1px solid ${color}33`, textTransform:"uppercase" }}>{children}</span>
)

const Mark = ({ size=34, icon="shield" }) => (
  <div style={{ width:size, height:size, borderRadius:size>40?16:12, background:"linear-gradient(160deg,#3DDC97,#147A62)", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 8px 24px rgba(61,220,151,0.22)", flexShrink:0 }}>
    <Icon d={I[icon]} size={size*0.46} color="#062117"/>
  </div>
)

const Stat = ({ title, value, sub, icon, color }) => (
  <div className="fu" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:18, padding:"16px", display:"flex", justifyContent:"space-between", alignItems:"flex-start", boxShadow:`inset 0 1px 0 ${color}55` }}>
    <div style={{ minWidth:0, flex:1 }}>
      <p style={{ fontSize:11, color:C.textMuted, fontWeight:650, letterSpacing:.8, textTransform:"uppercase", marginBottom:8 }}>{title}</p>
      <p style={{ fontSize:24, fontWeight:750, color, fontFamily:mono, lineHeight:1, wordBreak:"break-word", letterSpacing:"-0.04em" }}>{value}</p>
      {sub && <p style={{ fontSize:12, color:C.textDim, marginTop:7 }}>{sub}</p>}
    </div>
    <div style={{ width:36, height:36, borderRadius:12, background:color+"1f", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginLeft:8 }}>
      <Icon d={I[icon]} size={18} color={color}/>
    </div>
  </div>
)

const Input = ({ value, onChange, placeholder, icon }) => (
  <div style={{ position:"relative" }}>
    {icon && <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:C.textMuted }}><Icon d={I[icon]} size={15}/></span>}
    <input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
      style={{ width:"100%", padding:icon?"9px 14px 9px 36px":"9px 14px", background:C.bg, border:`1.5px solid ${C.border}`, borderRadius:9, color:C.text, fontSize:13, outline:"none" }}
      onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/>
  </div>
)

const Toast = ({ message, type, onClose }) => (
  <div style={{ position:"fixed", bottom:24, right:24, zIndex:2000, background:type==="error"?C.danger:C.accent, color:type==="error"?"#fff":C.bg, padding:"12px 20px", borderRadius:12, fontWeight:600, fontSize:14, display:"flex", alignItems:"center", gap:10 }}>
    <Icon d={type==="error"?I.x:I.check} size={16}/>
    {message}
    <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:"inherit", marginLeft:8 }}>✕</button>
  </div>
)

// ─── Revenue Chart ────────────────────────────────────────
const RevenueChart = ({ providers }) => {
  // Build monthly revenue from providers.created_at grouping
  const months = {}
  providers.forEach(p => {
    const m = new Date(p.created_at).toLocaleDateString("en-US", { month:"short", year:"numeric" })
    months[m] = (months[m] || 0) + p.monthly_revenue
  })
  const data = Object.entries(months).slice(-6).map(([month, revenue]) => ({ month, revenue }))
  const max = Math.max(...data.map(d => d.revenue), 1)
  return (
    <div style={{ display:"flex", alignItems:"flex-end", gap:8, height:120, padding:"0 4px" }}>
      {data.map((d,i) => (
        <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:5 }}>
          <p style={{ fontSize:10, fontFamily:mono, color:C.accent, fontWeight:600 }}>₨{(d.revenue/1000).toFixed(0)}k</p>
          <div style={{ width:"100%", maxWidth:40, borderRadius:5, height:`${(d.revenue/max)*100}%`, minHeight:4, background:`linear-gradient(180deg,${C.accent},${C.accent}40)` }}/>
          <p style={{ fontSize:10, color:C.textMuted }}>{d.month.split(" ")[0]}</p>
        </div>
      ))}
    </div>
  )
}

// ─── OVERVIEW PAGE ───────────────────────────────────────
const OverviewPage = ({ providers, msgLogs }) => {
  const active = providers.filter(p => p.status==="active").length
  const trial = providers.filter(p => p.status==="trial").length
  const expired = providers.filter(p => p.status==="expired"||p.status==="cancelled").length
  const totalRev = providers.reduce((s,p) => s+p.monthly_revenue, 0)
  const totalClients = providers.reduce((s,p) => s+(p.customers_count||0), 0)
  const msgToday = msgLogs.reduce((s,m) => s+(m.messages_sent||0), 0)

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <p style={{ fontSize:12, color:C.accent, fontWeight:700, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:6 }}>Control room</p>
        <h2 style={{ fontSize:32, fontWeight:800 }}>Every ISP on RenewPro</h2>
        <p style={{ color:C.textMuted, fontSize:13, marginTop:4 }}>{new Date().toLocaleDateString("en-PK", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</p>
      </div>
      <div className="a-grid">
        <Stat title="Total Providers" value={providers.length} sub={`${active} active · ${trial} trial`} icon="wifi" color={C.accent}/>
        <Stat title="Monthly Revenue" value={`₨${(totalRev/1000).toFixed(0)}k`} sub="From active subscriptions" icon="dollar" color={C.blue}/>
        <Stat title="Total WiFi Clients" value={totalClients.toLocaleString()} sub="Across all providers" icon="users" color={C.purple}/>
        <Stat title="Messages Today" value={msgToday.toLocaleString()} sub="WhatsApp notifications" icon="send" color={C.cyan}/>
        <Stat title="Churned/Expired" value={expired} sub="Need follow-up" icon="alert" color={C.danger}/>
      </div>
      <div className="a-two-col">
        <div className="fu" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:22 }}>
          <h3 style={{ fontSize:15, fontWeight:700, marginBottom:20 }}>Revenue by Provider</h3>
          <RevenueChart providers={providers}/>
        </div>
        <div className="fu" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:22 }}>
          <h3 style={{ fontSize:15, fontWeight:700, marginBottom:16 }}>Recent Signups</h3>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {[...providers].sort((a,b) => new Date(b.created_at)-new Date(a.created_at)).slice(0,5).map(p => (
              <div key={p.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 12px", background:C.bg, borderRadius:9 }}>
                <div>
                  <p style={{ fontSize:13, fontWeight:600 }}>{p.name}</p>
                  <p style={{ fontSize:11, color:C.textMuted }}>{p.city} · {p.owner}</p>
                </div>
                <Badge color={p.status==="trial"?C.warn:p.status==="active"?C.accent:C.danger}>{p.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── PROVIDERS PAGE ──────────────────────────────────────
const ProvidersPage = ({ providers, setProviders, showToast }) => {
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(null)

  const filtered = providers.filter(p => {
    if (filter !== "all" && p.status !== filter) return false
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.owner.toLowerCase().includes(search.toLowerCase()) && !(p.city||"").toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const toggleStatus = async (id, newStatus) => {
    setLoading(id)
    const { error } = await supabase.from('providers').update({ status: newStatus }).eq('id', id)
    setLoading(null)
    if (error) { showToast(error.message, "error"); return }
    setProviders(prev => prev.map(p => p.id===id ? {...p, status:newStatus} : p))
    setSelected(null)
    showToast(`Provider ${newStatus}`)
  }

  const statusColor = s => s==="active"?C.accent:s==="trial"?C.warn:s==="expired"?C.danger:C.textMuted

  return (
    <div>
      <div className="a-page-header">
        <div>
          <p style={{ fontSize:12, color:C.accent, fontWeight:700, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>Accounts</p>
          <h2 style={{ fontSize:28, fontWeight:800 }}>WiFi providers</h2>
          <p style={{ color:C.textMuted, fontSize:13, marginTop:2 }}>{providers.length} registered providers</p>
        </div>
      </div>
      <div className="a-filter-row">
        <div style={{ flex:1, minWidth:180 }}><Input value={search} onChange={setSearch} placeholder="Search name, owner, city..." icon="search"/></div>
        <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
          {[{v:"all",l:"All"},{v:"active",l:"Active"},{v:"trial",l:"Trial"},{v:"expired",l:"Expired"},{v:"cancelled",l:"Cancelled"}].map(f => (
            <button key={f.v} onClick={()=>setFilter(f.v)} className="a-filter-btn" style={{ border:`1.5px solid ${filter===f.v?C.accent:C.border}`, background:filter===f.v?C.accentDim:"transparent", color:filter===f.v?C.accent:C.textDim }}>{f.l}</button>
          ))}
        </div>
      </div>
      <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden" }}>
        <div className="a-table-wrap">
          <table>
            <thead>
              <tr style={{ borderBottom:`1px solid ${C.border}` }}>
                {["Provider","Owner","City","Plan","Clients","Revenue","Status","Joined","Actions"].map(h => (
                  <th key={h} style={{ padding:"12px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ padding:40, textAlign:"center", color:C.textMuted }}>No providers found</td></tr>
              ) : filtered.map(p => (
                <tr key={p.id} style={{ borderBottom:`1px solid ${C.border}`, transition:"background .15s" }}
                  onMouseEnter={e=>e.currentTarget.style.background=C.cardHover}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <div style={{ width:32, height:32, borderRadius:8, background:C.accentDim, display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <Icon d={I.wifi} size={15} color={C.accent}/>
                      </div>
                      <div>
                        <p style={{ fontSize:13, fontWeight:700 }}>{p.name}</p>
                        <p style={{ fontSize:11, color:C.textMuted }}>{p.email}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding:"11px 14px", fontSize:13 }}>{p.owner}</td>
                  <td style={{ padding:"11px 14px", fontSize:12, color:C.textDim }}>{p.city||"—"}</td>
                  <td style={{ padding:"11px 14px" }}><Badge color={p.plan==="enterprise"?C.purple:p.plan==="pro"?C.blue:C.textDim}>{p.plan}</Badge></td>
                  <td style={{ padding:"11px 14px", fontSize:13, fontFamily:mono, fontWeight:600 }}>{p.customers_count||0}</td>
                  <td style={{ padding:"11px 14px", fontSize:13, fontFamily:mono, fontWeight:600, color:p.monthly_revenue>0?C.accent:C.textMuted }}>
                    {p.monthly_revenue > 0 ? `₨${p.monthly_revenue.toLocaleString()}` : "—"}
                  </td>
                  <td style={{ padding:"11px 14px" }}><Badge color={statusColor(p.status)}>{p.status}</Badge></td>
                  <td style={{ padding:"11px 14px", fontSize:12, color:C.textMuted }}>{formatDate(p.created_at)}</td>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ display:"flex", gap:5 }}>
                      <button title="View" onClick={()=>setSelected(p)} style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:7, padding:5, cursor:"pointer", color:C.textMuted }}
                        onMouseEnter={e=>{e.currentTarget.style.color=C.accent;e.currentTarget.style.borderColor=C.accent}}
                        onMouseLeave={e=>{e.currentTarget.style.color=C.textMuted;e.currentTarget.style.borderColor=C.border}}>
                        <Icon d={I.eye} size={13}/>
                      </button>
                      {p.status==="active" ? (
                        <button title="Suspend" onClick={()=>toggleStatus(p.id,"suspended")} disabled={loading===p.id} style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:7, padding:5, cursor:"pointer", color:C.textMuted }}
                          onMouseEnter={e=>{e.currentTarget.style.color=C.danger;e.currentTarget.style.borderColor=C.danger}}
                          onMouseLeave={e=>{e.currentTarget.style.color=C.textMuted;e.currentTarget.style.borderColor=C.border}}>
                          <Icon d={I.pause} size={13}/>
                        </button>
                      ) : (
                        <button title="Activate" onClick={()=>toggleStatus(p.id,"active")} disabled={loading===p.id} style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:7, padding:5, cursor:"pointer", color:C.textMuted }}
                          onMouseEnter={e=>{e.currentTarget.style.color=C.accent;e.currentTarget.style.borderColor=C.accent}}
                          onMouseLeave={e=>{e.currentTarget.style.color=C.textMuted;e.currentTarget.style.borderColor=C.border}}>
                          <Icon d={I.play} size={13}/>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="rp-modal" style={{ position:"fixed", inset:0, background:"rgba(4,6,10,0.72)", backdropFilter:"blur(10px)", display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:1000 }} onClick={()=>setSelected(null)}>
          <div onClick={e=>e.stopPropagation()} className="fu rp-modal-panel" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:"22px 22px 0 0", padding:"24px 20px 32px", width:"100%", maxWidth:520, maxHeight:"90vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:44, height:44, borderRadius:12, background:C.accentDim, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <Icon d={I.wifi} size={22} color={C.accent}/>
                </div>
                <div>
                  <h3 style={{ fontSize:18, fontWeight:800 }}>{selected.name}</h3>
                  <p style={{ fontSize:12, color:C.textMuted }}>{selected.city} · {selected.owner}</p>
                </div>
              </div>
              <button onClick={()=>setSelected(null)} style={{ background:"none", border:"none", color:C.textMuted, cursor:"pointer" }}><Icon d={I.x} size={18}/></button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20 }}>
              {[
                { l:"Plan", v:selected.plan.toUpperCase(), c:selected.plan==="enterprise"?C.purple:selected.plan==="pro"?C.blue:C.textDim },
                { l:"Status", v:selected.status.toUpperCase(), c:statusColor(selected.status) },
                { l:"WiFi Customers", v:selected.customers_count||0, c:C.accent },
                { l:"Monthly Revenue", v:`₨${(selected.monthly_revenue||0).toLocaleString()}`, c:C.blue },
                { l:"Joined", v:formatDate(selected.created_at), c:C.textDim },
                { l:"Email", v:selected.email, c:C.textDim },
              ].map(s => (
                <div key={s.l} style={{ background:C.bg, borderRadius:10, padding:"12px 14px" }}>
                  <p style={{ fontSize:11, color:C.textMuted, fontWeight:600, textTransform:"uppercase", letterSpacing:.5, marginBottom:4 }}>{s.l}</p>
                  <p style={{ fontSize:14, fontWeight:700, color:s.c, fontFamily:mono, wordBreak:"break-all" }}>{String(s.v)}</p>
                </div>
              ))}
            </div>
            <div style={{ display:"flex", gap:10 }}>
              {selected.status==="active"
                ? <button onClick={()=>toggleStatus(selected.id,"suspended")} style={{ flex:1, padding:"9px 0", borderRadius:9, border:`1.5px solid ${C.danger}`, background:"transparent", color:C.danger, fontWeight:600, cursor:"pointer", fontFamily:font }}>Suspend</button>
                : <button onClick={()=>toggleStatus(selected.id,"active")} style={{ flex:1, padding:"9px 0", borderRadius:9, border:"none", background:C.accent, color:C.bg, fontWeight:600, cursor:"pointer", fontFamily:font }}>Activate</button>
              }
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── MESSAGE LOGS PAGE ────────────────────────────────────
const MessageLogsPage = ({ msgLogs }) => (
  <div>
    <div style={{ marginBottom:24 }}>
      <h2 style={{ fontSize:26, fontWeight:900 }}>Message Logs</h2>
      <p style={{ color:C.textMuted, fontSize:13, marginTop:2 }}>All WhatsApp messages across providers</p>
    </div>
    <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden" }}>
      <div className="a-table-wrap">
      <table>
        <thead>
          <tr style={{ borderBottom:`1px solid ${C.border}` }}>
            {["Provider","Customer","Type","Status","Date"].map(h => (
              <th key={h} style={{ padding:"12px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:.5 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {msgLogs.length === 0 ? (
            <tr><td colSpan={5} style={{ padding:40, textAlign:"center", color:C.textMuted }}>No messages yet</td></tr>
          ) : msgLogs.map(log => (
            <tr key={log.id} style={{ borderBottom:`1px solid ${C.border}` }}
              onMouseEnter={e=>e.currentTarget.style.background=C.cardHover}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <td style={{ padding:"11px 14px", fontSize:13, fontWeight:600 }}>{log.providers?.name || "—"}</td>
              <td style={{ padding:"11px 14px", fontSize:13 }}>{log.customer_name}</td>
              <td style={{ padding:"11px 14px" }}><Badge color={C.blue}>{log.message_type}</Badge></td>
              <td style={{ padding:"11px 14px" }}><Badge color={log.status==="sent"?C.accent:C.danger}>{log.status}</Badge></td>
              <td style={{ padding:"11px 14px", fontSize:12, color:C.textMuted, fontFamily:mono }}>{formatDate(log.sent_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  </div>
)

// ─── PAYMENTS PAGE ───────────────────────────────────────
const PaymentsPage = ({ providers, setProviders, showToast }) => {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState(null)

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    const { data } = await supabase
      .from('payment_requests')
      .select('*, providers(name, email, owner)')
      .order('created_at', { ascending: false })
    if (data) setRequests(data)
    setLoading(false)
  }

  const planPrices = { basic: 500, pro: 1000, enterprise: 2500 }

  const handleApprove = async (req) => {
    setActionId(req.id)
    try {
      const planEnd = new Date()
      planEnd.setMonth(planEnd.getMonth() + 1)

      const { error: reqErr } = await supabase.from('payment_requests')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', req.id)
      if (reqErr) throw reqErr

      const { error: provErr } = await supabase.from('providers')
        .update({ plan: req.plan, status: 'active' })
        .eq('id', req.provider_id)
      if (provErr) throw provErr

      setRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: 'approved' } : r))
      setProviders(prev => prev.map(p => p.id === req.provider_id ? { ...p, plan: req.plan, status: 'active' } : p))
      showToast(`✅ ${req.providers?.name} — ${req.plan} plan approved!`)
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setActionId(null)
    }
  }

  const handleReject = async (req) => {
    setActionId(req.id)
    try {
      const { error } = await supabase.from('payment_requests')
        .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
        .eq('id', req.id)
      if (error) throw error
      setRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: 'rejected' } : r))
      showToast(`❌ Payment rejected`)
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setActionId(null)
    }
  }

  const pending = requests.filter(r => r.status === 'pending')
  const reviewed = requests.filter(r => r.status !== 'pending')

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <p style={{ fontSize:12, color:C.danger, fontWeight:700, letterSpacing:1, textTransform:"uppercase", marginBottom:2 }}>Admin</p>
        <h2 style={{ fontSize:26, fontWeight:900 }}>Payment Requests</h2>
        <p style={{ color:C.textMuted, fontSize:13, marginTop:2 }}>{pending.length} pending approval</p>
      </div>

      {pending.length > 0 && (
        <div style={{ marginBottom:28 }}>
          <h3 style={{ fontSize:15, fontWeight:700, color:C.warn, marginBottom:14, display:"flex", alignItems:"center", gap:8 }}>
            <Icon d={I.alert} size={16} color={C.warn}/> Pending ({pending.length})
          </h3>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {pending.map(req => (
              <div key={req.id} className="fu" style={{ background:C.card, border:`1px solid ${C.warn}40`, borderRadius:14, padding:20 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:12 }}>
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                      <div style={{ width:36, height:36, borderRadius:9, background:C.accentDim, display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <Icon d={I.wifi} size={17} color={C.accent}/>
                      </div>
                      <div>
                        <p style={{ fontSize:15, fontWeight:700 }}>{req.providers?.name}</p>
                        <p style={{ fontSize:12, color:C.textMuted }}>{req.providers?.email} · {req.providers?.owner}</p>
                      </div>
                    </div>
                    <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                      <span style={{ padding:"4px 12px", borderRadius:8, fontSize:12, fontWeight:700, background:C.blueDim, color:C.blue }}>
                        {req.plan.toUpperCase()} Plan
                      </span>
                      <span style={{ padding:"4px 12px", borderRadius:8, fontSize:12, fontWeight:700, background:C.accentDim, color:C.accent }}>
                        ₨{req.amount.toLocaleString()}
                      </span>
                      <span style={{ padding:"4px 12px", borderRadius:8, fontSize:12, fontWeight:600, background:C.bg, color:C.textDim }}>
                        TXN: {req.transaction_id}
                      </span>
                    </div>
                    {req.notes && <p style={{ fontSize:12, color:C.textDim, marginTop:8 }}>Note: {req.notes}</p>}
                    <p style={{ fontSize:11, color:C.textMuted, marginTop:6 }}>
                      {new Date(req.created_at).toLocaleString("en-PK")}
                    </p>
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    <button onClick={() => handleApprove(req)} disabled={actionId === req.id}
                      style={{ padding:"9px 20px", borderRadius:9, border:"none", background:C.accent, color:C.bg, fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:font, opacity:actionId===req.id?0.6:1 }}>
                      ✅ Approve
                    </button>
                    <button onClick={() => handleReject(req)} disabled={actionId === req.id}
                      style={{ padding:"9px 20px", borderRadius:9, border:`1.5px solid ${C.danger}`, background:"transparent", color:C.danger, fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:font, opacity:actionId===req.id?0.6:1 }}>
                      ❌ Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {pending.length === 0 && (
        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:40, textAlign:"center", marginBottom:28 }}>
          <p style={{ color:C.accent, fontSize:16, fontWeight:600 }}>✅ Koi pending request nahi hai</p>
        </div>
      )}

      {reviewed.length > 0 && (
        <div>
          <h3 style={{ fontSize:15, fontWeight:700, color:C.textDim, marginBottom:14 }}>History</h3>
          <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden" }}>
            <div className="a-table-wrap">
            <table>
              <thead>
                <tr style={{ borderBottom:`1px solid ${C.border}` }}>
                  {["Provider","Plan","Amount","TXN ID","Status","Date"].map(h => (
                    <th key={h} style={{ padding:"11px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:.5 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reviewed.map(req => (
                  <tr key={req.id} style={{ borderBottom:`1px solid ${C.border}` }}
                    onMouseEnter={e=>e.currentTarget.style.background=C.cardHover}
                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <td style={{ padding:"11px 14px", fontSize:13, fontWeight:600 }}>{req.providers?.name}</td>
                    <td style={{ padding:"11px 14px" }}><Badge color={C.blue}>{req.plan}</Badge></td>
                    <td style={{ padding:"11px 14px", fontSize:13, fontFamily:mono, color:C.accent }}>₨{req.amount.toLocaleString()}</td>
                    <td style={{ padding:"11px 14px", fontSize:12, color:C.textDim, fontFamily:mono }}>{req.transaction_id}</td>
                    <td style={{ padding:"11px 14px" }}><Badge color={req.status==="approved"?C.accent:C.danger}>{req.status}</Badge></td>
                    <td style={{ padding:"11px 14px", fontSize:12, color:C.textMuted }}>{formatDate(req.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── SIDEBAR ─────────────────────────────────────────────
const Sidebar = ({ active, setActive, onLogout, pendingCount, open, setOpen }) => {
  const items = [
    { id:"overview", icon:"home", label:"Overview" },
    { id:"providers", icon:"wifi", label:"WiFi Providers" },
    { id:"payments", icon:"dollar", label:"Payments", badge: pendingCount },
    { id:"messages", icon:"send", label:"Message Logs" },
  ]
  const nav = (id) => { setActive(id); setOpen(false) }
  return (
    <>
      {/* Mobile top bar — hidden on desktop via CSS */}
      <div className="a-topbar">
        <button onClick={()=>setOpen(o=>!o)} style={{ background:"none", border:"none", cursor:"pointer", color:C.text, display:"flex", padding:4 }}>
          <Icon d="M3 12h18 M3 6h18 M3 18h18" size={22}/>
        </button>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <Mark size={28}/>
          <p className="wordmark" style={{ fontSize:16 }}>Renew<span>Pro</span></p>
        </div>
        {pendingCount > 0 && <span style={{ marginLeft:"auto", background:C.danger, color:"#fff", fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:999 }}>{pendingCount}</span>}
      </div>

      <div className={`a-overlay${open?" open":""}`} onClick={()=>setOpen(false)}/>

      <div className={`a-drawer${open?" open":""}`}>
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"4px 6px 2px" }}>
          <Mark size={34}/>
          <div>
            <p className="wordmark">Renew<span>Pro</span></p>
            <p className="wordmark-sub">Control room</p>
          </div>
          <button className="drawer-close" onClick={()=>setOpen(false)} style={{ marginLeft:"auto", background:"none", border:"none", cursor:"pointer", color:C.textMuted, display:"flex" }}>
            <Icon d={I.x} size={18}/>
          </button>
        </div>
        <div style={{ width:"100%", height:1, background:C.border, margin:"16px 0" }}/>
        <div style={{ flex:1, display:"flex", flexDirection:"column", gap:4 }}>
          {items.map(it => (
            <button key={it.id} onClick={()=>nav(it.id)} className="nav-btn" style={{ background:active===it.id?C.accentDim:"transparent", color:active===it.id?C.accent:C.textDim, boxShadow:active===it.id?`inset 3px 0 0 ${C.accent}`:"none" }}>
              <Icon d={I[it.icon]} size={17}/> {it.label}
              {it.badge > 0 && <span style={{ marginLeft:"auto", background:C.danger, color:"#fff", fontSize:11, fontWeight:700, padding:"1px 7px", borderRadius:999 }}>{it.badge}</span>}
            </button>
          ))}
        </div>
        <div style={{ borderTop:`1px solid ${C.border}`, paddingTop:14 }}>
          <button onClick={()=>{ onLogout(); setOpen(false) }} className="nav-btn" style={{ color:C.danger }}>
            <Icon d={I.logout} size={16}/> Log out
          </button>
        </div>
      </div>
    </>
  )
}

// ─── LOGIN ────────────────────────────────────────────────
const AdminLogin = ({ onLogin }) => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setError(""); setLoading(true)
    try {
      if (!email || !password) throw new Error("Enter your email and password")
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      // Check if admin
      const adminId = import.meta.env.VITE_ADMIN_USER_ID
      if (adminId && data.user.id !== adminId) throw new Error("Access denied. Admin only.")
      onLogin(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-screen">
      <aside className="auth-aside">
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <Mark size={42}/>
          <div>
            <p className="wordmark" style={{ fontSize:20 }}>Renew<span>Pro</span></p>
            <p className="wordmark-sub">Control room</p>
          </div>
        </div>
        <div className="auth-pitch">
          <p className="auth-kicker">Admin</p>
          <h2>Every provider, payment, and reminder.</h2>
          <p>Approve upgrades, watch message volume, and suspend an account without digging through tables.</p>
          <ul className="auth-points">
            <li><i/>Revenue and signups on one overview</li>
            <li><i/>Pending JazzCash payments in a queue</li>
            <li><i/>Message logs across every ISP</li>
          </ul>
        </div>
        <p style={{ color:C.textMuted, fontSize:13 }}>Restricted to the admin account.</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card fade-in" style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div className="auth-mobile-brand">
            <Mark size={40}/>
            <div>
              <p className="wordmark">Renew<span>Pro</span></p>
              <p className="wordmark-sub">Control room</p>
            </div>
          </div>
          <div>
            <p className="auth-kicker">Admin sign in</p>
            <h1 style={{ fontSize:28, fontWeight:800, marginTop:4 }}>Open the control room</h1>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
            <label style={{ fontSize:13, fontWeight:600, color:C.textDim }}>Email</label>
            <Input value={email} onChange={setEmail} placeholder="admin@renewpro.pk"/>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
            <label style={{ fontSize:13, fontWeight:600, color:C.textDim }}>Password</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"
              style={{ width:"100%", padding:"11px 14px", background:C.bg, border:`1px solid ${C.border}`, borderRadius:12, color:C.text, fontSize:14, outline:"none" }}
              onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/>
          </div>
          {error && <p className="auth-error" style={{ color:C.danger, background:C.dangerDim }}>{error}</p>}
          <button onClick={handleLogin} disabled={loading} style={{ padding:"12px 0", borderRadius:12, border:"none", background:C.accent, color:C.ink, fontWeight:750, fontSize:14, cursor:loading?"not-allowed":"pointer", fontFamily:font, opacity:loading?0.7:1, boxShadow:"0 8px 24px rgba(61,220,151,0.22)" }}>
            {loading ? "Checking…" : "Enter control room"}
          </button>
        </div>
      </main>
    </div>
  )
}

// ─── MAIN ADMIN APP ──────────────────────────────────────
export default function AdminPanel() {
  const [user, setUser] = useState(null)
  const [providers, setProviders] = useState([])
  const [msgLogs, setMsgLogs] = useState([])
  const [pendingPayments, setPendingPayments] = useState(0)
  const [active, setActive] = useState("overview")
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const showToast = (message, type="success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setUser(session.user)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!user) return
    fetchProviders()
    fetchMsgLogs()
    fetchPendingCount()
  }, [user])

  const fetchPendingCount = async () => {
    const { count } = await supabase.from('payment_requests').select('id', { count:'exact', head:true }).eq('status','pending')
    if (count) setPendingPayments(count)
  }

  const fetchProviders = async () => {
    const { data } = await supabase
      .from('providers')
      .select('*, customers(count)')
      .order('created_at', { ascending: false })
    if (data) {
      // Add customers_count from join
      setProviders(data.map(p => ({ ...p, customers_count: p.customers?.[0]?.count || 0 })))
    }
  }

  const fetchMsgLogs = async () => {
    const { data } = await supabase
      .from('message_logs')
      .select('*, providers(name)')
      .order('sent_at', { ascending: false })
      .limit(200)
    if (data) setMsgLogs(data)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null); setProviders([])
  }

  if (loading) return (
    <div className="boot">
      <div className="boot-mark"><Icon d={I.shield} size={24} color="#062117"/></div>
      <p>Opening the control room</p>
    </div>
  )

  if (!user) return (
    <>
      <style>{globalCSS}</style>
      <AdminLogin onLogin={setUser}/>
    </>
  )

  return (
    <>
      <style>{globalCSS}</style>
      <Sidebar active={active} setActive={setActive} onLogout={handleLogout} pendingCount={pendingPayments} open={sidebarOpen} setOpen={setSidebarOpen}/>
      <main className="a-content">
        {active==="overview" && <OverviewPage providers={providers} msgLogs={msgLogs}/>}
        {active==="providers" && <ProvidersPage providers={providers} setProviders={setProviders} showToast={showToast}/>}
        {active==="payments" && <PaymentsPage providers={providers} setProviders={setProviders} showToast={showToast}/>}
        {active==="messages" && <MessageLogsPage msgLogs={msgLogs}/>}
      </main>
      {toast && <Toast message={toast.message} type={toast.type} onClose={()=>setToast(null)}/>}
    </>
  )
}
