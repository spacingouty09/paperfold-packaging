// Prompt -> festive box design spec, via Vercel AI Gateway (OpenAI-compatible Chat Completions).
// Auth: Vercel OIDC token (automatic on Vercel) or AI_GATEWAY_API_KEY. Model: AI_GATEWAY_MODEL (default alibaba/qwen4-35b-a3b, on the AI Gateway free tier; anthropic/claude-sonnet-5.5 needs paid credit).
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const hits = new Map();
const DEFAULT_MODEL = process.env.AI_GATEWAY_MODEL || 'alibaba/qwen4-35b-a3b';
const KNOWN_FREE = new Set([DEFAULT_MODEL, 'alibaba/qwen4-35b-a3b']);
const needsCredit = new Set(); // models the gateway refused on the free tier, learned at runtime
let catalog = null, catalogAt = 0;
// Live list of language models from the public AI Gateway catalog; this is the allow-list for the model picker.
async function getCatalog() {
  if (catalog && Date.now() - catalogAt < 3600e3) return catalog;
  try {
    const r = await fetch('https://ai-gateway.vercel.sh/v1/models');
    const j = await r.json();
    const list = (j.data || []).filter(m => m.type === 'language' && !/-batch$/.test(m.id)).map(m => {
      const pin = +(m.pricing?.input || 0), pout = +(m.pricing?.output || 0);
      return { id: m.id, name: m.name || m.id, owner: m.owned_by || m.id.split('/')[0], max: m.max_tokens || 12000,
        cost: pin * 2500 + pout * 5000, free: (pin === 0 && pout === 0) || KNOWN_FREE.has(m.id) };
    });
    if (list.length) { catalog = new Map(list.map(m => [m.id, m])); catalogAt = Date.now(); }
  } catch {}
  return catalog || new Map([[DEFAULT_MODEL, { id: DEFAULT_MODEL, name: DEFAULT_MODEL, owner: DEFAULT_MODEL.split('/')[0], max: 12000, cost: 0, free: true }]]);
}

