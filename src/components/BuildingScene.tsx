import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Building2,
  ChevronDown,
  Compass,
  DoorOpen,
  Eye,
  Layers,
  Lightbulb,
  Lock,
  Maximize2,
  Minus,
  MoveVertical,
  Plus,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Thermometer,
  Unlock,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import * as THREE from 'three';
import { CAMERA_PRESETS, CameraPreset } from '../scene/constants';
import {
  EscalatorMode,
  FacilityControlsState,
  FLOOR_SUMMARIES,
  HvacMode,
  RoomLightState,
  SuiteBmsState,
} from '../data/bmsData';
import { BuildingLighting } from './BuildingLighting';
import { MainBuilding } from './MainBuilding';
import { ParkingArea } from './ParkingArea';
import { SecurityCheckpoint } from './SecurityCheckpoint';
import { Fountain } from './Fountain';
import { Landscaping } from './Landscaping';
import { CameraControls } from './CameraControls';

interface BuildingSceneProps {
  suites: SuiteBmsState[];
  selectedFloor: number | null;
  selectedRoomId: number | null;
  viewMode: 'exterior' | 'interior';
  activePreset: CameraPreset;
  transitionNonce: number;
  facilityControls: FacilityControlsState;
  elevatorFloors: { left: number; right: number };
  onSelectPreset: (preset: CameraPreset) => void;
  onSelectFloor: (floor: number | null) => void;
  onSelectRoom: (roomId: number | null, mode?: 'exterior' | 'interior') => void;
  onToggleViewMode: (mode: 'exterior' | 'interior') => void;
  onReset: () => void;
  onUpdateSuite: (roomId: number, patch: Partial<SuiteBmsState>) => void;
  onUpdateFacility: (patch: Partial<FacilityControlsState>) => void;
  onElevatorUpdate: (leftFloor: number, rightFloor: number) => void;
  onScrollToPlatform: () => void;
}

