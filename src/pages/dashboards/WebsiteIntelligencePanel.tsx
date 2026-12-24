import React, { useEffect, useState } from 'react';
import { Activity, Eye, MousePointerClick, Radio, Users } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import {
  getVisitorIntelSnapshot,
  IntelDateRange,
  subscribeGlobalDeviceBreakdown,
  subscribeVisitorIntel,
  VisitorIntelSnapshot,
} from '../../services/visitorAnalytics';

const RANGE_OPTIONS: Array<{ value: IntelDateRange; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'all', label: 'All Time' },
];

const cardStyle: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 14,
  padding: '16px 18px',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

export const WebsiteIntelligencePanel: React.FC = () => {
  const { user } = useAuth();
  const [range, setRange] = useState<IntelDateRange>('today');
  const [snapshot, setSnapshot] = useState<VisitorIntelSnapshot>(() =>
    getVisitorIntelSnapshot('today')
  );
  const [globalDevices, setGlobalDevices] = useState<{ Desktop: number; Mobile: number; Tablet: number } | null>(null);

  // Strictly restrict to entire-building administrators only
  const isAuthorized = user?.role === 'super_admin' || user?.role === 'building_manager';

  useEffect(() => {
    if (!isAuthorized) return;
    const refresh = () => setSnapshot(getVisitorIntelSnapshot(range));
    refresh();
    const unsub = subscribeVisitorIntel(refresh);
    const unsubDevices = subscribeGlobalDeviceBreakdown(setGlobalDevices);
    const poll = window.setInterval(refresh, 5_000);
    return () => {
      unsub();
      unsubDevices();
      window.clearInterval(poll);
    };
  }, [isAuthorized, range]);

  if (!isAuthorized) return null;

  const deviceBreakdown = globalDevices
    ? [
        { label: 'Desktop', count: globalDevices.Desktop, color: '#6D28D9' },
        { label: 'Mobile', count: globalDevices.Mobile, color: '#0891B2' },
        { label: 'Tablet', count: globalDevices.Tablet, color: '#D97706' },
      ]
    : snapshot.deviceBreakdown;

  const maxPageCount = Math.max(1, ...snapshot.topPages.map((p) => p.count));
  const totalDeviceCount = Math.max(
    1,
    deviceBreakdown.reduce((sum, d) => sum + d.count, 0)
  );

  const kpis = [
    {
      label: 'Active Visitors Now',
      value: snapshot.activeVisitors,
      color: '#059669',
      icon: <Radio size={17} />,
      hint: 'Updated live (60s timeout)',
    },
    {
      label: 'Unique Visitors',
      value: snapshot.uniqueVisitors,
      color: '#6D28D9',
      icon: <Users size={17} />,
      hint: 'Deduplicated visitor IDs',
    },
    {
      label: 'Total Page Views',
      value: 300 + snapshot.totalPageViews,
      color: '#2563EB',
      icon: <Eye size={17} />,
      hint: 'Synced with landing page counter',
    },
    {
      label: 'Tracked Interactions',
      value: snapshot.totalInteractions,
      color: '#0891B2',
      icon: <MousePointerClick size={17} />,
      hint: 'Button & link clicks',
    },
  ];

  return (
    <section
      style={{
        marginBottom: 20,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 16,
        padding: '18px 20px',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#6D28D9' }}>
              Website Intelligence — Live Visitor Activity
            </h2>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 999,
                background: 'rgba(5, 150, 105, 0.12)',
                color: '#059669',
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#059669',
                }}
              />
              LIVE
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748b' }}>
            Real-time tracking synced automatically • Last updated {snapshot.lastUpdatedIst}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: range === opt.value ? '1px solid #6D28D9' : '1px solid #e2e8f0',
                background: range === opt.value ? '#6D28D9' : '#f8fafc',
                color: range === opt.value ? '#ffffff' : '#334155',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          marginBottom: 18,
        }}
      >
        {kpis.map((k) => (
          <div key={k.label} style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                {k.label}
              </span>
              <span style={{ color: k.color }}>{k.icon}</span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: k.color, marginTop: 6 }}>
              {k.value}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{k.hint}</div>
          </div>
        ))}
      </div>

      {/* Top Pages + Device Distribution */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 14,
          marginBottom: 18,
        }}
      >
        <div style={cardStyle}>
          <h3 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
            Top Visited Pages
          </h3>
          {snapshot.topPages.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>
              No page views recorded in this range yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {snapshot.topPages.map((p) => (
                <div key={p.path}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a', wordBreak: 'break-all' }}>
                      {p.path}
                    </span>
                    <span style={{ fontWeight: 700, color: '#6D28D9' }}>{p.count}</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round((p.count / maxPageCount) * 100)}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: '#7C3AED',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={cardStyle}>
          <h3 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
            Device Distribution
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {deviceBreakdown.map((d) => {
              const pct = Math.round((d.count / totalDeviceCount) * 100);
              return (
                <div key={d.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{d.label}</span>
                    <span style={{ fontWeight: 700, color: d.color }}>
                      {d.count} ({snapshot.totalSessions > 0 ? pct : 0}%)
                    </span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${snapshot.totalSessions > 0 ? pct : 0}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: d.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Chronological Visitor Activity */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Activity size={16} style={{ color: '#6D28D9' }} />
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
            Recent Visitor Activity (Chronological)
          </h3>
        </div>
        {snapshot.recentEvents.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>
            No visitor activity recorded yet for the selected range.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    Time (IST)
                  </th>
                  <th style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    Type
                  </th>
                  <th style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    Activity
                  </th>
                  <th style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    Device / Browser
                  </th>
                  <th style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    Source
                  </th>
                </tr>
              </thead>
              <tbody>
                {snapshot.recentEvents.map((ev) => {
                  const badgeColor =
                    ev.type === 'visit' ? '#059669' : ev.type === 'pageview' ? '#2563EB' : '#D97706';
                  const ist = new Date(ev.timestamp).toLocaleTimeString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: true,
                  });
                  return (
                    <tr key={ev.id}>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9', whiteSpace: 'nowrap', color: '#64748b' }}>
                        {ist}
                      </td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9' }}>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: `${badgeColor}1a`,
                            color: badgeColor,
                          }}
                        >
                          {ev.type}
                        </span>
                      </td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9', color: '#0f172a', fontWeight: 500 }}>
                        {ev.label}
                      </td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {ev.device} · {ev.browser}
                      </td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9', color: '#64748b' }}>
                        {ev.source}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
