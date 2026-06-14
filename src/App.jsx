import { useState, useEffect, useCallback } from "react";

// ─── Mock Data (substituir por chamadas reais ao Supabase) ───────────────────
const INITIAL_BARBERS = [
  { id: 1, name: "Rafael Alves", avatar: "RA", status: "available", specialty: "Corte + Barba", color: "#C8A96E" },
  { id: 2, name: "Lucas Moura", avatar: "LM", status: "busy", specialty: "Corte Degradê", color: "#7B9E87" },
  { id: 3, name: "Diego Santos", avatar: "DS", status: "available", specialty: "Barba Terapia", color: "#9B7EBD" },
];

const SERVICES = [
  { id: 1, name: "Corte Simples", duration: 30, price: 35 },
  { id: 2, name: "Corte + Barba", duration: 60, price: 60 },
  { id: 3, name: "Barba Terapia", duration: 45, price: 40 },
  { id: 4, name: "Corte Degradê", duration: 45, price: 50 },
  { id: 5, name: "Pacote Completo", duration: 90, price: 90 },
];

const INITIAL_APPOINTMENTS = [
  { id: 1, client: "João Silva", phone: "+55 11 99999-0001", service: "Corte + Barba", barber: "Rafael Alves", barberId: 1, date: "2026-06-14", time: "09:00", status: "confirmed", price: 60, notes: "" },
  { id: 2, client: "Pedro Costa", phone: "+55 11 99999-0002", service: "Corte Degradê", barber: "Lucas Moura", barberId: 2, date: "2026-06-14", time: "10:30", status: "in_progress", price: 50, notes: "Cliente VIP" },
  { id: 3, client: "Carlos Mendes", phone: "+55 11 99999-0003", service: "Barba Terapia", barber: "Diego Santos", barberId: 3, date: "2026-06-14", time: "11:00", status: "waiting", price: 40, notes: "" },
  { id: 4, client: "André Lima", phone: "+55 11 99999-0004", service: "Corte Simples", barber: "Rafael Alves", barberId: 1, date: "2026-06-14", time: "14:00", status: "confirmed", price: 35, notes: "" },
  { id: 5, client: "Marcos Rocha", phone: "+55 11 99999-0005", service: "Pacote Completo", barber: "Diego Santos", barberId: 3, date: "2026-06-15", time: "09:30", status: "confirmed", price: 90, notes: "Casamento amanhã" },
  { id: 6, client: "Felipe Souza", phone: "+55 11 99999-0006", service: "Corte + Barba", barber: "Lucas Moura", barberId: 2, date: "2026-06-13", time: "15:00", status: "completed", price: 60, notes: "" },
  { id: 7, client: "Bruno Ferreira", phone: "+55 11 99999-0007", service: "Corte Simples", barber: "Rafael Alves", barberId: 1, date: "2026-06-13", time: "16:00", status: "cancelled", price: 35, notes: "Cancelou via WhatsApp" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  waiting:     { label: "Aguardando", color: "#F59E0B", bg: "#FEF3C7", dot: "#D97706" },
  confirmed:   { label: "Confirmado", color: "#3B82F6", bg: "#DBEAFE", dot: "#2563EB" },
  in_progress: { label: "Em atendimento", color: "#8B5CF6", bg: "#EDE9FE", dot: "#7C3AED" },
  completed:   { label: "Concluído", color: "#10B981", bg: "#D1FAE5", dot: "#059669" },
  cancelled:   { label: "Cancelado", color: "#EF4444", bg: "#FEE2E2", dot: "#DC2626" },
};

const TODAY = "2026-06-14";

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  const months = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${d} ${months[parseInt(m)-1]}`;
}

// ─── Components ──────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px", borderRadius: 20,
      background: cfg.bg, color: cfg.color,
      fontSize: 11, fontWeight: 600, letterSpacing: "0.03em"
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}

function KPICard({ label, value, sub, accent, icon }) {
  return (
    <div style={{
      background: "#fff", borderRadius: 16, padding: "20px 24px",
      border: "1px solid #F0EDE8", flex: 1, minWidth: 0,
      boxShadow: "0 1px 4px rgba(0,0,0,0.04)"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: "#9B8F82", fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>{label}</p>
          <p style={{ margin: "6px 0 4px", fontSize: 28, fontWeight: 700, color: "#1A1209", fontFamily: "'Georgia', serif", lineHeight: 1 }}>{value}</p>
          {sub && <p style={{ margin: 0, fontSize: 12, color: "#9B8F82" }}>{sub}</p>}
        </div>
        <div style={{ fontSize: 22, opacity: 0.7 }}>{icon}</div>
      </div>
      {accent && <div style={{ marginTop: 14, height: 3, borderRadius: 2, background: accent, width: 40 }} />}
    </div>
  );
}

function BarberCard({ barber, appointments }) {
  const todayAppts = appointments.filter(a => a.barberId === barber.id && a.date === TODAY && a.status !== "cancelled");
  const revenue = appointments.filter(a => a.barberId === barber.id && a.status === "completed").reduce((s, a) => s + a.price, 0);
  return (
    <div style={{
      background: "#fff", borderRadius: 16, padding: "18px 20px",
      border: "1px solid #F0EDE8", display: "flex", alignItems: "center", gap: 14,
      boxShadow: "0 1px 4px rgba(0,0,0,0.04)"
    }}>
      <div style={{
        width: 46, height: 46, borderRadius: "50%",
        background: barber.color + "22", color: barber.color,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontWeight: 700, fontSize: 14, flexShrink: 0, border: `2px solid ${barber.color}44`
      }}>{barber.avatar}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontWeight: 600, fontSize: 14, color: "#1A1209" }}>{barber.name}</p>
        <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9B8F82" }}>{barber.specialty}</p>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end", marginBottom: 4 }}>
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: barber.status === "available" ? "#10B981" : "#F59E0B"
          }} />
          <span style={{ fontSize: 11, color: barber.status === "available" ? "#10B981" : "#F59E0B", fontWeight: 600 }}>
            {barber.status === "available" ? "Livre" : "Ocupado"}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 11, color: "#9B8F82" }}>{todayAppts.length} hoje · R${revenue}</p>
      </div>
    </div>
  );
}

function AppointmentRow({ appt, onStatusChange, onDelete, compact }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const nextStatuses = {
    waiting: ["confirmed", "cancelled"],
    confirmed: ["in_progress", "cancelled"],
    in_progress: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  };
  const nexts = nextStatuses[appt.status] || [];

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: compact ? "1fr 1fr auto" : "1.5fr 1fr 1fr 1fr auto",
      gap: 12, alignItems: "center",
      padding: "14px 20px", borderBottom: "1px solid #F5F2EE",
      transition: "background 0.15s"
    }}
      onMouseEnter={e => e.currentTarget.style.background = "#FAFAF8"}
      onMouseLeave={e => e.currentTarget.style.background = ""}
    >
      <div>
        <p style={{ margin: 0, fontWeight: 600, fontSize: 14, color: "#1A1209" }}>{appt.client}</p>
        <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9B8F82" }}>{appt.phone}</p>
        {appt.notes && <p style={{ margin: "2px 0 0", fontSize: 11, color: "#C8A96E", fontStyle: "italic" }}>📝 {appt.notes}</p>}
      </div>
      {!compact && (
        <>
          <div>
            <p style={{ margin: 0, fontSize: 13, color: "#4A3728", fontWeight: 500 }}>{appt.service}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9B8F82" }}>R$ {appt.price}</p>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 13, color: "#4A3728" }}>{appt.barber}</p>
          </div>
        </>
      )}
      <div>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#1A1209" }}>{appt.time}</p>
        <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9B8F82" }}>{formatDate(appt.date)}</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <StatusBadge status={appt.status} />
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              background: "none", border: "1px solid #E8E3DC", borderRadius: 8,
              cursor: "pointer", padding: "4px 8px", color: "#9B8F82", fontSize: 16,
              lineHeight: 1
            }}
          >⋯</button>
          {menuOpen && (
            <div style={{
              position: "absolute", right: 0, top: "110%", zIndex: 100,
              background: "#fff", border: "1px solid #E8E3DC", borderRadius: 12,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)", minWidth: 160, overflow: "hidden"
            }}>
              {nexts.map(s => (
                <button key={s} onClick={() => { onStatusChange(appt.id, s); setMenuOpen(false); }} style={{
                  display: "block", width: "100%", padding: "10px 16px", background: "none",
                  border: "none", cursor: "pointer", textAlign: "left", fontSize: 13,
                  color: "#1A1209", fontWeight: 500
                }}
                  onMouseEnter={e => e.currentTarget.style.background = "#FAFAF8"}
                  onMouseLeave={e => e.currentTarget.style.background = ""}
                >
                  → {STATUS_CONFIG[s].label}
                </button>
              ))}
              <button onClick={() => { onDelete(appt.id); setMenuOpen(false); }} style={{
                display: "block", width: "100%", padding: "10px 16px", background: "none",
                border: "none", borderTop: "1px solid #F0EDE8", cursor: "pointer",
                textAlign: "left", fontSize: 13, color: "#EF4444", fontWeight: 500
              }}
                onMouseEnter={e => e.currentTarget.style.background = "#FEF2F2"}
                onMouseLeave={e => e.currentTarget.style.background = ""}
              >
                🗑 Excluir
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NewAppointmentModal({ barbers, onClose, onSave }) {
  const [form, setForm] = useState({
    client: "", phone: "", service: "", barberId: "", date: TODAY, time: "09:00", notes: ""
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const selectedService = SERVICES.find(s => s.name === form.service);

  const handleSave = () => {
    if (!form.client || !form.phone || !form.service || !form.barberId || !form.time) return;
    const barber = barbers.find(b => b.id === parseInt(form.barberId));
    onSave({
      id: Date.now(),
      client: form.client, phone: form.phone, service: form.service,
      barber: barber?.name, barberId: parseInt(form.barberId),
      date: form.date, time: form.time, status: "confirmed",
      price: selectedService?.price || 0, notes: form.notes
    });
    onClose();
  };

  const inputStyle = {
    width: "100%", padding: "10px 14px", border: "1px solid #E8E3DC",
    borderRadius: 10, fontSize: 14, color: "#1A1209", background: "#FAFAF8",
    outline: "none", boxSizing: "border-box", fontFamily: "inherit"
  };
  const labelStyle = { display: "block", fontSize: 12, fontWeight: 600, color: "#9B8F82", marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "32px 28px", width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontFamily: "'Georgia', serif", color: "#1A1209" }}>Novo Agendamento</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#9B8F82" }}>×</button>
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label style={labelStyle}>Nome do Cliente</label><input style={inputStyle} value={form.client} onChange={e => set("client", e.target.value)} placeholder="João Silva" /></div>
            <div><label style={labelStyle}>WhatsApp</label><input style={inputStyle} value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+55 11 99999-0000" /></div>
          </div>
          <div>
            <label style={labelStyle}>Serviço</label>
            <select style={inputStyle} value={form.service} onChange={e => set("service", e.target.value)}>
              <option value="">Selecionar serviço...</option>
              {SERVICES.map(s => <option key={s.id} value={s.name}>{s.name} — R$ {s.price} ({s.duration}min)</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Barbeiro</label>
            <select style={inputStyle} value={form.barberId} onChange={e => set("barberId", e.target.value)}>
              <option value="">Selecionar barbeiro...</option>
              {barbers.map(b => <option key={b.id} value={b.id}>{b.name} — {b.specialty}</option>)}
            </select>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label style={labelStyle}>Data</label><input type="date" style={inputStyle} value={form.date} onChange={e => set("date", e.target.value)} /></div>
            <div><label style={labelStyle}>Horário</label><input type="time" style={inputStyle} value={form.time} onChange={e => set("time", e.target.value)} /></div>
          </div>
          <div><label style={labelStyle}>Observações</label><textarea style={{ ...inputStyle, resize: "vertical", minHeight: 70 }} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Preferências, alergias, etc..." /></div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "12px", border: "1px solid #E8E3DC", background: "none", borderRadius: 12, cursor: "pointer", fontSize: 14, color: "#9B8F82", fontWeight: 500 }}>Cancelar</button>
          <button onClick={handleSave} style={{ flex: 2, padding: "12px", border: "none", background: "#C8A96E", borderRadius: 12, cursor: "pointer", fontSize: 14, color: "#fff", fontWeight: 700 }}>Confirmar Agendamento</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function BarberShopAdmin() {
  const [appointments, setAppointments] = useState(INITIAL_APPOINTMENTS);
  const [barbers] = useState(INITIAL_BARBERS);
  const [view, setView] = useState("dashboard"); // dashboard | agenda | clientes | configuracoes
  const [filterDate, setFilterDate] = useState(TODAY);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterBarber, setFilterBarber] = useState("all");
  const [search, setSearch] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notification, setNotification] = useState(null);
  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = windowWidth < 768;

  const notify = useCallback((msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const handleStatusChange = useCallback((id, newStatus) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
    notify(`Status atualizado para "${STATUS_CONFIG[newStatus].label}"`);
  }, [notify]);

  const handleDelete = useCallback((id) => {
    setAppointments(prev => prev.filter(a => a.id !== id));
    notify("Agendamento removido", "error");
  }, [notify]);

  const handleNewAppointment = useCallback((appt) => {
    setAppointments(prev => [appt, ...prev]);
    notify("Agendamento criado com sucesso! ✓");
  }, [notify]);

  // KPIs
  const todayAppts = appointments.filter(a => a.date === TODAY);
  const todayRevenue = appointments.filter(a => a.date === TODAY && a.status === "completed").reduce((s, a) => s + a.price, 0);
  const totalRevenue = appointments.filter(a => a.status === "completed").reduce((s, a) => s + a.price, 0);
  const waiting = appointments.filter(a => a.status === "waiting" || a.status === "confirmed").length;

  // Filtered appointments
  const filtered = appointments.filter(a => {
    if (filterDate && a.date !== filterDate) return false;
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (filterBarber !== "all" && a.barberId !== parseInt(filterBarber)) return false;
    if (search && !a.client.toLowerCase().includes(search.toLowerCase()) && !a.phone.includes(search)) return false;
    return true;
  });

  const NAV = [
    { id: "dashboard", icon: "◈", label: "Dashboard" },
    { id: "agenda", icon: "◷", label: "Agenda" },
    { id: "clientes", icon: "◎", label: "Clientes" },
    { id: "configuracoes", icon: "◐", label: "Config." },
  ];

  const sidebarW = sidebarOpen ? (isMobile ? "100%" : 220) : 64;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', -apple-system, sans-serif", background: "#F7F4EF", overflow: "hidden" }}>

      {/* Sidebar */}
      <div style={{
        width: sidebarW, background: "#1A1209", color: "#fff",
        display: "flex", flexDirection: "column", flexShrink: 0,
        transition: "width 0.25s ease", overflow: "hidden",
        position: isMobile ? "absolute" : "relative", zIndex: isMobile ? 200 : 1,
        height: "100%",
        display: isMobile && !sidebarOpen ? "none" : "flex"
      }}>
        {/* Logo */}
        <div style={{ padding: sidebarOpen ? "24px 20px 20px" : "24px 0 20px", borderBottom: "1px solid rgba(255,255,255,0.08)", textAlign: sidebarOpen ? "left" : "center" }}>
          <div style={{ fontSize: sidebarOpen ? 22 : 18, fontFamily: "'Georgia', serif", color: "#C8A96E", fontWeight: 400, whiteSpace: "nowrap" }}>
            {sidebarOpen ? "✂ BarberPro" : "✂"}
          </div>
          {sidebarOpen && <p style={{ margin: "4px 0 0", fontSize: 11, color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}>PAINEL ADMIN</p>}
        </div>

        {/* Nav */}
        <nav style={{ padding: "16px 8px", flex: 1 }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => { setView(n.id); if (isMobile) setSidebarOpen(false); }} style={{
              display: "flex", alignItems: "center", gap: 12,
              width: "100%", padding: sidebarOpen ? "11px 14px" : "11px 0",
              justifyContent: sidebarOpen ? "flex-start" : "center",
              background: view === n.id ? "rgba(200,169,110,0.15)" : "none",
              border: "none", borderRadius: 10, cursor: "pointer",
              color: view === n.id ? "#C8A96E" : "rgba(255,255,255,0.5)",
              fontSize: 13, fontWeight: view === n.id ? 600 : 400,
              marginBottom: 2, transition: "all 0.15s", whiteSpace: "nowrap"
            }}>
              <span style={{ fontSize: 18, lineHeight: 1 }}>{n.icon}</span>
              {sidebarOpen && n.label}
            </button>
          ))}
        </nav>

        {/* Toggle */}
        <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{
          margin: "0 8px 16px", padding: "10px", background: "rgba(255,255,255,0.05)",
          border: "none", borderRadius: 10, cursor: "pointer", color: "rgba(255,255,255,0.4)",
          fontSize: 12, display: "flex", alignItems: "center", justifyContent: sidebarOpen ? "flex-end" : "center", gap: 6
        }}>
          {sidebarOpen ? <><span>Recolher</span><span>◁</span></> : <span>▷</span>}
        </button>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>

        {/* Topbar */}
        <div style={{
          background: "#fff", borderBottom: "1px solid #F0EDE8",
          padding: "0 24px", height: 60, display: "flex", alignItems: "center",
          justifyContent: "space-between", flexShrink: 0
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {isMobile && (
              <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#4A3728" }}>☰</button>
            )}
            <div>
              <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#1A1209" }}>
                {NAV.find(n => n.id === view)?.label}
              </h1>
              <p style={{ margin: 0, fontSize: 11, color: "#9B8F82" }}>Hoje, {new Date(TODAY).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "6px 12px", background: "#FEF3C7", borderRadius: 20,
              fontSize: 12, color: "#D97706", fontWeight: 600
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#D97706" }} />
              {waiting} aguardando
            </div>
            <button onClick={() => setShowNewModal(true)} style={{
              padding: "8px 16px", background: "#C8A96E", border: "none",
              borderRadius: 10, cursor: "pointer", color: "#fff",
              fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6
            }}>
              + {!isMobile && "Novo Agendamento"}
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: "auto", padding: "24px" }}>

          {/* DASHBOARD */}
          {view === "dashboard" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* KPIs */}
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                <KPICard label="Atendimentos Hoje" value={todayAppts.length} sub={`${todayAppts.filter(a => a.status === "completed").length} concluídos`} accent="#C8A96E" icon="✂" />
                <KPICard label="Faturamento Hoje" value={`R$ ${todayRevenue}`} sub="agendamentos concluídos" accent="#10B981" icon="💰" />
                <KPICard label="Total do Mês" value={`R$ ${totalRevenue}`} sub="todos os barbeiros" accent="#3B82F6" icon="📊" />
                <KPICard label="Barbeiros Ativos" value={barbers.filter(b => b.status === "available").length} sub={`de ${barbers.length} barbeiros`} accent="#8B5CF6" icon="👤" />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
                {/* Barbeiros */}
                <div style={{ background: "#fff", borderRadius: 16, padding: "20px", border: "1px solid #F0EDE8" }}>
                  <h3 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 700, color: "#1A1209" }}>Barbeiros</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {barbers.map(b => <BarberCard key={b.id} barber={b} appointments={appointments} />)}
                  </div>
                </div>

                {/* Próximos hoje */}
                <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #F0EDE8", overflow: "hidden" }}>
                  <div style={{ padding: "20px 20px 14px", borderBottom: "1px solid #F5F2EE" }}>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#1A1209" }}>Agenda de Hoje</h3>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <div style={{ padding: "10px 20px", fontSize: 11, fontWeight: 600, color: "#9B8F82", letterSpacing: "0.05em", display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12, borderBottom: "1px solid #F5F2EE", textTransform: "uppercase" }}>
                      <span>Cliente</span><span>Horário</span><span>Status</span>
                    </div>
                    {todayAppts.slice(0, 5).map(a => (
                      <AppointmentRow key={a.id} appt={a} onStatusChange={handleStatusChange} onDelete={handleDelete} compact />
                    ))}
                    {todayAppts.length === 0 && (
                      <div style={{ padding: "32px", textAlign: "center", color: "#9B8F82", fontSize: 13 }}>
                        Nenhum agendamento hoje
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* WhatsApp Tip */}
              <div style={{
                background: "linear-gradient(135deg, #1A1209 0%, #2D2010 100%)",
                borderRadius: 16, padding: "20px 24px",
                display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap"
              }}>
                <div style={{ fontSize: 32 }}>📱</div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 700, color: "#C8A96E", fontSize: 14 }}>Bot WhatsApp Ativo</p>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
                    Clientes podem agendar, consultar e cancelar diretamente pelo WhatsApp. 
                    Novos agendamentos aparecem aqui em tempo real.
                  </p>
                </div>
                <div style={{ padding: "8px 16px", background: "#25D366", borderRadius: 10, color: "#fff", fontSize: 12, fontWeight: 600 }}>
                  Conectado ✓
                </div>
              </div>
            </div>
          )}

          {/* AGENDA */}
          {view === "agenda" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Filters */}
              <div style={{
                background: "#fff", borderRadius: 14, padding: "16px 20px",
                border: "1px solid #F0EDE8", display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center"
              }}>
                <input
                  type="text" placeholder="🔍 Buscar cliente ou telefone..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  style={{
                    flex: 1, minWidth: 200, padding: "8px 14px", border: "1px solid #E8E3DC",
                    borderRadius: 10, fontSize: 13, color: "#1A1209", background: "#FAFAF8",
                    outline: "none", fontFamily: "inherit"
                  }}
                />
                <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                  style={{ padding: "8px 12px", border: "1px solid #E8E3DC", borderRadius: 10, fontSize: 13, color: "#1A1209", background: "#FAFAF8", outline: "none", fontFamily: "inherit" }}
                />
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                  style={{ padding: "8px 12px", border: "1px solid #E8E3DC", borderRadius: 10, fontSize: 13, color: "#1A1209", background: "#FAFAF8", outline: "none", fontFamily: "inherit" }}>
                  <option value="all">Todos os status</option>
                  {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <select value={filterBarber} onChange={e => setFilterBarber(e.target.value)}
                  style={{ padding: "8px 12px", border: "1px solid #E8E3DC", borderRadius: 10, fontSize: 13, color: "#1A1209", background: "#FAFAF8", outline: "none", fontFamily: "inherit" }}>
                  <option value="all">Todos os barbeiros</option>
                  {barbers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <button onClick={() => { setSearch(""); setFilterDate(""); setFilterStatus("all"); setFilterBarber("all"); }}
                  style={{ padding: "8px 14px", background: "none", border: "1px solid #E8E3DC", borderRadius: 10, cursor: "pointer", fontSize: 13, color: "#9B8F82" }}>
                  Limpar
                </button>
              </div>

              {/* Table */}
              <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #F0EDE8", overflow: "hidden" }}>
                <div style={{
                  padding: "14px 20px", fontSize: 11, fontWeight: 600, color: "#9B8F82",
                  letterSpacing: "0.05em", display: "grid",
                  gridTemplateColumns: "1.5fr 1fr 1fr 1fr auto",
                  gap: 12, borderBottom: "1px solid #F5F2EE", textTransform: "uppercase"
                }}>
                  <span>Cliente</span><span>Serviço</span><span>Barbeiro</span><span>Horário</span><span>Status</span>
                </div>
                {filtered.length === 0 ? (
                  <div style={{ padding: "48px", textAlign: "center", color: "#9B8F82", fontSize: 14 }}>
                    Nenhum agendamento encontrado
                  </div>
                ) : (
                  filtered.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                    .map(a => <AppointmentRow key={a.id} appt={a} onStatusChange={handleStatusChange} onDelete={handleDelete} />)
                )}
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "#9B8F82", textAlign: "right" }}>{filtered.length} agendamentos</p>
            </div>
          )}

          {/* CLIENTES */}
          {view === "clientes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {(() => {
                const clientMap = {};
                appointments.forEach(a => {
                  if (!clientMap[a.phone]) clientMap[a.phone] = { name: a.client, phone: a.phone, appointments: [] };
                  clientMap[a.phone].appointments.push(a);
                });
                const clients = Object.values(clientMap);
                return (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
                    {clients.map(c => {
                      const total = c.appointments.filter(a => a.status === "completed").reduce((s, a) => s + a.price, 0);
                      const last = c.appointments.sort((a, b) => b.date.localeCompare(a.date))[0];
                      return (
                        <div key={c.phone} style={{
                          background: "#fff", borderRadius: 16, padding: "20px",
                          border: "1px solid #F0EDE8", boxShadow: "0 1px 4px rgba(0,0,0,0.04)"
                        }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                            <div style={{
                              width: 42, height: 42, borderRadius: "50%",
                              background: "#C8A96E22", color: "#C8A96E",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontWeight: 700, fontSize: 15, flexShrink: 0
                            }}>
                              {c.name.split(" ").map(n => n[0]).slice(0, 2).join("")}
                            </div>
                            <div>
                              <p style={{ margin: 0, fontWeight: 600, fontSize: 14, color: "#1A1209" }}>{c.name}</p>
                              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9B8F82" }}>{c.phone}</p>
                            </div>
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, padding: "12px", background: "#FAFAF8", borderRadius: 10 }}>
                            <div style={{ textAlign: "center" }}>
                              <p style={{ margin: 0, fontWeight: 700, fontSize: 16, color: "#1A1209" }}>{c.appointments.length}</p>
                              <p style={{ margin: "2px 0 0", fontSize: 10, color: "#9B8F82", textTransform: "uppercase", letterSpacing: "0.04em" }}>Visitas</p>
                            </div>
                            <div style={{ textAlign: "center", borderLeft: "1px solid #F0EDE8", borderRight: "1px solid #F0EDE8" }}>
                              <p style={{ margin: 0, fontWeight: 700, fontSize: 16, color: "#C8A96E" }}>R${total}</p>
                              <p style={{ margin: "2px 0 0", fontSize: 10, color: "#9B8F82", textTransform: "uppercase", letterSpacing: "0.04em" }}>Total</p>
                            </div>
                            <div style={{ textAlign: "center" }}>
                              <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#1A1209" }}>{formatDate(last.date)}</p>
                              <p style={{ margin: "2px 0 0", fontSize: 10, color: "#9B8F82", textTransform: "uppercase", letterSpacing: "0.04em" }}>Última</p>
                            </div>
                          </div>
                          <a href={`https://wa.me/${c.phone.replace(/\D/g,"")}`} target="_blank" rel="noreferrer"
                            style={{
                              display: "block", marginTop: 12, padding: "8px", textAlign: "center",
                              background: "#25D36615", color: "#25D366", borderRadius: 10,
                              fontSize: 12, fontWeight: 600, textDecoration: "none"
                            }}>
                            📱 Abrir no WhatsApp
                          </a>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* CONFIG */}
          {view === "configuracoes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 640 }}>
              <div style={{ background: "#fff", borderRadius: 16, padding: "24px", border: "1px solid #F0EDE8" }}>
                <h3 style={{ margin: "0 0 20px", fontSize: 16, fontFamily: "'Georgia', serif", color: "#1A1209" }}>Integração WhatsApp</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {[
                    { label: "Provedor", value: "Z-API / Twilio", status: "Conectado ✓", ok: true },
                    { label: "Número", value: "+55 11 XXXXX-XXXX", status: "Ativo", ok: true },
                    { label: "Webhook URL", value: "https://seu-backend.vercel.app/webhook", status: "", ok: null },
                  ].map(item => (
                    <div key={item.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "#FAFAF8", borderRadius: 10 }}>
                      <div>
                        <p style={{ margin: 0, fontSize: 12, color: "#9B8F82", fontWeight: 500 }}>{item.label}</p>
                        <p style={{ margin: "2px 0 0", fontSize: 13, color: "#1A1209", fontFamily: item.label === "Webhook URL" ? "monospace" : "inherit" }}>{item.value}</p>
                      </div>
                      {item.status && <span style={{ fontSize: 11, color: item.ok ? "#10B981" : "#9B8F82", fontWeight: 600 }}>{item.status}</span>}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: "#fff", borderRadius: 16, padding: "24px", border: "1px solid #F0EDE8" }}>
                <h3 style={{ margin: "0 0 20px", fontSize: 16, fontFamily: "'Georgia', serif", color: "#1A1209" }}>Horário de Funcionamento</h3>
                {[["Seg – Sex", "09:00 – 19:00"], ["Sábado", "09:00 – 17:00"], ["Domingo", "Fechado"]].map(([d, h]) => (
                  <div key={d} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #F5F2EE", fontSize: 14 }}>
                    <span style={{ color: "#9B8F82" }}>{d}</span>
                    <span style={{ color: h === "Fechado" ? "#EF4444" : "#1A1209", fontWeight: 600 }}>{h}</span>
                  </div>
                ))}
              </div>

              <div style={{ background: "#1A1209", borderRadius: 16, padding: "24px" }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#C8A96E", fontFamily: "'Georgia', serif" }}>Deploy no Vercel</h3>
                <p style={{ margin: "0 0 14px", fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>
                  Este painel pode ser hospedado gratuitamente no Vercel. Conecte ao Supabase para dados em tempo real.
                </p>
                <div style={{ padding: "12px 16px", background: "rgba(255,255,255,0.05)", borderRadius: 10, fontFamily: "monospace", fontSize: 12, color: "#C8A96E" }}>
                  npx vercel deploy
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showNewModal && (
        <NewAppointmentModal barbers={barbers} onClose={() => setShowNewModal(false)} onSave={handleNewAppointment} />
      )}

      {/* Notification */}
      {notification && (
        <div style={{
          position: "fixed", bottom: 24, right: 24, zIndex: 2000,
          background: notification.type === "error" ? "#EF4444" : "#10B981",
          color: "#fff", padding: "12px 20px", borderRadius: 12,
          fontSize: 13, fontWeight: 600, boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
          animation: "fadeIn 0.2s ease"
        }}>
          {notification.type === "error" ? "🗑" : "✓"} {notification.msg}
        </div>
      )}

      <style>{`
        * { box-sizing: border-box; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0.5; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #E8E3DC; border-radius: 3px; }
      `}</style>
    </div>
  );
}