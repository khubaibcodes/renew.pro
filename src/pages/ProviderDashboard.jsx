import { useState, useEffect, useCallback, useRef } from "react"

const useIsMobile = () => {
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 768px)").matches)
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)")
    const h = (e) => setMobile(e.matches)
    mq.addEventListener("change", h)
    return () => mq.removeEventListener("change", h)
  }, [])
  return mobile
}
import { supabase } from "../lib/supabase"
import { signIn, signUp, signOut, getProvider } from "../lib/auth"
import { sendWhatsApp, templates } from "../lib/whatsapp"

// ─── Helpers ─────────────────────────────────────────────
const daysUntil = (dateStr) => {
  const today = new Date(); today.setHours(0,0,0,0)
  const exp = new Date(dateStr); exp.setHours(0,0,0,0)
  return Math.ceil((exp - today) / 86400000)
}
const formatDate = (d) => new Date(d).toLocaleDateString("en-PK", { day:"numeric", month:"short", year:"numeric" })
const addDays = (dateStr, days) => {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().split("T")[0]
}

// ─── Icons ───────────────────────────────────────────────
const Icon = ({ d, size = 20, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>
)
const Icons = {
  dashboard: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M9 22V12h6v10",
  users: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2 M23 21v-2a4 4 0 00-3-3.87 M9 7a4 4 0 100-8 4 4 0 000 8 M16 3.13a4 4 0 010 7.75",
  bell: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 01-3.46 0",
  credit: "M1 4h22v16H1V4z M1 10h22",
  plus: "M12 5v14 M5 12h14",
  search: "M11 3a8 8 0 100 16 8 8 0 000-16z M21 21l-4.35-4.35",
  wifi: "M5 12.55a11 11 0 0114.08 0 M1.42 9a16 16 0 0121.16 0 M8.53 16.11a6 6 0 016.95 0 M12 20h.01",
  logout: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4 M16 17l5-5-5-5 M21 12H9",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18 M6 6l12 12",
  alert: "M12 9v4 M12 17h.01 M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
  clock: "M12 2a10 10 0 100 20 10 10 0 000-20z M12 6v6l4 2",
  edit: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7 M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z",
  trash: "M3 6h18 M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2",
  send: "M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6z",
  zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  refresh: "M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0114.85-3.36L23 10 M1 14l4.64 4.36A9 9 0 0020.49 15",
  package: "M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z",
  upload: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M17 8l-5-5-5 5 M12 3v12",
  dollar: "M12 1v22 M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
  calendar: "M3 9h18 M3 4h18v16H3z M8 2v4 M16 2v4",
}

// ─── Colors ──────────────────────────────────────────────
const C = {
  bg: "#0F1117", card: "#181D2A", cardHover: "#1E2436", border: "#252D40",
  accent: "#3B82F6", accentDim: "rgba(59,130,246,0.12)", danger: "#F43F5E",
  dangerDim: "rgba(244,63,94,0.12)", warn: "#F59E0B", warnDim: "rgba(245,158,11,0.12)",
  blue: "#6366F1", blueDim: "rgba(99,102,241,0.12)", text: "#F1F5F9",
  textDim: "#94A3B8", textMuted: "#64748B", purple: "#3B82F6",
  purpleDim: "rgba(59,130,246,0.12)",
}
const font = "'Outfit', sans-serif"
const fontMono = "'JetBrains Mono', monospace"

const globalStyles = `
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:${C.bg}; color:${C.text}; font-family:${font}; }
  ::-webkit-scrollbar { width:6px; }
  ::-webkit-scrollbar-track { background:${C.bg}; }
  ::-webkit-scrollbar-thumb { background:${C.border}; border-radius:3px; }
  input, select, textarea { font-family:${font}; }
  @keyframes fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
  .fade-in { animation: fadeIn 0.4s ease forwards; }
  @media(max-width:768px){
    .prov-layout{flex-direction:column!important}
    .prov-sidebar{width:100%!important;min-height:auto!important;flex-direction:row!important;padding:8px 6px!important;border-right:none!important;border-bottom:1px solid ${C.border}!important;position:sticky!important;top:0!important;z-index:100!important;overflow-x:auto;align-items:center}
    .prov-sidebar-logo{display:none!important}
    .prov-sidebar-nav{flex-direction:row!important;gap:2px!important;flex:1;overflow-x:auto}
    .prov-sidebar-label{display:none!important}
    .prov-sidebar-footer{border-top:none!important;padding-top:0!important;flex-direction:row!important;gap:4px}
    .prov-sidebar-info{display:none!important}
    .prov-main{padding:14px!important}
    .two-col-grid{grid-template-columns:1fr!important}
    .stat-grid{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))!important}
  }
  @media(max-width:480px){
    .prov-main{padding:10px!important}
  }
`

// ─── Reusable Components ─────────────────────────────────
const Badge = ({ children, color = C.accent }) => (
  <span style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 10px", borderRadius:20, fontSize:12, fontWeight:600, color, background:color+"18" }}>{children}</span>
)

const Button = ({ children, onClick, variant="primary", icon, small, full, disabled, loading }) => {
  const styles = {
    primary: { bg: C.accent, color: "#0B0F1A" },
    danger:  { bg: C.danger, color: "#fff" },
    ghost:   { bg: "transparent", color: C.textDim, border: C.border },
    outline: { bg: "transparent", color: C.accent, border: C.accent },
    warn:    { bg: C.warn, color: "#0B0F1A" },
  }
  const s = styles[variant] || styles.primary
  return (
    <button onClick={onClick} disabled={disabled || loading}
      style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", gap:8,
        padding: small ? "6px 14px" : "10px 20px", borderRadius:10,
        fontSize: small ? 13 : 14, fontWeight:600, fontFamily:font,
        background: s.bg, color: s.color,
        border: s.border ? `1.5px solid ${s.border}` : "none",
        cursor: (disabled||loading) ? "not-allowed" : "pointer",
        opacity: (disabled||loading) ? 0.6 : 1,
        transition:"all 0.2s", width: full ? "100%" : "auto",
      }}>
      {icon && !loading && <Icon d={Icons[icon]} size={small?14:16}/>}
      {loading ? "..." : children}
    </button>
  )
}

const Input = ({ label, value, onChange, placeholder, type="text", icon }) => (
  <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
    {label && <label style={{ fontSize:13, fontWeight:500, color:C.textDim }}>{label}</label>}
    <div style={{ position:"relative" }}>
      {icon && <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:C.textMuted }}><Icon d={Icons[icon]} size={16}/></span>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ width:"100%", padding: icon ? "10px 14px 10px 38px" : "10px 14px",
          background:C.bg, border:`1.5px solid ${C.border}`, borderRadius:10,
          color:C.text, fontSize:14, outline:"none", transition:"border 0.2s" }}
        onFocus={e => e.target.style.borderColor = C.accent}
        onBlur={e => e.target.style.borderColor = C.border}
      />
    </div>
  </div>
)

const Select = ({ label, value, onChange, options }) => (
  <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
    {label && <label style={{ fontSize:13, fontWeight:500, color:C.textDim }}>{label}</label>}
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ width:"100%", padding:"10px 14px", background:C.bg, border:`1.5px solid ${C.border}`,
        borderRadius:10, color:C.text, fontSize:14, outline:"none", appearance:"none" }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
)

const StatCard = ({ title, value, subtitle, icon, color }) => (
  <div className="fade-in" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16,
    padding:"20px 24px", display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
    <div>
      <p style={{ fontSize:13, color:C.textMuted, fontWeight:500, marginBottom:8, textTransform:"uppercase", letterSpacing:0.5 }}>{title}</p>
      <p style={{ fontSize:32, fontWeight:700, color, lineHeight:1, fontFamily:fontMono }}>{value}</p>
      {subtitle && <p style={{ fontSize:12, color:C.textDim, marginTop:6 }}>{subtitle}</p>}
    </div>
    <div style={{ width:44, height:44, borderRadius:12, background:color+"15", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <Icon d={Icons[icon]} size={22} color={color}/>
    </div>
  </div>
)

const Modal = ({ title, children, onClose, wide }) => (
  <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", backdropFilter:"blur(8px)",
    display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 }} onClick={onClose}>
    <div onClick={e => e.stopPropagation()} className="fade-in"
      style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:20,
        padding:32, width:"90%", maxWidth: wide ? 700 : 500, maxHeight:"85vh", overflowY:"auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
        <h3 style={{ fontSize:20, fontWeight:700 }}>{title}</h3>
        <button onClick={onClose} style={{ background:"none", border:"none", color:C.textMuted, cursor:"pointer" }}>
          <Icon d={Icons.x} size={20}/>
        </button>
      </div>
      {children}
    </div>
  </div>
)

const Toast = ({ message, type, onClose }) => (
  <div style={{ position:"fixed", bottom:24, right:24, zIndex:2000,
    background: type==="error" ? C.danger : C.accent, color: type==="error" ? "#fff" : "#0B0F1A",
    padding:"12px 20px", borderRadius:12, fontWeight:600, fontSize:14,
    display:"flex", alignItems:"center", gap:10, boxShadow:"0 8px 32px rgba(0,0,0,0.4)" }}>
    <Icon d={type==="error" ? Icons.x : Icons.check} size={16}/>
    {message}
    <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:"inherit", marginLeft:8 }}>✕</button>
  </div>
)

