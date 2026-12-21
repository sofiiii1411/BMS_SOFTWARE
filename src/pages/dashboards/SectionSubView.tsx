import React from 'react';
import { BUILDING_FLOORS } from '../../data/buildingDirectory';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';

export type SectionTabKey =
  | 'dash-live-monitoring'
  | 'dash-active-alerts'
  | 'dash-recent-activities'
  | 'bm-room-management'
  | 'bm-room-monitoring'
  | 'dev-all'
  | 'dev-damper'
  | 'dev-valve'
  | 'dev-fan'
  | 'dev-lighting'
  | 'dev-ventilation'
  | 'dev-sensor'
  | 'dev-other'
  | 'ops-alert-management'
  | 'ops-task-management'
  | 'ops-sop-management'
  | 'ops-sop-assignment'
  | 'ops-maintenance-requests'
  | 'ops-work-orders'
  | 'ops-maintenance-history';

const BOOKABLE_SET = new Set([201, 202, 203, 207, 208, 401, 402, 403, 501]);

const cardStyle: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 16,
  padding: '20px 22px',
  marginTop: 18,
  boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 13,
};

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  borderBottom: '2px solid #e2e8f0',
  color: '#475569',
  fontWeight: 700,
  fontSize: 11.5,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderBottom: '1px solid #f1f5f9',
  color: '#0f172a',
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

const BarChart: React.FC<{ items: Array<{ label: string; value: number; max: number; color: string; suffix?: string }> }> = ({
  items,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14, marginBottom: 18 }}>
    {items.map((it) => {
      const pct = Math.max(4, Math.min(100, Math.round((it.value / Math.max(1, it.max)) * 100)));
      return (
        <div key={it.label}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
            <span style={{ fontWeight: 600, color: '#334155' }}>{it.label}</span>
            <span style={{ fontWeight: 700, color: it.color, fontFamily: 'ui-monospace, monospace' }}>
              {it.value}{it.suffix ?? '%'}
            </span>
          </div>
          <div style={{ height: 9, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: it.color }} />
          </div>
        </div>
      );
    })}
  </div>
);

interface TableViewSpec {
  title: string;
  accent: string;
  subtitle: string;
  kpis?: Array<{ label: string; value: string; color: string }>;
  chart?: Array<{ label: string; value: number; max: number; color: string; suffix?: string }>;
  headers: string[];
  rows: Array<Array<string>>;
  statusCol?: number;
}

