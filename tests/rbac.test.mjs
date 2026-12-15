import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

// Pure JS mirror checks + structural verification of the 60-user catalog & RBAC rules
const catalogSource = fs.readFileSync(
  path.resolve('d:/BMS_SOFTWARE/src/data/accountsCatalog.ts'),
  'utf8'
);
const rbacSource = fs.readFileSync(
  path.resolve('d:/BMS_SOFTWARE/src/auth/rbac.ts'),
  'utf8'
);

// Evaluate the exact RBAC rules cleanly via TypeScript transpile or direct logic check
import ts from 'typescript';

function loadTsModule(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled);
  fn(mod.exports, (id) => {
    if (id.includes('accountsCatalog')) {
      return loadTsModule('d:/BMS_SOFTWARE/src/data/accountsCatalog.ts');
    }
    throw new Error('Unexpected import: ' + id);
  }, mod);
  return mod.exports;
}

const { MANAGEMENT_ACCOUNTS, ROOM_ACCOUNTS, INITIAL_60_ACCOUNTS } = loadTsModule(
  'd:/BMS_SOFTWARE/src/data/accountsCatalog.ts'
);
const { canAccessRoute, getDashboardPathForUser } = loadTsModule(
  'd:/BMS_SOFTWARE/src/auth/rbac.ts'
);

test('60-user catalog has exactly 10 management and 50 room accounts', () => {
  assert.equal(MANAGEMENT_ACCOUNTS.length, 10);
  assert.equal(ROOM_ACCOUNTS.length, 50);
  assert.equal(INITIAL_60_ACCOUNTS.length, 60);

  const emails = new Set(INITIAL_60_ACCOUNTS.map((a) => a.email));
  assert.equal(emails.size, 60);
  assert.ok(emails.has('admin@sentinelai-x.com'));
  assert.ok(emails.has('manager@sentinelai-x.com'));
  assert.ok(emails.has('floor1@sentinelai-x.com'));
  assert.ok(emails.has('floor5@sentinelai-x.com'));
  assert.ok(emails.has('security@sentinelai-x.com'));
  assert.ok(emails.has('maintenance@sentinelai-x.com'));
  assert.ok(emails.has('reception@sentinelai-x.com'));
  assert.ok(emails.has('room101@sentinelai-x.com'));
  assert.ok(emails.has('room205@sentinelai-x.com'));
  assert.ok(emails.has('room510@sentinelai-x.com'));
});

test('No passwords are hardcoded in catalog or RBAC modules', () => {
  assert.equal(/password\s*[:=]\s*['"]/i.test(catalogSource), false);
  assert.equal(/password\s*[:=]\s*['"]/i.test(rbacSource), false);
});

test('Unauthorized user cannot access protected routes', () => {
  const res = canAccessRoute(null, { allowedRoles: ['super_admin'] });
  assert.equal(res.allowed, false);
});

test('Room 205 user can access Room 205 only, and is blocked from Room 204, Room 206, and Floor 2', () => {
  const room205User = {
    uid: 'u-205',
    email: 'room205@sentinelai-x.com',
    displayName: 'Suite 205 Occupant',
    role: 'room_user',
    assignedFloor: 2,
    assignedRoom: 205,
    active: true,
    verifiedSource: 'firestore+claims',
  };

  assert.equal(getDashboardPathForUser(room205User), '/dashboard/room/205');

  assert.equal(
    canAccessRoute(room205User, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager', 'room_user'],
      targetRoomId: 205,
    }).allowed,
    true
  );

  assert.equal(
    canAccessRoute(room205User, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager', 'room_user'],
      targetRoomId: 204,
    }).allowed,
    false
  );

  assert.equal(
    canAccessRoute(room205User, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager', 'room_user'],
      targetRoomId: 206,
    }).allowed,
    false
  );

  assert.equal(
    canAccessRoute(room205User, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager'],
      targetFloorId: 2,
    }).allowed,
    false
  );
});

test('Floor 1 Manager can access Floor 1 only, and is blocked from Floor 2', () => {
  const floor1Mgr = {
    uid: 'u-f1',
    email: 'floor1@sentinelai-x.com',
    displayName: 'Floor 1 Manager',
    role: 'floor_manager',
    assignedFloor: 1,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore+claims',
  };

  assert.equal(getDashboardPathForUser(floor1Mgr), '/dashboard/floor/1');
  assert.equal(
    canAccessRoute(floor1Mgr, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager'],
      targetFloorId: 1,
    }).allowed,
    true
  );
  assert.equal(
    canAccessRoute(floor1Mgr, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager'],
      targetFloorId: 2,
    }).allowed,
    false
  );
});

test('Super Admin can access all authorized building areas', () => {
  const admin = {
    uid: 'u-admin',
    email: 'admin@sentinelai-x.com',
    displayName: 'Super Administrator',
    role: 'super_admin',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore+claims',
  };

  assert.equal(getDashboardPathForUser(admin), '/dashboard/admin');
  assert.equal(canAccessRoute(admin, { allowedRoles: ['super_admin'] }).allowed, true);
  assert.equal(
    canAccessRoute(admin, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager'],
      targetFloorId: 5,
    }).allowed,
    true
  );
  assert.equal(
    canAccessRoute(admin, {
      allowedRoles: ['super_admin', 'building_manager', 'floor_manager', 'room_user'],
      targetRoomId: 204,
    }).allowed,
    true
  );
  assert.equal(canAccessRoute(admin, { allowedRoles: ['super_admin', 'security'] }).allowed, true);
});
