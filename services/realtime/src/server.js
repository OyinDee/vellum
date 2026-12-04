/**
 * Vellum realtime service.
 *
 * Deliberately plain Node: `http` for the small publish API and `ws` for the
 * socket layer. No framework, no build step. The NestJS API calls
 * POST /publish when an escrow event happens; this process fans the message
 * out to every socket the signed-in user has open.
 *
 *   GET  /health   -> liveness + connected client count
 *   POST /publish  -> { userId, notification } (internal, behind a shared secret)
 *   WS   /ws?token=<jwt>
 */
import http from 'node:http';
import { URL } from 'node:url';
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 4100);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const PUBLISH_SECRET = process.env.PUBLISH_SECRET || JWT_SECRET;

/** @type {Map<string, Set<import('ws').WebSocket>>} */
const clients = new Map();
let messageCount = 0;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    return json(res, 200, {
      status: 'ok',
      service: 'vellum-realtime',
      connections: [...clients.values()].reduce((n, set) => n + set.size, 0),
      messagesPublished: messageCount,
      uptimeSeconds: Math.round(process.uptime()),
    });
  }

  if (req.method === 'POST' && url.pathname === '/publish') {
    if (req.headers['x-publish-secret'] !== PUBLISH_SECRET) {
      return json(res, 401, { error: 'Unauthorized' });
    }
    try {
      const body = await readJson(req);
      const { userId, notification } = body;
      if (!userId || !notification) {
        return json(res, 400, { error: 'userId and notification are required' });
      }
      const delivered = publish(userId, { type: 'notification', notification });
      return json(res, 200, { ok: true, delivered });
    } catch {
      return json(res, 400, { error: 'Body must be valid JSON' });
    }
  }

  json(res, 404, { error: 'Not found' });
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  if (url.pathname !== '/ws') {
    socket.destroy();
    return;
  }
  const token = url.searchParams.get('token') || '';
  let userId;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    userId = payload.sub;
  } catch {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.userId = userId;
    ws.isAlive = true;
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws, req) => {
  const userId = /** @type {string} */ (ws.userId);
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(ws);

  ws.on('pong', () => (ws.isAlive = true));
  ws.on('message', (raw) => {
    // Only a client-side keepalive is accepted; everything else is server-push.
    try {
      const msg = JSON.parse(String(raw));
      if (msg?.type === 'ping') ws.send(JSON.stringify({ type: 'pong', at: Date.now() }));
    } catch {
      /* ignore malformed client frames */
    }
  });
  ws.on('close', () => {
    clients.get(userId)?.delete(ws);
    if (clients.get(userId)?.size === 0) clients.delete(userId);
  });

  const ip = req.socket.remoteAddress;
  console.log(`[ws] connected ${userId} from ${ip} (${countConnections()} online)`);
  ws.send(JSON.stringify({ type: 'ready', at: Date.now() }));
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30_000);

function publish(userId, payload) {
  const sockets = clients.get(userId);
  if (!sockets?.size) return 0;
  const data = JSON.stringify(payload);
  let delivered = 0;
  for (const ws of sockets) {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
      delivered++;
    }
  }
  messageCount++;
  return delivered;
}

function countConnections() {
  return [...clients.values()].reduce((n, set) => n + set.size, 0);
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

server.listen(PORT, () => {
  console.log(`Vellum realtime on ws://localhost:${PORT}/ws and http://localhost:${PORT}/health`);
});

function shutdown() {
  console.log('Shutting down realtime service...');
  clearInterval(heartbeat);
  for (const ws of wss.clients) ws.close(1001, 'Server shutting down');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
