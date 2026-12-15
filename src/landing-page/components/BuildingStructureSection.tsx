import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Car, Compass, Layers } from 'lucide-react';

const FLOORS = [
  { floor: 5, code: '5F', wing: 'Executive & Leadership', west: '501–505', east: '506–510', color: '#873CFF', bg: '#F4EDFF' },
  { floor: 4, code: '4F', wing: 'Research & Engineering', west: '401–405', east: '406–410', color: '#087BFF', bg: '#F0F8FF' },
  { floor: 3, code: '3F', wing: 'Systems & Telemetry', west: '301–305', east: '306–310', color: '#00A7BD', bg: '#E6FBFF' },
  { floor: 2, code: '2F', wing: 'Enterprise Operations', west: '201–205', east: '206–210', color: '#FF8A00', bg: '#FFF0E5' },
  { floor: 1, code: '1F', wing: 'Concierge & Reception', west: '101–105', east: '106–110', color: '#FF6257', bg: '#FFF1EF' },
];

export const BuildingStructureSection: React.FC = () => {
  const [selectedFloor, setSelectedFloor] = useState<number>(2);
  const [selectedRoom, setSelectedRoom] = useState<number>(205);

  const activeInfo = FLOORS.find((f) => f.floor === selectedFloor) ?? FLOORS[3];
  const rooms = Array.from({ length: 10 }, (_, idx) => selectedFloor * 100 + idx + 1);
  const roomWing = selectedRoom % 100 <= 5 ? 'West Wing' : 'East Wing';

  const handleSelectFloor = (f: number) => {
    setSelectedFloor(f);
    setSelectedRoom(f * 100 + 1);
  };

  return (
    <section id="infrastructure" className="vm-sec-ice-violet">
      <div className="vm-container vm-reveal">
        <div className="vm-sec-head">
          <span className="vm-kicker vm-t-orange">Explore the Building</span>
          <h2 className="vm-h2">
            Explore <span className="vm-t-blue">Every Floor.</span> Control{' '}
            <span className="vm-t-violet">Every Space.</span>
          </h2>
          <p className="vm-lead">
            Select any level from 1F to 5F to inspect west and east glass wings, central lift and
            escalator circulation, and ground-floor entrance and parking.
          </p>
        </div>

        <div className="vm-floor-tabs" role="tablist" aria-label="Floor selector">
          {[1, 2, 3, 4, 5].map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={selectedFloor === f}
              className={`vm-floor-tab ${selectedFloor === f ? 'is-active' : ''}`}
              onClick={() => handleSelectFloor(f)}
            >
              <span>{f}F</span>
              <span style={{ opacity: 0.72, fontWeight: 500, fontSize: 12 }}>
                {f}01–{f}10
              </span>
            </button>
          ))}
        </div>

        <div className="vm-explore-wrap">
          <div className="vm-building-schematic" aria-label="Five-floor architectural schematic">
            <div className="vm-levels-stack">
              {FLOORS.map((item) => {
                const isActive = item.floor === selectedFloor;
                return (
                  <button
                    key={item.floor}
                    type="button"
                    className={`vm-level-row ${isActive ? 'is-active' : ''}`}
                    style={
                      isActive
                        ? { borderColor: item.color, background: `linear-gradient(90deg, ${item.bg} 0%, #ffffff 100%)` }
                        : undefined
                    }
                    onClick={() => handleSelectFloor(item.floor)}
                  >
                    <span
                      className="vm-level-code"
                      style={{ color: isActive ? item.color : undefined }}
                    >
                      {item.code}
                    </span>
                    <span className="vm-wing-pill">West · {item.west}</span>
                    <span className="vm-atrium-core">Lift &amp; Escalator</span>
                    <span className="vm-wing-pill">East · {item.east}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="vm-floor-detail-card">
            <div className="vm-floor-detail-head">
              <h3>
                Floor {selectedFloor} ({selectedFloor}F)
              </h3>
              <span className="vm-floor-wing-label">{activeInfo.wing}</span>
            </div>

            <div className="vm-room-selector-grid" aria-label={`Rooms on floor ${selectedFloor}`}>
              {rooms.map((rm) => (
                <button
                  key={rm}
                  type="button"
                  className={`vm-room-btn ${selectedRoom === rm ? 'is-active' : ''}`}
                  onClick={() => setSelectedRoom(rm)}
                >
                  {rm}
                </button>
              ))}
            </div>

            <div className="vm-suite-readout">
              <div>
                <strong>
                  Suite {selectedRoom} · {roomWing}
                </strong>
                <span className="vm-mono">room{selectedRoom}@sentinelai-x.com</span>
              </div>
              <Link to="/login" className="vm-btn vm-btn-primary vm-btn-sm">
                <span>Open Portal</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="vm-arch-highlights">
              <div className="vm-arch-chip">
                <Layers size={15} color="#087BFF" />
                <span>5 Floors · 50 Individual Rooms</span>
              </div>
              <div className="vm-arch-chip">
                <Building2 size={15} color="#873CFF" />
                <span>Central Lift &amp; Escalator Spine</span>
              </div>
              <div className="vm-arch-chip">
                <Compass size={15} color="#00A7BD" />
                <span>Role-Isolated Suite Control</span>
              </div>
              <div className="vm-arch-chip">
                <Car size={15} color="#FF8A00" />
                <span>Ground Entrance &amp; Parking</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
