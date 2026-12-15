#!/usr/bin/env node
/**
 * BMS SENTINELAI-X — Secure 60-User Firebase Provisioning Script
 *
 * Provisions:
 *  - Group A: 10 Management Accounts (admin, manager, floor1..5, security, maintenance, reception)
 *  - Group B: 50 Room Accounts (room101..room510)
 *
 * Requirements:
 *  1. Install firebase-admin in a secure admin environment (`npm install -D firebase-admin` or run globally).
 *  2. Set GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json (never commit keys to repo!).
 *  3. Optionally set FIRESTORE_DATABASE_ID if using a named database.
 *  4. Set PROVISION_MODE=reset-links (default, generates per-user password reset links with random initial secret)
 *     or provide BMS_BOOTSTRAP_TEMP_PASSWORD in your secure shell environment (never commit passwords!).
 *
 * Usage:
 *   node scripts/provision-users.mjs --dry-run
 *   node scripts/provision-users.mjs
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const isDryRun = process.argv.includes('--dry-run');

function build60AccountsCatalog() {
  const management = [
    {
      email: 'admin@sentinelai-x.com',
      displayName: 'Super Administrator',
      role: 'super_admin',
      assignedFloor: null,
      assignedRoom: null,
    },
    {
      email: 'manager@sentinelai-x.com',
      displayName: 'Building Manager',
      role: 'building_manager',
      assignedFloor: null,
      assignedRoom: null,
    },
    ...[1, 2, 3, 4, 5].map((floor) => ({
      email: `floor${floor}@sentinelai-x.com`,
      displayName: `Floor ${floor} Manager`,
      role: 'floor_manager',
      assignedFloor: floor,
      assignedRoom: null,
    })),
    {
      email: 'security@sentinelai-x.com',
      displayName: 'Security Operations',
      role: 'security',
      assignedFloor: null,
      assignedRoom: null,
    },
    {
      email: 'maintenance@sentinelai-x.com',
      displayName: 'Maintenance Operations',
      role: 'maintenance',
      assignedFloor: null,
      assignedRoom: null,
    },
    {
      email: 'reception@sentinelai-x.com',
      displayName: 'Front Desk & Reception',
      role: 'reception',
      assignedFloor: null,
      assignedRoom: null,
    },
  ];

  const rooms = [];
  for (let floor = 1; floor <= 5; floor++) {
    for (let idx = 1; idx <= 10; idx++) {
      const roomNumber = floor * 100 + idx;
      rooms.push({
        email: `room${roomNumber}@sentinelai-x.com`,
        displayName: `Suite ${roomNumber} Occupant`,
        role: 'room_user',
        assignedFloor: floor,
        assignedRoom: roomNumber,
      });
    }
  }

  return [...management, ...rooms];
}

function generateStrongTempPassword() {
  return `Snt!${crypto.randomBytes(12).toString('base64url')}9A`;
}

async function main() {
  const accounts = build60AccountsCatalog();
  console.log(`Loaded ${accounts.length} BMS accounts (10 management + 50 room accounts).`);

  if (isDryRun) {
    console.log('[DRY RUN] Sample accounts:');
    console.log(accounts.slice(0, 4));
    console.log(accounts.slice(10, 13));
    console.log('[DRY RUN] No Firebase changes made.');
    return;
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credPath || !fs.existsSync(path.resolve(credPath))) {
    console.error(
      'ERROR: Set GOOGLE_APPLICATION_CREDENTIALS to a valid Firebase Admin service account JSON file.'
    );
    process.exit(1);
  }

  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');
  const { getFirestore, FieldValue } = await import('firebase-admin/firestore');

  const serviceAccount = JSON.parse(fs.readFileSync(path.resolve(credPath), 'utf8'));
  const app = initializeApp({ credential: cert(serviceAccount) });
  const adminAuth = getAuth(app);
  const databaseId = process.env.FIRESTORE_DATABASE_ID;
  const adminDb = databaseId ? getFirestore(app, databaseId) : getFirestore(app);

  // Seed Floors 1..5 metadata (matches firestore.rules schema)
  for (let floor = 1; floor <= 5; floor++) {
    await adminDb
      .collection('floors')
      .doc(String(floor))
      .set(
        {
          floor,
          code: `${floor}F`,
          title: `Floor ${floor}`,
          zone: `${floor}01-${floor}10`,
          hvacMode: 'Auto Eco',
          lightState: 'off',
          status: 'normal',
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  }

  // Seed Rooms 101..510 metadata (matches firestore.rules schema)
  for (let floor = 1; floor <= 5; floor++) {
    for (let idx = 1; idx <= 10; idx++) {
      const roomNumber = floor * 100 + idx;
      await adminDb
        .collection('rooms')
        .doc(String(roomNumber))
        .set(
          {
            id: roomNumber,
            roomNumber,
            floor,
            wing: idx <= 5 ? 'left' : 'right',
            lightState: 'off',
            hvacMode: 'Auto Eco',
            setpointC: 22,
            doorLocked: false,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }
  }

  const envTempPassword = process.env.BMS_BOOTSTRAP_TEMP_PASSWORD;
  const generatedLinks = [];

  for (const acct of accounts) {
    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(acct.email);
    } catch {
      userRecord = await adminAuth.createUser({
        email: acct.email,
        displayName: acct.displayName,
        password: envTempPassword || generateStrongTempPassword(),
        emailVerified: true,
        disabled: false,
      });
    }

    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: acct.role,
      assignedFloor: acct.assignedFloor,
      assignedRoom: acct.assignedRoom,
      active: true,
    });

    await adminDb
      .collection('users')
      .doc(userRecord.uid)
      .set(
        {
          uid: userRecord.uid,
          email: acct.email,
          displayName: acct.displayName,
          role: acct.role,
          assignedFloor: acct.assignedFloor,
          assignedRoom: acct.assignedRoom,
          active: true,
          createdAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

    if (!envTempPassword) {
      const resetLink = await adminAuth.generatePasswordResetLink(acct.email);
      generatedLinks.push({ email: acct.email, role: acct.role, resetLink });
    }
    console.log(`Provisioned: ${acct.email} (${acct.role})`);
  }

  if (generatedLinks.length > 0) {
    const outPath = path.resolve(process.cwd(), '.provision-activation-links.json');
    fs.writeFileSync(outPath, JSON.stringify(generatedLinks, null, 2), 'utf8');
    console.log(
      `Generated ${generatedLinks.length} one-time activation/password-setup links at ${outPath} (do NOT commit this file).`
    );
  }

  console.log('All 60 BMS SENTINELAI-X accounts and building collections provisioned.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
