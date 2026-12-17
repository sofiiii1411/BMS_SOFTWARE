import React, { useState } from 'react';
import { CheckCircle2, Lock, Mail, Phone, User, X } from 'lucide-react';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';
import { computeExpiryUtcIso, formatISTDate, formatISTTime } from '../../utils/istTime';

interface RequestAccessModalProps {
  open: boolean;
  onClose: () => void;
}

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ open, onClose }) => {
  const [fullName, setFullName] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [accountType, setAccountType] = useState<'room_user' | 'floor_manager'>('room_user');
  const [floor, setFloor] = useState<number>(1);
  const [roomNumber, setRoomNumber] = useState<number>(101);
  const [roomPin, setRoomPin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [durationPreset, setDurationPreset] = useState<string>('30');
  const [customDays, setCustomDays] = useState<string>('10');
  const [expiryTime24h, setExpiryTime24h] = useState<string>('23:59');
  const [retentionOption, setRetentionOption] = useState<string>('30');
  const [error, setError] = useState<string | null>(null);
  const [submittedApprover, setSubmittedApprover] = useState<string | null>(null);

  if (!open) return null;

  const roomsForFloor = Array.from({ length: 10 }, (_, i) => floor * 100 + (i + 1));

  const handleFloorChange = (nextFloor: number) => {
    setFloor(nextFloor);
    setRoomNumber(nextFloor * 100 + 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !personalEmail.trim() || !phone.trim() || !password) {
      setError('Please fill in all required fields.');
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

    const effectiveDays =
      durationPreset === 'custom'
        ? Math.max(1, Math.floor(Number(customDays) || 1))
        : Number(durationPreset);
    const deletionRetentionDays =
      retentionOption === 'keep' ? null : Number(retentionOption);

    try {
      const req = offlineSqliteDb.registerCustomerWithPin({
        fullName,
        personalEmail,
        phone,
        accountType,
        floor,
        roomNumber: accountType === 'room_user' ? roomNumber : null,
        roomPin,
        password,
        requestedDurationDays: effectiveDays,
        expiryTime24h,
        deletionRetentionDays,
      });
      setSubmittedApprover(req.approverEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleClose = () => {
    setError(null);
    setSubmittedApprover(null);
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
            color: '#0f172a',
          }}
        >
          New Registration
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b' }}>
          Register for room or floor access. Approval is routed to the authorized room or admin account.
        </p>

        {submittedApprover ? (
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
              Pending approval from <strong>{submittedApprover}</strong>. Your account will be activated once approved.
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

            <div className="bms-glass-input-wrap">
              <User size={15} className="bms-glass-input-icon" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="bms-glass-input"
                required
              />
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

            <div className="bms-glass-input-wrap">
              <Phone size={15} className="bms-glass-input-icon" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="bms-glass-input"
                required
              />
            </div>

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
              <div style={{ display: 'grid', gridTemplateColumns: durationPreset === 'custom' ? '1fr 1fr' : '1fr', gap: 8 }}>
                <select
                  value={durationPreset}
                  onChange={(e) => setDurationPreset(e.target.value)}
                  className="bms-glass-input"
                  style={{ paddingLeft: 10 }}
                >
                  <option value="1">1 Day</option>
                  <option value="3">3 Days</option>
                  <option value="7">7 Days</option>
                  <option value="15">15 Days</option>
                  <option value="30">30 Days</option>
                  <option value="60">60 Days</option>
                  <option value="90">90 Days</option>
                  <option value="custom">Custom Duration</option>
                </select>
                {durationPreset === 'custom' && (
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                    placeholder="Days"
                    className="bms-glass-input"
                    style={{ paddingLeft: 10 }}
                  />
                )}
              </div>

              <label style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', marginTop: 4 }}>
                At what time should your access expire? (IST – Asia/Kolkata)
              </label>
              <input
                type="time"
                value={expiryTime24h}
                onChange={(e) => setExpiryTime24h(e.target.value)}
                className="bms-glass-input"
                style={{ paddingLeft: 10 }}
              />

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
                const days = durationPreset === 'custom' ? Math.max(1, Math.floor(Number(customDays) || 1)) : Number(durationPreset);
                const nowMs = Date.now();
                const previewIso = computeExpiryUtcIso(nowMs, days, expiryTime24h);
                return (
                  <div style={{ fontSize: 11.5, color: '#1e293b', background: '#eff6ff', padding: '8px 10px', borderRadius: 8, border: '1px solid #bfdbfe', lineHeight: 1.5 }}>
                    <div><strong>Customer:</strong> {fullName.trim() || '—'} · <strong>Room:</strong> {accountType === 'room_user' ? roomNumber : `Floor ${floor} Manager`}</div>
                    <div><strong>Access Duration:</strong> {days} Day{days > 1 ? 's' : ''} · <strong>Reg:</strong> {formatISTDate(nowMs)}</div>
                    <div><strong>Expiry:</strong> {formatISTDate(previewIso)}, {formatISTTime(previewIso)}</div>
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
