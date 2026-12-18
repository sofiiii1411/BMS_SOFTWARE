import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const PORT = 4175;
const REGISTRY_PATH = path.resolve(process.cwd(), 'scripts', '.usb-auth-registry.json');
const SERVER_SECRET = process.env.USB_AUTH_SECRET || 'bms-sentinel-local-usb-hmac-secret-v1';

function loadRegistry() {
  try {
    if (fs.existsSync(REGISTRY_PATH)) {
      return JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupt registry
  }
  return { devices: [] };
}

function saveRegistry(data) {
  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function getPortIndependentKey(d) {
  if (d.kind === 'pendrive' && d.serial) {
    return `pendrive:${d.serial}:${d.name || ''}`;
  }
  const stableHardwareId = String(d.deviceId || '').split('\\').slice(0, 2).join('\\');
  return `${d.kind}:${stableHardwareId}:${d.name || ''}`;
}

function hashDeviceId(rawId) {
  return crypto.createHmac('sha256', SERVER_SECRET).update(String(rawId)).digest('hex');
}

// Read-only hardware PnP query: NEVER accesses, mounts, or reads any files on USB drives.
async function getConnectedUsbHardware() {
  const psScript = `
    $disks = Get-CimInstance Win32_DiskDrive | Where-Object { $_.InterfaceType -eq 'USB' } | ForEach-Object {
      [PSCustomObject]@{
        kind = 'pendrive'
        name = $_.Model
        deviceId = $_.PNPDeviceID
        serial = $_.SerialNumber
      }
    }
    $receivers = Get-CimInstance Win32_PnPEntity | Where-Object {
      $_.PNPDeviceID -like 'USB\\*' -and ($_.Name -match 'Receiver|Mouse|Wireless|HID|Input')
    } | Select-Object -First 15 | ForEach-Object {
      [PSCustomObject]@{
        kind = 'receiver'
        name = $_.Name
        deviceId = $_.PNPDeviceID
        serial = ''
      }
    }
    @($disks) + @($receivers) | ConvertTo-Json -Compress
  `;
  const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    timeout: 8000,
  });
  const trimmed = stdout.trim();
  if (!trimmed) return [];
  const parsed = JSON.parse(trimmed);
  return Array.isArray(parsed) ? parsed : [parsed];
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.url === '/api/usb/status' && req.method === 'GET') {
    try {
      const hardware = await getConnectedUsbHardware();
      const registry = loadRegistry();
      const devicesWithHash = hardware.map((d) => ({
        kind: d.kind,
        name: d.name || 'USB Device',
        fingerprint: hashDeviceId(getPortIndependentKey(d)),
      }));

      const matched = devicesWithHash.find((d) =>
        registry.devices.some((reg) => reg.fingerprint === d.fingerprint)
      );

      sendJson(res, 200, {
        ok: true,
        connectedCount: devicesWithHash.length,
        authorized: Boolean(matched),
        matchedDevice: matched ? { name: matched.name, kind: matched.kind } : null,
        devices: devicesWithHash.map(({ kind, name, fingerprint }) => ({
          kind,
          name,
          fingerprintPrefix: fingerprint.slice(0, 12),
          fingerprint,
        })),
      });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        authorized: false,
        error: err instanceof Error ? err.message : 'USB hardware query failed.',
      });
    }
    return;
  }

  if (req.url === '/api/usb/register' && req.method === 'POST') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        const { fingerprint, name, kind } = JSON.parse(raw || '{}');
        if (!fingerprint || !name) {
          sendJson(res, 400, { ok: false, error: 'Missing device fingerprint or name.' });
          return;
        }
        const registry = loadRegistry();
        if (!registry.devices.some((d) => d.fingerprint === fingerprint)) {
          registry.devices.push({
            fingerprint,
            name,
            kind: kind || 'usb',
            registeredAt: new Date().toISOString(),
          });
          saveRegistry(registry);
        }
        sendJson(res, 200, { ok: true, count: registry.devices.length });
      } catch {
        sendJson(res, 400, { ok: false, error: 'Invalid JSON payload.' });
      }
    });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`BMS SENTINELAI-X USB Auth Service listening on http://127.0.0.1:${PORT}`);
});
