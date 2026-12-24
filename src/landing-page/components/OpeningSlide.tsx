import React, { useEffect, useState } from 'react';

const INTRO_KEY = 'bms_opening_slide_seen_v1';

export const OpeningSlide: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      return !sessionStorage.getItem(INTRO_KEY);
    } catch {
      return false;
    }
  });
  const [splitting, setSplitting] = useState(false);

  const dismiss = () => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {}
    setSplitting(true);
    window.setTimeout(() => setVisible(false), 750);
  };

  useEffect(() => {
    if (!visible) return;
    const t1 = window.setTimeout(() => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch {}
      setSplitting(true);
    }, 1250);
    const t2 = window.setTimeout(() => setVisible(false), 2050);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="presentation"
      onClick={dismiss}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        pointerEvents: splitting ? 'none' : 'auto',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes bmsIntroLine {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes bmsIntroLogo {
          from { opacity: 0; transform: scale(0.86) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>

      {/* Left Split Panel */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '50%',
          height: '100%',
          background: 'linear-gradient(135deg, #e0f2fe 0%, #ede9fe 100%)',
          transform: splitting ? 'translateX(-100%)' : 'translateX(0)',
          transition: 'transform 0.72s cubic-bezier(0.77, 0, 0.175, 1)',
        }}
      />

      {/* Right Split Panel */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '50%',
          height: '100%',
          background: 'linear-gradient(225deg, #e0e7ff 0%, #f5f3ff 100%)',
          transform: splitting ? 'translateX(100%)' : 'translateX(0)',
          transition: 'transform 0.72s cubic-bezier(0.77, 0, 0.175, 1)',
        }}
      />

      {/* Center Logo & Progress Line */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          opacity: splitting ? 0 : 1,
          transition: 'opacity 0.35s ease',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            animation: 'bmsIntroLogo 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          <img
            src="/images/logo.jpg"
            alt="BMS SENTINELAI-X"
            style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'contain', background: '#fff', padding: 4, boxShadow: '0 8px 24px rgba(37,99,235,0.18)' }}
          />
          <span
            style={{
              fontFamily: "'Manrope', 'Inter', system-ui, sans-serif",
              fontSize: 'clamp(1.5rem, 3vw, 2.2rem)',
              fontWeight: 800,
              letterSpacing: '0.04em',
              background: 'linear-gradient(90deg, #0f172a 0%, #2563eb 55%, #7c3aed 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            SENTINEL AI-X
          </span>
        </div>

        <div
          style={{
            width: 180,
            height: 3,
            borderRadius: 999,
            background: 'rgba(109, 40, 217, 0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              transformOrigin: 'left center',
              background: 'linear-gradient(90deg, #2563eb, #7c3aed)',
              animation: 'bmsIntroLine 1.15s cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          />
        </div>
        <span style={{ fontSize: 11, color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Click to skip
        </span>
      </div>
    </div>
  );
};
