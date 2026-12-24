import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

// Load local .env safely without external dependencies
function loadEnvFile() {
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore unreadable .env
  }
}

loadEnvFile();

const PORT = Number(process.env.GEMINI_PROXY_PORT || 4178);
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/api/gemini/health') {
    const configured = Boolean(process.env.GEMINI_API_KEY);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        configured,
        message: configured
          ? 'Gemini backend proxy is configured.'
          : 'GEMINI_API_KEY is missing. Add it to your backend .env file.',
      })
    );
    return;
  }

  if (req.method === 'POST' && req.url === '/api/gemini/chat') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: 'Configuration error: GEMINI_API_KEY is not set on the backend server.',
        })
      );
      return;
    }

    let raw = '';
    for await (const chunk of req) raw += chunk;

    try {
      const body = JSON.parse(raw || '{}');
      const prompt = String(body.prompt || '').trim();
      const context = String(body.context || '').trim();
      if (!prompt) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Prompt is required.' }));
        return;
      }

      const systemText = [
        'You are SentinelAI, the BMS SENTINELAI-X intelligent building assistant.',
        'Answer strictly using the authorized BMS context provided.',
        'Never invent numbers, never reveal credentials, and keep answers concise.',
        context ? `\nAuthorized Context:\n${context}` : '',
      ].join('\n');

      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemText}\n\nUser Question: ${prompt}` }],
              },
            ],
          }),
        }
      );

      if (!upstream.ok) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Gemini upstream request failed.' }));
        return;
      }

      const data = await upstream.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        'I could not generate a response right now.';

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ answer: text }));
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to process Gemini request.' }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  const configured = Boolean(process.env.GEMINI_API_KEY);
  console.log(`[Gemini Proxy] Listening on http://127.0.0.1:${PORT} (configured=${configured})`);
});