// ─── TRIAL BANNER ─────────────────────────────────────────
const TrialBanner = ({ provider }) => {
  if (provider.status !== "trial" || !provider.trial_end) return null
  const d = daysUntil(provider.trial_end)
  if (d < 0) return (
    <div style={{ background:C.dangerDim, border:`1px solid ${C.danger}30`, borderRadius:12, padding:"12px 20px", marginBottom:24, display:"flex", alignItems:"center", gap:10 }}>
      <Icon d={Icons.alert} size={18} color={C.danger}/>
      <p style={{ fontSize:13, color:C.danger, fontWeight:600 }}>Aapka trial expire ho gaya hai. Upgrade karein service jaari rakhne ke liye.</p>
    </div>
  )
  return (
    <div style={{ background:C.warnDim, border:`1px solid ${C.warn}30`, borderRadius:12, padding:"12px 20px", marginBottom:24, display:"flex", alignItems:"center", gap:10 }}>
      <Icon d={Icons.clock} size={18} color={C.warn}/>
      <p style={{ fontSize:13, color:C.warn, fontWeight:600 }}>
        Free trial: <strong>{d === 0 ? "aaj expire ho raha hai" : `${d} din baqi hain`}</strong> — {formatDate(provider.trial_end)} tak
      </p>
    </div>
  )
}

// ─── DASHBOARD PAGE ──────────────────────────────────────
const DashboardPage = ({ customers, logs, provider }) => {
  const active = customers.filter(c => c.status === "active").length
  const suspended = customers.filter(c => c.status === "suspended").length
  const expiringIn7 = customers.filter(c => { const d = daysUntil(c.expiry_date); return d >= 0 && d <= 7 && c.status === "active" })
  const revenue = customers.filter(c => c.status === "active").reduce((s,c) => s + c.package_price, 0)

  return (
    <div>
      <TrialBanner provider={provider}/>
      <div style={{ marginBottom:32 }}>
        <h2 style={{ fontSize:26, fontWeight:800, letterSpacing:-0.5 }}>Dashboard</h2>
        <p style={{ color:C.textMuted, fontSize:14, marginTop:4 }}>Overview of your WiFi business</p>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px,1fr))", gap:16, marginBottom:32 }}>
        <StatCard title="Total Clients" value={customers.length} subtitle={`${active} active`} icon="users" color={C.accent}/>
        <StatCard title="Expiring Soon" value={expiringIn7.length} subtitle="Next 7 days" icon="alert" color={C.warn}/>
        <StatCard title="Suspended" value={suspended} subtitle="Payment overdue" icon="x" color={C.danger}/>
        <StatCard title="Monthly Revenue" value={`₨${revenue.toLocaleString()}`} subtitle="Active packages" icon="zap" color={C.blue}/>
      </div>
      <div className="two-col-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
        <div className="fade-in" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:24 }}>
          <h3 style={{ fontSize:16, fontWeight:700, marginBottom:16, display:"flex", alignItems:"center", gap:8 }}>
            <Icon d={Icons.alert} size={18} color={C.warn}/> Expiring Soon
          </h3>
          {expiringIn7.length === 0
            ? <p style={{ color:C.textMuted, fontSize:14 }}>No customers expiring in 7 days</p>
            : expiringIn7.slice(0,5).map(c => {
                const d = daysUntil(c.expiry_date)
                return (
                  <div key={c.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 12px", background:C.bg, borderRadius:10, marginBottom:8 }}>
                    <div>
                      <p style={{ fontSize:14, fontWeight:600 }}>{c.name}</p>
                      <p style={{ fontSize:12, color:C.textMuted }}>{c.package_name} · ₨{c.package_price}</p>
                    </div>
                    <Badge color={d <= 1 ? C.danger : d <= 3 ? C.warn : C.blue}>
                      {d === 0 ? "Today" : d === 1 ? "Tomorrow" : `${d} days`}
                    </Badge>
                  </div>
                )
              })
          }
        </div>
        <div className="fade-in" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:24 }}>
          <h3 style={{ fontSize:16, fontWeight:700, marginBottom:16, display:"flex", alignItems:"center", gap:8 }}>
            <Icon d={Icons.bell} size={18} color={C.accent}/> Recent Notifications
          </h3>
          {logs.length === 0
            ? <p style={{ color:C.textMuted, fontSize:14 }}>No notifications sent yet</p>
            : logs.slice(0,5).map(log => (
                <div key={log.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 12px", background:C.bg, borderRadius:10, marginBottom:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <div style={{ width:8, height:8, borderRadius:4, background: log.status === "sent" ? C.accent : C.danger }}/>
                    <div>
                      <p style={{ fontSize:13, fontWeight:500 }}>{log.customer_name}</p>
                      <p style={{ fontSize:11, color:C.textMuted }}>{log.message_type}</p>
                    </div>
                  </div>
                  <p style={{ fontSize:11, color:C.textMuted, fontFamily:fontMono }}>{formatDate(log.sent_at)}</p>
                </div>
              ))
          }
        </div>
      </div>
    </div>
  )
}

