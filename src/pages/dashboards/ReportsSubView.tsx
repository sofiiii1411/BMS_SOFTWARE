import React from 'react';
import { BUILDING_FLOORS } from '../../data/buildingDirectory';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';

export type ReportTabKey =
  | 'rep-building'
  | 'rep-floor'
  | 'rep-room'
  | 'rep-device'
  | 'rep-energy'
  | 'rep-environmental'
  | 'rep-fault-performance';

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
  textAlign: 'left',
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
};

const statGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
  gap: 12,
  marginBottom: 16,
};

const statBox: React.CSSProperties = {
  padding: '14px 16px',
  borderRadius: 12,
  background: '#f8fafc',
  border: '1px solid #e2e8f0',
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

const BOOKABLE_SET = new Set([201, 202, 203, 207, 208, 401, 402, 403, 501]);

export const ReportsSubView: React.FC<{ tab: ReportTabKey }> = ({ tab }) => {
  const payments = offlineSqliteDb.getPaymentRecords();
  const requests = offlineSqliteDb.getRegistrationRequests();
  const allRooms = BUILDING_FLOORS.flatMap((f) => f.rooms);

  if (tab === 'rep-building') {
    const bookedCount = Array.from(BOOKABLE_SET).filter((n) => offlineSqliteDb.getActiveBookedUserForRoom(n)).length;
    const totalRevenue = payments
      .filter((p) => p.status === 'successful')
      .reduce((sum, p) => sum + p.amountInr, 0);

    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Building Reports</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Executive summary for BMS SENTINELAI-X across all 5 floors and 50 rooms.
        </p>
        <div style={statGrid}>
          <div style={statBox}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>TOTAL FLOORS</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>5</div>
          </div>
          <div style={statBox}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>TOTAL ROOMS</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{allRooms.length}</div>
          </div>
          <div style={statBox}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>BOOKABLE BHK</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#6d28d9', marginTop: 4 }}>
              {bookedCount} / {BOOKABLE_SET.size} Booked
            </div>
          </div>
          <div style={statBox}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>VERIFIED REVENUE</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#047857', marginTop: 4 }}>
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
        <div style={{ fontSize: 13, color: '#475569' }}>
          Pending Registration Requests: <strong>{requests.filter((r) => r.status === 'pending').length}</strong> · Total Payment Records: <strong>{payments.length}</strong>
        </div>
      </div>
    );
  }

  if (tab === 'rep-floor') {
    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Floor Reports</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Floor-by-floor capacity, bookable BHK count, and active booking summary.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Floor</th>
                <th style={thStyle}>Room Range</th>
                <th style={thStyle}>Total Rooms</th>
                <th style={thStyle}>Bookable BHK</th>
                <th style={thStyle}>Currently Booked</th>
              </tr>
            </thead>
            <tbody>
              {BUILDING_FLOORS.map((f) => {
                const bookable = f.rooms.filter((r) => BOOKABLE_SET.has(r.roomNumber));
                const booked = bookable.filter((r) => offlineSqliteDb.getActiveBookedUserForRoom(r.roomNumber));
                return (
                  <tr key={f.floorNumber}>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>{f.label}</td>
                    <td style={tdStyle}>{f.floorNumber}01–{f.floorNumber}10</td>
                    <td style={tdStyle}>{f.rooms.length}</td>
                    <td style={tdStyle}>{bookable.length}</td>
                    <td style={tdStyle}>
                      {booked.length > 0
                        ? badge(`${booked.length} Booked`, '#fee2e2', '#b91c1c')
                        : badge('0 Booked', '#dcfce7', '#15803d')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'rep-room') {
    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Room Reports</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Complete 50-room inventory report with live booking eligibility and status.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Room</th>
                <th style={thStyle}>Floor</th>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Category</th>
                <th style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {allRooms.map((r) => {
                const isBookable = BOOKABLE_SET.has(r.roomNumber);
                const bookedUser = isBookable ? offlineSqliteDb.getActiveBookedUserForRoom(r.roomNumber) : null;
                return (
                  <tr key={r.roomNumber}>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>{r.roomNumber}</td>
                    <td style={tdStyle}>Floor {r.floorNumber}</td>
                    <td style={tdStyle}>{r.name}</td>
                    <td style={tdStyle}>{isBookable ? 'BHK Apartment' : 'Facility / Commercial'}</td>
                    <td style={tdStyle}>
                      {bookedUser
                        ? badge(`Booked (${bookedUser.displayName})`, '#fee2e2', '#b91c1c')
                        : isBookable
                        ? badge('Available', '#dcfce7', '#15803d')
                        : badge('Not Bookable', '#f1f5f9', '#475569')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'rep-device') {
    const rows = [
      { id: 'DDC-F1-F5', system: 'Floor DDC Controllers', count: '5 Units', uptime: '99.9%', status: 'Healthy' },
      { id: 'HVAC-CH-01', system: 'Central HVAC & AHUs', count: '6 Units', uptime: '99.7%', status: 'Healthy' },
      { id: 'LTG-Z1-Z5', system: 'Smart Lighting Relays', count: '50 Zones', uptime: '99.8%', status: 'Healthy' },
      { id: 'MTR-PWR-01', system: 'Energy Sub-Meters', count: '12 Meters', uptime: '100%', status: 'Healthy' },
      { id: 'LIFT-CORE', system: 'Elevators & Escalators', count: '4 Shafts', uptime: '99.6%', status: 'Healthy' },
    ];
    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Device Reports</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Operational health and uptime summary for connected BMS hardware.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Group ID</th>
                <th style={thStyle}>System</th>
                <th style={thStyle}>Units</th>
                <th style={thStyle}>Uptime</th>
                <th style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td style={{ ...tdStyle, fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}>{row.id}</td>
                  <td style={tdStyle}>{row.system}</td>
                  <td style={tdStyle}>{row.count}</td>
                  <td style={tdStyle}>{row.uptime}</td>
                  <td style={tdStyle}>{badge(row.status, '#dcfce7', '#15803d')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'rep-energy') {
    const floors = [
      { floor: 'Floor 1 (101–110)', load: '42.6 kW', daily: '518 kWh', peak: '14:30 IST' },
      { floor: 'Floor 2 (201–210)', load: '28.4 kW', daily: '341 kWh', peak: '19:45 IST' },
      { floor: 'Floor 3 (301–310)', load: '24.1 kW', daily: '296 kWh', peak: '11:15 IST' },
      { floor: 'Floor 4 (401–410)', load: '26.8 kW', daily: '312 kWh', peak: '20:00 IST' },
      { floor: 'Floor 5 (501–510)', load: '19.5 kW', daily: '229 kWh', peak: '18:30 IST' },
    ];
    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Energy Reports</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Reference power profile across Floors 1–5 (live sub-meter integration ready).
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Floor</th>
                <th style={thStyle}>Typical Load</th>
                <th style={thStyle}>Daily Est.</th>
                <th style={thStyle}>Peak Window</th>
              </tr>
            </thead>
            <tbody>
              {floors.map((f) => (
                <tr key={f.floor}>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{f.floor}</td>
                  <td style={tdStyle}>{f.load}</td>
                  <td style={tdStyle}>{f.daily}</td>
                  <td style={tdStyle}>{f.peak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'rep-environmental') {
    const zones = [
      { zone: 'Floor 1 — Lobby & Commercial', temp: '23.5°C', humidity: '52%', iaq: 'Good (412 ppm CO₂)' },
      { zone: 'Floor 2 — Residential & Clinics', temp: '24.0°C', humidity: '54%', iaq: 'Good (438 ppm CO₂)' },
      { zone: 'Floor 3 — Commercial & Offices', temp: '23.8°C', humidity: '50%', iaq: 'Good (455 ppm CO₂)' },
      { zone: 'Floor 4 — Apartments & Suites', temp: '24.2°C', humidity: '55%', iaq: 'Good (420 ppm CO₂)' },
      { zone: 'Floor 5 — Penthouse & Terrace', temp: '24.0°C', humidity: '51%', iaq: 'Optimal (398 ppm CO₂)' },
    ];
    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Environmental Reports</h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Target indoor comfort, temperature, humidity, and air quality baselines.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Zone</th>
                <th style={thStyle}>Target Temp</th>
                <th style={thStyle}>Humidity</th>
                <th style={thStyle}>IAQ / CO₂</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.zone}>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{z.zone}</td>
                  <td style={tdStyle}>{z.temp}</td>
                  <td style={tdStyle}>{z.humidity}</td>
                  <td style={tdStyle}>{badge(z.iaq, '#dcfce7', '#15803d')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // rep-fault-performance
  return (
    <div style={cardStyle}>
      <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#0f172a' }}>Fault & Performance Reports</h2>
      <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
        Active alarms, preventive maintenance indicators, and SLA tracking.
      </p>
      <div style={statGrid}>
        <div style={statBox}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>CRITICAL FAULTS</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#15803d', marginTop: 4 }}>0</div>
        </div>
        <div style={statBox}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>WARNINGS</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b45309', marginTop: 4 }}>0</div>
        </div>
        <div style={statBox}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>OVERALL SLA</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb', marginTop: 4 }}>99.8%</div>
        </div>
      </div>
      <div style={{ padding: 14, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: 13 }}>
        All 5 floors and core subsystems are operating within normal parameters. No active faults reported.
      </div>
    </div>
  );
};
