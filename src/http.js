import { CategoriesError, requireValue } from './service.js';

export const API_PATH = '/api/skill-categories';
export const dispatch = (service, input) => service.dispatch(input);
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: {
  'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
} });
const MAX_BODY_BYTES = 256 * 1024;
async function readInput(request) {
  const length = Number(request.headers.get('Content-Length') ?? 0);
  requireValue(Number.isFinite(length) && length >= 0 && length <= MAX_BODY_BYTES, 'REQUEST_TOO_LARGE', '请求过大。');
  const reader = request.body?.getReader(); const chunks = []; let size = 0;
  if (reader) {
    try {
      while (true) {
        const part = await reader.read(); if (part.done) break;
        size += part.value.byteLength;
        requireValue(size <= MAX_BODY_BYTES, 'REQUEST_TOO_LARGE', '请求过大。'); chunks.push(part.value);
      }
    } finally { await reader.cancel().catch(() => {}); }
  }
  try { return JSON.parse(Buffer.concat(chunks, size).toString('utf8')); }
  catch { throw new CategoriesError('INVALID_JSON', '请求不是有效JSON。'); }
}

function isUserPeer(connection, headers, peer) {
  if (!peer) return false;
  if (peer.id != null && peer.id === connection.browserPeer?.id) return true; // Legacy Host.
  if (peer.principal?.kind !== 'owner') return false;
  // An API credential may also be owner. Have DSH verify the Desktop/Web login
  // separately, without any API credential that could make that check succeed.
  const cookies = (headers.get('cookie') || '').split(';').map(part => part.trim()).filter(part =>
    /^dsh-desktop-session=[A-Za-z0-9_-]{43}$/u.test(part) ||
    /^dsh-auth-[A-Za-z0-9_-]{43}=v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/u.test(part));
  if (cookies.length === 0) return false;
  const loginHeaders = new Headers({ cookie: cookies.join('; ') });
  for (const name of ['host', 'origin', 'sec-fetch-site']) if (headers.has(name)) loginHeaders.set(name, headers.get(name));
  const login = connection.admit({ headers: loginHeaders });
  return peer.id != null && !('rejection' in login) && login.peer?.id === peer.id;
}

/** Shared authenticated Host HTTP API; reads and writes require a user login. */
export function createFetchHandler(service, connection, authentication) {
  return async request => {
    let stage = 'AUTH';
    try {
      // Shared /api already checks origin and owner. Verify the isolated Desktop
      // credential with its provider, without treating arbitrary API owners as users.
      const cookie = request.headers.get('cookie');
      const desktop = authentication && /^dsh-desktop-session=[A-Za-z0-9_-]{43}$/u.test(cookie || '');
      const admission = desktop
        ? authentication.authenticate({ headers: { host: request.headers.get('host'), cookie } })
        : connection.admit({ headers: request.headers });
      if ('rejection' in admission) return json(admission.rejection, { ok: false, error: { code: 'UNAUTHENTICATED', message: '请从已登录的DSH界面使用技能分类。' } });
      const user = desktop ? admission.peer?.principal?.kind === 'owner' && !admission.peer.signal?.aborted : isUserPeer(connection, request.headers, admission.peer);
      if (!user) return json(403, { ok: false, error: { code: 'USER_ONLY', message: '仅允许已登录的 DSH 界面管理技能分类。' } });
      if (request.method === 'GET' && request.headers.get('X-DSH-Skill-Categories') === '1' && request.headers.get('X-DSH-Skill-View') === 'picker') {
        stage = 'PICKER';
        return json(200, { ok: true, value: service.pickerMetadata() });
      }
      stage = 'REQUEST';
      if (request.method !== 'POST') return json(405, { ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: '仅接受POST。' } });
      requireValue(request.headers.get('X-DSH-Skill-Categories') === '1' && request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() === 'application/json', 'INVALID_REQUEST', '请求格式不正确。');
      const input = await readInput(request);
      stage = 'DISPATCH';
      return json(200, { ok: true, value: await dispatch(service, input) });
    } catch (error) {
      const known = error instanceof CategoriesError;
      const status = error.code === 'REVISION_CONFLICT' ? 409 : error.code === 'REQUEST_TOO_LARGE' ? 413 : known ? 400 : 500;
      return json(status, { ok: false, error: { code: known ? error.code : 'INTERNAL_ERROR', message: known ? error.message : `技能分类操作失败（SC-${stage}）。`, ...(known && error.details !== undefined ? { details: error.details } : {}) } });
    }
  };
}
