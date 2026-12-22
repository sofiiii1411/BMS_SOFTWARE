import React, { useState } from 'react';
import { offlineSqliteDb, OfflineUserRow, RegistrationRequestRow } from '../../storage/offlineSqliteDb';
import { formatIST, formatRemainingTime } from '../../utils/istTime';

export const AccountLifecyclePanel: React.FC<{ actorEmail: string }> = ({ actorEmail }) => {
  const [tick, setTick] = useState(0);
  const [filter, setFilter] = useState<'all' | 'active' | 'today' | 'soon' | 'expired' | 'scheduled' | 'deleted'>('all');
  const [audience, setAudience] = useState<'customers' | 'workers'>('customers');
  const [customDaysMap, setCustomDaysMap] = useState<Record<string, string>>({});

  const refresh = () => setTick((t) => t + 1);
  void tick;

  const nowMs = Date.now();
  const accounts = offlineSqliteDb.getLifecycleAccounts();
  const pendingRequests = offlineSqliteDb.getRegistrationRequests().filter((r) => r.status === 'pending');

  const isToday = (iso?: string | null) => {
    if (!iso) return false;
    const diff = new Date(iso).getTime() - nowMs;
    return diff > 0 && diff <= 24 * 3600 * 1000;
  };
  const isSoon = (iso?: string | null) => {
    if (!iso) return false;
    const diff = new Date(iso).getTime() - nowMs;
    return diff > 0 && diff <= 3 * 24 * 3600 * 1000;
  };

  const isPermanentAccount = (u: OfflineUserRow) =>
    Boolean(u.is_permanent) ||
    u.email.toLowerCase().endsWith('@sentinelai-x.com') ||
    !u.access_expires_at;

  const customerCount = accounts.filter((u: OfflineUserRow) => !isPermanentAccount(u)).length;
  const workerCount = accounts.length - customerCount;

  const filtered = accounts.filter((u: OfflineUserRow) => {
    const isCustomer = !isPermanentAccount(u);
    if (audience === 'customers' && !isCustomer) return false;
    if (audience === 'workers' && isCustomer) return false;
    if (filter === 'active') return u.account_status === 'active';
    if (filter === 'today') return u.account_status === 'active' && isToday(u.access_expires_at);
    if (filter === 'soon') return u.account_status === 'active' && isSoon(u.access_expires_at);
    if (filter === 'expired') return u.account_status === 'expired' || u.account_status === 'revoked';
    if (filter === 'scheduled') return u.account_status === 'scheduled_for_deletion';
    if (filter === 'deleted') return u.account_status === 'deleted';
    return true;
  });

  const handleApprove = (req: RegistrationRequestRow, mode: 'requested' | 'reduce' | 'extend' | 'custom') => {
    const base = req.requested_duration_days ?? 30;
    let days = base;
    if (mode === 'reduce') days = Math.max(1, Math.floor(base / 2));
    if (mode === 'extend') days = base + 15;
    if (mode === 'custom') days = Math.max(1, Number(customDaysMap[req.id] || base));
    offlineSqliteDb.approveRegistrationByToken(req.approvalToken, {
      approvedDurationDays: days,
      actorEmail,
    });
    refresh();
  };

  return (
    <section style={{ marginTop: 28, padding: 20, borderRadius: 14, background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a' }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 700, color: '#6d28d9' }}>
        ACCOUNT LIFECYCLE MANAGEMENT
      </h2>

      {pendingRequests.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Pending Temporary Registrations ({pendingRequests.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pendingRequests.map((req) => (
              <div key={req.id} style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ fontSize: 13 }}>
                  <strong>{req.fullName}</strong> ({req.personalEmail}) · Room {req.roomNumber ?? `Floor ${req.floor}`} · Requested: <strong>{req.requested_duration_days ?? 30}d</strong>
                  {req.requested_expires_at && ` (${formatIST(req.requested_expires_at)})`}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" onClick={() => handleApprove(req, 'requested')} style={{ padding: '6px 10px', borderRadius: 6, background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12 }}>Approve</button>
                  <button type="button" onClick={() => handleApprove(req, 'reduce')} style={{ padding: '6px 10px', borderRadius: 6, background: '#0284c7', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12 }}>Reduce</button>
                  <button type="button" onClick={() => handleApprove(req, 'extend')} style={{ padding: '6px 10px', borderRadius: 6, background: '#7c3aed', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12 }}>Extend (+15d)</button>
                  <input
                    type="number"
                    min={1}
                    placeholder="Days"
                    value={customDaysMap[req.id] || ''}
                    onChange={(e) => setCustomDaysMap((m) => ({ ...m, [req.id]: e.target.value }))}
                    style={{ width: 64, padding: '5px 6px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
                  />
                  <button type="button" onClick={() => handleApprove(req, 'custom')} style={{ padding: '6px 10px', borderRadius: 6, background: '#334155', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12 }}>Custom</button>
                  <button type="button" onClick={() => { offlineSqliteDb.rejectRegistrationByToken(req.approvalToken); refresh(); }} style={{ padding: '6px 10px', borderRadius: 6, background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12 }}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <button
          type="button"
          onClick={() => { setAudience('customers'); setFilter('all'); }}
          style={{
            padding: '7px 14px',
            borderRadius: 10,
            border: audience === 'customers' ? '2px solid #6d28d9' : '1px solid #cbd5e1',
            background: audience === 'customers' ? '#f5f3ff' : '#ffffff',
            color: audience === 'customers' ? '#6d28d9' : '#334155',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Customers / Room Bookers ({customerCount})
        </button>
        <button
          type="button"
          onClick={() => { setAudience('workers'); setFilter('all'); }}
          style={{
            padding: '7px 14px',
            borderRadius: 10,
            border: audience === 'workers' ? '2px solid #059669' : '1px solid #cbd5e1',
            background: audience === 'workers' ? '#ecfdf5' : '#ffffff',
            color: audience === 'workers' ? '#059669' : '#334155',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Workers / Building Owners ({workerCount})
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {(
          [
            ['all', `All (${accounts.length})`],
            ['active', 'Active Temporary'],
            ['today', 'Expiring Today'],
            ['soon', 'Expiring Soon'],
            ['expired', 'Expired / Revoked'],
            ['scheduled', 'Scheduled for Deletion'],
            ['deleted', 'Deleted'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid #cbd5e1',
              background: filter === key ? '#0f172a' : '#f8fafc',
              color: filter === key ? '#ffffff' : '#334155',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
              <th style={{ padding: 8 }}>Customer</th>
              <th style={{ padding: 8 }}>Room</th>
              <th style={{ padding: 8 }}>Access Expiry (IST)</th>
              <th style={{ padding: 8 }}>Remaining</th>
              <th style={{ padding: 8 }}>Scheduled Deletion</th>
              <th style={{ padding: 8 }}>Status</th>
              <th style={{ padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 16, textAlign: 'center', color: '#64748b' }}>
                  No temporary customer accounts in this category.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.uid} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: 8 }}>
                    <div style={{ fontWeight: 600 }}>{u.displayName}</div>
                    <div style={{ color: '#64748b', fontSize: 11.5 }}>{u.email}</div>
                  </td>
                  <td style={{ padding: 8 }}>{u.assignedRoom ? `Room ${u.assignedRoom}` : `Floor ${u.assignedFloor}`}</td>
                  <td style={{ padding: 8 }}>{isPermanentAccount(u) ? '—' : u.access_expires_at ? formatIST(u.access_expires_at) : '—'}</td>
                  <td style={{ padding: 8 }}>{isPermanentAccount(u) ? 'Permanent' : formatRemainingTime(u.access_expires_at, nowMs)}</td>
                  <td style={{ padding: 8 }}>{isPermanentAccount(u) ? '—' : u.deletion_scheduled_at ? formatIST(u.deletion_scheduled_at) : '—'}</td>
                  <td style={{ padding: 8, fontWeight: 600 }}>{isPermanentAccount(u) ? 'active' : u.account_status || 'active'}</td>
                  <td style={{ padding: 8 }}>
                    {isPermanentAccount(u) ? (
                      <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: '#dcfce7', color: '#15803d', border: '1px solid #86efac' }}>
                        Permanent (No Expiry)
                      </span>
                    ) : (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {u.account_status !== 'deleted' && (
                        <>
                          <button type="button" onClick={() => { offlineSqliteDb.extendAccess(u.uid, 7, actorEmail); refresh(); }} style={{ padding: '4px 8px', fontSize: 11, borderRadius: 4, border: '1px solid #cbd5e1', cursor: 'pointer' }}>+7d</button>
                          <button type="button" onClick={() => { offlineSqliteDb.revokeAccessImmediately(u.uid, actorEmail); refresh(); }} style={{ padding: '4px 8px', fontSize: 11, borderRadius: 4, border: '1px solid #fca5a5', color: '#dc2626', cursor: 'pointer' }}>Revoke</button>
                        </>
                      )}
                      {u.deletion_status === 'scheduled' && (
                        <button type="button" onClick={() => { offlineSqliteDb.cancelScheduledDeletion(u.uid, actorEmail); refresh(); }} style={{ padding: '4px 8px', fontSize: 11, borderRadius: 4, border: '1px solid #cbd5e1', cursor: 'pointer' }}>Cancel Del</button>
                      )}
                      {(u.account_status === 'expired' || u.account_status === 'revoked' || u.account_status === 'scheduled_for_deletion') && (
                        <button type="button" onClick={() => { offlineSqliteDb.restoreEligibleAccount(u.uid, new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(), actorEmail); refresh(); }} style={{ padding: '4px 8px', fontSize: 11, borderRadius: 4, border: '1px solid #86efac', color: '#16a34a', cursor: 'pointer' }}>Restore +7d</button>
                      )}
                      {u.account_status !== 'deleted' && (
                        <button type="button" onClick={() => { offlineSqliteDb.permanentlyDeleteAccount(u.uid, actorEmail); refresh(); }} style={{ padding: '4px 8px', fontSize: 11, borderRadius: 4, background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer' }}>Delete</button>
                      )}
                    </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
