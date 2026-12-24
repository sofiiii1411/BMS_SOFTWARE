import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Printer, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import {
  AnalyticsDateRange,
  exportRowsToCsv,
  getAnalyticsSnapshot,
} from '../../services/analyticsService';
import { WebsiteIntelligencePanel } from './WebsiteIntelligencePanel';
import { ReportsAdvisorBot } from './ReportsAdvisorBot';

const panelStyle: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 16,
  padding: '18px 20px',
  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
};

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  borderBottom: '2px solid #e2e8f0',
  color: '#475569',
  fontSize: 11.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderBottom: '1px solid #f1f5f9',
  color: '#0f172a',
  fontSize: 13,
};

const DonutChart: React.FC<{
  segments: Array<{ label: string; value: number; color: string }>;
  centerLabel: string;
  centerValue: string;
}> = ({ segments, centerLabel, centerValue }) => {
  const total = Math.max(1, segments.reduce((s, x) => s + x.value, 0));
  const r = 56;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      <svg width="148" height="148" viewBox="0 0 148 148">
        <circle cx="74" cy="74" r={r} fill="none" stroke="#f1f5f9" strokeWidth="18" />
        {segments.map((seg) => {
          const dash = (seg.value / total) * c;
          const el = (
            <circle
              key={seg.label}
              cx="74"
              cy="74"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="18"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 74 74)"
            />
          );
          offset += dash;
          return el;
        })}
        <text x="74" y="70" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a">
          {centerValue}
        </text>
        <text x="74" y="88" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748b">
          {centerLabel}
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 160 }}>
        {segments.map((seg) => (
          <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 12.5 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#334155', fontWeight: 600 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: seg.color }} />
              {seg.label}
            </span>
            <strong style={{ color: '#0f172a', fontFamily: 'ui-monospace, monospace' }}>{seg.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AnalyticsDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('30d');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');
  const [energyMode, setEnergyMode] = useState<'kw' | 'kwh'>('kw');
  const [donutMode, setDonutMode] = useState<'all50' | 'bhkOnly'>('all50');
  const [showExtraKpis, setShowExtraKpis] = useState(false);
  const [search, setSearch] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [justRefreshed, setJustRefreshed] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<{ label: string; count: number } | null>(null);

  const data = useMemo(() => {
    void refreshTick;
    return getAnalyticsSnapshot(user, dateRange, floorFilter);
  }, [user, dateRange, floorFilter, refreshTick]);

  const lastUpdatedIst = useMemo(() => {
    void refreshTick;
    return new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: true,
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [refreshTick]);

  const filteredRegs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.registrations;
    return data.registrations.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.personalEmail.toLowerCase().includes(q) ||
        String(r.roomNumber ?? '').includes(q)
    );
  }, [data.registrations, search]);

  const primaryKpis = [
    { label: 'Total Accounts', value: `${data.totalPermanentAccounts + data.totalNewRegistrations}`, color: '#6d28d9' },
    { label: 'New Registrations', value: String(data.totalNewRegistrations), color: '#2563eb' },
    { label: 'BHK Occupancy', value: `${data.bhkOccupancyPct}%`, color: '#059669' },
    { label: 'Booked / Bookable', value: `${data.bookedRooms} / ${data.bookableRooms}`, color: '#7c3aed' },
    { label: 'Pending Approvals', value: String(data.pendingApprovals), color: '#d97706' },
    {
      label: data.canViewRevenue ? 'Verified Revenue' : 'System Uptime',
      value: data.canViewRevenue ? `₹${data.verifiedRevenue.toLocaleString('en-IN')}` : `${data.systemUptimePct}%`,
      color: '#0891b2',
    },
  ];

  const secondaryKpis = [
    { label: 'Permanent Accounts', value: String(data.totalPermanentAccounts), color: '#475569' },
    { label: 'Active Temporary', value: String(data.activeTemporaryAccounts), color: '#2563eb' },
    { label: 'Total Rooms', value: String(data.totalRooms), color: '#0f172a' },
    { label: 'Available Rooms', value: String(data.availableRooms), color: '#059669' },
    { label: 'Connected Devices', value: String(data.connectedDevices), color: '#0891b2' },
    { label: 'Offline Devices', value: String(data.offlineDevices), color: '#16a34a' },
    { label: 'Active Alerts', value: String(data.activeAlerts), color: '#d97706' },
    { label: 'Critical Faults', value: String(data.criticalFaults), color: '#16a34a' },
  ];

  const donutSegments =
    donutMode === 'all50'
      ? [
          { label: 'Available BHK', value: data.availableRooms, color: '#059669' },
          { label: 'Booked BHK', value: data.bookedRooms, color: '#dc2626' },
          { label: 'Pending Approval', value: data.pendingApprovals, color: '#d97706' },
          { label: 'Not Bookable', value: data.notBookableRooms, color: '#94a3b8' },
        ]
      : [
          { label: 'Available BHK', value: data.availableRooms, color: '#059669' },
          { label: 'Booked BHK', value: data.bookedRooms, color: '#dc2626' },
          { label: 'Pending Approval', value: data.pendingApprovals, color: '#d97706' },
        ];

  const handleExportCsv = () => {
    exportRowsToCsv(
      'sentinelai-x-analytics.csv',
      ['Floor', 'Total Rooms', 'Bookable', 'Available', 'Booked', 'Occupancy %', 'Temp (C)', 'Humidity %', 'CO2 ppm', 'Load kW', 'Energy kWh'],
      data.floorRows.map((r) => [
        r.label,
        r.totalRooms,
        r.bookableRooms,
        r.availableRooms,
        r.bookedRooms,
        r.occupancyPct,
        r.avgTempC,
        r.humidityPct,
        r.co2Ppm,
        r.loadKw,
        r.energyKwh,
      ])
    );
  };

  const maxEnergy = Math.max(
    1,
    ...data.floorRows.map((r) => (energyMode === 'kw' ? r.loadKw : r.energyKwh))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 14 }}>
      {/* Real-Time Website Intelligence (Super Admin / Building Manager only) */}
      <WebsiteIntelligencePanel />

      {/* Header & Controls */}
      <div style={{ ...panelStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 21, color: '#6d28d9', fontFamily: "'Manrope', 'Inter', sans-serif" }}>
            Analytics & Intelligence
          </h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
            Building performance overview · Last updated: <strong>{lastUpdatedIst} IST</strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as AnalyticsDateRange)}
            style={{ padding: '7px 10px', borderRadius: 9, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600 }}
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
          <select
            value={floorFilter === 'all' ? 'all' : String(floorFilter)}
            onChange={(e) => setFloorFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            style={{ padding: '7px 10px', borderRadius: 9, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600 }}
          >
            <option value="all">All Floors (1–5)</option>
            {[1, 2, 3, 4, 5].map((f) => (
              <option key={f} value={String(f)}>Floor {f}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setRefreshTick((v) => v + 1);
              setJustRefreshed(true);
              window.setTimeout(() => setJustRefreshed(false), 1500);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 9,
              border: justRefreshed ? '1px solid #059669' : '1px solid #cbd5e1',
              background: justRefreshed ? '#dcfce7' : '#fff',
              color: justRefreshed ? '#166534' : '#0f172a',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 180ms ease',
            }}
          >
            <RefreshCw
              size={14}
              style={{
                transform: justRefreshed ? 'rotate(360deg)' : 'rotate(0deg)',
                transition: 'transform 450ms ease',
              }}
            />
            {justRefreshed ? '✓ Refreshed!' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 9, border: 'none', background: '#6d28d9', color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 9, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
          >
            <Printer size={14} /> Print / PDF
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        {primaryKpis.map((k) => (
          <div key={k.label} style={{ ...panelStyle, padding: '14px 16px', borderTop: `3px solid ${k.color}` }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
            <div style={{ fontSize: 23, fontWeight: 800, color: k.color, marginTop: 6 }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowExtraKpis((v) => !v)}
          style={{ fontSize: 12.5, fontWeight: 700, color: '#6d28d9', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          {showExtraKpis ? '− Hide Additional KPIs' : '+ Show All 14 KPIs'}
        </button>
        {showExtraKpis && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 10 }}>
            {secondaryKpis.map((k) => (
              <div key={k.label} style={{ ...panelStyle, padding: '12px 14px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: k.color, marginTop: 4 }}>{k.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts Row: Energy + BHK Occupancy Donut */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
        <div style={panelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15.5, color: '#2563eb' }}>Energy Analytics (Reference Profile)</h3>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>Demo baseline until physical sub-meters are connected</div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button type="button" onClick={() => setEnergyMode('kw')} style={{ padding: '4px 9px', borderRadius: 7, border: '1px solid #cbd5e1', background: energyMode === 'kw' ? '#2563eb' : '#fff', color: energyMode === 'kw' ? '#fff' : '#334155', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>kW</button>
              <button type="button" onClick={() => setEnergyMode('kwh')} style={{ padding: '4px 9px', borderRadius: 7, border: '1px solid #cbd5e1', background: energyMode === 'kwh' ? '#2563eb' : '#fff', color: energyMode === 'kwh' ? '#fff' : '#334155', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>kWh</button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.floorRows.map((r) => {
              const val = energyMode === 'kw' ? r.loadKw : r.energyKwh;
              const pct = Math.max(6, Math.round((val / maxEnergy) * 100));
              return (
                <div key={r.floorNumber}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, color: '#334155' }}>{r.label}</span>
                    <span style={{ fontWeight: 700, color: '#2563eb', fontFamily: 'ui-monospace, monospace' }}>
                      {val} {energyMode === 'kw' ? 'kW' : 'kWh'}
                    </span>
                  </div>
                  <div style={{ height: 10, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #2563eb, #7c3aed)' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={panelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, color: '#059669' }}>BHK Booking & Occupancy</h3>
            <div style={{ display: 'flex', gap: 4 }}>
              <button type="button" onClick={() => setDonutMode('all50')} style={{ padding: '4px 9px', borderRadius: 7, border: '1px solid #cbd5e1', background: donutMode === 'all50' ? '#059669' : '#fff', color: donutMode === 'all50' ? '#fff' : '#334155', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>All Rooms</button>
              <button type="button" onClick={() => setDonutMode('bhkOnly')} style={{ padding: '4px 9px', borderRadius: 7, border: '1px solid #cbd5e1', background: donutMode === 'bhkOnly' ? '#059669' : '#fff', color: donutMode === 'bhkOnly' ? '#fff' : '#334155', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>BHK Only</button>
            </div>
          </div>
          <DonutChart
            segments={donutSegments}
            centerValue={String(donutMode === 'all50' ? data.totalRooms : data.bookableRooms)}
            centerLabel={donutMode === 'all50' ? 'Total Rooms' : 'Bookable BHK'}
          />
        </div>
      </div>

      {/* Animated Mountain Chart & Access/Event Circle Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
        <div style={panelStyle}>
          <style>{`
            @keyframes bmsMountainDraw {
              from { stroke-dashoffset: 900; opacity: 0.2; }
              to { stroke-dashoffset: 0; opacity: 1; }
            }
            @keyframes bmsMountainFade {
              from { opacity: 0; transform: translateY(10px); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes bmsDonutPop {
              from { transform: scale(0.86) rotate(-25deg); opacity: 0; }
              to { transform: scale(1) rotate(0deg); opacity: 1; }
            }
          `}</style>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                Security & Login Activity Mountain Chart
              </h3>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                Area spline wave visualizing daily authentication density & security event volume
              </div>
            </div>
            <span style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#2563eb', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>
              Area Mountain Curve
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '30d', label: 'This Month' },
              { id: '90d', label: 'Last Month' },
              { id: 'all', label: 'Total' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateRange(opt.id as AnalyticsDateRange)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: dateRange === opt.id ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: dateRange === opt.id ? '#2563eb' : '#f8fafc',
                  color: dateRange === opt.id ? '#ffffff' : '#334155',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <svg viewBox="0 0 560 190" style={{ width: '100%', height: 190, display: 'block', overflow: 'visible' }}>
            <defs>
              <linearGradient id="bmsMountainGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1="20" y1="155" x2="540" y2="155" stroke="#e2e8f0" strokeWidth="1" />
            <line x1="20" y1="115" x2="540" y2="115" stroke="#f1f5f9" strokeWidth="1" />
            <line x1="20" y1="75" x2="540" y2="75" stroke="#f1f5f9" strokeWidth="1" />
            <line x1="20" y1="35" x2="540" y2="35" stroke="#f1f5f9" strokeWidth="1" />
            <path
              d="M 30 120 C 90 112, 110 100, 150 92 C 190 84, 210 122, 260 122 C 310 122, 340 50, 390 42 C 440 34, 480 68, 530 78 L 530 155 L 30 155 Z"
              fill="url(#bmsMountainGrad)"
              style={{ animation: 'bmsMountainFade 0.85s ease-out both' }}
            />
            <path
              d="M 30 120 C 90 112, 110 100, 150 92 C 190 84, 210 122, 260 122 C 310 122, 340 50, 390 42 C 440 34, 480 68, 530 78"
              fill="none"
              stroke="#2563eb"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="900"
              style={{ animation: 'bmsMountainDraw 1.2s ease-out both' }}
            />
            {(() => {
              const base = data.totalNewRegistrations + data.verifiedCount;
              const dr = String(dateRange);
              const pts: Array<[number, number, string, number]> =
                dr === 'today'
                  ? [
                      [30, 130, '6 AM', Math.max(0, Math.round(base * 0.2))],
                      [150, 105, '10 AM', Math.max(0, Math.round(base * 0.5))],
                      [260, 82, '2 PM', Math.max(0, Math.round(base * 0.75))],
                      [390, 46, 'Now', base],
                      [530, 72, 'Proj.', base + data.pendingApprovals],
                    ]
                  : dr === 'yesterday'
                  ? [
                      [30, 138, '6 AM', 0],
                      [150, 118, '10 AM', Math.max(0, Math.round(base * 0.3))],
                      [260, 96, '2 PM', Math.max(0, Math.round(base * 0.55))],
                      [390, 78, '6 PM', Math.max(0, Math.round(base * 0.7))],
                      [530, 110, '10 PM', Math.max(0, Math.round(base * 0.4))],
                    ]
                  : dr === '90d'
                  ? [
                      [30, 128, 'Wk 1', Math.max(1, base)],
                      [150, 96, 'Wk 2', Math.max(2, base * 2)],
                      [260, 112, 'Wk 3', Math.max(1, Math.round(base * 1.5))],
                      [390, 62, 'Wk 4', Math.max(3, base * 3)],
                      [530, 84, 'Avg', Math.max(2, Math.round(base * 2.1))],
                    ]
                  : dr === 'all'
                  ? [
                      [30, 134, 'Start', 60],
                      [150, 106, 'Phase 1', 60 + Math.round(base * 0.4)],
                      [260, 84, 'Phase 2', 60 + Math.round(base * 0.7)],
                      [390, 42, 'Current', 60 + base],
                      [530, 60, 'Proj.', 60 + base + data.pendingApprovals],
                    ]
                  : [
                      [30, 120, 'Week 1', Math.max(0, data.totalNewRegistrations - 3)],
                      [150, 92, 'Week 2', Math.max(0, data.totalNewRegistrations - 2)],
                      [260, 122, 'Week 3', Math.max(0, data.totalNewRegistrations - 1)],
                      [390, 42, 'Today', base],
                      [530, 78, 'Proj.', base + data.pendingApprovals],
                    ];
              return pts.map(([cx, cy, label, count]) => (
                <g
                  key={label}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedPoint({ label, count })}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={selectedPoint?.label === label ? 7.5 : 5}
                    fill={selectedPoint?.label === label ? '#2563eb' : '#ffffff'}
                    stroke="#2563eb"
                    strokeWidth="3"
                  />
                  <text x={cx} y="176" textAnchor="middle" fontSize="11" fontWeight="600" fill="#64748b">
                    {label}
                  </text>
                </g>
              ));
            })()}
          </svg>
          {selectedPoint && (
            <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', fontSize: 12.5, fontWeight: 600 }}>
              <span style={{ color: '#1e3a8a', fontWeight: 800 }}>{selectedPoint.label}:</span> {selectedPoint.count} logged in / active events
            </div>
          )}
        </div>

        <div style={panelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                Access & Event Circle Breakdown
              </h3>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                Proportion of events by outcome and role category
              </div>
            </div>
            <span style={{ padding: '4px 10px', borderRadius: 8, background: '#f1f5f9', color: '#334155', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>
              Donut Circle
            </span>
          </div>
          <div style={{ animation: 'bmsDonutPop 0.7s ease-out both' }}>
            <DonutChart
              segments={[
                { label: 'Successful Logins', value: Math.max(1, data.totalPermanentAccounts + data.verifiedCount), color: '#10b981' },
                { label: 'Telemetry Checks', value: data.connectedDevices, color: '#2563eb' },
                { label: 'Failed Attempts', value: data.rejectedCount, color: '#ef4444' },
                { label: 'Pending / Blocked', value: data.pendingApprovals, color: '#f59e0b' },
              ]}
              centerValue={String(data.totalPermanentAccounts + data.verifiedCount + data.connectedDevices)}
              centerLabel="Total Events"
            />
          </div>
        </div>
      </div>

      {/* SentinelPay Revenue Summary (RBAC gated) */}
      {data.canViewRevenue && (
        <div style={panelStyle}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15.5, color: '#0891b2' }}>SentinelPay Revenue Analytics (Verified Only)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#047857' }}>VERIFIED REVENUE</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: '#065f46', marginTop: 4 }}>₹{data.verifiedRevenue.toLocaleString('en-IN')}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>PENDING AMOUNT</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: '#78350f', marginTop: 4 }}>₹{data.pendingPaymentAmount.toLocaleString('en-IN')}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>AVG BOOKING VALUE</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: '#1e3a8a', marginTop: 4 }}>₹{data.avgBookingValue.toLocaleString('en-IN')}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>TXN BREAKDOWN</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginTop: 6 }}>
                ✓ {data.verifiedCount} · ⏳ {data.pendingCount} · ✕ {data.rejectedCount}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Registrations Table (No Passwords/Tokens) */}
      <div style={panelStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15.5, color: '#7c3aed' }}>New Registrations ({filteredRegs.length})</h3>
          <div style={{ position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, room..."
              style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: 9, border: '1px solid #cbd5e1', fontSize: 12.5 }}
            />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Room</th>
                <th style={thStyle}>Duration</th>
                <th style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRegs.length === 0 ? (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={5}>No registration records match the selected filters.</td>
                </tr>
              ) : (
                filteredRegs.slice(0, 20).map((r) => (
                  <tr key={r.id}>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>{r.fullName}</td>
                    <td style={tdStyle}>{r.personalEmail}</td>
                    <td style={tdStyle}>{r.roomNumber ? `Room ${r.roomNumber}` : `Floor ${r.floor}`}</td>
                    <td style={tdStyle}>{r.requested_duration_days ? `${r.requested_duration_days}d` : '—'}</td>
                    <td style={tdStyle}>
                      <span style={{ padding: '3px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, background: r.status === 'approved' ? '#dcfce7' : '#fef3c7', color: r.status === 'approved' ? '#15803d' : '#92400e' }}>
                        {r.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floor-by-Floor Summary Table */}
      <div style={panelStyle}>
        <h3 style={{ margin: '0 0 12px', fontSize: 15.5, color: '#0f172a' }}>Floor-by-Floor Summary</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Floor</th>
                <th style={thStyle}>Rooms</th>
                <th style={thStyle}>Bookable</th>
                <th style={thStyle}>Booked</th>
                <th style={thStyle}>Occupancy</th>
                <th style={thStyle}>Load (kW)</th>
                <th style={thStyle}>Energy (kWh)</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.floorRows.map((r) => (
                <tr key={r.floorNumber}>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{r.label}</td>
                  <td style={tdStyle}>{r.totalRooms}</td>
                  <td style={tdStyle}>{r.bookableRooms}</td>
                  <td style={tdStyle}>{r.bookedRooms}</td>
                  <td style={tdStyle}><strong>{r.occupancyPct}%</strong></td>
                  <td style={tdStyle}>{r.loadKw} kW</td>
                  <td style={tdStyle}>{r.energyKwh} kWh</td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      onClick={() => navigate(`/dashboard/floor/${r.floorNumber}`)}
                      style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#f5f3ff', color: '#6d28d9', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                    >
                      View Floor
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ReportsAdvisorBot
        bookedRooms={data.bookedRooms}
        bookableRooms={data.bookableRooms}
        availableRooms={data.availableRooms}
        pendingApprovals={data.pendingApprovals}
        verifiedRevenue={data.verifiedRevenue}
        pendingPaymentAmount={data.pendingPaymentAmount}
        bhkOccupancyPct={data.bhkOccupancyPct}
      />
    </div>
  );
};
