import { UserRole } from '../data/accountsCatalog';

export interface AuthenticatedUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  assignedFloor: number | null;
  assignedRoom: number | null;
  active: boolean;
  verifiedSource: 'firestore+claims' | 'firestore' | 'claims';
}

export function isValidRole(value: unknown): value is UserRole {
  return (
    value === 'super_admin' ||
    value === 'building_manager' ||
    value === 'floor_manager' ||
    value === 'security' ||
    value === 'maintenance' ||
    value === 'reception' ||
    value === 'room_user'
  );
}

/**
 * Returns the canonical destination route for an authenticated user based strictly on
 * server-verified role/floor/room metadata.
 */
export function getDashboardPathForUser(user: AuthenticatedUserProfile): string {
  switch (user.role) {
    case 'super_admin':
      return '/dashboard/manager?section=building';
    case 'building_manager':
      return '/dashboard/manager';
    case 'floor_manager':
      return user.assignedFloor ? `/dashboard/floor/${user.assignedFloor}` : '/unauthorized';
    case 'security':
      return '/dashboard/security';
    case 'maintenance':
      return '/dashboard/maintenance';
    case 'reception':
      return '/dashboard/reception';
    case 'room_user':
      return user.assignedRoom ? `/dashboard/room/${user.assignedRoom}` : '/unauthorized';
    default:
      return '/unauthorized';
  }
}

export interface RouteAccessOptions {
  allowedRoles: UserRole[];
  targetFloorId?: number | null;
  targetRoomId?: number | null;
}

/**
 * Enforces strict server-verified RBAC rules:
 * - Super Admin: complete access to all building routes.
 * - Building Manager: access to building manager, all 5 floors, and all 50 rooms.
 * - Floor Manager: access ONLY to their assigned floor (and rooms on their assigned floor if allowed).
 * - Room User: access ONLY to their exact assigned room (never another room or floor).
 * - Security / Maintenance / Reception: access ONLY to their authorized functional route.
 */
export function canAccessRoute(
  user: AuthenticatedUserProfile | null,
  options: RouteAccessOptions
): { allowed: boolean; reason?: string } {
  if (!user) {
    return { allowed: false, reason: 'Authentication required.' };
  }
  if (!user.active) {
    return { allowed: false, reason: 'Account is inactive or awaiting Super Admin activation.' };
  }
  if (!options.allowedRoles.includes(user.role)) {
    return {
      allowed: false,
      reason: `Role "${user.role}" is not authorized for this operational zone.`,
    };
  }

  // Floor scope enforcement
  if (options.targetFloorId !== undefined && options.targetFloorId !== null) {
    if (
      !Number.isInteger(options.targetFloorId) ||
      options.targetFloorId < 1 ||
      options.targetFloorId > 5
    ) {
      return { allowed: false, reason: 'Invalid floor identifier.' };
    }
    if (user.role === 'floor_manager' && user.assignedFloor !== options.targetFloorId) {
      return {
        allowed: false,
        reason: `Floor ${user.assignedFloor} Manager cannot access Floor ${options.targetFloorId}.`,
      };
    }
    if (user.role === 'room_user') {
      return { allowed: false, reason: 'Room accounts cannot access floor-level portals.' };
    }
  }

  // Room scope enforcement
  if (options.targetRoomId !== undefined && options.targetRoomId !== null) {
    const floorOfRoom = Math.floor(options.targetRoomId / 100);
    const roomIndex = options.targetRoomId % 100;
    if (floorOfRoom < 1 || floorOfRoom > 5 || roomIndex < 1 || roomIndex > 10) {
      return { allowed: false, reason: 'Invalid room identifier.' };
    }
    if (user.role === 'room_user' && user.assignedRoom !== options.targetRoomId) {
      return {
        allowed: false,
        reason: `Suite ${user.assignedRoom} account cannot access Room ${options.targetRoomId}.`,
      };
    }
    if (user.role === 'floor_manager' && user.assignedFloor !== floorOfRoom) {
      return {
        allowed: false,
        reason: `Floor ${user.assignedFloor} Manager cannot access Room ${options.targetRoomId}.`,
      };
    }
  }

  return { allowed: true };
}
