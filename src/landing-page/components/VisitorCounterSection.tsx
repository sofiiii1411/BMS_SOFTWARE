import React, { useEffect, useState } from 'react';
import {
  getVisitorIntelSnapshot,
  subscribeGlobalWebsiteCounter,
  subscribeVisitorIntel,
} from '../../services/visitorAnalytics';

const BASE_VIEWS = 300;

export const VisitorCounterSection: React.FC = () => {
  const [totalViews, setTotalViews] = useState<number>(
    () => BASE_VIEWS + getVisitorIntelSnapshot('all').totalPageViews
  );
  const [displayViews, setDisplayViews] = useState<number>(0);

  useEffect(() => {
    let raf = 0;
    const duration = 900;
    const start = performance.now();
    const target = totalViews;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayViews(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [totalViews]);

  useEffect(() => {
    const refresh = () => {
      setTotalViews((prev) =>
        Math.max(prev, BASE_VIEWS + getVisitorIntelSnapshot('all').totalPageViews)
      );
    };
    refresh();
    const unsubLocal = subscribeVisitorIntel(refresh);
    const unsubGlobal = subscribeGlobalWebsiteCounter((globalCount) => {
      setTotalViews((prev) => Math.max(prev, BASE_VIEWS + globalCount));
    });
    const poll = window.setInterval(refresh, 5_000);
    return () => {
      unsubLocal();
      unsubGlobal();
      window.clearInterval(poll);
    };
  }, []);

  return (
    <section
      aria-label="Number of website views"
      style={{
        padding: '32px 20px',
        background: '#ffffff',
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '44px 24px',
          borderRadius: 12,
          background: 'linear-gradient(135deg, #f3f6ff 0%, #f5f3ff 100%)',
          border: '1px solid #e2e8f0',
          boxShadow: '0 8px 30px rgba(15, 23, 42, 0.05)',
          textAlign: 'center',
        }}
      >
        <h2
          style={{
            margin: '0 0 8px',
            fontSize: 'clamp(1.5rem, 2.8vw, 2rem)',
            fontWeight: 800,
            color: '#0f172a',
            letterSpacing: '-0.02em',
          }}
        >
          Number of Views
        </h2>

        <div
          style={{
            fontSize: 'clamp(2.5rem, 5.5vw, 3.5rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            background: 'linear-gradient(90deg, #0077ff 0%, #4f46e5 60%, #7c3aed 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {displayViews.toLocaleString('en-IN')}
        </div>

        <div
          aria-hidden="true"
          style={{
            width: 96,
            height: 4,
            margin: '12px auto 14px',
            borderRadius: 999,
            background: 'linear-gradient(90deg, #1d4ed8 0%, #6d28d9 100%)',
          }}
        />

        <p
          style={{
            margin: 0,
            fontSize: 15,
            fontWeight: 500,
            color: '#334155',
          }}
        >
          Thank you for visiting!
        </p>
      </div>
    </section>
  );
};
