import React, { useState } from 'react';
import { CheckCircle2, ShieldPlus, X } from 'lucide-react';
import { AccessRequestPayload, useAuth } from '../../auth/AuthContext';

interface RequestAccessModalProps {
  open: boolean;
  onClose: () => void;
}

const DEPARTMENTS = [
  'Executive & Administration',
  'Operations & Facility Management',
  'Security & Surveillance',
  'Engineering & Maintenance',
  'Front Desk & Reception',
  'Tenant / Suite Occupant',
];

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ open, onClose }) => {
  const { submitAccessRequest } = useAuth();
  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[5]);
  const [requestedRole, setRequestedRole] =
    useState<AccessRequestPayload['requestedRole']>('room_user');
  const [floor, setFloor] = useState<string>('1');
  const [roomNumber, setRoomNumber] = useState<string>('101');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const selectedFloorNum = floor ? Number(floor) : null;
  const availableRooms = selectedFloorNum
    ? Array.from({ length: 10 }, (_, idx) => selectedFloorNum * 100 + idx + 1)
    : [];

  const handleFloorChange = (val: string) => {
    setFloor(val);
    if (val) {
      const fNum = Number(val);
      setRoomNumber(String(fNum * 100 + 1));
    } else {
      setRoomNumber('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (employeeId.trim().length < 2) {
      setError('Please enter a valid Employee ID.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid corporate email address.');
      return;
    }
    if (reason.trim().length < 10) {
      setError('Please describe your reason for access (minimum 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitAccessRequest({
        fullName,
        employeeId,
        email,
        department,
        requestedRole,
        floor: floor ? Number(floor) : null,
        roomNumber: requestedRole === 'room_user' && roomNumber ? Number(roomNumber) : null,
        reason,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit access request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="bms-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Request BMS Account Access"
    >
      <div className="bms-modal-card bms-modal-card-wide">
        <div className="bms-modal-header">
          <div className="bms-modal-title-group">
            <span className="bms-modal-icon">
              <ShieldPlus size={18} />
            </span>
            <div>
              <h3>Request Account Access</h3>
              <p>Submissions require Super Administrator approval before activation</p>
            </div>
          </div>
          <button
            type="button"
            className="bms-modal-close"
            aria-label="Close request access dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {submitted ? (
          <div className="bms-modal-success">
            <CheckCircle2 size={28} className="bms-icon-emerald" />
            <h4>Access Request Submitted</h4>
            <p>
              Your request for <strong>{email.trim().toLowerCase()}</strong> has been queued with
              status <strong>Pending</strong> for Super Administrator review. Privileged BMS roles
              are never granted automatically.
            </p>
            <button type="button" className="bms-btn bms-btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bms-modal-form" noValidate>
            {error && (
              <div className="bms-form-error" role="alert">
                {error}
              </div>
            )}

            <div className="bms-form-two-col">
              <label className="bms-field">
                <span>Full Name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                />
              </label>
              <label className="bms-field">
                <span>Employee ID</span>
                <input
                  type="text"
                  required
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g. EMP-2048"
                />
              </label>
            </div>

            <div className="bms-form-two-col">
              <label className="bms-field">
                <span>Email Address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@sentinelai-x.com"
                />
              </label>
              <label className="bms-field">
                <span>Department</span>
                <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="bms-form-three-col">
              <label className="bms-field">
                <span>Requested Role</span>
                <select
                  value={requestedRole}
                  onChange={(e) =>
                    setRequestedRole(e.target.value as AccessRequestPayload['requestedRole'])
                  }
                >
                  <option value="room_user">Individual Room User</option>
                  <option value="reception">Reception</option>
                  <option value="floor_manager">Floor Manager (Approval Required)</option>
                  <option value="maintenance">Maintenance (Approval Required)</option>
                  <option value="security">Security (Approval Required)</option>
                </select>
              </label>

              <label className="bms-field">
                <span>Floor</span>
                <select value={floor} onChange={(e) => handleFloorChange(e.target.value)}>
                  <option value="">Not Floor-Specific</option>
                  {[1, 2, 3, 4, 5].map((f) => (
                    <option key={f} value={f}>
                      Floor {f}
                    </option>
                  ))}
                </select>
              </label>

              <label className="bms-field">
                <span>Room Number</span>
                <select
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  disabled={requestedRole !== 'room_user' || !floor}
                >
                  <option value="">N/A</option>
                  {availableRooms.map((rm) => (
                    <option key={rm} value={rm}>
                      Room {rm}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="bms-field">
              <span>Reason for Access</span>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State your operational role, suite assignment, and justification for BMS access..."
              />
            </label>

            <p className="bms-approval-note">
              Note: Super Administrator and Building Manager accounts cannot be requested via public
              forms and are provisioned exclusively by system administration.
            </p>

            <div className="bms-modal-actions">
              <button type="button" className="bms-btn bms-btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="bms-btn bms-btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit for Admin Approval'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
