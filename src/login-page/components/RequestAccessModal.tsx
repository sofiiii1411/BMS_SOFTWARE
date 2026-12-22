import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Clock, Eye, EyeOff, Lock, Mail, Phone, User, UserPlus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { getDashboardPathForUser } from '../../auth/rbac';
import { CountryCode } from 'libphonenumber-js';
import { InternationalPhoneInput } from '../../components/InternationalPhoneInput';
import { validatePhoneNumber } from '../../utils/phoneValidation';
import { validateFullName } from '../../utils/nameValidation';
import { offlineSqliteDb, PaymentRecordRow } from '../../storage/offlineSqliteDb';
import { SentinelPayPanel } from '../../components/payments/SentinelPayPanel';
import {
  computeExpiryUtcIsoInZone,
  formatDateInTimeZone,
  formatTimeInTimeZone,
  getTimeZoneMeta,
  IST_TIMEZONE,
} from '../../utils/istTime';

const ROOM_PURPOSES: Record<number, string> = {
  101: 'Main Reception', 102: 'Security Room', 103: 'Supermarket', 104: 'Pharmacy', 105: 'Visitor Assistance',
  106: 'Central Escalator', 107: 'Cafeteria', 108: 'BMS Office', 109: 'Electrical Room', 110: 'Parking Mgmt',
  201: '2 BHK Apartment', 202: '2 BHK Apartment', 203: '1 BHK Apartment', 204: 'Doctor Clinic', 205: 'Dental Clinic',
  206: 'Medical Lab', 207: '2 BHK Apartment', 208: '1 BHK Apartment', 209: 'Laundry Room', 210: 'Housekeeping',
  301: 'IT Office', 302: 'Coworking Space', 303: 'Conference Room', 304: 'Meeting Room', 305: 'Computer Lab',
  306: 'Server Room', 307: 'Network Ops', 308: 'Accounts Office', 309: 'HR Office', 310: 'Pantry',
  401: '3 BHK Apartment', 402: '2 BHK Apartment', 403: '2 BHK Apartment', 404: 'Fitness Gym', 405: 'Yoga Room',
  406: 'Indoor Games', 407: 'Kids Play Area', 408: 'Community Hall', 409: 'Library', 410: 'Common Lounge',
  501: 'Penthouse Apt', 502: 'Guest Suite', 503: 'Executive Office', 504: 'Boardroom', 505: 'Banquet Hall',
  506: 'Rooftop Dining', 507: 'Recreation Room', 508: 'HVAC Plant', 509: 'Water Control', 510: 'Solar & Energy',
};