const SPECS: Record<Exclude<SectionTabKey, 'dash-recent-activities' | 'bm-room-management' | 'bm-room-monitoring'>, TableViewSpec> = {
  'dash-live-monitoring': {
    title: 'Live Monitoring',
    accent: '#2563eb',
    subtitle: 'Real-time telemetry snapshot across Floors 1–5 (50 rooms).',
    kpis: [
      { label: 'TOTAL LOAD', value: '141.4 kW', color: '#2563eb' },
      { label: 'AVG TEMP', value: '23.9°C', color: '#0ea5e9' },
      { label: 'AVG HUMIDITY', value: '52.4%', color: '#7c3aed' },
      { label: 'UPTIME', value: '99.9%', color: '#16a34a' },
    ],
    chart: [
      { label: 'Floor 1 Power Load', value: 42.6, max: 60, color: '#2563eb', suffix: ' kW' },
      { label: 'Floor 2 Power Load', value: 28.4, max: 60, color: '#7c3aed', suffix: ' kW' },
      { label: 'Floor 3 Power Load', value: 24.1, max: 60, color: '#0ea5e9', suffix: ' kW' },
      { label: 'Floor 4 Power Load', value: 26.8, max: 60, color: '#10b981', suffix: ' kW' },
      { label: 'Floor 5 Power Load', value: 19.5, max: 60, color: '#f59e0b', suffix: ' kW' },
    ],
    headers: ['Zone', 'Avg Temp', 'Humidity', 'Power Load', 'Status'],
    statusCol: 4,
    rows: [
      ['Floor 1 (101–110)', '23.5°C', '52%', '42.6 kW', 'Normal'],
      ['Floor 2 (201–210)', '24.0°C', '54%', '28.4 kW', 'Normal'],
      ['Floor 3 (301–310)', '23.8°C', '50%', '24.1 kW', 'Normal'],
      ['Floor 4 (401–410)', '24.2°C', '55%', '26.8 kW', 'Normal'],
      ['Floor 5 (501–510)', '24.0°C', '51%', '19.5 kW', 'Normal'],
    ],
  },
  'dash-active-alerts': {
    title: 'Active Alerts',
    accent: '#dc2626',
    subtitle: 'Current alarms, threshold warnings, and system notifications.',
    kpis: [
      { label: 'CRITICAL', value: '0', color: '#16a34a' },
      { label: 'WARNINGS', value: '0', color: '#d97706' },
      { label: 'INFO NOTICES', value: '3', color: '#2563eb' },
      { label: 'HEALTH SCORE', value: '100%', color: '#7c3aed' },
    ],
    headers: ['Severity', 'Zone', 'Message', 'State'],
    statusCol: 3,
    rows: [
      ['Info', 'Building Core', 'All DDC controllers reporting normally', 'Resolved'],
      ['Info', 'Electrical Room (109)', 'Voltage balanced across 3 phases', 'Normal'],
      ['Info', 'SentinelPay (:4176)', 'Local UPI QR engine active', 'Online'],
    ],
  },
  'dev-all': {
    title: 'All Devices',
    accent: '#7c3aed',
    subtitle: 'Complete inventory of connected BMS controllers and field devices.',
    kpis: [
      { label: 'TOTAL NODES', value: '72', color: '#7c3aed' },
      { label: 'ONLINE', value: '100%', color: '#16a34a' },
      { label: 'PROTOCOLS', value: '3', color: '#2563eb' },
    ],
    headers: ['Device ID', 'Type', 'Zone', 'Protocol', 'Status'],
    statusCol: 4,
    rows: [
      ['DDC-F1-F5', 'DDC Controllers (5)', 'Floors 1–5', 'BACnet/IP', 'Online'],
      ['HVAC-AHU-01', 'AHU / Chiller', 'Roof Plant', 'MQTT/TLS', 'Online'],
      ['LTG-RLY-50', 'Lighting Relays (50)', 'Rooms 101–510', 'Modbus TCP', 'Online'],
      ['MTR-MAIN-01', 'Energy Meter', 'Room 109', 'Modbus TCP', 'Online'],
      ['LIFT-CTL-01', 'Elevator Controller', 'Room 106', 'Modbus RTU', 'Online'],
    ],
  },
  'dev-damper': {
    title: 'Damper Management',
    accent: '#0284c7',
    subtitle: 'Fresh air and exhaust damper actuator positions.',
    chart: [
      { label: 'Floor 1 Lobby Damper', value: 65, max: 100, color: '#0284c7' },
      { label: 'Floor 2 Residential Damper', value: 50, max: 100, color: '#2563eb' },
      { label: 'Floor 3 Offices Damper', value: 70, max: 100, color: '#7c3aed' },
      { label: 'Floor 4 Suites Damper', value: 55, max: 100, color: '#0ea5e9' },
      { label: 'Floor 5 Penthouse Damper', value: 60, max: 100, color: '#10b981' },
    ],
    headers: ['Damper ID', 'Zone', 'Position', 'Mode', 'Status'],
    statusCol: 4,
    rows: [
      ['DMP-F1-01', 'Floor 1 Lobby', '65% Open', 'Auto', 'Online'],
      ['DMP-F2-01', 'Floor 2 Residential', '50% Open', 'Auto', 'Online'],
      ['DMP-F3-01', 'Floor 3 Offices', '70% Open', 'Auto', 'Online'],
      ['DMP-F4-01', 'Floor 4 Suites', '55% Open', 'Auto', 'Online'],
      ['DMP-F5-01', 'Floor 5 Penthouse', '60% Open', 'Auto', 'Online'],
    ],
  },
  'dev-valve': {
    title: 'Valve Management',
    accent: '#0891b2',
    subtitle: 'Chilled water and HVAC control valve status.',
    headers: ['Valve ID', 'Zone', 'Aperture', 'Flow', 'Status'],
    statusCol: 4,
    rows: [
      ['VLV-CHW-01', 'Floor 1 AHU', '48%', 'Normal', 'Online'],
      ['VLV-CHW-02', 'Floor 2 AHU', '42%', 'Normal', 'Online'],
      ['VLV-CHW-03', 'Floor 3 AHU', '51%', 'Normal', 'Online'],
      ['VLV-CHW-04', 'Floor 4 AHU', '45%', 'Normal', 'Online'],
      ['VLV-CHW-05', 'Floor 5 AHU', '39%', 'Normal', 'Online'],
    ],
  },
  'dev-fan': {
    title: 'Fan Management',
    accent: '#2563eb',
    subtitle: 'Supply, return, and exhaust fan speeds and run status.',
    chart: [
      { label: 'Floor 1 Supply Fan', value: 72, max: 100, color: '#2563eb' },
      { label: 'Floor 2 Supply Fan', value: 64, max: 100, color: '#7c3aed' },
      { label: 'Parking (110) Exhaust', value: 80, max: 100, color: '#10b981' },
      { label: 'Floor 5 Exhaust Fan', value: 58, max: 100, color: '#0ea5e9' },
    ],
    headers: ['Fan ID', 'Zone', 'Speed', 'Mode', 'Status'],
    statusCol: 4,
    rows: [
      ['FAN-SUP-F1', 'Floor 1', '72%', 'Auto', 'Running'],
      ['FAN-SUP-F2', 'Floor 2', '64%', 'Auto', 'Running'],
      ['FAN-EXH-PK', 'Parking (110)', '80%', 'Auto', 'Running'],
      ['FAN-EXH-F5', 'Floor 5', '58%', 'Auto', 'Running'],
    ],
  },
  'dev-lighting': {
    title: 'Lighting Management',
    accent: '#ca8a04',
    subtitle: 'Zone lighting schedules and occupancy dimming status.',
    chart: [
      { label: 'Floor 1 Lobby & Retail', value: 90, max: 100, color: '#eab308' },
      { label: 'Floor 2 Residential', value: 75, max: 100, color: '#f59e0b' },
      { label: 'Floor 3 Commercial', value: 85, max: 100, color: '#2563eb' },
      { label: 'Floor 4 Apartments', value: 70, max: 100, color: '#7c3aed' },
      { label: 'Floor 5 Terrace', value: 60, max: 100, color: '#10b981' },
    ],
    headers: ['Zone', 'Circuits', 'Schedule', 'Level', 'Status'],
    statusCol: 4,
    rows: [
      ['Floor 1 Lobby & Retail', '10 Zones', '06:00–23:00', '90%', 'ON'],
      ['Floor 2 Residential', '10 Zones', 'Smart Auto', '75%', 'ON'],
      ['Floor 3 Commercial', '10 Zones', '08:00–21:00', '85%', 'ON'],
      ['Floor 4 Apartments', '10 Zones', 'Smart Auto', '70%', 'ON'],
      ['Floor 5 Terrace', '10 Zones', 'Dusk–Dawn', '60%', 'ON'],
    ],
  },
  'dev-ventilation': {
    title: 'Ventilation Management',
    accent: '#059669',
    subtitle: 'Fresh air exchange rates and CO₂ demand-controlled ventilation.',
    headers: ['Zone', 'CO₂ Level', 'ACH Rate', 'Mode', 'Status'],
    statusCol: 4,
    rows: [
      ['Floor 1', '412 ppm', '6.0', 'Demand Auto', 'Optimal'],
      ['Floor 2', '438 ppm', '5.5', 'Demand Auto', 'Optimal'],
      ['Floor 3', '455 ppm', '6.2', 'Demand Auto', 'Optimal'],
      ['Floor 4', '420 ppm', '5.0', 'Demand Auto', 'Optimal'],
      ['Floor 5', '398 ppm', '5.8', 'Demand Auto', 'Optimal'],
    ],
  },
  'dev-sensor': {
    title: 'Sensor Monitoring',
    accent: '#6d28d9',
    subtitle: 'Temperature, humidity, CO₂, motion, and power sensor telemetry.',
    headers: ['Sensor Group', 'Count', 'Sampling', 'Last Sync', 'Status'],
    statusCol: 4,
    rows: [
      ['Temp / Humidity', '50 Nodes', '10s', 'Just now', 'Healthy'],
      ['CO₂ / IAQ', '15 Nodes', '30s', 'Just now', 'Healthy'],
      ['Occupancy / PIR', '50 Nodes', 'Event', 'Just now', 'Healthy'],
      ['Energy Sub-Meters', '12 Nodes', '15s', 'Just now', 'Healthy'],
    ],
  },
  'dev-other': {
    title: 'Other Equipment',
    accent: '#475569',
    subtitle: 'Auxiliary building assets and utility panels.',
    headers: ['Asset ID', 'Equipment', 'Location', 'Status'],
    statusCol: 3,
    rows: [
      ['EQ-LIFT-01', 'Elevators & Escalators', 'Room 106', 'Online'],
      ['EQ-PARK-01', 'Automated Parking Barrier', 'Room 110', 'Online'],
      ['EQ-GEN-01', 'Backup Generator Panel', 'Room 109', 'Standby'],
      ['EQ-PUMP-01', 'Domestic Water Booster Pump', 'Utility Core', 'Auto'],
    ],
  },
  'ops-alert-management': {
    title: 'Alert Management',
    accent: '#dc2626',
    subtitle: 'Escalation rules and alarm acknowledgement center.',
    headers: ['Rule', 'Threshold', 'Channel', 'Status'],
    statusCol: 3,
    rows: [
      ['High Temp Alert', '> 28°C for 10 min', 'Dashboard + Admin', 'Enabled'],
      ['High CO₂ Alert', '> 1000 ppm', 'HVAC Auto + Alert', 'Enabled'],
      ['Power Peak Alert', '> 90% capacity', 'Facility Team', 'Enabled'],
    ],
  },
  'ops-task-management': {
    title: 'Task Management',
    accent: '#7c3aed',
    subtitle: 'Daily operational checklists for building teams.',
    headers: ['Task', 'Owner', 'Due', 'Status'],
    statusCol: 3,
    rows: [
      ['Inspect Floor 1 Lobby HVAC', 'Maintenance', 'Daily 09:00 IST', 'Scheduled'],
      ['Verify Parking Barrier Sensors', 'Security', 'Daily 10:00 IST', 'Scheduled'],
      ['Review Pending BHK Bookings', 'Floor Managers', 'Ongoing', 'Active'],
    ],
  },
  'ops-sop-management': {
    title: 'SOP Management',
    accent: '#2563eb',
    subtitle: 'Standard Operating Procedures for SentinelAI-X.',
    headers: ['Code', 'Procedure', 'Category', 'Version'],
    rows: [
      ['SOP-HVAC-01', 'Chiller Startup & Shutdown', 'HVAC', 'v2.1'],
      ['SOP-FIRE-01', 'Emergency Evacuation Protocol', 'Safety', 'v3.0'],
      ['SOP-ACC-01', 'Temporary Room Access Approval', 'Security', 'v1.4'],
    ],
  },
  'ops-sop-assignment': {
    title: 'SOP Assignment',
    accent: '#0891b2',
    subtitle: 'Role-to-procedure assignments across staff.',
    headers: ['Role', 'Assigned SOP', 'Frequency', 'Status'],
    statusCol: 3,
    rows: [
      ['Maintenance Staff', 'SOP-HVAC-01', 'Weekly', 'Assigned'],
      ['Security Personnel', 'SOP-FIRE-01', 'Monthly Drill', 'Assigned'],
      ['Floor Managers (F1–F5)', 'SOP-ACC-01', 'On Booking', 'Assigned'],
    ],
  },
  'ops-maintenance-requests': {
    title: 'Maintenance Requests',
    accent: '#d97706',
    subtitle: 'Open and recently resolved service tickets.',
    headers: ['Ticket', 'Zone', 'Issue', 'Status'],
    statusCol: 3,
    rows: [
      ['MR-1042', 'Floor 1 (106)', 'Routine escalator lubrication', 'Scheduled'],
      ['MR-1043', 'Floor 2 (204)', 'Filter cleaning check', 'Completed'],
    ],
  },
  'ops-work-orders': {
    title: 'Work Orders',
    accent: '#4f46e5',
    subtitle: 'Assigned preventive and corrective work orders.',
    headers: ['WO ID', 'System', 'Assignee', 'Status'],
    statusCol: 3,
    rows: [
      ['WO-2026-01', 'AHU Belt Inspection', 'Maintenance', 'Open'],
      ['WO-2026-02', 'Main Meter Calibration', 'Electrical Team', 'Completed'],
    ],
  },
  'ops-maintenance-history': {
    title: 'Maintenance History',
    accent: '#059669',
    subtitle: 'Completed service logs and inspection archive.',
    headers: ['Date', 'Zone', 'Activity', 'Status'],
    statusCol: 3,
    rows: [
      ['Dec 2026', 'Floors 1–5', 'Quarterly HVAC filter inspection', 'Completed'],
      ['Dec 2026', 'Room 109', 'Thermal scan of switchgear panel', 'Completed'],
    ],
  },
};