// ─── CUSTOMERS PAGE ──────────────────────────────────────
const CustomersPage = ({ customers, setCustomers, provider, packages, showToast }) => {
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [editCustomer, setEditCustomer] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [loading, setLoading] = useState(false)
  const [sendingId, setSendingId] = useState(null)
  const [extendingId, setExtendingId] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [bulkLoading, setBulkLoading] = useState(false)
  const [form, setForm] = useState({ name:"", phone:"", package_name:"20 Mbps", package_price:1500, expiry_date:"", notes:"" })
  const fileRef = useRef()

  const openEdit = (c) => {
    setEditCustomer(c)
    setEditForm({ name: c.name, phone: c.phone, package_name: c.package_name, package_price: c.package_price, expiry_date: c.expiry_date, notes: c.notes || "" })
  }

  const handleEdit = async () => {
    if (!editForm.name || !editForm.phone || !editForm.expiry_date) {
      showToast("Please fill all required fields", "error"); return
    }
    setLoading(true)
    try {
      const { data, error } = await supabase.from('customers')
        .update({ name: editForm.name, phone: editForm.phone, package_name: editForm.package_name, package_price: Number(editForm.package_price), expiry_date: editForm.expiry_date, notes: editForm.notes || null })
        .eq('id', editCustomer.id).select().single()
      if (error) throw error
      setCustomers(prev => prev.map(c => c.id === editCustomer.id ? data : c))
      setEditCustomer(null)
      showToast("Customer updated")
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setLoading(false)
    }
  }

  // Extend expiry by 30 days
  const handleExtend = async (customer) => {
    setExtendingId(customer.id)
    try {
      const newExpiry = addDays(customer.expiry_date, 30)
      const { data, error } = await supabase.from('customers')
        .update({ expiry_date: newExpiry, status: "active", payment_status: "paid" })
        .eq('id', customer.id).select().single()
      if (error) throw error
      setCustomers(prev => prev.map(c => c.id === customer.id ? data : c))
      showToast(`${customer.name} — 30 din extend, paid mark ho gaya`)
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setExtendingId(null)
    }
  }

  // Mark paid/unpaid
  const handleTogglePayment = async (customer) => {
    const newStatus = customer.payment_status === "paid" ? "unpaid" : "paid"
    const { error } = await supabase.from('customers').update({ payment_status: newStatus }).eq('id', customer.id)
    if (error) { showToast(error.message, "error"); return }
    setCustomers(prev => prev.map(c => c.id === customer.id ? { ...c, payment_status: newStatus } : c))
    showToast(`${customer.name} — ${newStatus === "paid" ? "✅ Paid" : "❌ Unpaid"} mark ho gaya`)
  }

  // Bulk actions
  const toggleSelect = (id) => setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  const toggleSelectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set())
    else setSelected(new Set(filtered.map(c => c.id)))
  }

  const handleBulkSuspend = async () => {
    if (!selected.size) return
    setBulkLoading(true)
    for (const id of selected) {
      await supabase.from('customers').update({ status: "suspended" }).eq('id', id)
    }
    setCustomers(prev => prev.map(c => selected.has(c.id) ? { ...c, status: "suspended" } : c))
    showToast(`${selected.size} customers suspended`)
    setSelected(new Set())
    setBulkLoading(false)
  }

  const handleBulkActivate = async () => {
    if (!selected.size) return
    setBulkLoading(true)
    for (const id of selected) {
      await supabase.from('customers').update({ status: "active" }).eq('id', id)
    }
    setCustomers(prev => prev.map(c => selected.has(c.id) ? { ...c, status: "active" } : c))
    showToast(`${selected.size} customers activated`)
    setSelected(new Set())
    setBulkLoading(false)
  }

  const handleBulkMarkPaid = async () => {
    if (!selected.size) return
    setBulkLoading(true)
    for (const id of selected) {
      await supabase.from('customers').update({ payment_status: "paid" }).eq('id', id)
    }
    setCustomers(prev => prev.map(c => selected.has(c.id) ? { ...c, payment_status: "paid" } : c))
    showToast(`${selected.size} customers paid mark ho gaye`)
    setSelected(new Set())
    setBulkLoading(false)
  }

  const handleBulkDelete = async () => {
    if (!selected.size) return
    if (!confirm(`${selected.size} customers delete karen? Yeh wapas nahi aayenge.`)) return
    setBulkLoading(true)
    for (const id of selected) {
      await supabase.from('customers').delete().eq('id', id)
    }
    setCustomers(prev => prev.filter(c => !selected.has(c.id)))
    showToast(`${selected.size} customers deleted`)
    setSelected(new Set())
    setBulkLoading(false)
  }

  // CSV Export
  const handleExport = () => {
    const header = "Name,Phone,Package,Price,Expiry,Status,Payment\n"
    const rows = customers.map(c =>
      `"${c.name}","${c.phone}","${c.package_name}",${c.package_price},${c.expiry_date},${c.status},${c.payment_status || "unpaid"}`
    ).join("\n")
    const blob = new Blob([header + rows], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url
    a.download = `customers-${new Date().toISOString().split("T")[0]}.csv`
    a.click(); URL.revokeObjectURL(url)
    showToast("CSV export ho gaya")
  }

  const filtered = customers.filter(c => {
    if (filter === "active" && c.status !== "active") return false
    if (filter === "suspended" && c.status !== "suspended") return false
    if (filter === "expiring") { const d = daysUntil(c.expiry_date); if (!(d >= 0 && d <= 7 && c.status==="active")) return false }
    if (filter === "unpaid" && c.payment_status !== "unpaid") return false
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.phone.includes(search)) return false
    return true
  })

  const handlePackageChange = (pkgName) => {
    const pkg = packages.find(p => p.name === pkgName)
    setForm(f => ({ ...f, package_name: pkgName, package_price: pkg ? pkg.price : f.package_price }))
  }

  const planLimits = { trial:10, starter:50, basic:100, growth:200, standard:300, business:400, pro:500, advanced:600, premium:700, elite:800, ultra:900, enterprise:1000 }

  const handleAdd = async () => {
    if (!form.name || !form.phone || !form.expiry_date) {
      showToast("Please fill all required fields", "error"); return
    }
    const limit = planLimits[provider.plan] || 10
    if (customers.length >= limit) {
      showToast(`Aapke ${provider.plan} plan mein sirf ${limit} customers allowed hain. Upgrade karein!`, "error"); return
    }
    setLoading(true)
    try {
      const { data, error } = await supabase.from('customers').insert({
        provider_id: provider.id, name: form.name, phone: form.phone,
        package_name: form.package_name, package_price: Number(form.package_price),
        expiry_date: form.expiry_date, status: 'active', payment_status: 'unpaid',
        notes: form.notes || null,
      }).select().single()
      if (error) throw error
      setCustomers(prev => [data, ...prev])
      setForm({ name:"", phone:"", package_name:"20 Mbps", package_price:1500, expiry_date:"", notes:"" })
      setShowAdd(false)
      showToast("Customer added successfully")
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm("Delete this customer?")) return
    const { error } = await supabase.from('customers').delete().eq('id', id)
    if (error) { showToast(error.message, "error"); return }
    setCustomers(prev => prev.filter(c => c.id !== id))
    showToast("Customer deleted")
  }

  const handleToggleStatus = async (customer) => {
    const newStatus = customer.status === "active" ? "suspended" : "active"
    const { error } = await supabase.from('customers').update({ status: newStatus }).eq('id', customer.id)
    if (error) { showToast(error.message, "error"); return }
    setCustomers(prev => prev.map(c => c.id === customer.id ? { ...c, status: newStatus } : c))
    showToast(`Customer ${newStatus}`)
    if (newStatus === "suspended") {
      try {
        await sendWhatsApp({ phone: customer.phone, message: templates.suspended(customer.name, provider.name, provider.phone) })
        await supabase.from('message_logs').insert({ provider_id: provider.id, customer_id: customer.id, customer_name: customer.name, phone: customer.phone, message_type: 'suspended notice', status: 'sent' })
      } catch (_) {}
    }
  }

  const handleSendManual = async (customer) => {
    setSendingId(customer.id)
    const d = daysUntil(customer.expiry_date)
    let message
    if (d >= 6) message = templates.reminder7(customer.name, provider.name, customer.package_name, formatDate(customer.expiry_date), provider.phone)
    else if (d >= 2) message = templates.reminder3(customer.name, provider.name, customer.package_name, formatDate(customer.expiry_date), provider.phone)
    else if (d === 1) message = templates.reminder1(customer.name, provider.name, customer.package_name, formatDate(customer.expiry_date), provider.phone)
    else if (d === 0) message = templates.expiryToday(customer.name, provider.name, customer.package_name, provider.phone)
    else message = templates.overdue(customer.name, provider.name, customer.package_name, Math.abs(d), provider.phone)

    try {
      await sendWhatsApp({ phone: customer.phone, message })
      await supabase.from('message_logs').insert({ provider_id: provider.id, customer_id: customer.id, customer_name: customer.name, phone: customer.phone, message_type: 'manual', message_body: message, status: 'sent' })
      showToast(`WhatsApp sent to ${customer.name}`)
    } catch (err) {
      await supabase.from('message_logs').insert({ provider_id: provider.id, customer_id: customer.id, customer_name: customer.name, phone: customer.phone, message_type: 'manual', status: 'failed', error_message: err.message })
      showToast("Failed to send WhatsApp", "error")
    } finally {
      setSendingId(null)
    }
  }

  // CSV Import
  const handleCSVImport = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const text = await file.text()
    const lines = text.trim().split("\n").slice(1) // skip header
    const limit = planLimits[provider.plan] || 10
    let added = 0, failed = 0
    for (const line of lines) {
      if (customers.length + added >= limit) {
        showToast(`Plan limit (${limit}) reach ho gayi. Baqi customers import nahi ho sakte. Upgrade karein!`, "error")
        break
      }
      const [name, phone, package_name, package_price, expiry_date] = line.split(",").map(s => s.trim().replace(/"/g,""))
      if (!name || !phone || !expiry_date) { failed++; continue }
      try {
        const { data } = await supabase.from('customers').insert({
          provider_id: provider.id, name, phone,
          package_name: package_name || "20 Mbps",
          package_price: Number(package_price) || 1500,
          expiry_date, status: 'active',
        }).select().single()
        if (data) { setCustomers(prev => [data, ...prev]); added++ }
      } catch (_) { failed++ }
    }
    showToast(`Import done: ${added} added, ${failed} failed`)
    setShowImport(false)
    e.target.value = ""
  }

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
        <div>
          <h2 style={{ fontSize:26, fontWeight:800 }}>Customers</h2>
          <p style={{ color:C.textMuted, fontSize:14, marginTop:4 }}>{customers.length} / {planLimits[provider.plan] || 10} customers ({provider.plan} plan)</p>
        </div>
        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          <Button onClick={handleExport} variant="ghost" icon="upload" small>Export CSV</Button>
          <Button onClick={() => setShowImport(true)} variant="ghost" icon="upload" small>Import CSV</Button>
          <Button onClick={() => setShowAdd(true)} icon="plus">Add Customer</Button>
        </div>
      </div>

      <div style={{ display:"flex", gap:10, marginBottom:12, flexWrap:"wrap" }}>
        <div style={{ flex:1, minWidth:200 }}>
          <Input value={search} onChange={setSearch} placeholder="Search name or phone..." icon="search"/>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {[{v:"all",l:"All"},{v:"active",l:"Active"},{v:"suspended",l:"Suspended"},{v:"expiring",l:"Expiring"},{v:"unpaid",l:"Unpaid"}].map(f => (
            <button key={f.v} onClick={() => setFilter(f.v)} style={{
              padding:"8px 16px", borderRadius:10, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:font,
              border:`1.5px solid ${filter===f.v ? C.accent : C.border}`,
              background: filter===f.v ? C.accentDim : "transparent",
              color: filter===f.v ? C.accent : C.textDim,
            }}>{f.l}</button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 16px", background:C.accentDim, border:`1px solid ${C.accent}30`, borderRadius:12, marginBottom:12, flexWrap:"wrap" }}>
          <p style={{ fontSize:13, fontWeight:600, color:C.accent }}>{selected.size} selected</p>
          <Button onClick={handleBulkMarkPaid} variant="outline" small loading={bulkLoading}>✅ Mark Paid</Button>
          <Button onClick={handleBulkActivate} variant="outline" small loading={bulkLoading}>Activate</Button>
          <Button onClick={handleBulkSuspend} variant="warn" small loading={bulkLoading}>Suspend</Button>
          <Button onClick={handleBulkDelete} variant="danger" small loading={bulkLoading}>Delete</Button>
          <button onClick={() => setSelected(new Set())} style={{ background:"none", border:"none", color:C.textMuted, cursor:"pointer", marginLeft:"auto" }}>✕ Clear</button>
        </div>
      )}

      <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead>
            <tr style={{ borderBottom:`1px solid ${C.border}` }}>
              <th style={{ padding:"12px 16px" }}>
                <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleSelectAll} style={{ cursor:"pointer", width:15, height:15 }}/>
              </th>
              {["Customer","Phone","Package","Expiry","Status","Payment","Actions"].map(h => (
                <th key={h} style={{ padding:"12px 16px", textAlign:"left", fontSize:11, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:0.5, whiteSpace:"nowrap" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ padding:40, textAlign:"center", color:C.textMuted }}>No customers found</td></tr>
            ) : filtered.map(c => {
              const d = daysUntil(c.expiry_date)
              return (
                <tr key={c.id} style={{ borderBottom:`1px solid ${C.border}`, background: selected.has(c.id) ? C.accentDim : "transparent" }}
                  onMouseEnter={e => { if(!selected.has(c.id)) e.currentTarget.style.background = C.cardHover }}
                  onMouseLeave={e => { if(!selected.has(c.id)) e.currentTarget.style.background = "transparent" }}>
                  <td style={{ padding:"12px 16px" }}>
                    <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleSelect(c.id)} style={{ cursor:"pointer", width:15, height:15 }}/>
                  </td>
                  <td style={{ padding:"12px 16px" }}>
                    <div>
                      <p style={{ fontSize:14, fontWeight:600, whiteSpace:"nowrap" }}>{c.name}</p>
                      {c.notes && <p style={{ fontSize:11, color:C.textMuted, marginTop:2 }}>📝 {c.notes}</p>}
                    </div>
                  </td>
                  <td style={{ padding:"12px 16px", fontSize:13, color:C.textDim, fontFamily:fontMono, whiteSpace:"nowrap" }}>{c.phone}</td>
                  <td style={{ padding:"12px 16px" }}>
                    <div>
                      <p style={{ fontSize:13, fontWeight:600, whiteSpace:"nowrap" }}>{c.package_name}</p>
                      <p style={{ fontSize:12, color:C.textMuted }}>₨{c.package_price}</p>
                    </div>
                  </td>
                  <td style={{ padding:"12px 16px" }}>
                    <div>
                      <p style={{ fontSize:13, whiteSpace:"nowrap" }}>{formatDate(c.expiry_date)}</p>
                      <p style={{ fontSize:11, color: d < 0 ? C.danger : d <= 3 ? C.warn : C.textMuted }}>
                        {d < 0 ? `${Math.abs(d)}d overdue` : d === 0 ? "Today" : `${d}d left`}
                      </p>
                    </div>
                  </td>
                  <td style={{ padding:"12px 16px" }}>
                    <Badge color={c.status==="active" ? C.accent : C.danger}>{c.status}</Badge>
                  </td>
                  <td style={{ padding:"12px 16px" }}>
                    <button onClick={() => handleTogglePayment(c)}
                      style={{ padding:"4px 10px", borderRadius:8, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:font,
                        border:`1.5px solid ${c.payment_status==="paid" ? C.accent : C.danger}`,
                        background: c.payment_status==="paid" ? C.accentDim : C.dangerDim,
                        color: c.payment_status==="paid" ? C.accent : C.danger }}>
                      {c.payment_status === "paid" ? "✅ Paid" : "❌ Unpaid"}
                    </button>
                  </td>
                  <td style={{ padding:"12px 16px" }}>
                    <div style={{ display:"flex", gap:5, flexWrap:"nowrap" }}>
                      <button title="Edit" onClick={() => openEdit(c)}
                        style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 8px", cursor:"pointer", color:C.textMuted }}
                        onMouseEnter={e => { e.currentTarget.style.color=C.blue; e.currentTarget.style.borderColor=C.blue }}
                        onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                        <Icon d={Icons.edit} size={13}/>
                      </button>
                      <button title="+30 Days" onClick={() => handleExtend(c)} disabled={extendingId===c.id}
                        style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 8px", cursor:"pointer", color:C.textMuted, fontSize:11, fontWeight:600 }}
                        onMouseEnter={e => { e.currentTarget.style.color=C.accent; e.currentTarget.style.borderColor=C.accent }}
                        onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                        {extendingId===c.id ? "..." : "+30d"}
                      </button>
                      <button title="Send WhatsApp" onClick={() => handleSendManual(c)} disabled={sendingId === c.id}
                        style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 8px", cursor:"pointer", color:C.textMuted, fontSize:12, display:"flex", alignItems:"center", gap:4 }}
                        onMouseEnter={e => { e.currentTarget.style.color=C.accent; e.currentTarget.style.borderColor=C.accent }}
                        onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                        <Icon d={Icons.send} size={13}/> {sendingId===c.id ? "..." : "WA"}
                      </button>
                      <button title={c.status==="active"?"Suspend":"Activate"} onClick={() => handleToggleStatus(c)}
                        style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 8px", cursor:"pointer", color:C.textMuted, fontSize:12 }}
                        onMouseEnter={e => { e.currentTarget.style.color=c.status==="active"?C.danger:C.accent; e.currentTarget.style.borderColor=c.status==="active"?C.danger:C.accent }}
                        onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                        {c.status==="active" ? "Suspend" : "Activate"}
                      </button>
                      <button title="Delete" onClick={() => handleDelete(c.id)}
                        style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 8px", cursor:"pointer", color:C.textMuted }}
                        onMouseEnter={e => { e.currentTarget.style.color=C.danger; e.currentTarget.style.borderColor=C.danger }}
                        onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                        <Icon d={Icons.trash} size={13}/>
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        </div>
      </div>

      {showAdd && (
        <Modal title="Add New Customer" onClose={() => setShowAdd(false)}>
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <Input label="Full Name *" value={form.name} onChange={v => setForm(f=>({...f,name:v}))} placeholder="Ahmed Khan"/>
            <Input label="Phone Number *" value={form.phone} onChange={v => setForm(f=>({...f,phone:v}))} placeholder="03001234567"/>
            <Select label="Package" value={form.package_name} onChange={handlePackageChange}
              options={packages.length > 0
                ? packages.map(p => ({ value: p.name, label: `${p.name} - ₨${p.price}` }))
                : [{ value:"20 Mbps", label:"20 Mbps - ₨1500" }]}
            />
            <Input label="Price (₨)" value={String(form.package_price)} onChange={v => setForm(f=>({...f,package_price:Number(v)}))} type="number" placeholder="1500"/>
            <Input label="Expiry Date *" value={form.expiry_date} onChange={v => setForm(f=>({...f,expiry_date:v}))} type="date"/>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <label style={{ fontSize:13, fontWeight:500, color:C.textDim }}>Notes (optional)</label>
              <textarea value={form.notes} onChange={e => setForm(f=>({...f,notes:e.target.value}))} placeholder="Ghar ka address, koi khas baat..."
                style={{ width:"100%", padding:"10px 14px", background:C.bg, border:`1.5px solid ${C.border}`, borderRadius:10, color:C.text, fontSize:14, outline:"none", resize:"vertical", minHeight:70, fontFamily:font }}
                onFocus={e => e.target.style.borderColor = C.accent}
                onBlur={e => e.target.style.borderColor = C.border}/>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:8 }}>
              <Button full onClick={handleAdd} loading={loading}>Add Customer</Button>
              <Button full variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </div>
        </Modal>
      )}

      {editCustomer && (
        <Modal title="Edit Customer" onClose={() => setEditCustomer(null)}>
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <Input label="Full Name *" value={editForm.name} onChange={v => setEditForm(f=>({...f,name:v}))} placeholder="Ahmed Khan"/>
            <Input label="Phone Number *" value={editForm.phone} onChange={v => setEditForm(f=>({...f,phone:v}))} placeholder="03001234567"/>
            <Select label="Package" value={editForm.package_name} onChange={v => {
              const pkg = packages.find(p => p.name === v)
              setEditForm(f => ({ ...f, package_name: v, package_price: pkg ? pkg.price : f.package_price }))
            }}
              options={packages.length > 0
                ? packages.map(p => ({ value: p.name, label: `${p.name} - ₨${p.price}` }))
                : [{ value: editForm.package_name, label: `${editForm.package_name} - ₨${editForm.package_price}` }]}
            />
            <Input label="Price (₨)" value={String(editForm.package_price)} onChange={v => setEditForm(f=>({...f,package_price:Number(v)}))} type="number" placeholder="1500"/>
            <Input label="Expiry Date *" value={editForm.expiry_date} onChange={v => setEditForm(f=>({...f,expiry_date:v}))} type="date"/>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <label style={{ fontSize:13, fontWeight:500, color:C.textDim }}>Notes (optional)</label>
              <textarea value={editForm.notes} onChange={e => setEditForm(f=>({...f,notes:e.target.value}))} placeholder="Ghar ka address, koi khas baat..."
                style={{ width:"100%", padding:"10px 14px", background:C.bg, border:`1.5px solid ${C.border}`, borderRadius:10, color:C.text, fontSize:14, outline:"none", resize:"vertical", minHeight:70, fontFamily:font }}
                onFocus={e => e.target.style.borderColor = C.accent}
                onBlur={e => e.target.style.borderColor = C.border}/>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:8 }}>
              <Button full onClick={handleEdit} loading={loading}>Save Changes</Button>
              <Button full variant="ghost" onClick={() => setEditCustomer(null)}>Cancel</Button>
            </div>
          </div>
        </Modal>
      )}

      {showImport && (
        <Modal title="Import Customers via CSV" onClose={() => setShowImport(false)}>
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div style={{ padding:"14px 16px", background:C.bg, borderRadius:10, border:`1px solid ${C.border}` }}>
              <p style={{ fontSize:13, color:C.textDim, marginBottom:8, fontWeight:600 }}>CSV format (first row = header):</p>
              <p style={{ fontSize:12, color:C.textMuted, fontFamily:fontMono }}>name,phone,package_name,package_price,expiry_date</p>
              <p style={{ fontSize:12, color:C.textMuted, fontFamily:fontMono }}>Ahmed Khan,03001234567,20 Mbps,1500,2026-06-01</p>
            </div>
            <input ref={fileRef} type="file" accept=".csv" onChange={handleCSVImport}
              style={{ display:"none" }}/>
            <Button full onClick={() => fileRef.current.click()} icon="upload">Choose CSV File</Button>
            <Button full variant="ghost" onClick={() => setShowImport(false)}>Cancel</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─── PACKAGES PAGE ────────────────────────────────────────
const PackagesPage = ({ packages, setPackages, provider, showToast }) => {
  const [showAdd, setShowAdd] = useState(false)
  const [editPkg, setEditPkg] = useState(null)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name:"", price:"", speed_mbps:"", description:"" })

  const handleAdd = async () => {
    if (!form.name || !form.price) { showToast("Name aur price zaroor bharen", "error"); return }
    setLoading(true)
    try {
      const { data, error } = await supabase.from('packages').insert({
        provider_id: provider.id, name: form.name, price: Number(form.price),
        speed_mbps: Number(form.speed_mbps) || null, description: form.description || null, is_active: true,
      }).select().single()
      if (error) throw error
      setPackages(prev => [...prev, data])
      setForm({ name:"", price:"", speed_mbps:"", description:"" })
      setShowAdd(false)
      showToast("Package add ho gaya")
    } catch (err) { showToast(err.message, "error") }
    finally { setLoading(false) }
  }

  const handleEdit = async () => {
    if (!editPkg.name || !editPkg.price) { showToast("Name aur price zaroor bharen", "error"); return }
    setLoading(true)
    try {
      const { data, error } = await supabase.from('packages')
        .update({ name: editPkg.name, price: Number(editPkg.price), speed_mbps: Number(editPkg.speed_mbps) || null, description: editPkg.description || null })
        .eq('id', editPkg.id).select().single()
      if (error) throw error
      setPackages(prev => prev.map(p => p.id === editPkg.id ? data : p))
      setEditPkg(null)
      showToast("Package update ho gaya")
    } catch (err) { showToast(err.message, "error") }
    finally { setLoading(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm("Is package ko delete karen?")) return
    const { error } = await supabase.from('packages').update({ is_active: false }).eq('id', id)
    if (error) { showToast(error.message, "error"); return }
    setPackages(prev => prev.filter(p => p.id !== id))
    showToast("Package delete ho gaya")
  }

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
        <div>
          <h2 style={{ fontSize:26, fontWeight:800 }}>Packages</h2>
          <p style={{ color:C.textMuted, fontSize:14, marginTop:4 }}>Apne WiFi plans manage karein</p>
        </div>
        <Button onClick={() => setShowAdd(true)} icon="plus">Add Package</Button>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(260px,1fr))", gap:16 }}>
        {packages.length === 0 && (
          <p style={{ color:C.textMuted, fontSize:14 }}>Koi package nahi hai. Add karein!</p>
        )}
        {packages.map(pkg => (
          <div key={pkg.id} className="fade-in" style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:20 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
              <div style={{ width:40, height:40, borderRadius:10, background:C.accentDim, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Icon d={Icons.wifi} size={20} color={C.accent}/>
              </div>
              <div style={{ display:"flex", gap:6 }}>
                <button onClick={() => setEditPkg({...pkg})}
                  style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:7, padding:"5px 8px", cursor:"pointer", color:C.textMuted }}
                  onMouseEnter={e => { e.currentTarget.style.color=C.blue; e.currentTarget.style.borderColor=C.blue }}
                  onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                  <Icon d={Icons.edit} size={13}/>
                </button>
                <button onClick={() => handleDelete(pkg.id)}
                  style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:7, padding:"5px 8px", cursor:"pointer", color:C.textMuted }}
                  onMouseEnter={e => { e.currentTarget.style.color=C.danger; e.currentTarget.style.borderColor=C.danger }}
                  onMouseLeave={e => { e.currentTarget.style.color=C.textMuted; e.currentTarget.style.borderColor=C.border }}>
                  <Icon d={Icons.trash} size={13}/>
                </button>
              </div>
            </div>
            <p style={{ fontSize:16, fontWeight:700, marginBottom:4 }}>{pkg.name}</p>
            {pkg.speed_mbps && <p style={{ fontSize:12, color:C.textMuted, marginBottom:8 }}>{pkg.speed_mbps} Mbps</p>}
            {pkg.description && <p style={{ fontSize:12, color:C.textDim, marginBottom:8 }}>{pkg.description}</p>}
            <p style={{ fontSize:24, fontWeight:800, color:C.accent, fontFamily:fontMono }}>₨{pkg.price.toLocaleString()}</p>
            <p style={{ fontSize:11, color:C.textMuted, marginTop:2 }}>per month</p>
          </div>
        ))}
      </div>

      {showAdd && (
        <Modal title="Add New Package" onClose={() => setShowAdd(false)}>
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <Input label="Package Name *" value={form.name} onChange={v => setForm(f=>({...f,name:v}))} placeholder="20 Mbps Basic"/>
            <Input label="Price (₨) *" value={form.price} onChange={v => setForm(f=>({...f,price:v}))} type="number" placeholder="1500"/>
            <Input label="Speed (Mbps)" value={form.speed_mbps} onChange={v => setForm(f=>({...f,speed_mbps:v}))} type="number" placeholder="20"/>
            <Input label="Description" value={form.description} onChange={v => setForm(f=>({...f,description:v}))} placeholder="Unlimited, 24/7 support"/>
            <div style={{ display:"flex", gap:10, marginTop:8 }}>
              <Button full onClick={handleAdd} loading={loading}>Add Package</Button>
              <Button full variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </div>
        </Modal>
      )}

      {editPkg && (
        <Modal title="Edit Package" onClose={() => setEditPkg(null)}>
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <Input label="Package Name *" value={editPkg.name} onChange={v => setEditPkg(p=>({...p,name:v}))} placeholder="20 Mbps Basic"/>
            <Input label="Price (₨) *" value={String(editPkg.price)} onChange={v => setEditPkg(p=>({...p,price:v}))} type="number" placeholder="1500"/>
            <Input label="Speed (Mbps)" value={String(editPkg.speed_mbps||"")} onChange={v => setEditPkg(p=>({...p,speed_mbps:v}))} type="number" placeholder="20"/>
            <Input label="Description" value={editPkg.description||""} onChange={v => setEditPkg(p=>({...p,description:v}))} placeholder="Unlimited, 24/7 support"/>
            <div style={{ display:"flex", gap:10, marginTop:8 }}>
              <Button full onClick={handleEdit} loading={loading}>Save Changes</Button>
              <Button full variant="ghost" onClick={() => setEditPkg(null)}>Cancel</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─── NOTIFICATIONS PAGE ──────────────────────────────────
const NotificationsPage = ({ logs, customers, provider, showToast, refreshLogs }) => {
  const [sending, setSending] = useState(false)
  const [search, setSearch] = useState("")

  const handleSendAll = async () => {
    setSending(true)
    let sent = 0, failed = 0
    for (const c of customers.filter(cu => cu.status === "active")) {
      const d = daysUntil(c.expiry_date)
      let messageType = null, message = null
      if (d === 7) { messageType = "7-day reminder"; message = templates.reminder7(c.name, provider.name, c.package_name, formatDate(c.expiry_date), provider.phone) }
      else if (d === 3) { messageType = "3-day reminder"; message = templates.reminder3(c.name, provider.name, c.package_name, formatDate(c.expiry_date), provider.phone) }
      else if (d === 1) { messageType = "1-day reminder"; message = templates.reminder1(c.name, provider.name, c.package_name, formatDate(c.expiry_date), provider.phone) }
      else if (d === 0) { messageType = "expiry notice"; message = templates.expiryToday(c.name, provider.name, c.package_name, provider.phone) }
      else if (d < 0 && d >= -3) { messageType = "overdue warning"; message = templates.overdue(c.name, provider.name, c.package_name, Math.abs(d), provider.phone) }
      if (!messageType) continue
      try {
        await sendWhatsApp({ phone: c.phone, message })
        await supabase.from('message_logs').insert({ provider_id: provider.id, customer_id: c.id, customer_name: c.name, phone: c.phone, message_type: messageType, message_body: message, status: 'sent' })
        sent++
      } catch (err) {
        await supabase.from('message_logs').insert({ provider_id: provider.id, customer_id: c.id, customer_name: c.name, phone: c.phone, message_type: messageType, status: 'failed', error_message: err.message })
        failed++
      }
    }
    setSending(false)
    showToast(`Done: ${sent} sent, ${failed} failed`)
    refreshLogs()
  }

  const filteredLogs = logs.filter(l =>
    !search || l.customer_name?.toLowerCase().includes(search.toLowerCase()) || l.phone?.includes(search)
  )

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
        <div>
          <h2 style={{ fontSize:26, fontWeight:800 }}>Notifications</h2>
          <p style={{ color:C.textMuted, fontSize:14, marginTop:4 }}>WhatsApp message history</p>
        </div>
        <Button onClick={handleSendAll} icon="send" loading={sending}>Run Auto Reminders</Button>
      </div>

      <div style={{ marginBottom:16 }}>
        <Input value={search} onChange={setSearch} placeholder="Search customer name or phone..." icon="search"/>
      </div>

      <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead>
            <tr style={{ borderBottom:`1px solid ${C.border}` }}>
              {["Customer","Phone","Type","Status","Date"].map(h => (
                <th key={h} style={{ padding:"12px 16px", textAlign:"left", fontSize:11, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:0.5 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr><td colSpan={5} style={{ padding:40, textAlign:"center", color:C.textMuted }}>No messages found</td></tr>
            ) : filteredLogs.map(log => (
              <tr key={log.id} style={{ borderBottom:`1px solid ${C.border}` }}
                onMouseEnter={e => e.currentTarget.style.background = C.cardHover}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <td style={{ padding:"12px 16px", fontSize:14, fontWeight:600 }}>{log.customer_name}</td>
                <td style={{ padding:"12px 16px", fontSize:13, color:C.textDim, fontFamily:fontMono }}>{log.phone}</td>
                <td style={{ padding:"12px 16px" }}><Badge color={C.blue}>{log.message_type}</Badge></td>
                <td style={{ padding:"12px 16px" }}><Badge color={log.status==="sent"?C.accent:C.danger}>{log.status}</Badge></td>
                <td style={{ padding:"12px 16px", fontSize:12, color:C.textMuted, fontFamily:fontMono }}>{formatDate(log.sent_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── SETTINGS PAGE ───────────────────────────────────────
// ─── BILLING PAGE ────────────────────────────────────────
const BillingPage = ({ provider, setProvider, showToast }) => {
  const [form, setForm] = useState({ plan: "basic", transaction_id: "", notes: "" })
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [history, setHistory] = useState([])

  const plans = [
    { id:"starter",    name:"Starter",    price:2000, limit:50,   features:["50 customers", "Unlimited WhatsApp msgs", "Auto reminders", "Package manager"] },
    { id:"basic",      name:"Basic",      price:2300, limit:100,  features:["100 customers", "Unlimited WhatsApp msgs", "All Starter features", "CSV import/export"] },
    { id:"growth",     name:"Growth",     price:2600, limit:200,  features:["200 customers", "Unlimited WhatsApp msgs", "All Basic features", "Bulk actions"] },
    { id:"standard",   name:"Standard",   price:2900, limit:300,  features:["300 customers", "Unlimited WhatsApp msgs", "All Growth features", "Priority support"] },
    { id:"business",   name:"Business",   price:3200, limit:400,  features:["400 customers", "Unlimited WhatsApp msgs", "All Standard features"] },
    { id:"pro",        name:"Pro",        price:3500, limit:500,  features:["500 customers", "Unlimited WhatsApp msgs", "All Business features"] },
    { id:"advanced",   name:"Advanced",   price:3800, limit:600,  features:["600 customers", "Unlimited WhatsApp msgs", "All Pro features"] },
    { id:"premium",    name:"Premium",    price:4100, limit:700,  features:["700 customers", "Unlimited WhatsApp msgs", "All Advanced features"] },
    { id:"elite",      name:"Elite",      price:4400, limit:800,  features:["800 customers", "Unlimited WhatsApp msgs", "All Premium features"] },
    { id:"ultra",      name:"Ultra",      price:4700, limit:900,  features:["900 customers", "Unlimited WhatsApp msgs", "All Elite features"] },
    { id:"enterprise", name:"Enterprise", price:5000, limit:1000, features:["1000 customers", "Unlimited WhatsApp msgs", "Dedicated support", "Custom branding"] },
  ]

  useEffect(() => {
    supabase.from('payment_requests')
      .select('*')
      .eq('provider_id', provider.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setHistory(data) })
  }, [])

  const handleSubmit = async () => {
    if (!form.transaction_id.trim()) { showToast("Transaction ID zaroor bharen", "error"); return }
    setLoading(true)
    try {
      const plan = plans.find(p => p.id === form.plan)
      const { error } = await supabase.from('payment_requests').insert({
        provider_id: provider.id,
        plan: form.plan,
        amount: plan.price,
        transaction_id: form.transaction_id.trim(),
        notes: form.notes || null,
        status: 'pending',
      })
      if (error) throw error
      setSubmitted(true)
      setHistory(prev => [{ plan: form.plan, amount: plan.price, transaction_id: form.transaction_id, status: 'pending', created_at: new Date().toISOString() }, ...prev])
      showToast("Payment request submit ho gaya! Admin verify karega.")
    } catch (err) { showToast(err.message, "error") }
    finally { setLoading(false) }
  }

  const statusColor = s => s==="approved" ? C.accent : s==="rejected" ? C.danger : C.warn

  return (
    <div>
      <div style={{ marginBottom:32 }}>
        <h2 style={{ fontSize:26, fontWeight:800 }}>Billing & Plans</h2>
        <p style={{ color:C.textMuted, fontSize:14, marginTop:4 }}>Apna plan upgrade karein</p>
      </div>

      <div style={{ background:C.card, border:`1px solid ${C.accent}30`, borderRadius:16, padding:20, marginBottom:28, display:"flex", alignItems:"center", gap:14 }}>
        <div style={{ width:44, height:44, borderRadius:12, background:C.accentDim, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <Icon d={Icons.zap} size={22} color={C.accent}/>
        </div>
        <div>
          <p style={{ fontSize:13, color:C.textMuted }}>Current Plan</p>
          <p style={{ fontSize:20, fontWeight:800, color:C.accent, textTransform:"uppercase" }}>{provider.plan}</p>
        </div>
        <div style={{ marginLeft:"auto", textAlign:"right" }}>
          <p style={{ fontSize:13, color:C.textMuted }}>Status</p>
          <p style={{ fontSize:15, fontWeight:700, color: provider.status==="active" ? C.accent : C.warn, textTransform:"uppercase" }}>{provider.status}</p>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px,1fr))", gap:16, marginBottom:32 }}>
        {plans.map(plan => (
          <div key={plan.id} onClick={() => setForm(f=>({...f, plan:plan.id}))}
            style={{ background: form.plan===plan.id ? C.accentDim : C.card, border:`2px solid ${form.plan===plan.id ? C.accent : C.border}`, borderRadius:16, padding:20, cursor:"pointer", transition:"all 0.2s" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <p style={{ fontSize:16, fontWeight:800 }}>{plan.name}</p>
              {form.plan===plan.id && <span style={{ fontSize:11, fontWeight:700, color:C.accent }}>✓ Selected</span>}
            </div>
            <p style={{ fontSize:28, fontWeight:900, color:C.accent, fontFamily:fontMono, marginBottom:4 }}>₨{plan.price}</p>
            <p style={{ fontSize:12, color:C.textMuted, marginBottom:14 }}>per month</p>
            {plan.features.map(f => (
              <p key={f} style={{ fontSize:12, color:C.textDim, marginBottom:5, display:"flex", alignItems:"center", gap:6 }}>
                <span style={{ color:C.accent }}>✓</span> {f}
              </p>
            ))}
          </div>
        ))}
      </div>

      {!submitted ? (
        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:24, maxWidth:500 }}>
          <h3 style={{ fontSize:16, fontWeight:700, marginBottom:20 }}>JazzCash Payment</h3>
          <div style={{ background:C.bg, borderRadius:12, padding:16, marginBottom:20, border:`1px solid ${C.border}` }}>
            <p style={{ fontSize:13, color:C.textMuted, marginBottom:6 }}>JazzCash Number par payment karein:</p>
            <p style={{ fontSize:22, fontWeight:800, color:C.accent, fontFamily:fontMono }}>0308-1365193</p>
            <p style={{ fontSize:12, color:C.textMuted, marginTop:4 }}>Account Name: Khubaib</p>
            <p style={{ fontSize:14, fontWeight:700, color:C.warn, marginTop:10 }}>
              Amount: ₨{plans.find(p=>p.id===form.plan)?.price?.toLocaleString()}
            </p>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <label style={{ fontSize:13, fontWeight:500, color:C.textDim }}>Transaction ID *</label>
              <input value={form.transaction_id} onChange={e=>setForm(f=>({...f,transaction_id:e.target.value}))}
                placeholder="JazzCash transaction ID paste karein"
                style={{ width:"100%", padding:"10px 14px", background:C.bg, border:`1.5px solid ${C.border}`, borderRadius:10, color:C.text, fontSize:14, outline:"none", fontFamily:fontMono }}
                onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <label style={{ fontSize:13, fontWeight:500, color:C.textDim }}>Note (optional)</label>
              <input value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))}
                placeholder="Koi baat batana ho toh..."
                style={{ width:"100%", padding:"10px 14px", background:C.bg, border:`1.5px solid ${C.border}`, borderRadius:10, color:C.text, fontSize:14, outline:"none" }}
                onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/>
            </div>
            <button onClick={handleSubmit} disabled={loading}
              style={{ padding:"12px 0", borderRadius:10, border:"none", background:C.accent, color:C.bg, fontWeight:700, fontSize:15, cursor:loading?"not-allowed":"pointer", fontFamily:font, opacity:loading?0.7:1 }}>
              {loading ? "Submit ho raha hai..." : `Submit Payment Request →`}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ background:C.accentDim, border:`1px solid ${C.accent}40`, borderRadius:16, padding:24, maxWidth:500 }}>
          <p style={{ fontSize:18, fontWeight:700, color:C.accent, marginBottom:8 }}>✅ Request Submit Ho Gaya!</p>
          <p style={{ fontSize:14, color:C.textDim }}>Admin aapki payment verify karega aur plan activate kar dega. Usually 1-2 ghante mein ho jata hai.</p>
        </div>
      )}

      {history.length > 0 && (
        <div style={{ marginTop:32 }}>
          <h3 style={{ fontSize:16, fontWeight:700, marginBottom:14 }}>Payment History</h3>
          <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ borderBottom:`1px solid ${C.border}` }}>
                  {["Plan","Amount","TXN ID","Status","Date"].map(h => (
                    <th key={h} style={{ padding:"11px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:.5 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((r,i) => (
                  <tr key={i} style={{ borderBottom:`1px solid ${C.border}` }}>
                    <td style={{ padding:"11px 14px" }}><span style={{ padding:"3px 10px", borderRadius:8, fontSize:12, fontWeight:700, background:C.blueDim, color:C.blue }}>{r.plan}</span></td>
                    <td style={{ padding:"11px 14px", fontSize:13, fontFamily:fontMono, color:C.accent }}>₨{r.amount?.toLocaleString()}</td>
                    <td style={{ padding:"11px 14px", fontSize:12, color:C.textDim, fontFamily:fontMono }}>{r.transaction_id}</td>
                    <td style={{ padding:"11px 14px" }}><span style={{ padding:"3px 10px", borderRadius:8, fontSize:12, fontWeight:700, color:statusColor(r.status), background:statusColor(r.status)+"18" }}>{r.status}</span></td>
                    <td style={{ padding:"11px 14px", fontSize:12, color:C.textMuted }}>{formatDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

const SettingsPage = ({ provider, setProvider, showToast }) => {
  const [form, setForm] = useState({ phone: provider?.phone || "", city: provider?.city || "" })
  const [loading, setLoading] = useState(false)
  const [testing, setTesting] = useState(false)

  const handleSave = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.from('providers').update({ phone: form.phone, city: form.city }).eq('id', provider.id)
      if (error) throw error
      setProvider(p => ({ ...p, ...form }))
      showToast("Settings saved")
    } catch (err) { showToast(err.message, "error") }
    finally { setLoading(false) }
  }

  const handleTest = async () => {
    if (!form.phone) { showToast("Enter your business phone first", "error"); return }
    setTesting(true)
    try {
      await sendWhatsApp({ phone: form.phone, message: "✅ RenewPro: WhatsApp connection test successful!" })
      showToast("Test message sent!")
    } catch (err) { showToast("Test failed: " + err.message, "error") }
    finally { setTesting(false) }
  }

  return (
    <div>
      <div style={{ marginBottom:32 }}>
        <h2 style={{ fontSize:26, fontWeight:800 }}>Settings</h2>
        <p style={{ color:C.textMuted, fontSize:14, marginTop:4 }}>Business info & WhatsApp test</p>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24, maxWidth:800 }}>
        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:24 }}>
          <h3 style={{ fontSize:16, fontWeight:700, marginBottom:20, display:"flex", alignItems:"center", gap:8 }}>
            <Icon d={Icons.settings} size={18} color={C.blue}/> Business Info
          </h3>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Input label="Your Business Phone" value={form.phone} onChange={v => setForm(f=>({...f,phone:v}))} placeholder="03001234567"/>
            <Input label="City" value={form.city} onChange={v => setForm(f=>({...f,city:v}))} placeholder="Karachi"/>
            <p style={{ fontSize:12, color:C.textMuted }}>Yeh phone number WhatsApp messages mein customers ko dikhega.</p>
            <Button onClick={handleSave} loading={loading} icon="check">Save Settings</Button>
          </div>
        </div>
        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:24 }}>
          <h3 style={{ fontSize:16, fontWeight:700, marginBottom:20, display:"flex", alignItems:"center", gap:8 }}>
            <Icon d={Icons.send} size={18} color={C.accent}/> WhatsApp (WaSenderAPI)
          </h3>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ padding:"12px 14px", background:C.accentDim, borderRadius:10, border:`1px solid ${C.accent}30` }}>
              <p style={{ fontSize:13, color:C.accent, fontWeight:600 }}>✅ Connected via WaSenderAPI</p>
              <p style={{ fontSize:12, color:C.textMuted, marginTop:4 }}>Aapke number se messages jayenge</p>
            </div>
            <p style={{ fontSize:12, color:C.textMuted }}>Upar business phone save karein, phir test karein.</p>
            <Button onClick={handleTest} variant="outline" loading={testing} icon="send" small>Send Test Message</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── SIDEBAR ─────────────────────────────────────────────
const Sidebar = ({ active, setActive, provider, onLogout }) => {
  const mob = useIsMobile()
  const [open, setOpen] = useState(false)
  const items = [
    { id:"dashboard", icon:"dashboard", label:"Dashboard" },
    { id:"customers", icon:"users", label:"Customers" },
    { id:"packages", icon:"package", label:"Packages" },
    { id:"notifications", icon:"bell", label:"Notifications" },
    { id:"billing", icon:"dollar", label:"Billing & Plans" },
    { id:"settings", icon:"settings", label:"Settings" },
  ]

  if (mob) return (
    <>
      {/* Fixed top bar */}
      <div style={{ position:"fixed", top:0, left:0, right:0, zIndex:200, height:52, background:C.card, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", padding:"0 16px", gap:12 }}>
        <button onClick={()=>setOpen(o=>!o)} style={{ background:"none", border:"none", cursor:"pointer", color:C.text, display:"flex", padding:6 }}>
          <Icon d={open ? Icons.x : "M3 12h18 M3 6h18 M3 18h18"} size={22}/>
        </button>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:28, height:28, borderRadius:7, background:`linear-gradient(135deg,${C.accent},${C.blue})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Icon d={Icons.wifi} size={14} color="#fff"/>
          </div>
          <p style={{ fontSize:15, fontWeight:800 }}>Renew<span style={{color:C.accent}}>Pro</span></p>
        </div>
        {provider && <span style={{ marginLeft:"auto", fontSize:12, color:C.textMuted }}>{provider.plan} plan</span>}
      </div>
      {/* Spacer */}
      <div style={{ height:52 }}/>
      {/* Overlay */}
      {open && <div onClick={()=>setOpen(false)} style={{ position:"fixed", inset:0, zIndex:300, background:"rgba(0,0,0,0.55)" }}/>}
      {/* Drawer */}
      <div style={{ position:"fixed", top:0, left:0, bottom:0, zIndex:400, width:260, background:C.card, borderRight:`1px solid ${C.border}`, padding:"16px 12px", display:"flex", flexDirection:"column", transform: open ? "translateX(0)" : "translateX(-100%)", transition:"transform 0.25s ease" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"0 8px", marginBottom:8 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:`linear-gradient(135deg,${C.accent},${C.blue})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Icon d={Icons.wifi} size={16} color="#fff"/>
          </div>
          <div>
            <p style={{ fontSize:15, fontWeight:800 }}>Renew<span style={{color:C.accent}}>Pro</span></p>
            <p style={{ fontSize:11, color:C.textMuted }}>Subscription Manager</p>
          </div>
          <button onClick={()=>setOpen(false)} style={{ marginLeft:"auto", background:"none", border:"none", cursor:"pointer", color:C.textMuted }}>
            <Icon d={Icons.x} size={18}/>
          </button>
        </div>
        <div style={{ width:"100%", height:1, background:C.border, margin:"12px 0 16px" }}/>
        <div style={{ flex:1, display:"flex", flexDirection:"column", gap:4 }}>
          {items.map(item => (
            <button key={item.id} onClick={()=>{ setActive(item.id); setOpen(false) }} style={{ display:"flex", alignItems:"center", gap:12, padding:"13px 14px", borderRadius:12, border:"none", cursor:"pointer", fontSize:14, fontWeight:500, fontFamily:font, transition:"all 0.2s", textAlign:"left", background:active===item.id?C.accentDim:"transparent", color:active===item.id?C.accent:C.textDim, width:"100%" }}>
              <Icon d={Icons[item.icon]} size={18}/>{item.label}
            </button>
          ))}
        </div>
        <div style={{ borderTop:`1px solid ${C.border}`, paddingTop:16 }}>
          {provider && (
            <div style={{ padding:"8px 8px 12px" }}>
              <p style={{ fontSize:13, fontWeight:600 }}>{provider.name}</p>
              <p style={{ fontSize:11, color:C.textMuted }}>{provider.plan} plan · {provider.status}</p>
            </div>
          )}
          <button onClick={()=>{ onLogout(); setOpen(false) }} style={{ display:"flex", alignItems:"center", gap:10, width:"100%", padding:"11px 14px", borderRadius:12, border:"none", background:"transparent", color:C.danger, cursor:"pointer", fontSize:14, fontWeight:500, fontFamily:font }}>
            <Icon d={Icons.logout} size={18}/>Logout
          </button>
        </div>
      </div>
    </>
  )

  return (
    <div style={{ width:240, minHeight:"100vh", background:C.card, borderRight:`1px solid ${C.border}`, padding:"24px 16px", display:"flex", flexDirection:"column" }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, padding:"0 8px", marginBottom:36 }}>
        <div style={{ width:36, height:36, borderRadius:10, background:`linear-gradient(135deg, ${C.accent}, ${C.blue})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <Icon d={Icons.wifi} size={18} color="#fff"/>
        </div>
        <div>
          <p style={{ fontSize:16, fontWeight:700 }}>Renew<span style={{color:C.accent}}>Pro</span></p>
          <p style={{ fontSize:11, color:C.textMuted }}>Subscription Manager</p>
        </div>
      </div>
      <div style={{ flex:1, display:"flex", flexDirection:"column", gap:4 }}>
        {items.map(item => (
          <button key={item.id} onClick={() => setActive(item.id)} style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 14px", borderRadius:12, border:"none", cursor:"pointer", fontSize:14, fontWeight:500, fontFamily:font, transition:"all 0.2s", textAlign:"left", background:active===item.id?C.accentDim:"transparent", color:active===item.id?C.accent:C.textDim, width:"100%" }}>
            <Icon d={Icons[item.icon]} size={18}/>{item.label}
          </button>
        ))}
      </div>
      <div style={{ borderTop:`1px solid ${C.border}`, paddingTop:16 }}>
        {provider && (
          <div style={{ padding:"8px 8px 12px", marginBottom:8 }}>
            <p style={{ fontSize:13, fontWeight:600 }}>{provider.name}</p>
            <p style={{ fontSize:11, color:C.textMuted }}>{provider.plan} plan · {provider.status}</p>
          </div>
        )}
        <button onClick={onLogout} style={{ display:"flex", alignItems:"center", gap:10, width:"100%", padding:"10px 14px", borderRadius:12, border:"none", background:"transparent", color:C.danger, cursor:"pointer", fontSize:14, fontWeight:500, fontFamily:font }}>
          <Icon d={Icons.logout} size={18}/>Logout
        </button>
      </div>
    </div>
  )
}

// ─── LOGIN PAGE ──────────────────────────────────────────
const LoginPage = ({ onLogin }) => {
  const [isSignup, setIsSignup] = useState(false)
  const [form, setForm] = useState({ email:"", password:"", name:"", company:"", city:"", phone:"" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async () => {
    setError(""); setLoading(true)
    try {
      if (isSignup) {
        if (!form.name || !form.company || !form.email || !form.password) throw new Error("Please fill all fields")
        await signUp(form)
        setError("✅ Account created! Check your email to confirm, then login.")
        setIsSignup(false)
      } else {
        const data = await signIn({ email: form.email, password: form.password })
        const provider = await getProvider(data.user.id)
        onLogin(data.user, provider)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center",
      background:`radial-gradient(ellipse at 30% 20%, rgba(6,214,160,0.06) 0%, transparent 50%), ${C.bg}` }}>
      <div className="fade-in" style={{ width:"100%", maxWidth:420, padding:20 }}>
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ width:64, height:64, borderRadius:18, background:`linear-gradient(135deg, ${C.accent}, ${C.blue})`, display:"inline-flex", alignItems:"center", justifyContent:"center", marginBottom:16 }}>
            <Icon d={Icons.wifi} size={32} color="#fff"/>
          </div>
          <h1 style={{ fontSize:28, fontWeight:800 }}>Renew<span style={{color:C.accent}}>Pro</span></h1>
          <p style={{ color:C.textMuted, fontSize:14, marginTop:6 }}>Smart subscription renewal automation</p>
        </div>
        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:20, padding:32 }}>
          <div style={{ display:"flex", background:C.bg, borderRadius:12, padding:4, marginBottom:24 }}>
            {["Login","Sign Up"].map((t,i) => (
              <button key={t} onClick={() => setIsSignup(i===1)} style={{
                flex:1, padding:"10px 0", borderRadius:10, border:"none", fontSize:14, fontWeight:600,
                fontFamily:font, cursor:"pointer", transition:"all 0.2s",
                background: (i===0 ? !isSignup : isSignup) ? C.accent : "transparent",
                color: (i===0 ? !isSignup : isSignup) ? C.bg : C.textMuted,
              }}>{t}</button>
            ))}
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            {isSignup && <Input label="Full Name" value={form.name} onChange={v=>setForm(f=>({...f,name:v}))} placeholder="Your name"/>}
            {isSignup && <Input label="Company / ISP Name" value={form.company} onChange={v=>setForm(f=>({...f,company:v}))} placeholder="FastNet WiFi"/>}
            {isSignup && <Input label="Phone" value={form.phone} onChange={v=>setForm(f=>({...f,phone:v}))} placeholder="03001234567"/>}
            {isSignup && <Input label="City" value={form.city} onChange={v=>setForm(f=>({...f,city:v}))} placeholder="Karachi"/>}
            <Input label="Email" value={form.email} onChange={v=>setForm(f=>({...f,email:v}))} placeholder="you@company.com" type="email"/>
            <Input label="Password" value={form.password} onChange={v=>setForm(f=>({...f,password:v}))} placeholder="••••••••" type="password"/>
            {error && <p style={{ fontSize:13, color: error.startsWith("✅") ? C.accent : C.danger, padding:"8px 12px", background: error.startsWith("✅") ? C.accentDim : C.dangerDim, borderRadius:8 }}>{error}</p>}
            <Button full onClick={handleSubmit} icon="zap" loading={loading}>
              {isSignup ? "Start Free Trial →" : "Login →"}
            </Button>
          </div>
          {isSignup && <p style={{ textAlign:"center", fontSize:12, color:C.textMuted, marginTop:16 }}>✨ 3-day free trial · No credit card required</p>}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN APP ────────────────────────────────────────────
export default function ProviderDashboard() {
  const [user, setUser] = useState(null)
  const [provider, setProvider] = useState(null)
  const [customers, setCustomers] = useState([])
  const [packages, setPackages] = useState([])
  const [logs, setLogs] = useState([])
  const [active, setActive] = useState("dashboard")
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type="success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        try {
          const prov = await getProvider(session.user.id)
          setUser(session.user)
          setProvider(prov)
        } catch (_) {}
      }
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!provider) return
    fetchCustomers()
    fetchPackages()
    fetchLogs()
  }, [provider])

  const fetchCustomers = async () => {
    const { data } = await supabase.from('customers').select('*').eq('provider_id', provider.id).order('expiry_date', { ascending: true })
    if (data) setCustomers(data)
  }

  const fetchPackages = async () => {
    const { data } = await supabase.from('packages').select('*').eq('provider_id', provider.id).eq('is_active', true).order('price', { ascending: true })
    if (data) setPackages(data)
  }

  const fetchLogs = async () => {
    const { data } = await supabase.from('message_logs').select('*').eq('provider_id', provider.id).order('sent_at', { ascending: false }).limit(100)
    if (data) setLogs(data)
  }

  const handleLogin = (user, prov) => { setUser(user); setProvider(prov) }

  const handleLogout = async () => {
    await signOut()
    setUser(null); setProvider(null); setCustomers([]); setLogs([])
  }

  if (loading) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:C.bg }}>
      <p style={{ color:C.textMuted, fontSize:16 }}>Loading...</p>
    </div>
  )

  if (!user || !provider) return (
    <>
      <style>{globalStyles}</style>
      <LoginPage onLogin={handleLogin}/>
    </>
  )

  const mob = useIsMobile()
  return (
    <>
      <style>{globalStyles}</style>
      <div style={{ display:"flex", minHeight:"100vh" }}>
        <Sidebar active={active} setActive={setActive} provider={provider} onLogout={handleLogout}/>
        <main style={{ flex:1, padding: mob ? 14 : 32, overflowY:"auto", minWidth:0 }}>
          {active === "dashboard" && <DashboardPage customers={customers} logs={logs} provider={provider}/>}
          {active === "customers" && <CustomersPage customers={customers} setCustomers={setCustomers} provider={provider} packages={packages} showToast={showToast}/>}
          {active === "packages" && <PackagesPage packages={packages} setPackages={setPackages} provider={provider} showToast={showToast}/>}
          {active === "notifications" && <NotificationsPage logs={logs} customers={customers} provider={provider} showToast={showToast} refreshLogs={fetchLogs}/>}
          {active === "billing" && <BillingPage provider={provider} setProvider={setProvider} showToast={showToast}/>}
          {active === "settings" && <SettingsPage provider={provider} setProvider={setProvider} showToast={showToast}/>}
        </main>
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)}/>}
    </>
  )
}
