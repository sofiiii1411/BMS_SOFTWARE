import React, { useMemo, useState } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { getSupportedTimeZones, getTimeZoneMeta } from '../utils/istTime';

interface TimeZoneSelectorProps {
  value: string;
  onChange: (nextZone: string) => void;
}

export const TimeZoneSelector: React.FC<TimeZoneSelectorProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const zones = useMemo(() => getSupportedTimeZones(), []);
  const currentMeta = useMemo(() => getTimeZoneMeta(value), [value]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return zones.slice(0, 60);
    return zones.filter(
      (z) =>
        z.id.toLowerCase().includes(q) ||
        z.abbr.toLowerCase().includes(q) ||
        z.offsetLabel.toLowerCase().includes(q)
    );
  }, [zones, search]);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="bms-glass-input"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 10,
          paddingRight: 10,
          cursor: 'pointer',
          textAlign: 'left',
          width: '100%',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
          <Globe size={14} style={{ color: '#64748b', flexShrink: 0 }} />
          <span>
            {value} ({currentMeta.abbr}, {currentMeta.offsetLabel})
          </span>
        </span>
        <ChevronDown size={14} style={{ color: '#64748b', flexShrink: 0 }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 50,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: 10,
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
            padding: 8,
          }}
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city, region, or time zone..."
            autoFocus
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 12,
              marginBottom: 6,
              outline: 'none',
            }}
          />
          <div style={{ maxHeight: 160, overflowY: 'auto' }}>
            {filtered.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  onChange(z.id);
                  setOpen(false);
                  setSearch('');
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 8px',
                  borderRadius: 6,
                  border: 'none',
                  background: z.id === value ? '#eff6ff' : 'transparent',
                  color: '#0f172a',
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>{z.id}</span>
                <span style={{ color: '#64748b', fontSize: 11 }}>
                  {z.abbr} ({z.offsetLabel})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
