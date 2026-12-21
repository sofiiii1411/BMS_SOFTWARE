import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Check, Clock, ShieldCheck, Smartphone, Send, AlertCircle } from 'lucide-react';
import {
  createSentinelPayOrder,
  getQrImageUrl,
  getSentinelPayHealth,
  getSentinelPayStatus,
  isMobileDevice,
  SentinelPayOrder,
  SentinelPayStatus,
  simulateSentinelPay,
  submitSentinelPayUtr,
} from '../../services/sentinelPayService';
import { SentinelPayReceipt } from './SentinelPayReceipt';

interface SentinelPayPanelProps {
  bookingId: string;
  roomNumber: number;
  customerUserId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  durationLabel: string;
  amountInr: number;
  onVerified: (order: SentinelPayOrder) => void;
}

const STATUS_BADGE: Record<SentinelPayStatus, { label: string; bg: string; color: string }> = {
  created: { label: 'Payment Created', bg: '#eff6ff', color: '#1d4ed8' },
  waiting: { label: 'Waiting for Payment', bg: '#fff7ed', color: '#c2410c' },
  pending_verification: { label: 'Pending Verification', bg: '#fef3c7', color: '#92400e' },
  under_review: { label: 'Payment Under Review', bg: '#f5f3ff', color: '#6d28d9' },
  verified: { label: 'Payment Verified', bg: '#dcfce7', color: '#166534' },
  rejected: { label: 'Payment Rejected', bg: '#fef2f2', color: '#b91c1c' },
  failed: { label: 'Payment Failed', bg: '#fef2f2', color: '#b91c1c' },
  cancelled: { label: 'Payment Cancelled', bg: '#f1f5f9', color: '#475569' },
  expired: { label: 'Payment Expired', bg: '#f1f5f9', color: '#475569' },
  test_successful: { label: 'Test Payment Successful', bg: '#fef3c7', color: '#92400e' },
};

