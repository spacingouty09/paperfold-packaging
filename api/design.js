// Prompt -> festive box design spec, via Vercel AI Gateway (OpenAI-compatible Chat Completions).
// Auth: Vercel OIDC token (automatic on Vercel) or AI_GATEWAY_API_KEY. Model: AI_GATEWAY_MODEL (default alibaba/qwen4-35b-a3b, on the AI Gateway free tier; anthropic/claude-sonnet-5.5 needs paid credit).
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const hits = new Map();
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const SYSTEM = `You are a packaging designer for small Malaysian sellers. A merchant describes the festive box they want. You choose one of our foldable box structures and design its print artwork. The structure is fixed and printable; you only choose among these:
- "lantern": 8-sided barrel box with round caps top and bottom, hanging cord and tassel, inner trays. Shape: round, hanging, lantern-like.
- "pumpkin": 8-sided box with a petal top that closes into a rounded dome like a flower bud or pumpkin. Shape: round, squat, organic.
- "tuck": rectangular reverse tuck end carton. Shape: upright, tall, flat or rectangular; also the best base for tall objects such as rockets, towers, bottles or figures.
Choose the structure ONLY from the shape the merchant asks for and the product proportions, never from a festival or colour. If the product height is more than 1.6 times its width or length, prefer "tuck". We only fold these three structures. If the merchant asks for a shape we do not have (rocket, car, heart, house, animal...), pick the closest structure, make the artwork evoke that shape (emblem and motifs), and begin "why" with "We can't fold a <shape> yet, so".
Reply with ONLY a JSON object, no prose, with exactly these keys:
{"name": short design name (max 32 chars),
 "style": "lantern" | "pumpkin" | "tuck",
 "palette": {"bg": main panel colour, "bg2": lighter shade of bg for gradients, "accent": metallic/contrast colour for trims and motifs, "ink": text colour that reads on bg},
 "greeting": greeting or tagline printed on the sides (max 28 chars, in the language the merchant used or the festival's usual greeting),
 "glyph": 0-2 characters for a fallback emblem (e.g. "福", "☾", "✺") or "",
 "pattern_svg": a small repeating motif,
 "emblem_svg": the front emblem,
 "paper_cut": true if decorative cut-out windows suit the design (lantern only), else false,
 "why": one sentence explaining the choices}
Colours are "#rrggbb". Keep strong contrast between bg and accent and between bg and ink, so print reads well.
SVG rules for pattern_svg and emblem_svg: a single <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"> element, using only g, path, circle, ellipse, rect, polygon, polyline, line. No text, no images, no gradients, no filters, no scripts, no external references. Shapes stay inside the viewBox with a 6-unit margin. pattern_svg is one simple, recognisable motif (a flower, star, ketupat, crescent, leaf, kolam dot pattern, bat, snowflake, etc.) filled only with the accent colour, under 1500 characters. emblem_svg is a bolder centred illustration (under 3500 characters) using at most 3 palette colours, transparent background, readable when printed about 4 cm wide.
Respect religious and cultural symbols; never copy brand logos, trademarks or copyrighted characters: make an original motif instead. If the request is unrelated to packaging or is inappropriate, still return a tasteful neutral design and say so in "why".`;

const HEX = /^#[0-9a-fA-F]{6}$/;
const ALLOWED = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line']);
function cleanSvg(s, max) {
  if (typeof s !== 'string') return null;
  s = s.trim();
  if (!s.startsWith('<svg') || s.length > max) return null;
  if (/<!|<\?|script|foreignObject|href|url\(|\son[a-z]+\s*=|style\s*=|<image|<use|<text/i.test(s)) return null;
  for (const m of s.matchAll(/<\/?([a-zA-Z][\w:-]*)/g)) if (!ALLOWED.has(m[1])) return null;
  if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return s;
}
function parse(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('no JSON');
  return JSON.parse(m[0]);
}

export async function POST(request) {
  const token = request.headers.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return json({ error: 'AI design is not configured' }, 501);
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const now = Date.now(), max = +(process.env.DESIGN_MAX_PER_IP || 20);
  const list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= max) return json({ error: 'Too many designs for now: please try again in an hour.' }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const prompt = String(body.prompt || '').trim().slice(0, 500);
  if (prompt.length < 3) return json({ error: 'Describe the design in a few words.' }, 400);
  const n = v => Math.min(400, Math.max(15, +v || 0)) || 90;
  const ctx = `Product size (mm): ${n(body.L)} long × ${n(body.W)} wide × ${n(body.H)} high.\nMerchant's request: ${prompt}`;
  list.push(now); hits.set(ip, list);
  const model = process.env.AI_GATEWAY_MODEL || 'alibaba/qwen4-35b-a3b';
  let last = 'unknown error';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(GATEWAY, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: 12000, temperature: 0.8, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: ctx }] })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { last = j?.error?.message || `gateway ${r.status}`; if (r.status === 401 || r.status === 403 || r.status === 402) break; continue; }
      const d = parse(j.choices?.[0]?.message?.content || '');
      const p = d.palette || {};
      const out = {
        name: String(d.name || 'Your design').slice(0, 32),
        style: ['lantern', 'pumpkin', 'tuck'].includes(d.style) ? d.style : 'tuck',
        palette: { bg: HEX.test(p.bg) ? p.bg : '#8a1c2b', bg2: HEX.test(p.bg2) ? p.bg2 : '#a8293a', accent: HEX.test(p.accent) ? p.accent : '#f2c14e', ink: HEX.test(p.ink) ? p.ink : '#fff6e0' },
        greeting: String(d.greeting || '').slice(0, 28),
        glyph: [...String(d.glyph || '')].slice(0, 2).join(''),
        pattern_svg: cleanSvg(d.pattern_svg, 4000),
        emblem_svg: cleanSvg(d.emblem_svg, 9000),
        paper_cut: !!d.paper_cut,
        why: String(d.why || '').slice(0, 300),
        model
      };
      return json(out);
    } catch (e) { last = e.message; }
  }
  return json({ error: `The design AI did not answer (${last}). Please try again.` }, 502);
}
