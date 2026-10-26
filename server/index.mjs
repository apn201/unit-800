import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = join(root, 'dist');
const config = {
  clientId: process.env.TWITCH_CLIENT_ID,
  clientSecret: process.env.TWITCH_CLIENT_SECRET,
  redirectUri: process.env.TWITCH_REDIRECT_URI ?? 'http://localhost:5173/auth/twitch/callback',
  port: Number(process.env.PORT ?? 8790),
};
const sessions = new Map();
let overlayState = null;
const overlayListeners = new Set();
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };

function configured() { return Boolean(config.clientId && config.clientSecret); }
function random() { return randomBytes(32).toString('base64url'); }
function readCookies(req) { return Object.fromEntries((req.headers.cookie ?? '').split(';').map((part) => part.trim().split('=').map(decodeURIComponent)).filter(([key]) => key)); }
function cookie(name, value, extra = '') { return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1800${config.redirectUri.startsWith('https://') ? '; Secure' : ''}${extra}`; }
function json(res, code, body) { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); }
function redirect(res, location, cookies = []) { res.writeHead(302, { location, 'set-cookie': cookies }); res.end(); }
function same(a, b) { const aa = Buffer.from(a ?? ''); const bb = Buffer.from(b ?? ''); return aa.length === bb.length && timingSafeEqual(aa, bb); }
function sessionFor(req) { const id = readCookies(req).unit800_session; return id ? sessions.get(id) : undefined; }
function publicStatus(session) { return { configured: configured(), authenticated: Boolean(session), status: session?.connection?.status ?? 'disconnected', user: session?.user ? { login: session.user.login, id: session.user.id } : undefined }; }
function publish(session, type, data) { for (const client of session.listeners) client.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); }
function updateStatus(session, status, reason) { session.connection.status = status; session.connection.reason = reason; publish(session, 'status', publicStatus(session)); }
function publishOverlay() { for (const client of overlayListeners) client.write(`event: state\ndata: ${JSON.stringify(overlayState)}\n\n`); }
async function readJson(req) {
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 20_000) throw new Error('Payload too large'); }
  return JSON.parse(body);
}

async function twitchFetch(url, options = {}, session) {
  let response = await fetch(url, options);
  if (response.status === 401 && session?.tokens?.refreshToken) {
    await refreshToken(session);
    response = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${session.tokens.accessToken}` } });
  }
  return response;
}

async function refreshToken(session) {
  const body = new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, grant_type: 'refresh_token', refresh_token: session.tokens.refreshToken });
  const response = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
  if (!response.ok) throw new Error('Token refresh was rejected');
  const token = await response.json();
  session.tokens = { accessToken: token.access_token, refreshToken: token.refresh_token, expiresAt: Date.now() + token.expires_in * 1000 };
}

class EventSubConnection {
  constructor(session) { this.session = session; this.socket = undefined; this.attempt = 0; this.closed = false; this.messageIds = new Set(); this.reconnectTimer = undefined; }
  async start(url = 'wss://eventsub.wss.twitch.tv/ws', migrating = false) {
    if (this.closed) return;
    updateStatus(this.session, 'connecting');
    try {
      const socket = new WebSocket(url);
      const oldSocket = migrating ? this.socket : undefined;
      socket.addEventListener('message', (event) => this.onMessage(socket, String(event.data), oldSocket, migrating));
      socket.addEventListener('error', () => { if (this.socket === socket) updateStatus(this.session, 'error', 'EventSub transport failed'); });
      socket.addEventListener('close', () => this.onClose(socket, migrating));
      if (!migrating) this.socket = socket;
    } catch {
      this.scheduleRetry();
    }
  }
  async onMessage(socket, raw, oldSocket, migrating) {
    let message;
    try { message = JSON.parse(raw); } catch { return; }
    const type = message.metadata?.message_type;
    if (type === 'session_welcome') {
      this.socket = socket;
      this.attempt = 0;
      if (migrating) { oldSocket?.close(); updateStatus(this.session, 'connected'); return; }
      try { await this.subscribe(message.payload.session.id); updateStatus(this.session, 'connected'); } catch { updateStatus(this.session, 'error', 'Chat subscription was rejected'); this.scheduleRetry(); }
      return;
    }
    if (type === 'session_reconnect' && message.payload?.session?.reconnect_url) { this.start(message.payload.session.reconnect_url, true); return; }
    if (type === 'revocation') { updateStatus(this.session, 'error', 'Twitch revoked chat access'); return; }
    if (type !== 'notification' || message.payload?.subscription?.type !== 'channel.chat.message') return;
    const id = message.metadata?.message_id;
    if (!id || this.messageIds.has(id)) return;
    this.messageIds.add(id);
    if (this.messageIds.size > 500) this.messageIds.delete(this.messageIds.values().next().value);
    const event = message.payload.event;
    publish(this.session, 'chat', { id, userId: event.chatter_user_id, displayName: event.chatter_user_name ?? event.chatter_user_login, text: event.message?.text ?? '', at: Date.now(), isBroadcaster: event.chatter_user_id === this.session.user.id });
  }
  async subscribe(socketId) {
    const response = await twitchFetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
      method: 'POST', headers: { 'content-type': 'application/json', 'client-id': config.clientId, authorization: `Bearer ${this.session.tokens.accessToken}` },
      body: JSON.stringify({ type: 'channel.chat.message', version: '1', condition: { broadcaster_user_id: this.session.user.id, user_id: this.session.user.id }, transport: { method: 'websocket', session_id: socketId } }),
    }, this.session);
    if (!response.ok) throw new Error(`Subscription request failed: ${response.status}`);
  }
  onClose(socket, migrating) {
    if (this.closed || (migrating && this.socket !== socket) || this.socket !== socket) return;
    updateStatus(this.session, 'disconnected', 'EventSub connection closed');
    this.scheduleRetry();
  }
  scheduleRetry() { if (this.closed || this.reconnectTimer) return; const delay = Math.min(30_000, 1000 * 2 ** this.attempt++); this.reconnectTimer = setTimeout(() => { this.reconnectTimer = undefined; this.start(); }, delay); }
  stop() { this.closed = true; clearTimeout(this.reconnectTimer); this.socket?.close(); }
}

