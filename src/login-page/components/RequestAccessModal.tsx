import React, { useState } from 'react';
import { CheckCircle2, Lock, Mail, Phone, User, X } from 'lucide-react';
import { CountryCode } from 'libphonenumber-js';
import { InternationalPhoneInput } from '../../components/InternationalPhoneInput';
import { validatePhoneNumber } from '../../utils/phoneValidation';
import { validateFullName } from '../../utils/nameValidation';
import { offlineSqliteDb, PaymentRecordRow } from '../../storage/offlineSqliteDb';
import {
  computeExpiryUtcIsoInZone,
  formatDateInTimeZone,
  formatTimeInTimeZone,
  getTimeZoneMeta,
  IST_TIMEZONE,
} from '../../utils/istTime';
import { TimeZoneSelector } from '../../components/TimeZoneSelector';

interface RequestAccessModalProps {
  open: boolean;
  onClose: () => void;
}

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ open, onClose }) => {
  const [fullName, setFullName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [personalEmail, setPersonalEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>('IN');
  const [phoneE164, setPhoneE164] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<'room_user' | 'floor_manager'>('room_user');
  const [floor, setFloor] = useState<number>(1);
  const [roomNumber, setRoomNumber] = useState<number>(101);
  const [roomPin, setRoomPin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [durationPreset, setDurationPreset] = useState<string>('30d');
  const [customDays, setCustomDays] = useState<string>('1');
  const [customHours, setCustomHours] = useState<string>('0');
  const [expiryTime24h, setExpiryTime24h] = useState<string>('23:59');
  const [expiryTimeZone, setExpiryTimeZone] = useState<string>(IST_TIMEZONE);
  const [retentionOption, setRetentionOption] = useState<string>('30');
  const [error, setError] = useState<string | null>(null);
  const [submittedApprover, setSubmittedApprover] = useState<string | null>(null);
  const [paymentRecord, setPaymentRecord] = useState<PaymentRecordRow | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  if (!open) return null;

  const roomsForFloor = Array.from({ length: 10 }, (_, i) => floor * 100 + (i + 1));

  const handleFloorChange = (nextFloor: number) => {
    setFloor(nextFloor);
    setRoomNumber(nextFloor * 100 + 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nameCheck = validateFullName(fullName);
    if (!nameCheck.valid) {
      setNameTouched(true);
      setError(nameCheck.error || 'Please enter a valid name.');
      return;
    }
    if (!personalEmail.trim() || !password) {
      setError('Please fill in all required fields.');
      return;
    }
    const phoneCheck = validatePhoneNumber(phone, phoneCountry);
    if (!phoneCheck.valid || !phoneCheck.e164) {
      setError(phoneCheck.error || 'Please enter a valid phone number.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const pricingTiers = offlineSqliteDb.getPricingTiers().filter((t) => t.enabled);
    const selectedTier = pricingTiers.find((t) => t.id === durationPreset);
    const effectiveHours =
      durationPreset === 'custom'
        ? Math.max(
            1,
            Math.floor(Number(customDays) || 0) * 24 + Math.floor(Number(customHours) || 0)
          )
        : (selectedTier?.hours ?? 720);
    const effectiveDays = Math.max(1, Math.ceil(effectiveHours / 24));
    const deletionRetentionDays =
      retentionOption === 'keep' ? null : Number(retentionOption);

    try {
      const req = offlineSqliteDb.registerCustomerWithPin({
        fullName,
        personalEmail,
        phone: phoneCheck.e164,
        phoneCountry,
        accountType,
        floor,
        roomNumber: accountType === 'room_user' ? roomNumber : null,
        roomPin,
        password,
        requestedDurationDays: effectiveDays,
        expiryTime24h,
        expiryTimeZone,
        deletionRetentionDays,
      });

      if (accountType === 'room_user') {
        const roomCfg = offlineSqliteDb.getRoomConfig(roomNumber);
        if (roomCfg.paymentEligible) {
          const pay = offlineSqliteDb.createPaymentRequest({
            registrationId: req.id,
            customerName: req.fullName,
            customerEmail: req.personalEmail,
            customerPhone: req.phone,
            floor,
            roomNumber,
            durationId: durationPreset,
            customHours: effectiveHours,
          });
          setPaymentRecord(pay);
        }
      }
      setSubmittedApprover(req.approverEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleSaveQrToGallery = async () => {
    setSaveStatus(null);
    try {
      const res = await fetch('/images/qr-code.png');
      if (!res.ok) throw new Error('QR image could not be loaded.');
      const blob = await res.blob();
      const file = new File([blob], 'BMS-SENTINELAI-X-Payment-QR.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'BMS SENTINELAI-X Payment QR',
          text: 'Scan to pay via UPI (+91 9342858152)',
        });
        setSaveStatus('QR code shared/saved successfully.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BMS-SENTINELAI-X-Payment-QR.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSaveStatus('QR code downloaded as BMS-SENTINELAI-X-Payment-QR.png.');
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : 'Failed to save QR code.');
    }
  };

  const handleClose = () => {
    setError(null);
    setSubmittedApprover(null);
    setPaymentRecord(null);
    setSaveStatus(null);
    setRoomPin('');
    setPassword('');
    setConfirmPassword('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reg-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(15, 23, 42, 0.56)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        className="reg-modal-scroll"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 480,
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '28px 26px',
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: '0 28px 70px rgba(15, 23, 42, 0.35)',
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            width: 32,
            height: 32,
            borderRadius: '50%',
            border: 'none',
            background: '#f1f5f9',
            color: '#475569',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <h2
          id="reg-modal-title"
          style={{
            margin: '0 0 6px',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: 26,
            fontWeight: 800,
            color: '#3b4cca',
          }}
        >
          New Registration
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b' }}>
          Request room or floor access with authorized approval.
        </p>

        {submittedApprover ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {paymentRecord && (
              <div style={{ padding: 14, borderRadius: 14, background: '#f8fafc', border: '1px solid #cbd5e1', color: '#0f172a', fontSize: 12.5, textAlign: 'left' }}>
                <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8, textAlign: 'center' }}>
                  Payment Summary
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 10px', marginBottom: 10 }}>
                  <div><strong>Customer:</strong> {paymentRecord.customerName}</div>
                  <div><strong>Mobile:</strong> {paymentRecord.customerPhone}</div>
                  <div><strong>Floor / Room:</strong> Floor {paymentRecord.floor} · {paymentRecord.roomNumber}</div>
                  <div><strong>Category:</strong> {paymentRecord.bhk}</div>
                  <div><strong>Duration:</strong> {paymentRecord.durationLabel}</div>
                  <div><strong>Ref:</strong> {paymentRecord.referenceId}</div>
                </div>
                <div style={{ padding: '8px 10px', borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', textAlign: 'center', marginBottom: 10 }}>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#1d4ed8' }}>
                    Total Amount: ₹{paymentRecord.amountInr.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                    UPI Payment Number: {paymentRecord.upiNumber}
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <img
                    src="/images/qr-code.png"
                    alt="BMS SENTINELAI-X Payment QR Code"
                    style={{ width: 200, height: 200, objectFit: 'contain', display: 'block', margin: '0 auto 8px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#ffffff' }}
                  />
                  <p style={{ margin: '0 0 6px', fontSize: 11.5, color: '#334155' }}>
                    Scan the QR code using Google Pay, PhonePe, Paytm or any supported UPI application and complete your payment.
                  </p>
                  <p style={{ margin: '0 0 10px', fontSize: 11, color: '#64748b' }}>
                    Static Merchant QR: please enter <strong>₹{paymentRecord.amountInr.toLocaleString('en-IN')}</strong> manually if prompted. Payment status remains <strong>PENDING</strong> until verified by an administrator.
                  </p>
                  <button
                    type="button"
                    onClick={handleSaveQrToGallery}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 8,
                      border: '1px solid #0284c7',
                      background: '#0284c7',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    Save to Gallery
                  </button>
                  {saveStatus && (
                    <div style={{ marginTop: 6, fontSize: 11.5, color: '#0f172a', fontWeight: 500 }}>
                      {saveStatus}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div
              style={{
                textAlign: 'center',
                padding: '18px 14px',
                borderRadius: 14,
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                fontSize: 13.5,
              }}
            >
              <CheckCircle2 size={26} style={{ margin: '0 auto 8px', display: 'block' }} />
              <p style={{ margin: '0 0 8px', fontWeight: 700 }}>Registration Request Submitted</p>
              <p style={{ margin: '0 0 14px' }}>
                Pending approval from <strong>{submittedApprover}</strong>{paymentRecord ? ' and payment verification' : ''}. Your account will be activated once approved.
              </p>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  padding: '9px 22px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {error && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: '#fef2f2',
                  color: '#ef4444',
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                {error}
              </div>
            )}

            <div>
              <div className="bms-glass-input-wrap">
                <User size={15} className="bms-glass-input-icon" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    if (!nameTouched) setNameTouched(true);
                    setFullName(e.target.value);
                  }}
                  onBlur={() => setNameTouched(true)}
                  placeholder="Full Name"
                  className="bms-glass-input"
                  required
                />
              </div>
              {nameTouched && (() => {
                const res = validateFullName(fullName);
                return res.error ? (
                  <div style={{ marginTop: 4, fontSize: 11.5, color: '#ef4444', fontWeight: 500 }}>
                    {res.error}
                  </div>
                ) : null;
              })()}
            </div>

            <div className="bms-glass-input-wrap">
              <Mail size={15} className="bms-glass-input-icon" />
              <input
                type="email"
                value={personalEmail}
                onChange={(e) => setPersonalEmail(e.target.value)}
                placeholder="Personal Email"
                className="bms-glass-input"
                required
              />
            </div>

            <InternationalPhoneInput
              value={phone}
              country={phoneCountry}
              onChange={(nextVal, nextCountry, nextE164) => {
                setPhone(nextVal);
                setPhoneCountry(nextCountry);
                setPhoneE164(nextE164);
              }}
              required
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as 'room_user' | 'floor_manager')}
                className="bms-glass-input"
                style={{ paddingLeft: 12 }}
              >
                <option value="room_user">Room Customer</option>
                <option value="floor_manager">Floor Manager</option>
              </select>

              <select
                value={floor}
                onChange={(e) => handleFloorChange(Number(e.target.value))}
                className="bms-glass-input"
                style={{ paddingLeft: 12 }}
              >
                {[1, 2, 3, 4, 5].map((f) => (
                  <option key={f} value={f}>
                    Floor {f}
                  </option>
                ))}
              </select>
            </div>

            {accountType === 'room_user' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <select
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(Number(e.target.value))}
                  className="bms-glass-input"
                  style={{ paddingLeft: 12 }}
                >
                  {roomsForFloor.map((r) => (
                    <option key={r} value={r}>
                      Room {r}
                    </option>
                  ))}
                </select>

                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={roomPin}
                  onChange={(e) => setRoomPin(e.target.value)}
                  placeholder="Room PIN (4 digits)"
                  className="bms-glass-input"
                  style={{ paddingLeft: 12 }}
                  required
                />
              </div>
            )}

            <div className="bms-glass-input-wrap">
              <Lock size={15} className="bms-glass-input-icon" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 8 chars)"
                className="bms-glass-input"
                required
              />
            </div>

            <div className="bms-glass-input-wrap">
              <Lock size={15} className="bms-glass-input-icon" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                className="bms-glass-input"
                required
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
                How long do you need access to this room?
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: durationPreset === 'custom' ? '1fr 1fr 1fr' : '1fr', gap: 8 }}>
                <select
                  value={durationPreset}
                  onChange={(e) => setDurationPreset(e.target.value)}
                  className="bms-glass-input"
                  style={{ paddingLeft: 10 }}
                >
                  {offlineSqliteDb.getPricingTiers().filter((t) => t.enabled).map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.label}
                    </option>
                  ))}
                  <option value="custom">Custom Duration (Days & Hours)</option>
                </select>
                {durationPreset === 'custom' && (
                  <>
                    <input
                      type="number"
                      min={0}
                      max={365}
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value)}
                      placeholder="Days"
                      className="bms-glass-input"
                      style={{ paddingLeft: 10 }}
                    />
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={customHours}
                      onChange={(e) => setCustomHours(e.target.value)}
                      placeholder="Hours"
                      className="bms-glass-input"
                      style={{ paddingLeft: 10 }}
                    />
                  </>
                )}
              </div>

              <label style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', marginTop: 4 }}>
                At what time should your access expire?
              </label>
              <input
                type="time"
                value={expiryTime24h}
                onChange={(e) => setExpiryTime24h(e.target.value)}
                className="bms-glass-input"
                style={{ paddingLeft: 10 }}
              />
              <TimeZoneSelector value={expiryTimeZone} onChange={setExpiryTimeZone} />

              <label style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', marginTop: 4 }}>
                When should your temporary account be permanently deleted?
              </label>
              <select
                value={retentionOption}
                onChange={(e) => setRetentionOption(e.target.value)}
                className="bms-glass-input"
                style={{ paddingLeft: 10 }}
              >
                <option value="7">7 Days After Expiry</option>
                <option value="15">15 Days After Expiry</option>
                <option value="30">30 Days After Expiry</option>
                <option value="60">60 Days After Expiry</option>
                <option value="keep">Keep Account Until Administrator Deletes It</option>
              </select>
              <div style={{ fontSize: 11, color: '#64748b' }}>
                Note: Automatic logout happens at expiry; permanent deletion happens only after the retention period.
              </div>

              {(() => {
                const tiers = offlineSqliteDb.getPricingTiers().filter((t) => t.enabled);
                const tier = tiers.find((t) => t.id === durationPreset);
                const hours =
                  durationPreset === 'custom'
                    ? Math.max(
                        1,
                        Math.floor(Number(customDays) || 0) * 24 + Math.floor(Number(customHours) || 0)
                      )
                    : (tier?.hours ?? 720);
                const days = Math.max(1, Math.ceil(hours / 24));
                const nowMs = Date.now();
                const previewIso = computeExpiryUtcIsoInZone(nowMs, days, expiryTime24h, expiryTimeZone);
                const tzMeta = getTimeZoneMeta(expiryTimeZone, new Date(previewIso));
                const roomCalc = accountType === 'room_user' ? offlineSqliteDb.calculateRoomPrice(roomNumber, durationPreset, hours) : null;
                return (
                  <div style={{ fontSize: 11.5, color: '#1e293b', background: '#eff6ff', padding: '8px 10px', borderRadius: 8, border: '1px solid #bfdbfe', lineHeight: 1.5 }}>
                    <div><strong>Customer:</strong> {fullName.trim() || '—'} · <strong>Room:</strong> {accountType === 'room_user' ? `${roomNumber} (${roomCalc?.bhk})` : `Floor ${floor} Manager`}</div>
                    <div><strong>Access Duration:</strong> {roomCalc ? roomCalc.label : `${days} Day(s)`} · <strong>Reg:</strong> {formatDateInTimeZone(nowMs, expiryTimeZone)}</div>
                    <div><strong>Expiry:</strong> {formatDateInTimeZone(previewIso, expiryTimeZone)}, {formatTimeInTimeZone(previewIso, expiryTimeZone)}</div>
                    <div><strong>Time Zone:</strong> {expiryTimeZone} ({tzMeta.abbr}, {tzMeta.offsetLabel})</div>
                    {roomCalc && roomCalc.paymentEligible && (
                      <div style={{ fontWeight: 700, color: '#1d4ed8', marginTop: 2 }}>
                        Payable Amount: ₹{roomCalc.amountInr.toLocaleString('en-IN')} (QR Payment Enabled)
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <button
              type="submit"
              style={{
                marginTop: 4,
                width: '100%',
                height: 46,
                borderRadius: 12,
                border: 'none',
                background: '#4346c8',
                color: '#ffffff',
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Submit Registration
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
