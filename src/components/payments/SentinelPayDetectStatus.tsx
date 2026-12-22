import React, { useCallback, useEffect, useState } from 'react';

export type ServerPaymentState =
  | 'WAITING'
  | 'MONITORING'
  | 'DETECTED'
  | 'VERIFYING'
  | 'VERIFIED'
  | 'FAILED'
  | 'EXPIRED'
  | 'AWAITING_BANK_CONFIG';

const STATE_LABELS: Record<ServerPaymentState, { text: string; bg: string; color: string }> = {
  WAITING: { text: 'Waiting for payment', bg: '#fef3c7', color: '#92400e' },
  MONITORING: { text: 'Monitoring incoming transactions', bg: '#e0f2fe', color: '#0369a1' },
  DETECTED: { text: 'Payment detected', bg: '#ede9fe', color: '#6d28d9' },
  VERIFYING: { text: 'Verifying transaction', bg: '#e0e7ff', color: '#3730a3' },
  VERIFIED: { text: 'Payment successful', bg: '#dcfce7', color: '#15803d' },
  FAILED: { text: 'Payment failed', bg: '#fee2e2', color: '#b91c1c' },
  EXPIRED: { text: 'Payment expired', bg: '#f1f5f9', color: '#475569' },
  AWAITING_BANK_CONFIG: {
    text: 'Payment detection awaiting bank configuration',
    bg: '#fff7ed',
    color: '#c2410c',
  },
};

interface Props {
  paymentId: string;
  apiBase?: string;
  onVerified?: () => Promise<void> | void;
}

export const SentinelPayDetectStatus: React.FC<Props> = ({
  paymentId,
  apiBase = 'http://127.0.0.1:4177',
  onVerified,
}) => {
  const [state, setState] = useState<ServerPaymentState>('WAITING');
  const [checking, setChecking] = useState(false);

  const checkStatus = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch(`${apiBase}/api/sentinelpay/payments/${encodeURIComponent(paymentId)}/status`);
      const data = await res.json();
      if (data.detectionState === 'AWAITING_BANK_CONFIG') {
        setState('AWAITING_BANK_CONFIG');
        return;
      }
      const next = (data.payment?.status || 'WAITING') as ServerPaymentState;
      setState(next);
      if (next === 'VERIFIED' && onVerified) {
        await onVerified();
      }
    } catch {
      setState('AWAITING_BANK_CONFIG');
    } finally {
      setChecking(false);
    }
  }, [apiBase, paymentId, onVerified]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const badge = STATE_LABELS[state];

  return (
    <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', background: '#ffffff' }}>
      <div
        style={{
          display: 'inline-block',
          padding: '5px 12px',
          borderRadius: 999,
          fontSize: 12.5,
          fontWeight: 700,
          background: badge.bg,
          color: badge.color,
        }}
      >
        {badge.text}
      </div>
      <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={() => void checkStatus()}
          disabled={checking}
          style={{
            padding: '7px 14px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {checking ? 'Checking...' : 'Done (Re-check Status)'}
        </button>
      </div>
    </div>
  );
};
