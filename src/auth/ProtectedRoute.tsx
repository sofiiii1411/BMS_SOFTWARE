import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { UserRole } from '../data/accountsCatalog';
import { useAuth } from './AuthContext';
import { canAccessRoute } from './rbac';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  scopeType?: 'floor' | 'room';
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  scopeType,
  children,
}) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const params = useParams();

  if (loading) {
    return (
      <div className="bms-auth-loading">
        <div className="bms-spinner" />
        <p>Verifying authenticated BMS session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const targetFloorId =
    scopeType === 'floor' && params.floorId ? Number(params.floorId) : null;
  const targetRoomId =
    scopeType === 'room' && params.roomId ? Number(params.roomId) : null;

  const check = canAccessRoute(user, {
    allowedRoles,
    targetFloorId,
    targetRoomId,
  });

  if (!check.allowed) {
    return (
      <Navigate
        to="/unauthorized"
        state={{
          reason: check.reason,
          attemptedPath: location.pathname,
        }}
        replace
      />
    );
  }

  return <>{children}</>;
};

export const AuthGuardBanner: React.FC<{ message: string }> = ({ message }) => (
  <div className="bms-alert-error" role="alert">
    <ShieldAlert size={16} />
    <span>{message}</span>
  </div>
);
