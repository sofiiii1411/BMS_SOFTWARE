import http from 'node:http';

const PORT = Number(process.env.DIFY_PROXY_PORT || 4179);
const DIFY_API_BASE = (process.env.DIFY_API_BASE || 'http://127.0.0.1:80/v1').replace(/\/$/, '');
const DIFY_API_KEY = process.env.DIFY_API_KEY || '';
const OLLAMA_API_BASE = (process.env.OLLAMA_API_BASE || 'http://127.0.0.1:11434').replace(/\/$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:3b';

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/api/dify/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        difyConfigured: Boolean(DIFY_API_KEY),
        difyApiBase: DIFY_API_BASE,
        ollamaApiBase: OLLAMA_API_BASE,
        ollamaModel: OLLAMA_MODEL,
        zeroCostLocalOnly: true,
      })
    );
    return;
  }

  if (req.method === 'POST' && req.url === '/api/dify/chat') {
    let raw = '';
    for await (const chunk of req) raw += chunk;

    try {
      const body = JSON.parse(raw || '{}');
      const query = String(body.query || '').trim();
      const conversationId = String(body.conversationId || '');
      const userId = String(body.userId || 'guest');

      if (!query) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'query is required' }));
        return;
      }

      // 1. Try self-hosted Dify Community Edition first (if configured)
      if (DIFY_API_KEY) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const difyRes = await fetch(`${DIFY_API_BASE}/chat-messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${DIFY_API_KEY}`,
            },
            body: JSON.stringify({
              inputs: body.context ? { bms_context: String(body.context) } : {},
              query,
              response_mode: 'blocking',
              conversation_id: conversationId || undefined,
              user: userId,
            }),
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (difyRes.ok) {
            const data = await difyRes.json();
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                provider: 'dify',
                answer: data.answer || '',
                conversationId: data.conversation_id || conversationId,
              })
            );
            return;
          }
        } catch {
          clearTimeout(timer);
        }
      }

      // 2. Fallback to direct local Ollama (zero per-token cost)
      const oCtrl = new AbortController();
      const oTimer = setTimeout(() => oCtrl.abort(), 20000);
      try {
        const ollamaRes = await fetch(`${OLLAMA_API_BASE}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: OLLAMA_MODEL,
            prompt: body.context
              ? `You are SentinelAI, the BMS SENTINELAI-X assistant. Answer strictly using the authorized context.\nContext:\n${body.context}\n\nQuestion: ${query}`
              : `You are SentinelAI, the BMS SENTINELAI-X assistant. Question: ${query}`,
            stream: false,
          }),
          signal: oCtrl.signal,
        });
        clearTimeout(oTimer);
        if (ollamaRes.ok) {
          const data = await ollamaRes.json();
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ provider: 'ollama', answer: data.response || '' }));
          return;
        }
      } catch {
        clearTimeout(oTimer);
      }

      // 3. Signal frontend to gracefully fall back to the built-in offline RAG engine
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: 'Self-hosted Dify and local Ollama are currently offline. Falling back to built-in BMS RAG.',
          fallbackToLocalRag: true,
        })
      );
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to process Dify/Ollama request.' }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[Dify/Ollama Proxy] Listening on http://127.0.0.1:${PORT} (difyConfigured=${Boolean(DIFY_API_KEY)}, model=${OLLAMA_MODEL})`
  );
});