export const BuildingScene: React.FC<BuildingSceneProps> = ({
  suites,
  selectedFloor,
  selectedRoomId,
  viewMode,
  activePreset,
  transitionNonce,
  facilityControls,
  elevatorFloors,
  onSelectPreset,
  onSelectFloor,
  onSelectRoom,
  onToggleViewMode,
  onReset,
  onUpdateSuite,
  onUpdateFacility,
  onElevatorUpdate,
  onScrollToPlatform,
}) => {
  const [hoveredFloor, setHoveredFloor] = useState<number | null>(null);
  const [hoveredRoomId, setHoveredRoomId] = useState<number | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(true);
  const [zoomNudge, setZoomNudge] = useState({ delta: 0, nonce: 0 });

  const selectedSuite = suites.find((s) => s.id === selectedRoomId) || null;
  const hoveredSuite = suites.find((s) => s.id === hoveredRoomId) || null;
  const activeFloorSuites = selectedFloor
    ? suites.filter((s) => s.floor === selectedFloor).sort((a, b) => a.id - b.id)
    : [];

  const handleRoomClick = (roomId: number) => {
    onSelectRoom(roomId, viewMode);
    setInspectorOpen(true);
  };

  const handleFloorClick = (floor: number) => {
    if (selectedFloor === floor) {
      onSelectFloor(null);
    } else {
      onSelectFloor(floor);
    }
  };

  const showDrawer = inspectorOpen || selectedSuite !== null;

  return (
    <section
      id="twin"
      aria-label="Interactive 3D SENTINEL AI-X Building"
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        minHeight: 660,
        overflow: 'hidden',
        background: '#060d1c',
      }}
      onDoubleClick={onReset}
    >
      {/* Photorealistic Three.js 3D Architectural Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        resize={{ scroll: false, debounce: 0 }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        onCreated={({ gl, size }) => {
          gl.setSize(size.width, size.height, false);
        }}
        camera={{
          position: CAMERA_PRESETS[0].position,
          fov: 48,
          near: 0.25,
          far: 320,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onPointerMissed={() => {
          if (selectedRoomId !== null) {
            onSelectRoom(null);
          }
        }}
      >
        <BuildingLighting lightingMode={facilityControls.lightingMode} />
        <MainBuilding
          suites={suites}
          selectedFloor={selectedFloor}
          hoveredFloor={hoveredFloor}
          selectedRoomId={selectedRoomId}
          hoveredRoomId={hoveredRoomId}
          escalatorMode={facilityControls.escalatorMode}
          onSelectFloor={handleFloorClick}
          onHoverFloor={setHoveredFloor}
          onSelectRoom={handleRoomClick}
          onHoverRoom={setHoveredRoomId}
          onElevatorUpdate={onElevatorUpdate}
        />
        <ParkingArea gateOpen={facilityControls.gateOpen} />
        <SecurityCheckpoint />
        <Fountain active={facilityControls.fountainActive} />
        <Landscaping />
        <CameraControls
          preset={activePreset}
          transitionNonce={transitionNonce}
          zoomNudge={zoomNudge}
          isInteriorView={viewMode === 'interior' && selectedRoomId !== null}
          autoDrift={facilityControls.autoDrift}
        />
      </Canvas>

      {/* Subtle Edge Vignette for Depth Framing (Never obscures the building) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(4,9,20,0) 62%, rgba(4,9,20,0.42) 100%)',
        }}
      />

      {/* Top-Center Live Hover / Active Suite Status Pill */}
      {(hoveredSuite || hoveredFloor || selectedSuite) && (
        <div
          className="arch-glass arch-reveal"
          style={{
            position: 'absolute',
            top: 76,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 14px',
            borderRadius: 999,
            fontSize: 12,
            color: '#f8fafc',
            maxWidth: '90vw',
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: hoveredSuite || selectedSuite ? '#fbbf24' : '#38bdf8',
              boxShadow: '0 0 10px currentColor',
            }}
          />
          {hoveredSuite ? (
            <span>
              <strong className="mono" style={{ color: '#fde68a' }}>
                Suite {hoveredSuite.label}
              </strong>{' '}
              · {hoveredSuite.suiteName} · {hoveredSuite.temperatureC}°C · Click to inspect
            </span>
          ) : hoveredFloor ? (
            <span>
              <strong style={{ color: '#7dd3fc' }}>{hoveredFloor}F</strong> ·{' '}
              {FLOOR_SUMMARIES.find((f) => f.floor === hoveredFloor)?.title} · Click to isolate
            </span>
          ) : selectedSuite ? (
            <>
              <span>
                <strong className="mono" style={{ color: '#fde68a' }}>
                  Suite {selectedSuite.label}
                </strong>{' '}
                · {selectedSuite.suiteName}
              </span>
              <button
                type="button"
                className={`arch-btn ${viewMode === 'interior' ? 'arch-btn-gold' : ''}`}
                onClick={() =>
                  onToggleViewMode(viewMode === 'interior' ? 'exterior' : 'interior')
                }
                style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600 }}
              >
                <Eye size={12} />
                {viewMode === 'interior' ? 'Exit Interior' : 'Interior View'}
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* Left Floating Architectural Floor & Suite Selector Rail */}
      <aside
        aria-label="Floor and Room Selector"
        className="arch-reveal"
        style={{
          position: 'absolute',
          top: 82,
          left: 16,
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          maxWidth: 224,
        }}
      >
        {!railOpen ? (
          <button
            type="button"
            onClick={() => setRailOpen(true)}
            className="arch-glass arch-btn"
            style={{ padding: '8px 12px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}
          >
            <Layers size={14} color="#38bdf8" />
            Floors (1F–5F)
          </button>
        ) : (
          <div
            className="arch-glass"
            style={{
              borderRadius: 16,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '2px 4px 4px',
                borderBottom: '1px solid rgba(148,163,184,0.14)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#94a3b8',
                }}
              >
                <Layers size={13} color="#38bdf8" />
                Elevations
              </span>
              <button
                type="button"
                aria-label="Collapse Elevations"
                onClick={() => setRailOpen(false)}
                className="mono"
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: 10,
                  color: '#fde68a',
                  cursor: 'pointer',
                }}
              >
                5F · 50 ×
              </button>
            </div>

          <button
            type="button"
            className={`arch-btn ${
              selectedFloor === null && selectedRoomId === null && activePreset.id === 'front'
                ? 'arch-btn-active'
                : ''
            }`}
            onClick={() => {
              onSelectFloor(null);
              onSelectRoom(null);
              onSelectPreset(CAMERA_PRESETS[0]);
            }}
            style={{
              justifyContent: 'space-between',
              padding: '7px 10px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={13} color="#fbbf24" />
              All 5 Floors
            </span>
            <span className="mono" style={{ fontSize: 10, opacity: 0.78 }}>
              101–510
            </span>
          </button>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {FLOOR_SUMMARIES.map((fl) => {
              const active = selectedFloor === fl.floor;
              return (
                <button
                  key={fl.floor}
                  type="button"
                  onClick={() => handleFloorClick(fl.floor)}
                  onMouseEnter={() => setHoveredFloor(fl.floor)}
                  onMouseLeave={() => setHoveredFloor(null)}
                  className={`arch-btn ${active ? 'arch-btn-active' : ''}`}
                  style={{
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 9,
                    fontSize: 12,
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: active ? '#fde68a' : '#7dd3fc',
                      }}
                    >
                      {fl.code}
                    </span>
                    <span style={{ fontSize: 11, opacity: 0.9 }}>{fl.zone}</span>
                  </span>
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>{fl.elevationM}m</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={`arch-btn ${activePreset.id === 'atrium' ? 'arch-btn-gold' : ''}`}
            onClick={() => {
              onSelectFloor(null);
              onSelectRoom(null);
              onSelectPreset(CAMERA_PRESETS.find((p) => p.id === 'atrium') || CAMERA_PRESETS[2]);
            }}
            style={{
              justifyContent: 'space-between',
              padding: '6px 10px',
              borderRadius: 9,
              fontSize: 11,
              fontWeight: 600,
              marginTop: 2,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MoveVertical size={12} />
              Escalator &amp; Lifts
            </span>
            <span className="mono" style={{ fontSize: 10, color: '#fde68a' }}>
              A:{elevatorFloors.left}F B:{elevatorFloors.right}F
            </span>
          </button>
        </div>
        )}

        {/* Selected Floor 10-Room Quick Matrix */}
        {selectedFloor !== null && (
          <div
            className="arch-glass arch-reveal"
            style={{
              borderRadius: 14,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11,
                fontWeight: 700,
                color: '#e0f2fe',
              }}
            >
              <span>{selectedFloor}F Suites (10)</span>
              <button
                type="button"
                onClick={() => onSelectFloor(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                Clear
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
              {activeFloorSuites.map((rm) => {
                const isSel = selectedRoomId === rm.id;
                return (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => handleRoomClick(rm.id)}
                    onMouseEnter={() => setHoveredRoomId(rm.id)}
                    onMouseLeave={() => setHoveredRoomId(null)}
                    className={`arch-btn mono ${isSel ? 'arch-btn-gold' : ''}`}
                    style={{
                      padding: '5px 0',
                      borderRadius: 7,
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {rm.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Top-Right Contextual BMS Inspector Toggle / Drawer */}
      <div
        style={{
          position: 'absolute',
          top: 84,
          right: 16,
          zIndex: 25,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 10,
        }}
      >
        {!showDrawer ? (
          <button
            type="button"
            className="arch-glass arch-btn"
            onClick={() => setInspectorOpen(true)}
            style={{
              padding: '9px 14px',
              borderRadius: 12,
              fontSize: 12,
              fontWeight: 600,
              color: '#e0f2fe',
            }}
          >
            <SlidersHorizontal size={14} color="#38bdf8" />
            Live BMS Inspector
          </button>
        ) : (
          <aside
            aria-label="Suite and Building Management Inspector"
            className="arch-glass-strong arch-reveal"
            style={{
              width: 312,
              maxWidth: 'calc(100vw - 32px)',
              maxHeight: 'calc(100vh - 180px)',
              overflowY: 'auto',
              borderRadius: 16,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid rgba(148,163,184,0.16)',
                paddingBottom: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: '#38bdf8', fontWeight: 700, letterSpacing: '0.07em' }}>
                  {selectedSuite ? `SUITE ${selectedSuite.label} · ${selectedSuite.floor}F` : 'BUILDING CORE BMS'}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>
                  {selectedSuite ? selectedSuite.suiteName : 'SENTINEL AI-X Systems'}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Inspector"
                onClick={() => {
                  setInspectorOpen(false);
                  if (selectedSuite) onSelectRoom(null);
                }}
                style={{
                  background: 'rgba(15,23,42,0.7)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  borderRadius: 8,
                  width: 28,
                  height: 28,
                  display: 'grid',
                  placeItems: 'center',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
              </button>
            </div>

            {selectedSuite ? (
              <>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className={`arch-btn ${viewMode === 'exterior' ? 'arch-btn-active' : ''}`}
                    onClick={() => onToggleViewMode('exterior')}
                    style={{ flex: 1, padding: '7px 8px', borderRadius: 9, fontSize: 11, fontWeight: 600 }}
                  >
                    <Maximize2 size={12} />
                    Exterior Frame
                  </button>
                  <button
                    type="button"
                    className={`arch-btn ${viewMode === 'interior' ? 'arch-btn-gold' : ''}`}
                    onClick={() => onToggleViewMode('interior')}
                    style={{ flex: 1, padding: '7px 8px', borderRadius: 9, fontSize: 11, fontWeight: 600 }}
                  >
                    <DoorOpen size={12} />
                    Interior View
                  </button>
                </div>

                {/* Live Telemetry Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.55)',
                      border: '1px solid rgba(148,163,184,0.12)',
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>Temperature</div>
                    <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                      {selectedSuite.temperatureC}°C
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.55)',
                      border: '1px solid rgba(148,163,184,0.12)',
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>Power Draw</div>
                    <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#fde68a' }}>
                      {selectedSuite.powerKw} kW
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.55)',
                      border: '1px solid rgba(148,163,184,0.12)',
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>Occupancy</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#7dd3fc' }}>
                      {selectedSuite.occupancy} ({selectedSuite.occupants})
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.55)',
                      border: '1px solid rgba(148,163,184,0.12)',
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>Air Quality</div>
                    <div className="mono" style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>
                      {selectedSuite.co2Ppm} ppm
                    </div>
                  </div>
                </div>

                {/* Suite Lighting Control (Live 3D Sync) */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#cbd5e1',
                      marginBottom: 6,
                    }}
                  >
                    <Lightbulb size={13} color="#fbbf24" />
                    Architectural Lighting (Live 3D)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                    {(['on', 'dimmed', 'off'] as RoomLightState[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        className={`arch-btn ${selectedSuite.lightState === mode ? 'arch-btn-gold' : ''}`}
                        onClick={() => onUpdateSuite(selectedSuite.id, { lightState: mode })}
                        style={{
                          padding: '6px 0',
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Suite HVAC Setpoint & Mode */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#cbd5e1',
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Thermometer size={13} color="#38bdf8" />
                      HVAC Setpoint
                    </span>
                    <span className="mono" style={{ color: '#7dd3fc' }}>
                      {selectedSuite.setpointC.toFixed(1)}°C
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                    <button
                      type="button"
                      className="arch-btn"
                      onClick={() =>
                        onUpdateSuite(selectedSuite.id, {
                          setpointC: Math.max(18, Number((selectedSuite.setpointC - 0.5).toFixed(1))),
                        })
                      }
                      style={{ flex: 1, padding: '5px 0', borderRadius: 8, fontSize: 12 }}
                    >
                      <Minus size={12} /> 0.5°
                    </button>
                    <button
                      type="button"
                      className="arch-btn"
                      onClick={() =>
                        onUpdateSuite(selectedSuite.id, {
                          setpointC: Math.min(26, Number((selectedSuite.setpointC + 0.5).toFixed(1))),
                        })
                      }
                      style={{ flex: 1, padding: '5px 0', borderRadius: 8, fontSize: 12 }}
                    >
                      <Plus size={12} /> 0.5°
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                    {(['Auto Eco', 'Cooling', 'Ventilation'] as HvacMode[]).map((hm) => (
                      <button
                        key={hm}
                        type="button"
                        className={`arch-btn ${selectedSuite.hvacMode === hm ? 'arch-btn-active' : ''}`}
                        onClick={() => onUpdateSuite(selectedSuite.id, { hvacMode: hm })}
                        style={{ padding: '5px 2px', borderRadius: 8, fontSize: 10, fontWeight: 600 }}
                      >
                        {hm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Suite Access Lock */}
                <button
                  type="button"
                  className={`arch-btn ${selectedSuite.doorLocked ? 'arch-btn-gold' : 'arch-btn-active'}`}
                  onClick={() =>
                    onUpdateSuite(selectedSuite.id, { doorLocked: !selectedSuite.doorLocked })
                  }
                  style={{ padding: '8px 10px', borderRadius: 10, fontSize: 12, fontWeight: 600 }}
                >
                  {selectedSuite.doorLocked ? <Lock size={13} /> : <Unlock size={13} />}
                  {selectedSuite.doorLocked ? 'Smart Access: Locked' : 'Smart Access: Authorized'}
                </button>
              </>
            ) : (
              <>
                {/* Building Core Quick Controls */}
                <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.5 }}>
                  Click any floor badge (<strong style={{ color: '#e0f2fe' }}>1F–5F</strong>) or suite
                  plaque (<strong style={{ color: '#fde68a' }}>101–510</strong>) on the 3D facade to
                  inspect individual telemetry.
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#cbd5e1',
                      marginBottom: 6,
                    }}
                  >
                    <Zap size={13} color="#fbbf24" />
                    Central Escalator Drive
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                    {(['normal', 'eco', 'paused'] as EscalatorMode[]).map((em) => (
                      <button
                        key={em}
                        type="button"
                        className={`arch-btn ${
                          facilityControls.escalatorMode === em ? 'arch-btn-active' : ''
                        }`}
                        onClick={() => onUpdateFacility({ escalatorMode: em })}
                        style={{
                          padding: '6px 0',
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <button
                    type="button"
                    className={`arch-btn ${facilityControls.gateOpen ? 'arch-btn-gold' : ''}`}
                    onClick={() => onUpdateFacility({ gateOpen: !facilityControls.gateOpen })}
                    style={{ justifyContent: 'space-between', padding: '8px 10px', borderRadius: 9, fontSize: 12 }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Shield size={13} color="#38bdf8" />
                      Security Boom Barriers
                    </span>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {facilityControls.gateOpen ? 'OPEN' : 'LOCKED'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`arch-btn ${facilityControls.fountainActive ? 'arch-btn-active' : ''}`}
                    onClick={() =>
                      onUpdateFacility({ fountainActive: !facilityControls.fountainActive })
                    }
                    style={{ justifyContent: 'space-between', padding: '8px 10px', borderRadius: 9, fontSize: 12 }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Wind size={13} color="#7dd3fc" />
                      Plaza Water Fountain
                    </span>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {facilityControls.fountainActive ? 'ACTIVE' : 'IDLE'}
                    </span>
                  </button>
                </div>
              </>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Camera Elevation Dock + Smooth Platform Scroll CTA */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 5,
          padding: '6px 9px',
          borderRadius: 15,
          maxWidth: '96vw',
        }}
        className="arch-glass"
      >
        <Compass size={14} color="#38bdf8" style={{ marginLeft: 3, marginRight: 1 }} />
        {CAMERA_PRESETS.slice(0, 6).map((preset) => {
          const active = activePreset.id === preset.id && selectedRoomId === null;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`arch-btn ${active ? 'arch-btn-active' : ''}`}
              style={{
                padding: '5px 9px',
                borderRadius: 8,
                fontSize: 11.5,
                fontWeight: active ? 700 : 500,
                whiteSpace: 'nowrap',
              }}
            >
              {preset.label}
            </button>
          );
        })}

        <div
          style={{
            width: 1,
            height: 18,
            background: 'rgba(148, 163, 184, 0.24)',
            margin: '0 1px',
          }}
        />

        <button
          type="button"
          title="Zoom In"
          onClick={() => setZoomNudge((z) => ({ delta: -5, nonce: z.nonce + 1 }))}
          className="arch-btn"
          style={{ padding: '5px 7px', borderRadius: 8 }}
        >
          <Plus size={12} />
        </button>
        <button
          type="button"
          title="Zoom Out"
          onClick={() => setZoomNudge((z) => ({ delta: 5, nonce: z.nonce + 1 }))}
          className="arch-btn"
          style={{ padding: '5px 7px', borderRadius: 8 }}
        >
          <Minus size={12} />
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset Camera (or Double-Click Scene)"
          className="arch-btn arch-btn-gold"
          style={{
            padding: '5px 9px',
            borderRadius: 8,
            fontSize: 11.5,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          <RotateCcw size={12} />
          Reset
        </button>

        <button
          type="button"
          onClick={onScrollToPlatform}
          className="arch-btn"
          style={{
            padding: '5px 10px',
            borderRadius: 8,
            fontSize: 11.5,
            fontWeight: 600,
            color: '#e0f2fe',
            borderColor: 'rgba(56, 189, 248, 0.4)',
            whiteSpace: 'nowrap',
          }}
        >
          Architecture &amp; BMS
          <ChevronDown size={12} />
        </button>
      </div>

      {/* Bottom-Right Subtle Navigation Hint */}
      <div
        className="arch-glass hero-hud-right-hint"
        style={{
          position: 'absolute',
          bottom: 18,
          right: 16,
          zIndex: 15,
          padding: '6px 11px',
          borderRadius: 10,
          color: '#cbd5e1',
          fontSize: 11,
          pointerEvents: 'none',
        }}
      >
        Drag: Rotate · Scroll: Zoom · Click Suite/Floor: Inspect
      </div>
    </section>
  );
};
