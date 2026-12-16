import React from 'react';
import {
  Car,
  ClipboardCheck,
  Lightbulb,
  ShieldCheck,
  Sliders,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';

const CAPABILITIES = [
  {
    icon: Lightbulb,
    title: 'Smart Lighting Automation',
    desc: 'Adaptive dimming, daylight balancing, and automated corridor schedules.',
    color: '#D99B00',
    bg: '#FFF9DF',
  },
  {
    icon: Wind,
    title: 'HVAC & Ventilation Management',
    desc: 'Automated thermal comfort setpoints and fresh-air circulation across floors.',
    color: '#00A7BD',
    bg: '#E6FBFF',
  },
  {
    icon: ShieldCheck,
    title: 'Security & Access Control',
    desc: 'Verified role permissions, entry checkpoint tracking, and perimeter oversight.',
    color: '#FF3B55',
    bg: '#FFF0F3',
  },
  {
    icon: Car,
    title: 'Smart Parking Management',
    desc: 'Automated barrier control, covered bay allocation, and arrival visibility.',
    color: '#087BFF',
    bg: '#F0F8FF',
  },
  {
    icon: Zap,
    title: 'Energy Monitoring',
    desc: 'Live load metering by floor and suite to cut waste during peak demand.',
    color: '#FF8A00',
    bg: '#FFF0E5',
  },
  {
    icon: Sliders,
    title: 'Room-wise Device Control',
    desc: 'Isolated control for every suite (101–510) without cross-room overlap.',
    color: '#873CFF',
    bg: '#F4EDFF',
  },
  {
    icon: ClipboardCheck,
    title: 'SOP & Operations Management',
    desc: 'Clear standard operating workflows aligned with building staff roles.',
    color: '#E83EBD',
    bg: '#FDF0FA',
  },
  {
    icon: Wrench,
    title: 'Equipment & Maintenance Monitoring',
    desc: 'Centralized service tracking for lifts, escalators, chillers, and power panels.',
    color: '#FF6257',
    bg: '#FFF1EF',
  },
];

export const FeaturesSection: React.FC = () => {
  return (
    <section id="features" className="vm-sec-white">
      <div className="vm-container vm-reveal">
        <div className="vm-sec-head vm-sec-head-wide">
          <span className="vm-kicker vm-t-violet">Core Capabilities</span>
          <h2 className="vm-h2 vm-features-h2">
            Everything <span className="vm-t-blue">Connected.</span> Everything{' '}
            <span className="vm-t-orange">Intelligent.</span>
          </h2>
          <p className="vm-lead">
            Eight integrated building subsystems unified behind one clean interface.
          </p>
        </div>

        <div className="vm-cap-grid">
          {CAPABILITIES.map((item, idx) => {
            const Icon = item.icon;
            const num = String(idx + 1).padStart(2, '0');
            return (
              <article
                key={item.title}
                className="vm-cap-item"
                style={{
                  borderTop: `3px solid ${item.color}`,
                  background: `linear-gradient(160deg, ${item.bg} 0%, #ffffff 55%)`,
                }}
              >
                <div className="vm-cap-head">
                  <div
                    className="vm-cap-icon"
                    aria-hidden="true"
                    style={{ backgroundColor: item.color, color: '#ffffff' }}
                  >
                    <Icon size={20} strokeWidth={1.8} />
                  </div>
                  <span className="vm-cap-num vm-mono" style={{ color: item.color }}>
                    {num}
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
