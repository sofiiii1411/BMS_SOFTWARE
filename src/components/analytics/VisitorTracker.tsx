import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  markSessionInactive,
  recordHeartbeat,
  recordInteraction,
  recordPageView,
} from '../../services/visitorAnalytics';

export function VisitorTracker() {
  const location = useLocation();
  const fullPath = `${location.pathname}${location.search}`;

  useEffect(() => {
    recordPageView(fullPath);
  }, [fullPath]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        recordHeartbeat(fullPath);
      }
    }, 15_000);

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('button, a');
      if (!interactive) return;
      const rawText = (interactive.getAttribute('aria-label') || interactive.textContent || '').trim();
      if (!rawText) return;
      const clean = rawText.replace(/\s+/g, ' ').slice(0, 60);
      recordInteraction(fullPath, `Clicked "${clean}"`);
    };

    const handleUnload = () => {
      markSessionInactive();
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [fullPath]);

  return null;
}
