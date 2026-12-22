import React from 'react';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';

export type AdminTabKey = 'users' | 'roles' | 'devices' | 'system' | 'audit';

interface AdministrationSubViewProps {
  tab: Exclude<AdminTabKey, 'users'>;
}

const cardStyle: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 14,
  padding: '18px 20px',
  marginTop: 18,
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 13,
};

const thStyle: React.CSSProperties = {
  textAlign: 'center',
  padding: '10px 12px',
  borderBottom: '1px solid #e2e8f0',
  color: '#475569',
  fontWeight: 700,
  fontSize: 12,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderBottom: '1px solid #f1f5f9',
  color: '#0f172a',
  textAlign: 'center',
};

const badge = (label: string, bg: string, color: string) => (
  <span
    style={{
      display: 'inline-block',
      padding: '3px 9px',
      borderRadius: 999,
      fontSize: 11.5,
      fontWeight: 700,
      background: bg,
      color,
    }}
  >
    {label}
  </span>
);

export const AdministrationSubView: React.FC<AdministrationSubViewProps> = ({ tab }) => {
  if (tab === 'roles') {
    const roles = [
      { role: 'Super Administrator', accounts: '1', scope: 'All 5 Floors · 50 Rooms (101–510)', sidebar: 'All 6 Sections', status: 'Full Access' },
      { role: 'Building Manager', accounts: '1', scope: 'All 5 Floors · 50 Rooms', sidebar: 'All 6 Sections', status: 'Full Ops' },
      { role: 'Floor Managers (F1–F5)', accounts: '5', scope: 'Assigned Floor Only (10 Rooms)', sidebar: '01. Building Management', status: 'Scoped' },
      { role: 'Room Users (101–510)', accounts: '50', scope: 'Assigned Room Only', sidebar: '01. Building Management', status: 'Scoped' },
      { role: 'Maintenance Staff', accounts: '1', scope: 'Devices, HVAC, Sensors & Ops', sidebar: '01. Devices · 02. Operations', status: 'Technical' },
      { role: 'Security Personnel', accounts: '1', scope: 'Access Logs, Alerts & Monitoring', sidebar: '01. Dashboard · 02. Operations', status: 'Security' },
      { role: 'Reception Desk', accounts: '1', scope: 'Visitor & Room Status Overview', sidebar: '01. Dashboard · 02. Building', status: 'Front Desk' },
      { role: 'New Registrations', accounts: 'Dynamic', scope: 'Booked BHK Room Only', sidebar: '01. Building Management', status: 'Temporary' },
    ];

    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, color: '#6d28d9', fontFamily: "'Manrope', 'Inter', sans-serif" }}>Role & Permissions Matrix (RBAC)</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Server-enforced access control boundaries across all 60 permanent accounts and temporary registrations.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Role</th>
                <th style={thStyle}>Accounts</th>
                <th style={thStyle}>Authorized Scope</th>
                <th style={thStyle}>Sidebar Access</th>
                <th style={thStyle}>Level</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.role}>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{r.role}</td>
                  <td style={tdStyle}>{r.accounts}</td>
                  <td style={tdStyle}>{r.scope}</td>
                  <td style={tdStyle}>{r.sidebar}</td>
                  <td style={tdStyle}>{badge(r.status, '#ede9fe', '#6d28d9')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'devices') {
    const devices = [
      { id: 'DDC-F1-01', name: 'Floor 1 DDC Controller', zone: 'Floor 1 (101–110)', protocol: 'BACnet / IP', status: 'Online' },
      { id: 'DDC-F2-01', name: 'Floor 2 DDC Controller', zone: 'Floor 2 (201–210)', protocol: 'BACnet / IP', status: 'Online' },
      { id: 'DDC-F3-01', name: 'Floor 3 DDC Controller', zone: 'Floor 3 (301–310)', protocol: 'BACnet / IP', status: 'Online' },
      { id: 'DDC-F4-01', name: 'Floor 4 DDC Controller', zone: 'Floor 4 (401–410)', protocol: 'BACnet / IP', status: 'Online' },
      { id: 'DDC-F5-01', name: 'Floor 5 DDC Controller', zone: 'Floor 5 (501–510)', protocol: 'BACnet / IP', status: 'Online' },
      { id: 'ESP32-HVAC-01', name: 'Central HVAC Chiller Node', zone: 'Plant / Roof', protocol: 'MQTT / TLS', status: 'Online' },
      { id: 'MTR-PWR-MAIN', name: 'Main Energy Meter', zone: 'Electrical Room (109)', protocol: 'Modbus TCP', status: 'Online' },
      { id: 'LIFT-CTL-01', name: 'Elevators & Escalators Panel', zone: 'Core (106)', protocol: 'Modbus RTU', status: 'Online' },
    ];

    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, color: '#2563eb', fontFamily: "'Manrope', 'Inter', sans-serif" }}>Device Configuration</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          BMS controllers, MQTT/ESP32 edge nodes, and protocol mappings for SentinelAI-X.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Device ID</th>
                <th style={thStyle}>Hardware Name</th>
                <th style={thStyle}>Zone</th>
                <th style={thStyle}>Protocol</th>
                <th style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.id}>
                  <td style={{ ...tdStyle, fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}>{d.id}</td>
                  <td style={tdStyle}>{d.name}</td>
                  <td style={tdStyle}>{d.zone}</td>
                  <td style={tdStyle}>{badge(d.protocol, '#e0f2fe', '#0369a1')}</td>
                  <td style={tdStyle}>{badge(d.status, '#dcfce7', '#15803d')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'system') {
    const settings = [
      { key: 'Platform Name', value: 'BMS SENTINELAI-X' },
      { key: 'Time Zone & Display', value: 'Asia/Kolkata (IST · 12-Hour AM/PM)' },
      { key: 'Authentication Provider', value: 'Firebase Auth + Offline SQLite Mirror' },
      { key: 'Payment Engine', value: 'SentinelPay (Dynamic UPI QR · Local Server :4176)' },
      { key: 'Bookable Rooms Policy', value: 'BHK Apartments Only (201, 202, 203, 207, 208, 401, 402, 403, 501)' },
      { key: '3D Walkthrough Engine', value: 'Local Interactive Viewer (/virtual-tour-site/)' },
      { key: 'RAG Chatbot Mode', value: 'Role-Based Access Controlled (RBAC)' },
      { key: 'Deployment Mode', value: 'Localhost Preview (http://localhost:4173)' },
    ];

    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, color: '#0891b2', fontFamily: "'Manrope', 'Inter', sans-serif" }}>System Configuration</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Global platform parameters and active service endpoints.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
          {settings.map((s) => (
            <div
              key={s.key}
              style={{
                padding: '16px 18px',
                borderRadius: 12,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderLeft: '4px solid #0891b2',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: '#0891b2', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{s.key}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // tab === 'audit'
  const auditRows = offlineSqliteDb.getAuditLogs();
  const payments = offlineSqliteDb.getPaymentRecords();
  const requests = offlineSqliteDb.getRegistrationRequests();
  const logs = [
    ...auditRows.map((a) => ({
      id: a.id,
      time: a.createdAt,
      actor: a.actor,
      action: `${a.action}${a.target ? ` → ${a.target}` : ''}${a.details ? ` (${a.details})` : ''}`,
      type: a.action.includes('PASSWORD')
        ? 'Password'
        : a.action.includes('EXPIRY') || a.action.includes('EXTEND') || a.action.includes('REVOKE')
        ? 'Expiry'
        : a.action.includes('PAYMENT')
        ? 'Payment'
        : a.action.includes('LOGIN') || a.action.includes('USB')
        ? 'Auth'
        : 'Audit',
    })),
    ...payments.map((p) => ({
      id: `PAY-${p.id}`,
      time: p.createdAt,
      actor: p.customerEmail,
      action: `SentinelPay ${p.status.toUpperCase()} — Room ${p.roomNumber} (₹${p.amountInr.toLocaleString('en-IN')})`,
      type: 'Payment',
    })),
    ...requests.map((r) => ({
      id: `REQ-${r.id}`,
      time: r.createdAt,
      actor: r.personalEmail,
      action: `Registration ${r.status.toUpperCase()} — Room ${r.roomNumber}`,
      type: 'Access',
    })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  return (
    <div style={cardStyle}>
      <h2 style={{ margin: '0 0 6px', fontSize: 20, color: '#d97706', fontFamily: "'Manrope', 'Inter', sans-serif" }}>Audit Logs</h2>
      <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
        Chronological record of registration requests, room bookings, and payment events.
      </p>
      {logs.length === 0 ? (
        <div style={{ padding: 18, borderRadius: 10, background: '#f8fafc', color: '#64748b', fontSize: 13.5 }}>
          No audit events recorded yet.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Timestamp</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Actor</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap', fontSize: 12 }}>
                    {new Date(l.time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </td>
                  <td style={tdStyle}>
                    {badge(l.type, l.type === 'Payment' ? '#fef3c7' : '#e0f2fe', l.type === 'Payment' ? '#92400e' : '#0369a1')}
                  </td>
                  <td style={tdStyle}>{l.actor}</td>
                  <td style={tdStyle}>
                    {(() => {
                      const [head, rest] = l.action.split(' (');
                      const [verb, target] = head.split(' → ');
                      const detail = rest ? rest.replace(/\)$/, '') : '';
                      const niceVerb = verb.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong style={{ color: '#0f172a', fontSize: 12.5 }}>{niceVerb}</strong>
                            {target && (
                              <span style={{ color: '#6d28d9', fontSize: 12, fontWeight: 600 }}>
                                {target}
                              </span>
                            )}
                          </div>
                          {detail && (
                            <div style={{ color: '#64748b', fontSize: 11.5, lineHeight: 1.35 }}>
                              {detail}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
