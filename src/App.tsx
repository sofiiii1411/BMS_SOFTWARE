import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { LandingPage } from './landing-page/LandingPage';
import { LoginPage } from './login-page/LoginPage';
import { DashboardPlaceholder } from './pages/dashboards/DashboardPlaceholder';
import { UnauthorizedPage } from './pages/dashboards/UnauthorizedPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Default Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Split-Screen Authentication Portal */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* -1 Role-Based Protected DPhaseestination Placeholders */}
          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <DashboardPlaceholder
                  expectedRole="super_admin"
                  portalTitle="Super Administrator Portal"
                  portalSubtitle="Future Phase-2 Command Center: complete building oversight, 60-user account provisioning, access-request approvals, and global automation policies."
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/manager"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'building_manager']}>
                <DashboardPlaceholder
                  expectedRole="building_manager"
                  portalTitle="Building Manager Portal"
                  portalSubtitle="Future Phase-2 Operations View: building-wide monitoring across all 5 floors and 50 individual rooms."
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/floor/:floorId"
            element={
              <ProtectedRoute
                allowedRoles={['super_admin', 'building_manager', 'floor_manager']}
                scopeType="floor"
              >
                <DashboardPlaceholder
                  expectedRole="floor_manager"
                  portalTitle="Floor Operations Portal"
                  portalSubtitle="Future Phase-2 Floor Management View: scoped strictly to the authorized floor and its 10 commercial rooms."
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/security"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'security']}>
                <DashboardPlaceholder
                  expectedRole="security"
                  portalTitle="Security & Surveillance Portal"
                  portalSubtitle="Future Phase-2 Security Console: perimeter checkpoints, boom barrier access logs, and surveillance alerts."
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/maintenance"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'building_manager', 'maintenance']}>
                <DashboardPlaceholder
                  expectedRole="maintenance"
                  portalTitle="Maintenance Operations Portal"
                  portalSubtitle="Future Phase-2 Maintenance Console: equipment diagnostics, HVAC/power service schedules, and fault logs."
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/reception"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'reception']}>
                <DashboardPlaceholder
                  expectedRole="reception"
                  portalTitle="Reception & Visitor Portal"
                  portalSubtitle="Future Phase-2 Front Desk Console: visitor registration, temporary pass verification, and lobby check-ins."
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/room/:roomId"
            element={
              <ProtectedRoute
                allowedRoles={['super_admin', 'building_manager', 'floor_manager', 'room_user']}
                scopeType="room"
              >
                <DashboardPlaceholder
                  expectedRole="room_user"
                  portalTitle="Individual Suite Portal"
                  portalSubtitle="Future Phase-2 Room Automation View: scoped strictly to your assigned suite's permitted devices, energy metrics, and SOPs."
                />
              </ProtectedRoute>
            }
          />

          {/* Fallback to Landing Page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
