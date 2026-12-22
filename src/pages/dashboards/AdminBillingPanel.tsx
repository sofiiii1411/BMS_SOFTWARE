import React, { useState } from 'react';
import { getRoomName } from '../../data/buildingDirectory';
import { offlineSqliteDb, BhkCategory, PaymentStatus } from '../../storage/offlineSqliteDb';
import { formatIST } from '../../utils/istTime';

export const AdminBillingPanel: React.FC<{ actorEmail: string }> = ({ actorEmail }) => {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<'rooms' | 'pricing' | 'payments'>('payments');
  const [floorFilter, setFloorFilter] = useState<number>(1);
  const refresh = () => setTick((t) => t + 1);
  void tick;

  const rooms = offlineSqliteDb.getRoomConfigs().filter((r) => r.floor === floorFilter);
  const tiers = offlineSqliteDb.getPricingTiers();
  const customRule = offlineSqliteDb.getCustomPricingRule();
  const payments = offlineSqliteDb.getPaymentRecords();

  return (
    <section style={{ marginTop: 24, padding: 20, borderRadius: 14, background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a' }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 700 }}>
        APARTMENT BILLING & QR PAYMENT MANAGEMENT
      </h2>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {([
          ['payments', `Payment Requests (${payments.length})`],
          ['rooms', 'Room BHK & Eligibility (50 Rooms)'],
          ['pricing', '1 BHK / 2 BHK Pricing Matrix'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              border: '1px solid #cbd5e1',
              background: tab === key ? '#0f172a' : '#f8fafc',
              color: tab === key ? '#ffffff' : '#334155',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'rooms' && (
        <div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            {[1, 2, 3, 4, 5].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFloorFilter(f)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: floorFilter === f ? '#1d4ed8' : '#f8fafc',
                  color: floorFilter === f ? '#ffffff' : '#334155',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Floor {f}
              </button>
            ))}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: 8 }}>Room</th>
                  <th style={{ padding: 8 }}>Apartment Category</th>
                  <th style={{ padding: 8 }}>QR Payment Eligibility</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => {
                  const BOOKABLE_SET = new Set([201, 202, 203, 207, 208, 401, 402, 403, 501]);
                  const isBhk = BOOKABLE_SET.has(r.roomNumber);
                  return (
                  <tr key={r.roomNumber} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 8, fontWeight: 600 }}>
                      Room {r.roomNumber}
                      <span style={{ display: 'block', fontSize: 11, fontWeight: 500, color: '#64748b' }}>
                        {getRoomName(r.roomNumber)}
                      </span>
                    </td>
                    <td style={{ padding: 8 }}>
                      {isBhk ? (
                        <select
                          value={r.bhk}
                          onChange={(e) => {
                            offlineSqliteDb.updateRoomConfig(r.roomNumber, { bhk: e.target.value as BhkCategory }, actorEmail);
                            refresh();
                          }}
                          style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
                        >
                          <option value="1 BHK">1 BHK</option>
                          <option value="2 BHK">2 BHK</option>
                        </select>
                      ) : (
                        <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                          {getRoomName(r.roomNumber)} (Non-BHK)
                        </span>
                      )}
                    </td>
                    <td style={{ padding: 8 }}>
                      <button
                        type="button"
                        onClick={() => {
                          offlineSqliteDb.updateRoomConfig(r.roomNumber, { paymentEligible: !r.paymentEligible }, actorEmail);
                          refresh();
                        }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 6,
                          border: 'none',
                          background: r.paymentEligible ? '#16a34a' : '#e2e8f0',
                          color: r.paymentEligible ? '#ffffff' : '#334155',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {r.paymentEligible ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pricing' && (
        <div>
          <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', fontSize: 12.5 }}>
            <strong>Custom Duration Rate (per hour):</strong>
            <label>
              1 BHK ₹
              <input
                type="number"
                value={customRule.perHour1Bhk}
                onChange={(e) => {
                  offlineSqliteDb.updateCustomPricingRule({ ...customRule, perHour1Bhk: Number(e.target.value) || 0 }, actorEmail);
                  refresh();
                }}
                style={{ width: 70, marginLeft: 4, padding: '3px 6px', borderRadius: 4, border: '1px solid #cbd5e1' }}
              />
            </label>
            <label>
              2 BHK ₹
              <input
                type="number"
                value={customRule.perHour2Bhk}
                onChange={(e) => {
                  offlineSqliteDb.updateCustomPricingRule({ ...customRule, perHour2Bhk: Number(e.target.value) || 0 }, actorEmail);
                  refresh();
                }}
                style={{ width: 70, marginLeft: 4, padding: '3px 6px', borderRadius: 4, border: '1px solid #cbd5e1' }}
              />
            </label>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: 8 }}>Duration</th>
                  <th style={{ padding: 8 }}>1 BHK (₹)</th>
                  <th style={{ padding: 8 }}>2 BHK (₹)</th>
                  <th style={{ padding: 8 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 8, fontWeight: 600 }}>{t.label}</td>
                    <td style={{ padding: 8 }}>
                      <input
                        type="number"
                        value={t.price1Bhk}
                        onChange={(e) => {
                          offlineSqliteDb.updatePricingTier(t.id, { price1Bhk: Number(e.target.value) || 0 }, actorEmail);
                          refresh();
                        }}
                        style={{ width: 84, padding: '4px 6px', borderRadius: 4, border: '1px solid #cbd5e1' }}
                      />
                    </td>
                    <td style={{ padding: 8 }}>
                      <input
                        type="number"
                        value={t.price2Bhk}
                        onChange={(e) => {
                          offlineSqliteDb.updatePricingTier(t.id, { price2Bhk: Number(e.target.value) || 0 }, actorEmail);
                          refresh();
                        }}
                        style={{ width: 84, padding: '4px 6px', borderRadius: 4, border: '1px solid #cbd5e1' }}
                      />
                    </td>
                    <td style={{ padding: 8 }}>
                      <button
                        type="button"
                        onClick={() => {
                          offlineSqliteDb.updatePricingTier(t.id, { enabled: !t.enabled }, actorEmail);
                          refresh();
                        }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 6,
                          border: 'none',
                          background: t.enabled ? '#16a34a' : '#e2e8f0',
                          color: t.enabled ? '#fff' : '#334155',
                          fontSize: 11.5,
                          cursor: 'pointer',
                        }}
                      >
                        {t.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: 8 }}>Ref / Date (IST)</th>
                <th style={{ padding: 8 }}>Customer</th>
                <th style={{ padding: 8 }}>Room / BHK</th>
                <th style={{ padding: 8 }}>Amount</th>
                <th style={{ padding: 8 }}>Status / Receipt</th>
                <th style={{ padding: 8 }}>Verify</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 16, textAlign: 'center', color: '#64748b' }}>
                    No payment requests yet. Enable QR payment for specific rooms under "Room BHK & Eligibility".
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 8 }}>
                      <div style={{ fontWeight: 600 }}>{p.referenceId}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{formatIST(p.createdAt)}</div>
                    </td>
                    <td style={{ padding: 8 }}>
                      <div>{p.customerName}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{p.customerEmail}</div>
                    </td>
                    <td style={{ padding: 8 }}>Room {p.roomNumber} · {p.bhk} ({p.durationLabel})</td>
                    <td style={{ padding: 8, fontWeight: 700 }}>₹{p.amountInr.toLocaleString('en-IN')}</td>
                    <td style={{ padding: 8 }}>
                      <span style={{ fontWeight: 700, textTransform: 'uppercase', color: p.status === 'successful' ? '#16a34a' : p.status === 'pending' ? '#d97706' : '#dc2626' }}>
                        {p.status}
                      </span>
                      {p.receiptNumber && <div style={{ fontSize: 11, color: '#0f172a' }}>Receipt: {p.receiptNumber}</div>}
                    </td>
                    <td style={{ padding: 8 }}>
                      {p.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          {(['successful', 'failed', 'cancelled'] as Exclude<PaymentStatus, 'pending'>[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                offlineSqliteDb.verifyPayment(p.id, st, actorEmail);
                                refresh();
                              }}
                              style={{
                                padding: '4px 8px',
                                borderRadius: 4,
                                border: '1px solid #cbd5e1',
                                background: st === 'successful' ? '#16a34a' : '#f8fafc',
                                color: st === 'successful' ? '#fff' : '#334155',
                                fontSize: 11,
                                cursor: 'pointer',
                              }}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
