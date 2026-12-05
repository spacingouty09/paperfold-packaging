// Hi3D image-to-3D proxy (official API, https://docs.hi3d.ai).
// Env: HI3D_ACCESS_KEY, HI3D_SECRET_KEY (required to enable live runs)
//      HI3D_MODEL (default hitem3dv2.1), HI3D_RESOLUTION (default 1536fast), HI3D_FACE (default 150000)
//      HI3D_MAX_PER_IP (default 3 per hour per instance), DEMO_CODE (optional: require header x-demo-code)
const BASE = 'https://api.hitem3d.ai/open-api/v1';
let tok = null, tokAt = 0;
const hits = new Map();

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const enabled = () => process.env.HI3D_ACCESS_KEY && process.env.HI3D_SECRET_KEY;

async function token() {
  if (tok && Date.now() - tokAt < 20 * 60 * 1000) return tok;
  const basic = Buffer.from(`${process.env.HI3D_ACCESS_KEY}:${process.env.HI3D_SECRET_KEY}`).toString('base64');
  const r = await fetch(`${BASE}/auth/token`, { method: 'POST', headers: { Authorization: `Basic ${basic}` } });
  const j = await r.json().catch(() => ({}));
  const t = j?.data?.accessToken;
  if (!r.ok || !t) throw new Error(`Hi3D sign-in failed (${j.code ?? r.status}: ${j.msg ?? ''})`);
  tok = t; tokAt = Date.now();
  return tok;
}

async function query(id) {
  const r = await fetch(`${BASE}/query-task?task_id=${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${await token()}` } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.data) throw new Error(`Hi3D query failed (${j.code ?? r.status}: ${j.msg ?? ''})`);
  return j.data;
}

export async function POST(request) {
  if (!enabled()) return json({ error: 'Live Hi3D is not configured' }, 501);
  if (process.env.DEMO_CODE && request.headers.get('x-demo-code') !== process.env.DEMO_CODE) return json({ error: 'Demo code required' }, 403);
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const now = Date.now(), max = +(process.env.HI3D_MAX_PER_IP || 3);
  const list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= max) return json({ error: 'Limit reached for now: please try again in an hour.' }, 429);
  const type = request.headers.get('content-type') || '';
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: 'Send a JPEG, PNG or WebP photo.' }, 415);
  const buf = await request.arrayBuffer();
  if (buf.byteLength < 1000 || buf.byteLength > 4e6) return json({ error: 'Photo must be under 4 MB.' }, 413);
  try {
    const fd = new FormData();
    fd.append('images', new Blob([buf], { type }), 'product.' + type.split('/')[1]);
    fd.append('request_type', '3');
    fd.append('model', process.env.HI3D_MODEL || 'hitem3dv2.1');
    fd.append('resolution', process.env.HI3D_RESOLUTION || '1536fast');
    fd.append('face', process.env.HI3D_FACE || '150000');
    fd.append('format', '2');
    const r = await fetch(`${BASE}/submit-task`, { method: 'POST', headers: { Authorization: `Bearer ${await token()}` }, body: fd });
    const j = await r.json().catch(() => ({}));
    const id = j?.data?.task_id;
    if (!r.ok || !id) return json({ error: `Hi3D did not accept the job (${j.code ?? r.status}: ${j.msg ?? ''})` }, 502);
    list.push(now); hits.set(ip, list);
    return json({ id });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}

export async function GET(request) {
  if (!enabled()) return json({ error: 'Live Hi3D is not configured' }, 501);
  const u = new URL(request.url), id = u.searchParams.get('id') || '';
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(id)) return json({ error: 'Bad id' }, 400);
  try {
    const d = await query(id);
    if (u.searchParams.get('file') === 'glb') {
      if (d.state !== 'success' || !d.url) return json({ error: 'Model not ready' }, 409);
      const f = await fetch(d.url);
      if (!f.ok) return json({ error: 'Model download failed' }, 502);
      return new Response(f.body, { headers: { 'content-type': 'model/gltf-binary', 'cache-control': 'private, max-age=3000' } });
    }
    return json({ state: d.state, cover: d.cover_url || null });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}