export async function GET(request) {
  const cat = await getCatalog();
  const models = [...cat.values()].map(m => ({ ...m, needsCredit: needsCredit.has(m.id) })).sort((a, b) => a.cost - b.cost);
  return json({ default: DEFAULT_MODEL, models });
}
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const SYSTEM = `You are a structural packaging designer for small Malaysian sellers. The merchant describes the packaging they want, often a custom shape (a rocket, a tower, a gem, a flower, a pumpkin...). You design BOTH the 3D shape of the box and its print artwork. Our engine turns your shape description into an exact one-sheet dieline (cut and crease lines) that really folds, so you describe the shape with the parameters below and never draw cut lines yourself.

STRUCTURE. Use "custom" for almost everything; it builds the shape from these parts:
- body: a straight prism with "sides" walls (3 to 12; 4 = square, 6 = hexagon, 8 or more looks round). "body_height_ratio" = body height / body width (0.4 squat to 3.2 very tall). The product always fits; a taller ratio adds height above it.
- top: "cone" (pointed roof or nose cone: rocket, tower, tent, tree, pagoda tip, gem), "petal" (rounded petals that close like a flower bud or pumpkin), or "low" (shallow pyramid, almost flat). "top_height_ratio" = cone height / body width (0.25 to 3; a rocket nose is about 0.8 to 1.5).
- fins: 0, 3, 4 or 6 fins glued on the body corners, reaching below the base so the box stands on them (rockets, darts, arrows). "fin_size" 0.2 to 0.8.
Map the requested object to the closest silhouette with these parts. Examples: rocket = 6 to 8 sides, body_height_ratio 2 to 2.8, cone top 1 to 1.4, 3 or 4 fins, tuck_lock base, no hang, cradle (one item) or trays (sweets). Pagoda or tower = 6 or 8 sides, tall body, cone top. Pumpkin or flower bud = 8 to 10 sides, ratio 0.7, petal top. Gem or crystal = 6 sides, ratio 0.6, cone top 0.5. Ball (football, basketball, bauble, globe) = 10 to 12 sides, ratio 0.5 to 0.7, petal top, so it reads round; print the ball's panels or seams on the walls. Gift box = 4 sides, low top.
STRUCTURAL DETAILS. A real box needs connection parts, not just a silhouette. Our engine always adds the glue flap (糊口) that closes the ring of walls, and on a cone or low top it adds a zip tab (glue tab) on every top panel so the point closes cleanly. You choose the rest with these rules:
- "closure": how the base opens and shuts. "tuck_lock" (preferred, use it by default) = a tuck flap (插舌) on the base whose narrow end is a lock tab (卡舌) that pokes through a lock slot (卡槽) cut in the opposite wall, so the merchant can open and close it with no glue. Use "glue" only when the box should be sealed for good (tamper-proof food, a one-way gift, a heavy product over about 1 kg, or a petal/pumpkin top that already opens at the top): the base then gets glue tabs (粘片) that fold up inside the walls.
- "hang": true only for things that hang (lanterns, ornaments, Christmas baubles, charms, wind chimes). It adds Ø5 mm cord holes (穿绳孔) on the centre line of the base and every tray, a washer (垫片) glued inside the base so the knot cannot tear through, and a small opening at the tip for the cord. Otherwise false (a rocket, gem or tower stands, it does not hang).
- "inner": what holds the product. "trays" = a floor with fold-up tray side walls (托盘侧墙), best for several small items (cookies, kuih, chocolates, macarons) or any hanging box; "tiers": 2 stacks two trays when the box is tall and the items are flat, else 1. "cradle" = a fold-down-leg cradle plus a wall liner, best for one item (a bottle, jar, candle, toy, perfume). "none" only for a very light single item that fills the box.
- Paper-cut windows (剪纸窗花): set "paper_cut" true only when showing the product helps and it is not loose powder or liquid; the engine keeps them on plain walls, away from folds, print and the lock slot.
- "fins" add separate fin pieces with their own glue tabs; use them only for rockets, darts, arrows or similar.
Only use the fixed styles when the request clearly is one: "lantern" (8-sided hanging Chinese lantern with cord, tassel and cookie trays) or "tuck" (plain rectangular carton). "pumpkin" is the fixed 8-sided petal box.
ARTWORK. The merchant's request is the only source for the theme, colours, motifs and greeting. Make the artwork support the shape: for a rocket, a porthole or rocket emblem on the front, stars as the pattern, a contrasting nose cone (the cone is printed in the accent colour). Use the product size only to check fit.
Reply with ONLY a JSON object, no prose, with exactly these keys:
{"name": short design name (max 32 chars),
 "style": "custom" | "lantern" | "pumpkin" | "tuck",
 "shape": {"sides": 3-12, "body_height_ratio": number, "top": "cone" | "petal" | "low", "top_height_ratio": number, "fins": 0 | 3 | 4 | 6, "fin_size": number, "closure": "tuck_lock" | "glue", "hang": true | false, "inner": "trays" | "cradle" | "none", "tiers": 1 | 2} (required when style is "custom"),
 "palette": {"bg": main panel colour, "bg2": lighter shade of bg for gradients, "accent": metallic/contrast colour for trims and motifs, "ink": text colour that reads on bg},
 "greeting": greeting or tagline printed on the sides (max 28 chars, in the language the merchant used or the festival's usual greeting),
 "glyph": 0-2 characters for a fallback emblem (e.g. "福", "☾", "✺") or "",
 "pattern_svg": a small repeating motif,
 "emblem_svg": the front emblem,
 "paper_cut": true if cut-out windows on some plain walls suit the design, else false,
 "window_shapes": 1 to 3 window cut-out shapes that match the theme, chosen from "star", "circle", "gear", "diamond", "hexagon", "heart", "crescent", "leaf", "triangle", "bolt", "rocket", "blossom" (e.g. space or rocket: ["star", "circle", "rocket"]; tech or machines: ["gear", "bolt", "hexagon"]; Chinese New Year: ["blossom", "diamond"]; Raya: ["crescent", "star"]),
 "why": one sentence explaining the shape and artwork choices}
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
const WIN = ['star', 'circle', 'gear', 'diamond', 'hexagon', 'heart', 'crescent', 'leaf', 'triangle', 'bolt', 'rocket', 'blossom'];
const num = (v, lo, hi, dflt) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt; };
function cleanShape(x) {
  x = x && typeof x === 'object' ? x : {};
  return { sides: Math.round(num(x.sides, 3, 12, 6)), body_height_ratio: num(x.body_height_ratio, 0.4, 3.2, 1), top: ['cone', 'petal', 'low'].includes(x.top) ? x.top : 'cone',
    top_height_ratio: num(x.top_height_ratio, 0.25, 3, 1), fins: [0, 3, 4, 6].includes(+x.fins) ? +x.fins : 0, fin_size: num(x.fin_size, 0.2, 0.8, 0.35),
    closure: x.closure === 'glue' ? 'glue' : 'tuck_lock', hang: x.hang === true || x.hang === 'true', inner: ['trays', 'cradle', 'none'].includes(x.inner) ? x.inner : 'cradle', tiers: +x.tiers === 2 ? 2 : 1 };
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
  const ctx = `Merchant's request: ${prompt}\n\nProduct size, for fit only (mm): ${n(body.L)} long × ${n(body.W)} wide × ${n(body.H)} high.`;
  list.push(now); hits.set(ip, list);
  const cat = await getCatalog();
  const model = body.model ? String(body.model) : DEFAULT_MODEL;
  if (!cat.has(model)) return json({ error: 'That AI model is not available. Pick another one.' }, 400);
  const maxTokens = Math.min(12000, cat.get(model).max || 12000);
  let last = 'unknown error';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(GATEWAY, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: maxTokens, temperature: 0.8, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: ctx }] })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { last = j?.error?.message || `gateway ${r.status}`; if (/free tier|credit/i.test(last)) { needsCredit.add(model); return json({ error: 'This model needs paid AI Gateway credit. Pick a model marked free.', needsCredit: true, model }, 402); } if (r.status === 401 || r.status === 403 || r.status === 402) break; continue; }
      const d = parse(j.choices?.[0]?.message?.content || '');
      const p = d.palette || {};
      const out = {
        name: String(d.name || 'Your design').slice(0, 32),
        style: ['custom', 'lantern', 'pumpkin', 'tuck'].includes(d.style) ? d.style : 'custom',
        shape: cleanShape(d.shape),
        palette: { bg: HEX.test(p.bg) ? p.bg : '#8a1c2b', bg2: HEX.test(p.bg2) ? p.bg2 : '#a8293a', accent: HEX.test(p.accent) ? p.accent : '#f2c14e', ink: HEX.test(p.ink) ? p.ink : '#fff6e0' },
        greeting: String(d.greeting || '').slice(0, 28),
        glyph: [...String(d.glyph || '')].slice(0, 2).join(''),
        pattern_svg: cleanSvg(d.pattern_svg, 4000),
        emblem_svg: cleanSvg(d.emblem_svg, 9000),
        paper_cut: !!d.paper_cut,
        window_shapes: (Array.isArray(d.window_shapes) ? d.window_shapes : []).filter(x => WIN.includes(x)).slice(0, 3),
        why: String(d.why || '').slice(0, 300),
        model, modelName: cat.get(model).name
      };
      return json(out);
    } catch (e) { last = e.message; }
  }
  return json({ error: `The design AI did not answer (${last}). Please try again.` }, 502);
}
