import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Building2,
  Car,
  DoorOpen,
  Eye,
  Layers,
  Lightbulb,
  Lock,
  MoveVertical,
  Search,
  Shield,
  Sparkles,
  Thermometer,
  Unlock,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import {
  EscalatorMode,
  FacilityControlsState,
  FLOOR_SUMMARIES,
  SuiteBmsState,
} from '../data/bmsData';
import { CAMERA_PRESETS, CameraPreset } from '../scene/constants';

interface ArchitecturalSectionsProps {
  suites: SuiteBmsState[];
  selectedFloor: number | null;
  selectedRoomId: number | null;
  facilityControls: FacilityControlsState;
  elevatorFloors: { left: number; right: number };
  onFocusPresetIn3D: (preset: CameraPreset) => void;
  onFocusFloorIn3D: (floor: number) => void;
  onFocusRoomIn3D: (roomId: number, mode: 'exterior' | 'interior') => void;
  onToggleFloorLights: (floor: number, lightState: 'on' | 'dimmed') => void;
  onUpdateFacility: (patch: Partial<FacilityControlsState>) => void;
}

export const ArchitecturalSections: React.FC<ArchitecturalSectionsProps> = ({
  suites,
  selectedFloor,
  selectedRoomId,
  facilityControls,
  elevatorFloors,
  onFocusPresetIn3D,
  onFocusFloorIn3D,
  onFocusRoomIn3D,
  onToggleFloorLights,
  onUpdateFacility,
}) => {
  const [directoryFloor, setDirectoryFloor] = useState<number | 'all'>('all');
  const [wingFilter, setWingFilter] = useState<'all' | 'left' | 'right'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const metrics = useMemo(() => {
    const totalPower = suites.reduce((acc, s) => acc + s.powerKw, 0);
    const avgTemp = suites.reduce((acc, s) => acc + s.temperatureC, 0) / suites.length;
    const totalOccupants = suites.reduce((acc, s) => acc + s.occupants, 0);
    const activeSuites = suites.filter((s) => s.occupancy !== 'Standby').length;
    const avgCo2 = Math.round(suites.reduce((acc, s) => acc + s.co2Ppm, 0) / suites.length);
    return {
      totalPower: totalPower.toFixed(1),
      avgTemp: avgTemp.toFixed(1),
      totalOccupants,
      occupancyPct: Math.round((activeSuites / suites.length) * 100),
      avgCo2,
    };
  }, [suites]);

  const filteredSuites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return suites.filter((s) => {
      if (directoryFloor !== 'all' && s.floor !== directoryFloor) return false;
      if (wingFilter !== 'all' && s.wing !== wingFilter) return false;
      if (q && !s.label.includes(q) && !s.suiteName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [suites, directoryFloor, wingFilter, searchQuery]);

  const presetById = (id: string) =>
    CAMERA_PRESETS.find((p) => p.id === id) || CAMERA_PRESETS[0];

  return (
    <main style={{ position: 'relative', zIndex: 10 }}>
      {/* ==================== SMART FEATURES BAR (FROM REFERENCE WEBSITE) ==================== */}
      <section
        aria-label="Smart Commercial Building Capabilities"
        style={{
          background: 'linear-gradient(180deg, rgba(6, 20, 44, 0.96) 0%, rgba(4, 12, 28, 0.98) 100%)',
          borderTop: '1px solid rgba(56, 189, 248, 0.35)',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
          padding: '20px 24px',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div>
            <div
              className="mono"
              style={{ fontSize: 10.5, fontWeight: 700, color: '#38bdf8', letterSpacing: '0.14em' }}
            >
              SMART · SECURE · SUSTAINABLE
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>
              SENTINEL <span style={{ color: '#fbbf24' }}>AI-X</span> — Next-Generation Smart Commercial Building
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              'Advanced Security',
              'Green Building',
              'IoT Integration',
              'Energy Efficient',
              'Real-Time Monitoring',
              'Cloud Connected',
            ].map((pill) => (
              <span
                key={pill}
                style={{
                  border: '1px solid rgba(56, 189, 248, 0.28)',
                  background: 'rgba(10, 26, 52, 0.72)',
                  borderRadius: 999,
                  padding: '7px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#dcecff',
                }}
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SECTION 2: ARCHITECTURAL CRAFT & CENTRAL CORE ==================== */}
      <section
        id="atrium"
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '96px 24px 72px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 20,
            marginBottom: 40,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '5px 12px',
                borderRadius: 999,
                background: 'rgba(29, 111, 224, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.32)',
                color: '#7dd3fc',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: 14,
              }}
            >
              <Sparkles size={12} color="#fbbf24" />
              Architectural Specification
            </div>
            <h2
              style={{
                fontSize: 'clamp(1.75rem, 3.2vw, 2.65rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                color: '#f8fafc',
              }}
            >
              Twin Curved Glass Wings &amp; Luminous Central Atrium
            </h2>
            <p style={{ marginTop: 12, fontSize: 15, lineHeight: 1.68, color: '#cbd5e1' }}>
              Engineered directly from the SENTINEL AI-X master architectural elevation: five
              cantilevered pearl-white floor plates, 50 sky-reflective executive suites, four cobalt
              metallic structural columns, and a sweeping central escalator beneath the golden
              circular roof oculus.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onFocusPresetIn3D(presetById('aerial'))}
            className="arch-btn arch-btn-gold"
            style={{ padding: '11px 18px', borderRadius: 12, fontSize: 13, fontWeight: 700 }}
          >
            Inspect Full Elevation in 3D
            <ArrowUpRight size={15} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
            gap: 18,
          }}
        >
          {[
            {
              tag: 'CURVED GLASS WINGS',
              title: '5 Floors · 50 Numbered Suites',
              desc: 'Symmetrical left and right elliptical curtain walls housing suites 101–510 with wrap-around glass balustrades and warm recessed LED soffit trim.',
              action: 'Frame Front Elevation',
              onClick: () => onFocusPresetIn3D(presetById('front')),
              icon: Building2,
            },
            {
              tag: 'VERTICAL CIRCULATION',
              title: 'Central Dual-Lane Escalator',
              desc: `Continuous inclined brushed-steel escalator rising from 1F to 5F beneath the golden SENTINEL AI-X atrium medallion (${facilityControls.escalatorMode.toUpperCase()} drive).`,
              action: 'Focus Escalator Core',
              onClick: () => onFocusPresetIn3D(presetById('atrium')),
              icon: MoveVertical,
            },
            {
              tag: 'STRUCTURAL SIGNATURE',
              title: 'Cobalt Columns & Golden Oculus',
              desc: 'Four full-height polished metallic cobalt-blue cylindrical columns flanking the atrium and crowned by the illuminated circular roof dome.',
              action: 'Inspect Aerial Crown',
              onClick: () => onFocusPresetIn3D(presetById('aerial')),
              icon: Layers,
            },
            {
              tag: 'PANORAMIC SHAFTS',
              title: 'Twin Glass Atrium Elevators',
              desc: `Dual glass-enclosed elevator cabs operating in real time across 1F–5F (Car A currently at ${elevatorFloors.left}F · Car B at ${elevatorFloors.right}F).`,
              action: 'View Elevator Atrium',
              onClick: () => onFocusPresetIn3D(presetById('atrium')),
              icon: Zap,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="arch-card"
                style={{
                  borderRadius: 18,
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 14,
                    }}
                  >
                    <span
                      className="mono"
                      style={{ fontSize: 10.5, fontWeight: 600, color: '#fde68a', letterSpacing: '0.08em' }}
                    >
                      {card.tag}
                    </span>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'rgba(29,111,224,0.2)',
                        border: '1px solid rgba(56,189,248,0.28)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Icon size={16} color="#38bdf8" />
                    </div>
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: '#f8fafc', marginBottom: 8 }}>
                    {card.title}
                  </h3>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, color: '#94a3b8' }}>{card.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={card.onClick}
                  className="arch-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: 10,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <span>{card.action}</span>
                  <ArrowUpRight size={14} color="#fbbf24" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* ==================== SECTION 3: 5-FLOOR & 50-SUITE DIRECTORY ==================== */}
      <section
        id="suites"
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '64px 24px 80px',
          borderTop: '1px solid rgba(148, 163, 184, 0.12)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 18,
            marginBottom: 28,
          }}
        >
          <div>
            <div
              className="mono"
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#fde68a',
                letterSpacing: '0.1em',
                marginBottom: 8,
              }}
            >
              COMPLETE SPATIAL INVENTORY · 50 SUITES
            </div>
            <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.3rem)', fontWeight: 800 }}>
              Interactive Floor &amp; Room Explorer (101–510)
            </h2>
            <p style={{ marginTop: 8, fontSize: 14, color: '#94a3b8', maxWidth: 640 }}>
              Select any of the five floors or fifty numbered suites below to focus the 3D building
              exterior or transition smoothly inside the suite.
            </p>
          </div>

          {/* Search Input */}
          <div
            style={{
              position: 'relative',
              width: 280,
              maxWidth: '100%',
            }}
          >
            <Search
              size={15}
              color="#94a3b8"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search suite 101–510 or name..."
              aria-label="Search room identifier or suite name"
              style={{
                width: '100%',
                padding: '10px 12px 10px 36px',
                borderRadius: 11,
                border: '1px solid rgba(148,163,184,0.22)',
                background: 'rgba(8, 18, 36, 0.85)',
                color: '#f8fafc',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Floor & Wing Filter Toolbar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              onClick={() => setDirectoryFloor('all')}
              className={`arch-btn ${directoryFloor === 'all' ? 'arch-btn-active' : ''}`}
              style={{ padding: '7px 13px', borderRadius: 9, fontSize: 12, fontWeight: 600 }}
            >
              All 50 Suites
            </button>
            {FLOOR_SUMMARIES.map((fl) => (
              <button
                key={fl.floor}
                type="button"
                onClick={() => {
                  setDirectoryFloor(fl.floor);
                  onFocusFloorIn3D(fl.floor);
                }}
                className={`arch-btn ${directoryFloor === fl.floor ? 'arch-btn-gold' : ''}`}
                style={{ padding: '7px 13px', borderRadius: 9, fontSize: 12, fontWeight: 600 }}
              >
                <span className="mono">{fl.code}</span> · {fl.zone}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {(['all', 'left', 'right'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWingFilter(w)}
                className={`arch-btn ${wingFilter === w ? 'arch-btn-active' : ''}`}
                style={{
                  padding: '6px 12px',
                  borderRadius: 9,
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'capitalize',
                }}
              >
                {w === 'all' ? 'Both Wings' : `${w} Wing`}
              </button>
            ))}
          </div>
        </div>

        {/* 50-Room Architectural Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(236px, 1fr))',
            gap: 14,
          }}
        >
          {filteredSuites.map((room) => {
            const isSel = selectedRoomId === room.id;
            return (
              <div
                key={room.id}
                className="arch-card"
                style={{
                  borderRadius: 14,
                  padding: 15,
                  borderColor: isSel ? 'rgba(245, 183, 49, 0.75)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <span
                      className="mono"
                      style={{
                        fontSize: 16,
                        fontWeight: 800,
                        color: '#fde68a',
                      }}
                    >
                      {room.label}
                    </span>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background:
                          room.occupancy === 'Occupied'
                            ? 'rgba(14, 165, 233, 0.2)'
                            : room.occupancy === 'Active'
                              ? 'rgba(245, 183, 49, 0.18)'
                              : 'rgba(100, 116, 139, 0.2)',
                        color:
                          room.occupancy === 'Occupied'
                            ? '#7dd3fc'
                            : room.occupancy === 'Active'
                              ? '#fde68a'
                              : '#94a3b8',
                      }}
                    >
                      {room.floor}F · {room.wing === 'left' ? 'Left' : 'Right'}
                    </span>
                  </div>

                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc', marginBottom: 4 }}>
                    {room.suiteName}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                    {room.department} · {room.areaSqFt} sq ft
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 11.5,
                    color: '#cbd5e1',
                    paddingTop: 8,
                    borderTop: '1px solid rgba(148,163,184,0.12)',
                  }}
                >
                  <span className="mono">{room.temperatureC}°C</span>
                  <span className="mono">{room.powerKw} kW</span>
                  <span style={{ color: room.lightState === 'off' ? '#64748b' : '#fde68a' }}>
                    {room.lightState.toUpperCase()}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => onFocusRoomIn3D(room.id, 'exterior')}
                    className="arch-btn"
                    style={{ flex: 1, padding: '7px 8px', borderRadius: 8, fontSize: 11, fontWeight: 600 }}
                  >
                    <Eye size={12} />
                    Exterior
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusRoomIn3D(room.id, 'interior')}
                    className="arch-btn arch-btn-gold"
                    style={{ flex: 1, padding: '7px 8px', borderRadius: 8, fontSize: 11, fontWeight: 600 }}
                  >
                    <DoorOpen size={12} />
                    Interior
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== SECTION 4: ENTERPRISE BMS TELEMETRY & FLOOR MATRIX ==================== */}
      <section
        id="bms"
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '64px 24px 80px',
          borderTop: '1px solid rgba(148, 163, 184, 0.12)',
        }}
      >
        <div style={{ marginBottom: 32 }}>
          <div
            className="mono"
            style={{ fontSize: 11, fontWeight: 700, color: '#7dd3fc', letterSpacing: '0.1em', marginBottom: 8 }}
          >
            REAL-TIME BUILDING MANAGEMENT SYSTEM
          </div>
          <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.3rem)', fontWeight: 800 }}>
            Live Facility Telemetry &amp; Floor Automation
          </h2>
        </div>

        {/* Facility KPI Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16,
            marginBottom: 28,
          }}
        >
          {[
            {
              label: 'Total Building Load',
              value: `${metrics.totalPower} kW`,
              sub: '50 metered suites + atrium core',
              icon: Zap,
              color: '#fde68a',
            },
            {
              label: 'Mean Indoor Climate',
              value: `${metrics.avgTemp}°C`,
              sub: `Avg CO₂ ${metrics.avgCo2} ppm · Balanced`,
              icon: Thermometer,
              color: '#7dd3fc',
            },
            {
              label: 'Active Suite Occupancy',
              value: `${metrics.occupancyPct}%`,
              sub: `${metrics.totalOccupants} personnel on site`,
              icon: Users,
              color: '#38bdf8',
            },
            {
              label: 'Vertical Core Status',
              value: `A:${elevatorFloors.left}F · B:${elevatorFloors.right}F`,
              sub: `Escalator: ${facilityControls.escalatorMode.toUpperCase()}`,
              icon: Activity,
              color: '#fbbf24',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="arch-card" style={{ borderRadius: 16, padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>{kpi.label}</span>
                  <Icon size={16} color={kpi.color} />
                </div>
                <div className="mono" style={{ fontSize: 24, fontWeight: 800, color: kpi.color }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 6 }}>{kpi.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Floor-by-Floor BMS Control Matrix */}
        <div className="arch-card" style={{ borderRadius: 18, padding: 20, overflowX: 'auto' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Floor-by-Floor Automation Matrix</h3>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>
              Changes apply immediately to the live 3D architectural model
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {FLOOR_SUMMARIES.map((fl) => {
              const flSuites = suites.filter((s) => s.floor === fl.floor);
              const flKw = flSuites.reduce((a, b) => a + b.powerKw, 0).toFixed(1);
              const flOnCount = flSuites.filter((s) => s.lightState === 'on').length;
              const isFocused = selectedFloor === fl.floor;

              return (
                <div
                  key={fl.floor}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: isFocused ? 'rgba(29, 111, 224, 0.2)' : 'rgba(10, 20, 40, 0.65)',
                    border: isFocused
                      ? '1px solid rgba(56, 189, 248, 0.5)'
                      : '1px solid rgba(148,163,184,0.14)',
                  }}
                >
                  <div style={{ minWidth: 230 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontWeight: 800, color: '#fde68a' }}>
                        {fl.code}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>{fl.title}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                      Suites {fl.zone} · Elevation {fl.elevationM}m · {flOnCount}/10 Lights Full
                    </div>
                  </div>

                  <div className="mono" style={{ fontSize: 13, color: '#7dd3fc', fontWeight: 700 }}>
                    {flKw} kW
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      type="button"
                      className="arch-btn"
                      onClick={() => onToggleFloorLights(fl.floor, 'on')}
                      style={{ padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600 }}
                    >
                      <Lightbulb size={12} color="#fbbf24" />
                      All Lights On
                    </button>
                    <button
                      type="button"
                      className="arch-btn"
                      onClick={() => onToggleFloorLights(fl.floor, 'dimmed')}
                      style={{ padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600 }}
                    >
                      Eco Dim
                    </button>
                    <button
                      type="button"
                      className="arch-btn arch-btn-active"
                      onClick={() => onFocusFloorIn3D(fl.floor)}
                      style={{ padding: '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600 }}
                    >
                      Focus {fl.code} in 3D
                      <ArrowUpRight size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== SECTION 5: GROUND PLAZA, PARKING & SECURITY ==================== */}
      <section
        id="security"
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '64px 24px 96px',
          borderTop: '1px solid rgba(148, 163, 184, 0.12)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 18,
            marginBottom: 32,
          }}
        >
          <div>
            <div
              className="mono"
              style={{ fontSize: 11, fontWeight: 700, color: '#fde68a', letterSpacing: '0.1em', marginBottom: 8 }}
            >
              GROUND LEVEL INFRASTRUCTURE
            </div>
            <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.3rem)', fontWeight: 800 }}>
              Plaza Fountain, Parking Wings &amp; Security Gates
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onFocusPresetIn3D(presetById('plaza'))}
            className="arch-btn arch-btn-active"
            style={{ padding: '10px 16px', borderRadius: 11, fontSize: 12.5, fontWeight: 600 }}
          >
            Inspect Ground Plaza in 3D
            <ArrowUpRight size={14} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 18,
          }}
        >
          <div className="arch-card" style={{ borderRadius: 18, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Dual Security Checkpoints</span>
              <Shield size={18} color="#38bdf8" />
            </div>
            <p style={{ fontSize: 13.5, color: '#94a3b8', lineHeight: 1.6, marginBottom: 16 }}>
              Symmetrical left and right glass guard cabins with dark-veined marble plinths,
              wayfinding pylon signage, and automated entry/exit boom barriers.
            </p>
            <button
              type="button"
              onClick={() => onUpdateFacility({ gateOpen: !facilityControls.gateOpen })}
              className={`arch-btn ${facilityControls.gateOpen ? 'arch-btn-gold' : 'arch-btn-active'}`}
              style={{ width: '100%', padding: '10px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 700 }}
            >
              {facilityControls.gateOpen ? <Unlock size={14} /> : <Lock size={14} />}
              {facilityControls.gateOpen
                ? 'Boom Barriers: OPEN (Click to Close in 3D)'
                : 'Boom Barriers: SECURED (Click to Open in 3D)'}
            </button>
          </div>

          <div className="arch-card" style={{ borderRadius: 18, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Ground-Floor Covered Parking</span>
              <Car size={18} color="#7dd3fc" />
            </div>
            <p style={{ fontSize: 13.5, color: '#94a3b8', lineHeight: 1.6, marginBottom: 16 }}>
              Twin under-wing illuminated parking zones beneath 1F with 8 executive bays, dedicated
              approach lanes, and Porte-Cochère reception drop-off.
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(10, 20, 40, 0.68)',
                border: '1px solid rgba(148,163,184,0.14)',
                fontSize: 12,
              }}
            >
              <span>West &amp; East Wing Bays</span>
              <span className="mono" style={{ color: '#fde68a', fontWeight: 700 }}>
                9 / 10 OCCUPIED
              </span>
            </div>
          </div>

          <div className="arch-card" style={{ borderRadius: 18, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Central Fountain &amp; Escalator</span>
              <Waves size={18} color="#38bdf8" />
            </div>
            <p style={{ fontSize: 13.5, color: '#94a3b8', lineHeight: 1.6, marginBottom: 16 }}>
              Seven-jet illuminated SENTINEL AI-X arrival monument and central dual-lane atrium
              escalator synchronized with facility energy modes.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() =>
                  onUpdateFacility({ fountainActive: !facilityControls.fountainActive })
                }
                className={`arch-btn ${facilityControls.fountainActive ? 'arch-btn-active' : ''}`}
                style={{ flex: 1, padding: '9px 10px', borderRadius: 9, fontSize: 12, fontWeight: 600 }}
              >
                Fountain: {facilityControls.fountainActive ? 'Active' : 'Idle'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const order: EscalatorMode[] = ['normal', 'eco', 'paused'];
                  const next =
                    order[(order.indexOf(facilityControls.escalatorMode) + 1) % order.length];
                  onUpdateFacility({ escalatorMode: next });
                }}
                className="arch-btn arch-btn-gold"
                style={{ flex: 1, padding: '9px 10px', borderRadius: 9, fontSize: 12, fontWeight: 600 }}
              >
                Escalator: {facilityControls.escalatorMode.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer
        style={{
          borderTop: '1px solid rgba(148, 163, 184, 0.14)',
          background: 'rgba(4, 9, 20, 0.92)',
          padding: '28px 24px',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            fontSize: 12,
            color: '#94a3b8',
          }}
        >
          <div>
            <strong style={{ color: '#f8fafc' }}>SENTINEL AI-X</strong> · Commercial Architectural
            Visualization &amp; Building Management Platform
          </div>
          <div className="mono" style={{ fontSize: 11, color: '#7dd3fc' }}>
            5 FLOORS · 50 SUITES (101–510) · CENTRAL ATRIUM &amp; ESCALATOR
          </div>
        </div>
      </footer>
    </main>
  );
};