export const SectionSubView: React.FC<{ tab: SectionTabKey }> = ({ tab }) => {
  if (tab === 'dash-recent-activities') {
    const requests = offlineSqliteDb.getRegistrationRequests();
    const payments = offlineSqliteDb.getPaymentRecords();
    const bookedCount = Array.from(BOOKABLE_SET).filter((n) => offlineSqliteDb.getActiveBookedUserForRoom(n)).length;
    const totalPct = Math.round((bookedCount / BOOKABLE_SET.size) * 100);

    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, color: '#6d28d9', fontFamily: "'Manrope', 'Inter', sans-serif" }}>
          Recent Activities & Registration Analytics
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          Live breakdown of logins, new registrations, BHK occupancy, and SentinelPay transactions.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div style={{ padding: 14, borderRadius: 12, background: '#f5f3ff', border: '1px solid #ddd6fe' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6d28d9' }}>TOTAL ACCOUNTS</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#4c1d95', marginTop: 4 }}>60+</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>REGISTRATIONS</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#1e3a8a', marginTop: 4 }}>{requests.length}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#047857' }}>BHK OCCUPANCY</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#065f46', marginTop: 4 }}>{totalPct}%</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>PAYMENTS</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#78350f', marginTop: 4 }}>{payments.length}</div>
          </div>
        </div>

        <BarChart
          items={[
            { label: 'BHK Rooms Booked', value: totalPct, max: 100, color: '#10b981' },
            { label: 'Active System Modules', value: 100, max: 100, color: '#2563eb' },
            { label: 'Approved Registrations', value: requests.length ? Math.round((requests.filter((r) => r.status === 'approved').length / requests.length) * 100) : 0, max: 100, color: '#7c3aed' },
          ]}
        />

        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Room</th>
                <th style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td style={tdStyle} colSpan={4}>No new registration requests recorded yet.</td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id}>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>{r.fullName}</td>
                    <td style={tdStyle}>{r.personalEmail}</td>
                    <td style={tdStyle}>Room {r.roomNumber}</td>
                    <td style={tdStyle}>{badge(r.status.toUpperCase(), r.status === 'approved' ? '#dcfce7' : '#fef3c7', r.status === 'approved' ? '#15803d' : '#92400e')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'bm-room-management' || tab === 'bm-room-monitoring') {
    const allRooms = BUILDING_FLOORS.flatMap((f) => f.rooms);
    const isMgmt = tab === 'bm-room-management';
    return (
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, color: isMgmt ? '#7c3aed' : '#2563eb', fontFamily: "'Manrope', 'Inter', sans-serif" }}>
          {isMgmt ? 'Room Management (50 Rooms)' : 'Room Monitoring (Live Telemetry)'}
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>
          {isMgmt
            ? 'Complete directory of all 50 rooms across Floors 1–5 with live BHK booking status.'
            : 'Real-time temperature, lighting, and occupancy status across all 50 rooms.'}
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Room</th>
                <th style={thStyle}>Floor</th>
                <th style={thStyle}>Name</th>
                {isMgmt ? (
                  <>
                    <th style={thStyle}>Eligibility</th>
                    <th style={thStyle}>Status</th>
                  </>
                ) : (
                  <>
                    <th style={thStyle}>Temp</th>
                    <th style={thStyle}>Lighting</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {allRooms.map((r) => {
                const isBookable = BOOKABLE_SET.has(r.roomNumber);
                const booked = isBookable ? offlineSqliteDb.getActiveBookedUserForRoom(r.roomNumber) : null;
                return (
                  <tr key={r.roomNumber}>
                    <td style={{ ...tdStyle, fontWeight: 700, fontFamily: 'ui-monospace, monospace' }}>{r.roomNumber}</td>
                    <td style={tdStyle}>Floor {r.floorNumber}</td>
                    <td style={tdStyle}>{r.name}</td>
                    {isMgmt ? (
                      <>
                        <td style={tdStyle}>{isBookable ? 'Bookable BHK' : 'Not Bookable'}</td>
                        <td style={tdStyle}>
                          {booked
                            ? badge(`Booked (${booked.displayName})`, '#fee2e2', '#b91c1c')
                            : isBookable
                            ? badge('Available', '#dcfce7', '#15803d')
                            : badge('Not Bookable', '#f1f5f9', '#475569')}
                        </td>
                      </>
                    ) : (
                      <>
                        <td style={tdStyle}>{(23.2 + (r.floorNumber * 0.2) + ((r.roomNumber % 3) * 0.1)).toFixed(1)}°C</td>
                        <td style={tdStyle}>{badge('AUTO ON', '#dcfce7', '#15803d')}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const spec = SPECS[tab];
  return (
    <div style={cardStyle}>
      <h2 style={{ margin: '0 0 6px', fontSize: 20, color: spec.accent, fontFamily: "'Manrope', 'Inter', sans-serif" }}>
        {spec.title}
      </h2>
      <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#64748b' }}>{spec.subtitle}</p>

      {spec.kpis && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 14 }}>
          {spec.kpis.map((k) => (
            <div key={k.label} style={{ padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b' }}>{k.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: k.color, marginTop: 3 }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {spec.chart && <BarChart items={spec.chart} />}

      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr>
              {spec.headers.map((h) => (
                <th key={h} style={thStyle}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((row, idx) => (
              <tr key={idx}>
                {row.map((cell, ci) => (
                  <td key={ci} style={ci === 0 ? { ...tdStyle, fontWeight: 700 } : tdStyle}>
                    {spec.statusCol === ci
                      ? badge(
                          cell,
                          cell === 'Completed' || cell === 'Online' || cell === 'Running' || cell === 'Healthy' || cell === 'Normal' || cell === 'Optimal' || cell === 'ON' || cell === 'Resolved' || cell === 'Enabled' || cell === 'Active' || cell === 'Ready'
                            ? '#dcfce7'
                            : '#e0f2fe',
                          cell === 'Completed' || cell === 'Online' || cell === 'Running' || cell === 'Healthy' || cell === 'Normal' || cell === 'Optimal' || cell === 'ON' || cell === 'Resolved' || cell === 'Enabled' || cell === 'Active' || cell === 'Ready'
                            ? '#15803d'
                            : '#0369a1'
                        )
                      : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