async function callback(req, res, url) {
  const cookies = readCookies(req);
  const savedState = cookies.unit800_oauth_state;
  const code = url.searchParams.get('code');
  if (!code || !same(savedState, url.searchParams.get('state'))) return redirect(res, '/?twitch=authorization_denied', [cookie('unit800_oauth_state', '', '; Max-Age=0')]);
  try {
    const body = new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, code, grant_type: 'authorization_code', redirect_uri: config.redirectUri });
    const tokenResponse = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
    if (!tokenResponse.ok) throw new Error('OAuth exchange rejected');
    const token = await tokenResponse.json();
    const validate = await fetch('https://id.twitch.tv/oauth2/validate', { headers: { authorization: `OAuth ${token.access_token}` } });
    if (!validate.ok) throw new Error('Token validation rejected');
    const identity = await validate.json();
    if (identity.client_id !== config.clientId || !identity.scopes?.includes('user:read:chat')) throw new Error('Required chat permission missing');
    const id = random();
    const session = { id, user: { id: identity.user_id, login: identity.login }, tokens: { accessToken: token.access_token, refreshToken: token.refresh_token, expiresAt: Date.now() + token.expires_in * 1000 }, listeners: new Set(), connection: undefined };
    session.connection = new EventSubConnection(session);
    sessions.set(id, session);
    session.connection.start();
    redirect(res, '/?twitch=connected', [cookie('unit800_session', id), cookie('unit800_oauth_state', '', '; Max-Age=0')]);
  } catch { redirect(res, '/?twitch=connection_failed', [cookie('unit800_oauth_state', '', '; Max-Age=0')]); }
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const session = sessionFor(req);
  if (url.pathname === '/auth/twitch' && req.method === 'GET') {
    if (!configured()) return json(res, 503, { error: 'Twitch credentials are not configured on the server.' });
    const state = random();
    const auth = new URL('https://id.twitch.tv/oauth2/authorize');
    auth.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: 'code', scope: 'user:read:chat', state }).toString();
    return redirect(res, auth.toString(), [cookie('unit800_oauth_state', state)]);
  }
  if (url.pathname === '/auth/twitch/callback' && req.method === 'GET') return callback(req, res, url);
  if (url.pathname === '/api/twitch/status' && req.method === 'GET') return json(res, 200, publicStatus(session));
  if (url.pathname === '/healthz' && req.method === 'GET') return json(res, 200, { ok: true });
  if (url.pathname === '/api/overlay/state' && req.method === 'GET') return json(res, 200, overlayState ?? { phase: 'READY' });
  if (url.pathname === '/api/overlay/events' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive' });
    overlayListeners.add(res); if (overlayState) res.write(`event: state\ndata: ${JSON.stringify(overlayState)}\n\n`);
    req.on('close', () => overlayListeners.delete(res)); return;
  }
  if (url.pathname === '/api/overlay/state' && req.method === 'POST') {
    if (!session) return json(res, 401, { error: 'Operator authentication required' });
    const candidate = await readJson(req);
    if (!['READY', 'COMMAND_WINDOW', 'SYNTHESIS', 'EXECUTION', 'RESULT', 'PAUSED'].includes(candidate.phase)) return json(res, 400, { error: 'Invalid overlay state' });
    overlayState = candidate; publishOverlay(); return json(res, 202, { ok: true });
  }
  if (url.pathname === '/api/twitch/events' && req.method === 'GET') {
    if (!session) return json(res, 401, { error: 'Not connected' });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive' });
    session.listeners.add(res); publish(session, 'status', publicStatus(session));
    req.on('close', () => session.listeners.delete(res)); return;
  }
  if (url.pathname === '/api/twitch/reconnect' && req.method === 'POST') {
    if (!session) return json(res, 401, { error: 'Not connected' });
    session.connection.stop(); session.connection = new EventSubConnection(session); session.connection.start(); return json(res, 202, publicStatus(session));
  }
  if (url.pathname === '/api/twitch/logout' && req.method === 'POST') {
    if (session) { session.connection.stop(); sessions.delete(session.id); }
    return json(res, 200, { ok: true });
  }
  if (req.method !== 'GET') return json(res, 404, { error: 'Not found' });
  const requested = normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^([.][.][\\/])+/u, '');
  const file = join(dist, requested);
  if (!file.startsWith(dist) || !existsSync(file)) return createReadStream(join(dist, 'index.html')).pipe(res);
  if (!(await stat(file)).isFile()) return json(res, 404, { error: 'Not found' });
  res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }); createReadStream(file).pipe(res);
}

const server = createServer((req, res) => { handle(req, res).catch(() => json(res, 500, { error: 'Server error' })); });
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') console.error(`UNIT 800 could not start: port ${config.port} is already in use. Change PORT in .env, then restart both npm run server and npm run dev.`);
  else console.error('UNIT 800 could not start its local server.');
  process.exitCode = 1;
});
server.listen(config.port, () => console.log(`UNIT 800 available at http://localhost:${config.port}`));
