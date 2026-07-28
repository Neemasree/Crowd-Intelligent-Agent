import React, { useState, useEffect, useRef, useCallback } from "react";

const COLORS = {
  LOW:      { bg: "#0f2a1a", bar: "#22c55e", text: "#4ade80", glow: "#22c55e", dim: "#14532d" },
  MEDIUM:   { bg: "#2a1f0a", bar: "#f59e0b", text: "#fbbf24", glow: "#f59e0b", dim: "#78350f" },
  HIGH:     { bg: "#2a0a0a", bar: "#ef4444", text: "#f87171", glow: "#ef4444", dim: "#7f1d1d" },
  CRITICAL: { bg: "#1a0020", bar: "#a855f7", text: "#c084fc", glow: "#a855f7", dim: "#4a044e" },
  error:    { bg: "#1a1a2e", bar: "#6366f1", text: "#818cf8", glow: "#6366f1", dim: "#1e1b4b" },
  idle:     { bg: "#0d1117", bar: "#334155", text: "#94a3b8", glow: "#334155", dim: "#1e293b" },
};

const SEVERITY_ICON = { LOW: "🟢", MEDIUM: "🟡", HIGH: "🔴", CRITICAL: "🚨", error: "⚠️" };
const POLL_INTERVAL = 5000;
const TOTAL_SLOTS = 40;