export const SentinelPayPanel: React.FC<SentinelPayPanelProps> = ({
  bookingId,
  roomNumber,
  customerUserId,
  customerName,
  customerEmail,
  customerPhone,
  durationLabel,
  amountInr,
  onVerified,
}) => {
  const [order, setOrder] = useState<SentinelPayOrder | null>(null);
  const [utr, setUtr] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [simulatorEnabled, setSimulatorEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);

  const mobile = isMobileDevice();

  const init = useCallback(async () => {
    setError(null);
    const health = await getSentinelPayHealth();
    setSimulatorEnabled(health.simulatorEnabled);
    if (!health.ok) {
      setError('SentinelPay local server is not running on http://127.0.0.1:4176.');
      return;
    }
    try {
      const created = await createSentinelPayOrder({
        bookingId,
        roomNumber,
        customerUserId,
        customerName,
        customerEmail,
        customerPhone,
        durationLabel,
        amountInr,
      });
      setOrder(created);
      if (created.status === 'verified' || created.status === 'test_successful') {
        onVerified(created);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create SentinelPay order.');
    }
  }, [
    amountInr,
    bookingId,
    customerEmail,
    customerName,
    customerPhone,
    customerUserId,
    durationLabel,
    onVerified,
    roomNumber,
  ]);

  useEffect(() => {
    void init();
  }, [init]);

  // Countdown timer
  useEffect(() => {
    if (!order) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(order.expiresAt).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [order]);

  // Poll status while pending verification / waiting
  useEffect(() => {
    if (!order || order.status === 'verified' || order.status === 'test_successful') return;
    const poll = window.setInterval(async () => {
      const latest = await getSentinelPayStatus(bookingId);
      if (latest) {
        setOrder(latest);
        if (latest.status === 'verified' || latest.status === 'test_successful') {
          onVerified(latest);
        }
      }
    }, 5000);
    return () => window.clearInterval(poll);
  }, [bookingId, onVerified, order]);

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const updated = await submitSentinelPayUtr(bookingId, utr);
      setOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit transaction reference.');
    } finally {
      setBusy(false);
    }
  };

  const handleSimulate = async (scenario: 'success' | 'failed' | 'cancelled' | 'expired' | 'pending') => {
    setError(null);
    setBusy(true);
    try {
      const updated = await simulateSentinelPay(bookingId, scenario);
      setOrder(updated);
      if (updated.status === 'test_successful') {
        onVerified(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setBusy(false);
    }
  };

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const badge = order ? STATUS_BADGE[order.status] : STATUS_BADGE.created;

  return (
    <div
      style={{
        marginTop: 8,
        padding: 12,
        borderRadius: 12,
        border: '1px solid #dbe4ff',
        background: 'linear-gradient(145deg, #ffffff 0%, #f5f7ff 100%)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13, color: '#0f172a' }}>
          <ShieldCheck size={16} color="#2563eb" />
          SentinelPay — Dynamic UPI
        </span>
        <span
          style={{
            padding: '2px 8px',
            borderRadius: 999,
            fontSize: 10.5,
            fontWeight: 700,
            background: badge.bg,
            color: badge.color,
          }}
        >
          {badge.label}
        </span>
      </div>

      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 10px',
            borderRadius: 8,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: 11.5,
          }}
        >
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {order && (order.status === 'verified' || order.status === 'test_successful') ? (
        <SentinelPayReceipt order={order} />
      ) : order ? (
        <>
          <div style={{ textAlign: 'center' }}>
            {!mobile && (
              <img
                src={getQrImageUrl(order.upiUri, 210)}
                alt="SentinelPay Dynamic UPI QR"
                style={{
                  width: 210,
                  height: 210,
                  objectFit: 'contain',
                  display: 'block',
                  margin: '0 auto 6px',
                  borderRadius: 10,
                  border: '2px solid #bfdbfe',
                  background: '#ffffff',
                  padding: 4,
                }}
              />
            )}

            {mobile && (
              <a
                href={order.upiUri}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 13,
                  textDecoration: 'none',
                  marginBottom: 8,
                }}
              >
                <Smartphone size={16} />
                Pay Now ₹{order.amountInr.toLocaleString('en-IN')} via UPI App
              </a>
            )}

            <div style={{ fontSize: 11.5, color: '#334155', display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div>
                <strong>UPI ID:</strong> {order.merchantUpiId}{' '}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(order.merchantUpiId);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  }}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#2563eb', verticalAlign: 'middle' }}
                  title="Copy UPI ID"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </div>
              <div><strong>Ref:</strong> {order.paymentReference}</div>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4, color: '#64748b' }}>
                <Clock size={12} /> Expires in {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
            </div>
          </div>

          {/* Mode A: Customer submits UPI transaction reference for Admin verification */}
          <form onSubmit={handleSubmitUtr} style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="Enter UPI Transaction Ref / UTR"
              style={{
                flex: 1,
                padding: '7px 10px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                background: '#ffffff',
                color: '#0f172a',
              }}
            />
            <button
              type="submit"
              disabled={busy || utr.trim().length < 6}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '7px 12px',
                borderRadius: 8,
                border: 'none',
                background: '#1e293b',
                color: '#ffffff',
                fontSize: 12,
                fontWeight: 700,
                cursor: busy || utr.trim().length < 6 ? 'not-allowed' : 'pointer',
                opacity: busy || utr.trim().length < 6 ? 0.6 : 1,
              }}
            >
              <Send size={13} /> Submit
            </button>
          </form>

          {/* Mode B: Localhost-only TEST MODE Simulator */}
          {simulatorEnabled && (
            <div style={{ paddingTop: 6, borderTop: '1px dashed #cbd5e1' }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#b45309', marginBottom: 4 }}>
                TEST MODE Simulator (Localhost Only):
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['success', 'pending', 'failed', 'cancelled', 'expired'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSimulate(sc)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#0f172a',
                      fontSize: 10.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                    }}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
};
