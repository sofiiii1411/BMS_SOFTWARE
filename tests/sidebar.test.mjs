import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';

function loadSidebarConfig() {
  const src = fs.readFileSync('d:/BMS_SOFTWARE/src/components/sidebar/sidebarConfig.ts', 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('exports', 'module', transpiled)(mod.exports, mod);
  return mod.exports;
}

const { BMS_SIDEBAR_SECTIONS } = loadSidebarConfig();

test('Sidebar has exactly 6 main sections in exact order', () => {
  assert.equal(BMS_SIDEBAR_SECTIONS.length, 6);
  assert.deepEqual(
    BMS_SIDEBAR_SECTIONS.map((s) => `${s.orderLabel}. ${s.title}`),
    [
      '01. DASHBOARD',
      '02. BUILDING MANAGEMENT',
      '03. DEVICES & SYSTEMS',
      '04. OPERATIONS',
      '05. REPORTS & ANALYTICS',
      '06. ADMINISTRATION',
    ]
  );
});

test('All exact subsections are present in each of the 6 sections', () => {
  const expected = {
    dashboard: ['Building Overview', 'Live Monitoring', 'Active Alerts', 'Recent Activities'],
    'building-management': [
      'Building Overview',
      'Floor Management',
      'Room Management',
      'Room Monitoring',
    ],
    'devices-systems': [
      'All Devices',
      'Damper Management',
      'Valve Management',
      'Fan Management',
      'Lighting Management',
      'Ventilation Management',
      'Sensor Monitoring',
      'Other Equipment',
    ],
    operations: [
      'Alert Management',
      'Task Management',
      'SOP Management',
      'SOP Assignment',
      'Maintenance Requests',
      'Work Orders',
      'Maintenance History',
    ],
    'reports-analytics': [
      'Building Reports',
      'Floor Reports',
      'Room Reports',
      'Device Reports',
      'Energy Reports',
      'Environmental Reports',
      'Fault & Performance Reports',
    ],
    administration: [
      'User Management',
      'Role & Permissions',
      'Device Configuration',
      'System Configuration',
      'Audit Logs',
    ],
  };

  for (const section of BMS_SIDEBAR_SECTIONS) {
    assert.deepEqual(
      section.items.map((i) => i.label),
      expected[section.id]
    );
  }
});

test('Floor Management contains all 5 floors and all 50 numbered rooms (101–510)', () => {
  const bm = BMS_SIDEBAR_SECTIONS.find((s) => s.id === 'building-management');
  const floorMgmt = bm.items.find((i) => i.id === 'bm-floor-management');
  assert.equal(floorMgmt.floors.length, 5);

  const allRoomNumbers = [];
  for (let f = 1; f <= 5; f++) {
    const floor = floorMgmt.floors[f - 1];
    assert.equal(floor.label, `Floor ${f}`);
    assert.equal(floor.route, `/dashboard/floor/${f}`);
    assert.equal(floor.rooms.length, 10);
    for (let r = 1; r <= 10; r++) {
      const expectedNum = f * 100 + r;
      const room = floor.rooms[r - 1];
      assert.equal(room.roomNumber, expectedNum);
      assert.equal(room.label, `Room ${expectedNum}`);
      assert.equal(room.route, `/dashboard/room/${expectedNum}`);
      allRoomNumbers.push(room.roomNumber);
    }
  }
  assert.equal(allRoomNumbers.length, 50);
  assert.equal(allRoomNumbers[0], 101);
  assert.equal(allRoomNumbers[49], 510);
});