function speak(text) {
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9;
  u.pitch = 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

/* ── single stick person SVG ── */
function StickPerson({ color, glow, walking, delay = 0, entering = false }) {
  return (
    <svg
      width="18" height="34" viewBox="0 0 18 34" fill="none"
      style={{
        animation: entering
          ? `enterPerson 0.5s ${delay}s ease-out both`
          : walking
          ? `idleWalk 0.8s ${delay}s ease-in-out infinite alternate`
          : "none",
        filter: `drop-shadow(0 0 3px ${glow})`,
      }}
    >
      {/* head */}
      <circle cx="9" cy="4" r="3.5" fill={color} />
      {/* body */}
      <line x1="9" y1="7.5" x2="9" y2="20" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {/* arms */}
      <line x1="9" y1="11"
        x2="3" y2="17" stroke={color} strokeWidth="1.5" strokeLinecap="round"
        style={{ transformOrigin: "9px 11px", animation: `armL 0.5s ${delay}s ease-in-out infinite alternate` }}
      />
      <line x1="9" y1="11"
        x2="15" y2="17" stroke={color} strokeWidth="1.5" strokeLinecap="round"
        style={{ transformOrigin: "9px 11px", animation: `armR 0.5s ${delay + 0.25}s ease-in-out infinite alternate` }}
      />
      {/* legs */}
      <line x1="9" y1="20"
        x2="5" y2="31" stroke={color} strokeWidth="2" strokeLinecap="round"
        style={{ transformOrigin: "9px 20px", animation: `legL 0.5s ${delay}s ease-in-out infinite alternate` }}
      />
      <line x1="9" y1="20"
        x2="13" y2="31" stroke={color} strokeWidth="2" strokeLinecap="round"
        style={{ transformOrigin: "9px 20px", animation: `legR 0.5s ${delay + 0.25}s ease-in-out infinite alternate` }}
      />
    </svg>
  );
}

/* ── gate SVG ── */
function Gate({ col }) {
  return (
    <svg width="64" height="80" viewBox="0 0 64 80" style={{ filter: `drop-shadow(0 0 6px ${col.glow})` }}>
      {/* left post */}
      <rect x="4" y="24" width="8" height="52" rx="2" fill={col.bar} />
      {/* right post */}
      <rect x="52" y="24" width="8" height="52" rx="2" fill={col.bar} />
      {/* arch */}
      <path d="M4 24 Q32 2 60 24" stroke={col.bar} strokeWidth="6" fill="none" strokeLinecap="round" />
      {/* crossbar */}
      <rect x="12" y="24" width="40" height="3" rx="1.5" fill={col.bar} opacity="0.5" />
      {/* ground */}
      <rect x="0" y="75" width="64" height="3" rx="1.5" fill={col.bar} opacity="0.3" />
    </svg>
  );
}

/* ── venue scene: gate on right, people fill from right to left ── */
function VenueScene({ occupancyPct, severity }) {
  const col = COLORS[severity] || COLORS.idle;
  const filledCount = Math.round((Math.min(occupancyPct, 100) / 100) * TOTAL_SLOTS);

  // track which slots just entered (for animation)
  const prevCount = useRef(0);
  const [entering, setEntering] = useState(new Set());

  useEffect(() => {
    const newSlots = new Set();
    for (let i = prevCount.current; i < filledCount; i++) newSlots.add(i);
    if (newSlots.size > 0) {
      setEntering(newSlots);
      const t = setTimeout(() => setEntering(new Set()), 1200);
      prevCount.current = filledCount;
      return () => clearTimeout(t);
    }
    prevCount.current = filledCount;
  }, [filledCount]);

  // 8 cols × 5 rows = 40 slots
  const COLS = 8;
  const ROWS = 5;

  return (
    <div style={{ position: "relative", width: "100%", padding: "16px 0 8px" }}>

      {/* venue label */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, padding: "0 4px" }}>
        <span style={{ color: col.text, fontSize: 12, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>
          Venue
        </span>
        <span style={{ color: col.text, fontSize: 12 }}>
          {filledCount} / {TOTAL_SLOTS} slots
        </span>
      </div>

      {/* main scene */}
      <div style={{
        display: "flex", alignItems: "flex-end", gap: 0,
        background: col.bg, border: `1px solid ${col.bar}44`,
        borderRadius: 14, padding: "14px 10px 10px", position: "relative",
        minHeight: 120,
      }}>

        {/* people grid — fills left portion */}
        <div style={{
          flex: 1, display: "grid",
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gridTemplateRows: `repeat(${ROWS}, 1fr)`,
          gap: 2, alignItems: "end", minHeight: 90,
        }}>
          {Array.from({ length: TOTAL_SLOTS }, (_, i) => {
            const filled = i < filledCount;
            const isEntering = entering.has(i);
            const row = Math.floor(i / COLS);
            const delayOffset = isEntering ? (i - (filledCount - entering.size)) * 0.08 : (i * 0.04) % 0.8;
            return (
              <div key={i} style={{
                display: "flex", alignItems: "flex-end", justifyContent: "center",
                height: 36, opacity: filled ? 1 : 0.08,
              }}>
                {filled
                  ? <StickPerson
                      color={col.text}
                      glow={col.glow}
                      walking={!isEntering}
                      entering={isEntering}
                      delay={delayOffset}
                    />
                  : <div style={{ width: 10, height: 10, borderRadius: "50%", background: col.dim, opacity: 0.3 }} />
                }
              </div>
            );
          })}
        </div>

        {/* gate on the right */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginLeft: 8 }}>
          <Gate col={col} />
          <span style={{ color: col.bar, fontSize: 9, letterSpacing: 1, marginTop: 2, textTransform: "uppercase" }}>Gate</span>
        </div>

        {/* CRITICAL crowd crush overlay */}
        {severity === "CRITICAL" && (
          <div style={{
            position: "absolute", inset: 0, borderRadius: 14,
            background: "rgba(168,85,247,0.07)",
            animation: "criticalPulse 0.8s ease-in-out infinite",
            pointerEvents: "none",
          }} />
        )}
      </div>

      {/* occupancy fill bar below scene */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", color: col.text, fontSize: 12, marginBottom: 5 }}>
          <span>Occupancy</span>
          <span style={{ fontWeight: 700 }}>{occupancyPct}%</span>
        </div>
        <div style={{ background: "#1e293b", borderRadius: 6, height: 10, overflow: "hidden" }}>
          <div style={{
            height: "100%", borderRadius: 6,
            width: `${Math.min(occupancyPct, 100)}%`,
            background: `linear-gradient(90deg, ${col.bar}, ${col.glow})`,
            boxShadow: `0 0 8px ${col.glow}`,
            transition: "width 0.9s ease",
          }} />
        </div>
        {/* severity markers */}
        <div style={{ position: "relative", height: 14, marginTop: 2 }}>
          {[
            { pct: 85,  label: "MED",  color: "#f59e0b" },
            { pct: 100, label: "HIGH", color: "#ef4444" },
            { pct: 120, label: "CRIT", color: "#a855f7" },
          ].map(({ pct, label, color }) => (
            <div key={pct} style={{
              position: "absolute", left: `${Math.min(pct, 100)}%`,
              transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center",
            }}>
              <div style={{ width: 1, height: 5, background: color, opacity: 0.6 }} />
              <span style={{ color, fontSize: 8, opacity: 0.7 }}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HistoryRow({ entry }) {
  const sev = entry.status === "error" ? "error" : entry.severity;
  const col = COLORS[sev] || COLORS.idle;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 12px", borderBottom: "1px solid #1e293b", fontSize: 12 }}>
      <span>{SEVERITY_ICON[sev] || "⚪"}</span>
      <span style={{ color: col.text, fontWeight: 600, minWidth: 68 }}>{sev || "ERROR"}</span>
      <span style={{ color: "#64748b", flex: 1 }}>{entry.reason}</span>
      {entry.data?.occupancy_pct != null && <span style={{ color: "#475569" }}>{entry.data.occupancy_pct}%</span>}
      <span style={{ color: "#334155", minWidth: 76, textAlign: "right" }}>{entry.timestamp?.slice(11, 19)}</span>
    </div>
  );
}

export default function CrowdAgent() {
  const [form, setForm] = useState({ queue: "", capacity: "", incoming_group: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [autoPolling, setAutoPolling] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [muted, setMuted] = useState(false);
  const prevSeverityRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetch("/api/crowd/state").then(r => r.json()).then(d => {
      if (d.current_queue != null) setForm(f => ({ ...f, queue: String(d.current_queue) }));
    }).catch(() => {});
  }, []);

  const severity = result?.status === "error" ? "error" : result?.severity || "idle";
  const col = COLORS[severity] || COLORS.idle;
  const occupancy = result?.data?.occupancy_pct ?? 0;

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/crowd/history?limit=20");
      setHistory([...(await res.json())].reverse());
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    if (!autoPolling) { clearInterval(pollRef.current); return; }
    pollRef.current = setInterval(() => {
      if (form.queue && form.capacity) submitAnalysis();
    }, POLL_INTERVAL);
    return () => clearInterval(pollRef.current);
  }, [autoPolling, form]);

  async function submitAnalysis() {
    setLoading(true);
    try {
      const res = await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          queue: form.queue === "" ? null : form.queue,
          capacity: form.capacity === "" ? null : form.capacity,
          incoming_group: form.incoming_group === "" ? 0 : form.incoming_group,
        }),
      });
      const data = await res.json();
      setResult(data);
      if (data.status === "ok") {
        const newSev = data.severity;
        if (!muted && newSev !== prevSeverityRef.current) {
          if (newSev === "CRITICAL") speak("Attention. Gate capacity exceeded. Immediate crowd control measures are required.");
          else if (newSev === "HIGH") speak("Warning. Queue is approaching gate capacity.");
          else if (newSev === "MEDIUM") speak("Caution. Queue is building up.");
        }
        prevSeverityRef.current = newSev;
        setForm(f => ({ ...f, queue: String(data.data.projected_queue), incoming_group: "" }));
      }
      fetchHistory();
    } catch {
      setResult({ status: "error", severity: null, reason: "Network error — is the Flask server running?", recommendations: [], data: {}, timestamp: new Date().toISOString() });
    }
    setLoading(false);
  }

  const capacityWarning = (() => {
    const q = parseFloat(form.queue);
    const c = parseFloat(form.capacity);
    const g = parseFloat(form.incoming_group) || 0;
    if (!isNaN(q) && !isNaN(c) && g > 0 && (q + g) > c) {
      return `⚠️ Adding ${g} people will exceed gate capacity by ${Math.round((q + g) - c)}.`;
    }
    return null;
  })();

  function handleSubmit(e) { e.preventDefault(); submitAnalysis(); }

  const inputStyle = {
    width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #334155",
    background: "#0f172a", color: "#e2e8f0", fontSize: 14, outline: "none", boxSizing: "border-box",
  };
  const labelStyle = { color: "#94a3b8", fontSize: 12, marginBottom: 4, display: "block" };

  return (
    <>
      <style>{`
        @keyframes enterPerson {
          0%   { transform: translateX(40px) scale(0.4); opacity: 0; }
          70%  { transform: translateX(-4px) scale(1.05); opacity: 1; }
          100% { transform: translateX(0) scale(1); opacity: 1; }
        }
        @keyframes idleWalk {
          0%   { transform: translateY(0px); }
          100% { transform: translateY(-2px); }
        }
        @keyframes armL {
          from { transform: rotate(-20deg); }
          to   { transform: rotate(10deg); }
        }
        @keyframes armR {
          from { transform: rotate(10deg); }
          to   { transform: rotate(-20deg); }
        }
        @keyframes legL {
          from { transform: rotate(-18deg); }
          to   { transform: rotate(10deg); }
        }
        @keyframes legR {
          from { transform: rotate(10deg); }
          to   { transform: rotate(-18deg); }
        }
        @keyframes criticalPulse {
          0%,100% { opacity: 0; }
          50%     { opacity: 1; }
        }
        @keyframes flash {
          0%,100% { opacity: 1; } 50% { opacity: 0.35; }
        }
        @keyframes glow {
          0%,100% { box-shadow: 0 0 0 0 transparent; }
          50%     { box-shadow: 0 0 20px 4px var(--glow); }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #020817; font-family: 'Segoe UI', sans-serif; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        .dashboard-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
        @media (min-width: 760px) {
          .dashboard-shell { max-width: 1160px !important; }
          .dashboard-grid { grid-template-columns: minmax(420px, 0.95fr) minmax(500px, 1.05fr); align-items: start; }
          .venue-card { margin-bottom: 0 !important; }
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: "#020817", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div className="dashboard-shell" style={{ width: "100%", maxWidth: 520 }}>

          {/* header */}
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: "#475569", letterSpacing: 3, textTransform: "uppercase", marginBottom: 5 }}>
              🤖 Agent 1 · Multi-Agent System
            </div>
            <h1 style={{ color: "#e2e8f0", fontSize: 22, fontWeight: 700 }}>Crowd Intelligence Agent</h1>
            <p style={{ color: "#475569", fontSize: 11, marginTop: 3 }}>Entrance congestion monitor</p>
          </div>

          {/* CRITICAL / Limit Exceeded banner */}
          {severity === "CRITICAL" && (
            <div style={{
              background: "#2d0040", border: "1px solid #a855f7", borderRadius: 10,
              padding: "10px 16px", marginBottom: 14, textAlign: "center",
              animation: "flash 0.8s ease-in-out infinite",
            }}>
              <span style={{ color: "#c084fc", fontWeight: 700, fontSize: 13 }}>
                🚨 GATE LIMIT EXCEEDED — Crowd has surpassed gate capacity!
              </span>
            </div>
          )}

          <div className="dashboard-grid">
          {/* venue scene */}
          <div className="venue-card" style={{
            background: "#0d1117", border: `1px solid ${col.bar}33`,
            borderRadius: 16, padding: "14px 16px", marginBottom: 14,
            position: "relative", "--glow": col.glow,
            animation: result && result.status === "ok" ? "glow 2.5s ease-in-out infinite" : "none",
          }}>
            {/* live dot */}
            {autoPolling && (
              <div style={{ position: "absolute", top: 12, right: 14, display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", animation: "flash 1s infinite" }} />
                <span style={{ color: "#22c55e", fontSize: 10 }}>LIVE</span>
              </div>
            )}
            <VenueScene occupancyPct={occupancy} severity={severity} />
          </div>

          <div>
          {/* form */}
          <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 16, padding: 20 }}>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={labelStyle}>Current Queue</label>
                  <input style={inputStyle} placeholder="e.g. 185" value={form.queue}
                    onChange={e => setForm(f => ({ ...f, queue: e.target.value }))} />
                </div>
                <div>
                  <label style={labelStyle}>Gate Capacity</label>
                  <input style={inputStyle} placeholder="e.g. 200" value={form.capacity}
                    onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} />
                </div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>Incoming Group <span style={{ color: "#475569" }}>(optional)</span></label>
                <input style={inputStyle} placeholder="e.g. 20" value={form.incoming_group}
                  onChange={e => setForm(f => ({ ...f, incoming_group: e.target.value }))} />
                {capacityWarning && (
                  <div style={{ marginTop: 6, padding: "6px 10px", borderRadius: 6, background: "#2a1f0a", border: "1px solid #f59e0b55", color: "#fbbf24", fontSize: 12 }}>
                    {capacityWarning}
                  </div>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 10 }}>
                <button type="submit" disabled={loading} style={{
                  padding: "10px 0", borderRadius: 10, border: "none",
                  background: loading ? "#1e293b" : `linear-gradient(135deg, ${col.bar}, ${col.glow})`,
                  color: "#fff", fontSize: 14, fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer", transition: "background 0.4s",
                }}>
                  {loading ? "Analysing…" : "Analyse Crowd"}
                </button>
                <button type="button" onClick={() => setAutoPolling(p => !p)} style={{
                  padding: "10px 14px", borderRadius: 10,
                  border: `1px solid ${autoPolling ? "#22c55e" : "#334155"}`,
                  background: autoPolling ? "#0f2a1a" : "#0d1117",
                  color: autoPolling ? "#4ade80" : "#64748b",
                  fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>
                  {autoPolling ? "⏹ Stop" : "▶ Auto"}
                </button>
                <button type="button" onClick={() => setMuted(m => !m)} style={{
                  padding: "10px 14px", borderRadius: 10,
                  border: `1px solid ${muted ? "#334155" : "#6366f1"}`,
                  background: muted ? "#0d1117" : "#1e1b4b",
                  color: muted ? "#475569" : "#818cf8",
                  fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>
                  {muted ? "🔇" : "🔊"}
                </button>
              </div>
            </form>

            {/* result card */}
            {result && result.status !== "error" && (
              <div style={{
                marginTop: 16, padding: 14, borderRadius: 12,
                background: col.bg, border: `1px solid ${col.bar}55`,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ color: col.text, fontWeight: 700, fontSize: 18 }}>
                    {SEVERITY_ICON[result.severity]} {result.severity}
                  </span>
                  <span style={{ color: "#475569", fontSize: 11 }}>{result.timestamp?.slice(11, 19)} UTC</span>
                </div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>{result.reason}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {[["Queue", result.data.queue], ["Capacity", result.data.capacity], ["Projected", result.data.projected_queue]].map(([l, v]) => (
                    <div key={l} style={{ background: "#0d1117", borderRadius: 8, padding: "8px 6px", textAlign: "center" }}>
                      <div style={{ color: "#475569", fontSize: 10, textTransform: "uppercase", letterSpacing: 1 }}>{l}</div>
                      <div style={{ color: col.text, fontWeight: 700, fontSize: 17 }}>{v}</div>
                    </div>
                  ))}
                </div>
                {result.recommendations.length > 0 && (
                  <ul style={{ marginTop: 10, paddingLeft: 16 }}>
                    {result.recommendations.map((r, i) => (
                      <li key={i} style={{ color: "#94a3b8", fontSize: 12, marginBottom: 3 }}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {result?.status === "error" && (
              <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: col.bg, border: `1px solid ${col.bar}55` }}>
                <span style={{ color: col.text, fontSize: 13, fontWeight: 700 }}>⚠ Error: </span>
                <span style={{ color: "#94a3b8", fontSize: 13 }}>{result.reason}</span>
              </div>
            )}
          </div>

          {/* history */}
          <div style={{ marginTop: 10 }}>
            <button onClick={() => { setShowHistory(h => !h); if (!showHistory) fetchHistory(); }} style={{
              width: "100%", padding: "9px 0", borderRadius: 10,
              border: "1px solid #1e293b", background: "#0d1117",
              color: "#64748b", fontSize: 12, cursor: "pointer",
            }}>
              {showHistory ? "▲ Hide History" : "▼ Show Alert History"}
            </button>
            {showHistory && (
              <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 12, marginTop: 4, maxHeight: 240, overflowY: "auto" }}>
                {history.length === 0
                  ? <div style={{ color: "#334155", textAlign: "center", padding: 18, fontSize: 12 }}>No history yet</div>
                  : history.map((e, i) => <HistoryRow key={i} entry={e} />)
                }
              </div>
            )}
          </div>
          </div>
          </div>

          <div style={{ textAlign: "center", marginTop: 12, color: "#1e293b", fontSize: 9, letterSpacing: 1 }}>
            SHARED SCHEMA · agent · status · severity · reason · recommendations · data · timestamp
          </div>
        </div>
      </div>
    </>
  );
}
