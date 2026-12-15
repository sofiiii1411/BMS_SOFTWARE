import React, { useState } from 'react';
import { Activity, BarChart3, Cpu, Radio, Sliders } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'SENSE',
    icon: Radio,
    color: '#00A7BD',
    bg: '#E6FBFF',
    desc: 'Ambient sensors capture live occupancy, climate, lighting, and energy loads across all 50 suites.',
  },
  {
    step: '02',
    title: 'MONITOR',
    icon: Activity,
    color: '#087BFF',
    bg: '#F0F8FF',
    desc: 'Centralized oversight unifies floor wings, lift cores, checkpoints, and parking bays continuously.',
  },
  {
    step: '03',
    title: 'ANALYZE',
    icon: BarChart3,
    color: '#873CFF',
    bg: '#F4EDFF',
    desc: 'System diagnostics track thermal shifts and consumption trends against efficiency targets.',
  },
  {
    step: '04',
    title: 'AUTOMATE',
    icon: Cpu,
    color: '#FF8A00',
    bg: '#FFF0E5',
    desc: 'Pre-configured logic balances lighting, HVAC, and barrier controls automatically in real time.',
  },
  {
    step: '05',
    title: 'OPTIMIZE',
    icon: Sliders,
    color: '#D99B00',
    bg: '#FFF9DF',
    desc: 'Continuous calibration reduces waste, protects equipment health, and keeps every space comfortable.',
  },
];

export const HowItWorksSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState('01');

  return (
    <section id="how-it-works" className="vm-sec-white">
      <div className="vm-container vm-reveal">
        <div className="vm-sec-head">
          <span className="vm-kicker vm-t-coral">How It Works</span>
          <h2 className="vm-h2">
            From <span className="vm-t-cyan">Intelligence</span> to{' '}
            <span className="vm-t-orange">Action.</span>
          </h2>
          <p className="vm-lead vm-mono" style={{ fontSize: 13 }}>
            SENSE &rarr; MONITOR &rarr; ANALYZE &rarr; AUTOMATE &rarr; OPTIMIZE
          </p>
        </div>

        <div className="vm-timeline-wrap">
          <div className="vm-timeline-track" aria-hidden="true" />
          <div className="vm-timeline-grid">
            {STEPS.map((item) => {
              const Icon = item.icon;
              const isActive = activeStep === item.step;
              return (
                <button
                  key={item.title}
                  type="button"
                  className={`vm-step-card ${isActive ? 'is-active' : ''}`}
                  style={{ borderColor: isActive ? item.color : undefined }}
                  onMouseEnter={() => setActiveStep(item.step)}
                  onClick={() => setActiveStep(item.step)}
                >
                  <div className="vm-step-top">
                    <span
                      className="vm-step-node"
                      aria-hidden="true"
                      style={{
                        backgroundColor: isActive ? item.color : item.bg,
                        color: isActive ? '#ffffff' : item.color,
                      }}
                    >
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                    <span className="vm-step-num vm-mono">{item.step}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