interface RequestAccessModalProps {
  open: boolean;
  onClose: () => void;
}

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ open, onClose }) => {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [personalEmail, setPersonalEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>('IN');
  const [phoneE164, setPhoneE164] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<'room_user' | 'floor_manager'>('room_user');
  const [floor, setFloor] = useState<number>(1);
  const [roomNumber, setRoomNumber] = useState<number>(101);
  const [selectedRooms, setSelectedRooms] = useState<number[]>([]);
  const [roomPin, setRoomPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [durationPreset, setDurationPreset] = useState<string>('30d');
  const [customDays, setCustomDays] = useState<string>('1');
  const [customHours, setCustomHours] = useState<string>('0');
  const [expiryTime24h, setExpiryTime24h] = useState<string>('23:59');
  const [expiryTimeZone, setExpiryTimeZone] = useState<string>(IST_TIMEZONE);
  const [lockExpiresAt, setLockExpiresAt] = useState<string | null>(null);
  const [lockSecondsLeft, setLockSecondsLeft] = useState<number>(0);
  const [roomMessage, setRoomMessage] = useState<string | null>(null);
  const [gridTick, setGridTick] = useState<number>(0);
  const clientLockIdRef = useRef<string>(`client-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const [error, setError] = useState<string | null>(null);
  const [submittedApprover, setSubmittedApprover] = useState<string | null>(null);
  const [paymentRecord, setPaymentRecord] = useState<PaymentRecordRow | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [upiCopied, setUpiCopied] = useState(false);
  const [completingDone, setCompletingDone] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneWrapRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const focusField = (el: HTMLElement | null) => {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onStorage = () => setGridTick((t) => t + 1);
    window.addEventListener('storage', onStorage);
    const interval = window.setInterval(() => {
      setGridTick((t) => t + 1);
      if (paymentRecord && paymentRecord.status === 'pending') {
        const latest = offlineSqliteDb.getPaymentRecords().find((p) => p.id === paymentRecord.id);
        if (latest && latest.status !== 'pending') {
          setPaymentRecord(latest);
        }
      }
      if (lockExpiresAt) {
        const secs = Math.max(0, Math.floor((new Date(lockExpiresAt).getTime() - Date.now()) / 1000));
        setLockSecondsLeft(secs);
        if (secs === 0) {
          setLockExpiresAt(null);
          setRoomMessage('Your temporary room selection has expired. Please select an available room again.');
        }
      }
    }, 1000);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.clearInterval(interval);
    };
  }, [open, lockExpiresAt]);

  if (!open) return null;
  void gridTick;

  const roomsForFloor = Array.from({ length: 10 }, (_, i) => floor * 100 + (i + 1));

  const handleFloorChange = (nextFloor: number) => {
    offlineSqliteDb.releaseRoomLock(clientLockIdRef.current);
    setSelectedRooms([]);
    setLockExpiresAt(null);
    setLockSecondsLeft(0);
    setRoomMessage(null);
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
      focusField(nameRef.current);
      return;
    }
    if (!personalEmail.trim() || !/^[^\s@]+@gmail\.com$/i.test(personalEmail.trim())) {
      setEmailTouched(true);
      setError('Please enter a valid email ending with @gmail.com.');
      focusField(emailRef.current);
      return;
    }
    const phoneCheck = validatePhoneNumber(phone, phoneCountry);
    if (!phoneCheck.valid || !phoneCheck.e164) {
      setError(phoneCheck.error || 'Please enter a valid phone number.');
      phoneWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (password.length < 4 || !/^[a-zA-Z0-9]+$/.test(password)) {
      setError('Password must be at least 4 characters (letters or numbers).');
      focusField(passwordRef.current);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      focusField(passwordRef.current);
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
    const deletionRetentionDays = 30;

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
      setSubmittedApprover(req.approverEmail);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setError(msg);
      if (msg.toLowerCase().includes('email')) focusField(emailRef.current);
      else if (msg.toLowerCase().includes('pin')) focusField(pinRef.current);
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
    offlineSqliteDb.releaseRoomLock(clientLockIdRef.current);
    setSelectedRooms([]);
    setLockExpiresAt(null);
    setLockSecondsLeft(0);
    setRoomMessage(null);
    setError(null);
    setSubmittedApprover(null);
    setPaymentRecord(null);
    setSaveStatus(null);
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
          border: '3px solid transparent',
          background:
            'linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #f97316 100%) border-box',
          backgroundSize: '200% 200%',
          animation: 'bmsWordmarkFlow 4s ease infinite',
          boxShadow: '0 28px 70px rgba(15, 23, 42, 0.35)',
        }}
      >
        {submittedApprover && (
          <button
            type="button"
            onClick={() => {
              setSubmittedApprover(null);
              setPaymentRecord(null);
              setSaveStatus(null);
            }}
            aria-label="Back to registration form"
            style={{
              position: 'absolute',
              top: 16,
              left: 16,
              height: 32,
              padding: '0 10px',
              borderRadius: 999,
              border: 'none',
              background: '#f1f5f9',
              color: '#475569',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
        )}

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

        <div
          style={{
            width: 48,
            height: 48,
            margin: '0 auto 12px',
            borderRadius: 14,
            background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
            color: '#3b4cca',
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 6px 18px rgba(59, 76, 202, 0.14)',
          }}
        >
          <UserPlus size={22} />
        </div>

        <h2
          id="reg-modal-title"
          style={{
            margin: '0 0 6px',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: 26,
            fontWeight: 800,
            color: '#3b4cca',
            textAlign: 'center',
          }}
        >
          New Registration
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b', textAlign: 'center' }}>
          Request room or floor access with authorized approval.
        </p>

        {submittedApprover ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {paymentRecord && (
              <div style={{ padding: '10px 12px', borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1', color: '#0f172a', fontSize: 11.5, textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontWeight: 800, fontSize: 13 }}>Payment Summary</span>
                  <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 10.5, fontWeight: 700, background: paymentRecord.status === 'successful' ? '#dcfce7' : '#fef3c7', color: paymentRecord.status === 'successful' ? '#166534' : '#92400e', textTransform: 'uppercase' }}>
                    {paymentRecord.status === 'successful' ? 'PAYMENT DONE' : paymentRecord.status}
                  </span>
                </div>
                <SentinelPayPanel
                  bookingId={paymentRecord.id}
                  roomNumber={paymentRecord.roomNumber}
                  customerUserId={paymentRecord.customerEmail}
                  customerName={paymentRecord.customerName}
                  customerEmail={paymentRecord.customerEmail}
                  customerPhone={paymentRecord.customerPhone}
                  durationLabel={paymentRecord.durationLabel}
                  amountInr={paymentRecord.amountInr}
                  onVerified={() => {
                    const updated = offlineSqliteDb.verifyPayment(
                      paymentRecord.id,
                      'successful',
                      'sentinelpay_verified'
                    );
                    if (updated) {
                      setPaymentRecord(updated);
                    }
                  }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 8px', marginBottom: 8 }}>
                  <div><strong>Customer:</strong> {paymentRecord.customerName}</div>
                  <div><strong>Mobile:</strong> {paymentRecord.customerPhone.replace(/^(\+91)(\d{10})$/, '$1-$2')}</div>
                  <div><strong>Room:</strong> {paymentRecord.roomNumber} ({paymentRecord.bhk})</div>
                  <div><strong>Duration:</strong> {paymentRecord.durationLabel}</div>
                </div>
                <div style={{ padding: '6px 8px', borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', textAlign: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 14.5, fontWeight: 800, color: '#1d4ed8' }}>
                    Total Amount: ₹{paymentRecord.amountInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div
                    onPointerDown={() => {
                      longPressTimerRef.current = window.setTimeout(() => {
                        navigator.clipboard?.writeText(paymentRecord.upiNumber);
                        setUpiCopied(true);
                        window.setTimeout(() => setUpiCopied(false), 2000);
                      }, 450);
                    }}
                    onPointerUp={() => {
                      if (longPressTimerRef.current) {
                        window.clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = null;
                      }
                    }}
                    onPointerLeave={() => {
                      if (longPressTimerRef.current) {
                        window.clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = null;
                      }
                    }}
                    title="Long press to copy UPI number"
                    style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: 8,
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#0f172a',
                      marginBottom: 6,
                      userSelect: 'all',
                      cursor: 'pointer',
                    }}
                  >
                    UPI: {paymentRecord.upiNumber}
                    {upiCopied && (
                      <span style={{ marginLeft: 6, color: '#16a34a', fontSize: 11 }}>
                        (Copied!)
                      </span>
                    )}
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={handleSaveQrToGallery}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#0284c7',
                        color: '#ffffff',
                        fontWeight: 600,
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      Save QR Code
                    </button>
                    {saveStatus && (
                      <div style={{ marginTop: 4, fontSize: 11, color: '#0f172a', fontWeight: 500 }}>
                        {saveStatus}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: '#fef2f2',
                  color: '#ef4444',
                  fontSize: 12,
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {error}
              </div>
            )}

            <div
              style={{
                textAlign: 'center',
                padding: '10px 12px',
                borderRadius: 12,
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, textAlign: 'left' }}>
                <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                <span>
                  <strong>{paymentRecord?.status === 'successful' ? 'Payment Done' : 'Registration Submitted'}</strong> · {paymentRecord?.status === 'successful' ? 'Approved' : `Pending ${submittedApprover}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    const normalizedEmail = personalEmail.trim().toLowerCase();
                    if (paymentRecord && paymentRecord.status === 'pending') {
                      try {
                        const updated = offlineSqliteDb.verifyPayment(paymentRecord.id, 'successful', 'self-checkout');
                        setPaymentRecord(updated);
                      } catch {
                        setPaymentRecord({ ...paymentRecord, status: 'successful' });
                      }
                    }
                    const reg = offlineSqliteDb
                      .getRegistrationRequests()
                      .find((r) => r.personalEmail.toLowerCase() === normalizedEmail && r.status === 'pending');
                    if (reg && !reg.tokenUsed) {
                      offlineSqliteDb.approveRegistrationByToken(reg.approvalToken, { actorEmail: 'self-checkout' });
                    }
                    setError(null);
                    if (normalizedEmail) {
                      localStorage.setItem('bms_last_email', normalizedEmail);
                    }
                    window.setTimeout(() => handleClose(), 400);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Unable to complete registration.');
                  }
                }}
                style={{
                  padding: '6px 16px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }} noValidate>

            <div>
              <div className="bms-glass-input-wrap">
                <User size={15} className="bms-glass-input-icon" />
                <input
                  ref={nameRef}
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

            <div>
              <div className="bms-glass-input-wrap">
                <Mail size={15} className="bms-glass-input-icon" />
                <input
                  ref={emailRef}
                  type="email"
                  value={personalEmail}
                  onChange={(e) => {
                    if (!emailTouched) setEmailTouched(true);
                    setPersonalEmail(e.target.value);
                  }}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="Email (@gmail.com)"
                  className="bms-glass-input"
                  style={{ paddingRight: /@gmail\.com$/i.test(personalEmail.trim()) ? undefined : 96 }}
                  required
                />
                {!/@gmail\.com$/i.test(personalEmail.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      const localPart = personalEmail.trim().split('@')[0];
                      setPersonalEmail(localPart ? `${localPart}@gmail.com` : '@gmail.com');
                      setEmailTouched(true);
                      if (error && error.toLowerCase().includes('@gmail.com')) setError(null);
                      emailRef.current?.focus();
                    }}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      padding: '4px 8px',
                      borderRadius: 7,
                      border: '1px solid #c4b5fd',
                      background: '#f5f3ff',
                      color: '#6d28d9',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    @gmail.com
                  </button>
                )}
              </div>
              {emailTouched && !/^[^\s@]+@gmail\.com$/i.test(personalEmail.trim()) && (
                <div style={{ marginTop: 4, fontSize: 11.5, color: '#ef4444', fontWeight: 500 }}>
                  Please enter a valid email ending with @gmail.com.
                </div>
              )}
            </div>

            <div ref={phoneWrapRef}>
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
            </div>



            {accountType === 'room_user' && (() => {
              const tiers = offlineSqliteDb.getPricingTiers().filter((t) => t.enabled);
              const tier = tiers.find((t) => t.id === durationPreset);
              const hours =
                durationPreset === 'custom'
                  ? Math.max(1, Math.floor(Number(customDays) || 0) * 24 + Math.floor(Number(customHours) || 0))
                  : (tier?.hours ?? 720);
              const days = Math.max(1, Math.ceil(hours / 24));
              const reqStartIso = new Date().toISOString();
              const reqEndIso = computeExpiryUtcIsoInZone(Date.now(), days, expiryTime24h, expiryTimeZone);
              const roomGrid = offlineSqliteDb.getRoomAvailabilityForFloor(
                floor,
                reqStartIso,
                reqEndIso,
                clientLockIdRef.current
              );
              const availCount = roomGrid.filter((r) => r.status === 'available').length;
              const bookedCount = roomGrid.filter((r) => r.status === 'booked').length;
              const pendingCount = roomGrid.filter(
                (r) => r.status === 'pending' || r.status === 'held_by_other'
              ).length;

              const handleRoomCardClick = (item: (typeof roomGrid)[number]) => {
                setRoomMessage(null);
                if (item.status === 'maintenance') {
                  setRoomMessage('Only residential apartments (201, 202, 203, 207, 208, 401, 402, 403, 501) are available for booking.');
                  return;
                }
                if (item.status === 'booked') {
                  setRoomMessage('This room is already assigned. Please select another available room.');
                  return;
                }
                if (item.status === 'pending') {
                  setRoomMessage('This room has a pending access request. Please select another available room.');
                  return;
                }
                if (item.status === 'held_by_other') {
                  setRoomMessage('This room is currently being selected by another user.');
                  return;
                }
                try {
                  const alreadySelected =
                    selectedRooms.includes(item.roomNumber) || item.status === 'selected_by_you';
                  let nextRooms: number[];
                  if (alreadySelected) {
                    offlineSqliteDb.releaseRoomLock(clientLockIdRef.current, item.roomNumber);
                    nextRooms = selectedRooms.filter((r) => r !== item.roomNumber);
                  } else {
                    const lock = offlineSqliteDb.acquireRoomLock(
                      item.roomNumber,
                      floor,
                      clientLockIdRef.current,
                      reqStartIso,
                      reqEndIso
                    );
                    setLockExpiresAt(lock.lockExpiresAt);
                    setLockSecondsLeft(300);
                    nextRooms = [...new Set([...selectedRooms, item.roomNumber])].sort((a, b) => a - b);
                  }
                  setSelectedRooms(nextRooms);
                  if (nextRooms.length > 0) {
                    setRoomNumber(nextRooms[0]);
                    setRoomMessage(
                      `Selected rooms: ${nextRooms.join(', ')}. PIN will be set for Room ${nextRooms[0]}. Complete registration within 5 minutes.`
                    );
                  } else {
                    setLockExpiresAt(null);
                    setLockSecondsLeft(0);
                    setRoomMessage('Room deselected. Please select at least one available room.');
                  }
                } catch (err) {
                  setRoomMessage(err instanceof Error ? err.message : 'Unable to lock room.');
                }
              };

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '10px 12px', borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[1, 2, 3, 4, 5].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => handleFloorChange(f)}
                        style={{
                          flex: 1,
                          minWidth: 58,
                          padding: '6px 8px',
                          borderRadius: 8,
                          border: floor === f ? '1px solid #3b4cca' : '1px solid #cbd5e1',
                          background: floor === f ? '#3b4cca' : '#ffffff',
                          color: floor === f ? '#ffffff' : '#334155',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Floor {f}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 11, color: '#475569' }}>
                    <span>🟢 Available ({availCount})</span>
                    <span>🔴 Booked ({bookedCount})</span>
                    <span>🟠 Pending ({pendingCount})</span>
                    <span>Total: 10</span>
                  </div>

                  <div className="reg-room-grid">
                    {roomGrid.map((item) => {
                      const isSelected =
                        selectedRooms.includes(item.roomNumber) ||
                        item.status === 'selected_by_you' ||
                        (lockExpiresAt !== null && roomNumber === item.roomNumber && item.status === 'available');
                      const bg = isSelected
                        ? '#15803d'
                        : item.status === 'available'
                          ? '#f0fdf4'
                          : item.status === 'booked'
                            ? '#fef2f2'
                            : item.status === 'maintenance'
                              ? '#f1f5f9'
                              : '#fff7ed';
                      const border = isSelected
                        ? '2px solid #14532d'
                        : item.status === 'available'
                          ? '1px solid #86efac'
                          : item.status === 'booked'
                            ? '1px solid #fca5a5'
                            : item.status === 'maintenance'
                              ? '1px solid #cbd5e1'
                              : '1px solid #fdba74';
                      const color = isSelected
                        ? '#ffffff'
                        : item.status === 'available'
                          ? '#166534'
                          : item.status === 'booked'
                            ? '#dc2626'
                            : item.status === 'maintenance'
                              ? '#64748b'
                              : '#c2410c';

                      return (
                        <button
                          key={item.roomNumber}
                          type="button"
                          onClick={() => handleRoomCardClick(item)}
                          style={{
                            padding: '8px 6px',
                            borderRadius: 10,
                            background: bg,
                            border,
                            color,
                            cursor: item.status === 'booked' || item.status === 'maintenance' ? 'not-allowed' : 'pointer',
                            textAlign: 'left',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                            transition: 'transform 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800, fontSize: 13 }}>
                            <span>{item.roomNumber}</span>
                            {isSelected ? (
                              <Check size={13} />
                            ) : item.status === 'booked' || item.status === 'maintenance' ? (
                              <Lock size={12} />
                            ) : item.status === 'pending' || item.status === 'held_by_other' ? (
                              <Clock size={12} />
                            ) : null}
                          </div>
                          <div style={{ fontSize: 10, opacity: 0.9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {ROOM_PURPOSES[item.roomNumber] || item.bhk}
                          </div>
                          <div style={{ fontSize: 10, fontWeight: 700 }}>
                            {isSelected
                              ? `Held ${Math.floor(lockSecondsLeft / 60)}:${String(lockSecondsLeft % 60).padStart(2, '0')}`
                              : item.status === 'available'
                                ? 'Available'
                                : item.status === 'booked'
                                  ? 'Booked'
                                  : item.status === 'maintenance'
                                    ? 'Not Bookable'
                                    : item.status === 'held_by_other'
                                      ? 'Temp Held'
                                      : 'Pending'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {roomMessage && (
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: lockExpiresAt ? '#1d4ed8' : '#dc2626' }}>
                      {roomMessage}
                    </div>
                  )}

                  {selectedRooms.length > 0 && (
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#166534', background: '#dcfce7', padding: '6px 10px', borderRadius: 8, border: '1px solid #86efac' }}>
                      Selected Rooms (ascending): {selectedRooms.join(', ')} · PIN Room: <strong>{selectedRooms[0]}</strong>
                    </div>
                  )}

                  {(lockExpiresAt || selectedRooms.length > 0) && (
                    <div style={{ position: 'relative' }}>
                      <input
                        ref={pinRef}
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={4}
                        value={roomPin}
                        onChange={(e) => setRoomPin(e.target.value)}
                        placeholder={`Room ${roomNumber} PIN (4 digits)`}
                        className="reg-clean-field"
                        style={{ paddingRight: 38 }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin((v) => !v)}
                        aria-label={showPin ? 'Hide Room PIN' : 'Show Room PIN'}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 4 }}
                      >
                        {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="bms-glass-input-wrap" style={{ position: 'relative' }}>
              <Lock size={15} className="bms-glass-input-icon" />
              <input
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 4 chars)"
                className="bms-glass-input"
                style={{ paddingRight: 38 }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 4 }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="bms-glass-input-wrap" style={{ position: 'relative' }}>
              <Lock size={15} className="bms-glass-input-icon" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                className="bms-glass-input"
                style={{ paddingRight: 38 }}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 4 }}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
                How long do you need access to this room?
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: durationPreset === 'custom' ? '1fr 1fr 1fr' : '1fr', gap: 8 }}>
                <select
                  value={durationPreset}
                  onChange={(e) => setDurationPreset(e.target.value)}
                  className="reg-clean-field"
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
                      className="reg-clean-field"
                    />
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={customHours}
                      onChange={(e) => setCustomHours(e.target.value)}
                      placeholder="Hours"
                      className="reg-clean-field"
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
                className="reg-clean-field"
              />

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
                  textAlign: 'center',
                }}
              >
                {error}
              </div>
            )}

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
