import React from 'react';
import {
  Building2,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  UserCheck,
  UserCog,
} from 'lucide-react';
import { LightingAmbiance, OperatorSession } from '../data/bmsData';

interface TopNavBarProps {
  lightingMode: LightingAmbiance;
  autoDrift: boolean;
  session: OperatorSession;
  onChangeLighting: (mode: LightingAmbiance) => void;
  onToggleDrift: () => void;
  onNavigate: (sectionId: string) => void;
  onOpenAuth: () => void;
}

const NAV_ITEMS = [
  { id: 'twin', label: 'Home' },
  { id: 'atrium', label: 'Building Overview' },
  { id: 'suites', label: '50 Suites' },
  { id: 'bms', label: 'Smart Features' },
  { id: 'security', label: 'Security & Plaza' },
];

export const TopNavBar: React.FC<TopNavBarProps> = ({
  lightingMode,
  autoDrift,
  session,
  onChangeLighting,
  onToggleDrift,
  onNavigate,
  onOpenAuth,
}) => {
  return (
    <header
      style={{
        position: 'fixed',
        top: 12,
        left: 16,
        right: 16,
        zIndex: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '8px 14px',
        borderRadius: 14,
      }}
      className="arch-glass"
    >
      {/* Brand Identity */}
      <button
        type="button"
        onClick={() => onNavigate('twin')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: 'transparent',
          border: 'none',
          color: '#f8fafc',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: 'linear-gradient(135deg, rgba(29,111,224,0.35), rgba(245,183,49,0.2))',
            border: '1px solid rgba(253,230,138,0.38)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Building2 size={18} color="#fbbf24" />
        </div>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 800, letterSpacing: '0.07em' }}>
            SENTINEL <span style={{ color: '#fbbf24' }}>AI-X</span>
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', letterSpacing: '0.04em' }}>
            Enterprise Architectural Twin &amp; BMS
          </div>
        </div>
      </button>

      {/* Center Section Navigation */}
      <nav aria-label="Primary Navigation" className="desktop-only-nav" style={{ display: 'flex', gap: 4 }}>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="arch-btn"
            style={{
              padding: '6px 12px',
              borderRadius: 9,
              fontSize: 12,
              fontWeight: 600,
              background: 'transparent',
              borderColor: 'transparent',
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Right Environmental Lighting + Operator Auth */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div
          role="group"
          aria-label="Lighting Ambiance"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            padding: 3,
            borderRadius: 10,
            background: 'rgba(6, 14, 30, 0.72)',
            border: '1px solid rgba(148,163,184,0.16)',
          }}
        >
          {(
            [
              { id: 'twilight', label: 'Twilight', icon: Sunrise },
              { id: 'daylight', label: 'Day', icon: Sun },
              { id: 'golden', label: 'Golden', icon: Sunset },
              { id: 'night', label: 'Night', icon: Moon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = lightingMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeLighting(id)}
                title={`${label} Architectural Lighting`}
                className={`arch-btn ${active ? 'arch-btn-gold' : ''}`}
                style={{
                  padding: '5px 9px',
                  borderRadius: 7,
                  fontSize: 11,
                  fontWeight: 600,
                  border: active ? undefined : '1px solid transparent',
                  background: active ? undefined : 'transparent',
                }}
              >
                <Icon size={12} />
                <span className="desktop-only-nav">{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleDrift}
          title="Toggle Gentle Ambient Camera Motion"
          className={`arch-btn desktop-only-nav ${autoDrift ? 'arch-btn-active' : ''}`}
          style={{ padding: '6px 10px', borderRadius: 9, fontSize: 11, fontWeight: 600 }}
        >
          <Sparkles size={12} />
          Drift
        </button>

        <button
          type="button"
          onClick={onOpenAuth}
          className={`arch-btn ${session.authenticated ? 'arch-btn-active' : ''}`}
          style={{ padding: '6px 11px', borderRadius: 9, fontSize: 12, fontWeight: 600 }}
        >
          {session.authenticated ? (
            <UserCheck size={13} color="#fde68a" />
          ) : (
            <UserCog size={13} color="#38bdf8" />
          )}
          <span>{session.authenticated ? session.role : 'Operator Login'}</span>
        </button>
      </div>
    </header>
  );
};

