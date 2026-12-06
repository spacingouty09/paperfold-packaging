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

STRUCTURE. Use "custom" for almost everything. You design the 3D shape yourself, in one of two ways. Decide which FIRST, by thinking about how the real object's surface is built:
(A) Faceted solid. If the real object's surface is made of flat polygon panels joined edge to edge (cut, folded, sewn or printed panels, even if they bulge a little on the real thing), count how many panels of each shape meet at its seams and set "solid" to the solid with exactly those faces: "cube" (6 squares), "octahedron" (8 triangles), "dodecahedron" (12 pentagons), "icosahedron" (20 triangles), "truncated_octahedron" (6 squares + 8 hexagons), "cuboctahedron" (8 triangles + 6 squares), "rhombicuboctahedron" (8 triangles + 18 squares), "icosidodecahedron" (20 triangles + 12 pentagons), "truncated_icosahedron" (12 pentagons + 20 hexagons). The engine builds that exact solid, one box panel per face, so the box shows the object's real panel layout. Then set "face_colors" to colour each kind of panel the way the real object is coloured, as {"<sides>": "#rrggbb"} (e.g. {"5": "#151515", "6": "#ffffff"} gives every pentagon one colour and every hexagon another); without it the most common face gets bg2 and the rest the accent. Every face edge is printed as a seam. Use "inner": "cradle" when the product is a box, so it sits in the middle and the solid stays small. profile and sides are ignored.
(B) Turned silhouette, for everything with a smooth or seamless surface (an egg, a bottle, a vase, a fruit, a plain ball with no panels, a rocket, a tower). Set "solid": "none" and describe a side silhouette: our engine turns it into a solid with "sides" flat panels around (3 to 16; 4 = square, 6 = hexagon, 12 to 16 for anything round, 10 or more already reads as round) and unfolds it into one sheet.
- "profile": the outline of the right half of the object seen from the side, as 3 to 12 points [half_width, height] from the bottom (height 0) to the top. Units are relative: the widest point is 1, heights in the same units. Our engine scales it so the product fits standing on the base.
- Trace the real object you are asked for, not a generic box. Work the points out from the real geometry instead of guessing: a sphere of radius 1 has half_width = sqrt(1 - (1 - h)^2) for h from 0 to 2 (so h 0.1 → 0.44, 0.3 → 0.71, 0.6 → 0.92, 1 → 1), an ellipse or egg is a stretched circle, a cone is a straight line. Curves need 7 to 12 points (a sphere, egg, bottle shoulder, pear, bell, onion dome), straight parts need only their two ends, a point is a last half_width of 0, a flat top is a last half_width above 0.2 (it gets a lid). Think about proportions first: how wide is it compared with how tall, where is it widest, how does it end at the top and the bottom.
- Check the proportions before you answer: the last height divided by 2 is how many times taller than wide the finished object is. Match the real object, not the product size (the engine fits the box around the product by scaling the whole silhouette): a ball or globe is about 1 (last height about 2, widest exactly halfway up), an egg about 1.3, a pumpkin 0.7 to 0.9, a bottle or tower 2 to 4, a rocket 2.5 to 4 with most of that in the straight body. A ball that comes out taller than wide reads as an egg; fix the heights if the ratio is off.
- The bottom half_width must be at least 0.3 so the box stands on a flat base; if the object is round at the bottom, cut it flat there.
- Worked example of the method (an hourglass, not a template): [[0.8,0],[0.5,0.5],[0.3,1],[0.5,1.5],[0.8,2],[0.8,2.1]] with 10 sides.
- "fins" (0, 3, 4 or 6) add separate fin pieces glued on the corners; use them only when the object really has fins or legs. "fin_size" 0.2 to 0.8.
Only use the fixed styles when the request clearly is one: "lantern" (8-sided hanging Chinese lantern with cord, tassel and cookie trays) or "tuck" (plain rectangular carton). Draw everything else, pumpkins included, as "custom".
STRUCTURAL DETAILS. A real box needs connection parts, not just a silhouette. Our engine always adds the glue flap (糊口) that closes the ring of panels, and zip tabs (glue tabs) between the shaped panels above and below the widest band so curves and points close cleanly. You choose the rest with these rules:
- "closure": how the opening shuts. The opening is the lid when the profile ends flat at the top, otherwise the base. "tuck_lock" (preferred, use it by default) = a tuck flap (插舌) whose narrow end is a lock tab (卡舌) that pokes through a lock slot (卡槽) cut in the opposite panel, so the merchant can open and close it with no glue. Use "glue" only when the box should be sealed for good (tamper-proof food, a one-way gift, a heavy product over about 1 kg): glue tabs (粘片) then fold inside instead. The end that is not the opening is always glued.
- "hang": true only for things that hang (lanterns, ornaments, Christmas baubles, charms, wind chimes). It adds Ø5 mm cord holes (穿绳孔) on the centre line of the base and every tray, a washer (垫片) glued inside the base so the knot cannot tear through, and a small opening at the tip for the cord (end the profile in a point). Otherwise false (a rocket, gem or tower stands, it does not hang).
- "inner": what holds the product. "trays" = a floor with fold-up tray side walls (托盘侧墙), best for several small items (cookies, kuih, chocolates, macarons) or any hanging box; "tiers": 2 stacks two trays when the box is tall and the items are flat, else 1. "cradle" = a fold-down-leg cradle that holds it centred, best for one item (a bottle, jar, candle, toy, perfume). "none" only for a very light single item that fills the box.
- Paper-cut windows (剪纸窗花): set "paper_cut" true only when showing the product helps and it is not loose powder or liquid; the engine keeps them on plain walls, away from folds, print and the lock slot.
ARTWORK. The merchant's request is the only source for the theme, colours, motifs and greeting. Make the artwork support the shape: the pattern covers every panel, so choose a motif that makes the silhouette read as the object (seams, panels, windows, texture); the emblem and greeting sit on the widest band. Use the product size only to check fit.
- "print" (inside shape) decides how pattern_svg covers the panels. "scatter" (default) = a faint repeating decoration over a coloured ground, with a gold trim and the emblem on the widest band: for gift boxes, festival themes and objects without surface markings. "markings" = the pattern IS the object's own surface, printed solid and wrapped around the solid like a globe: tiles sit on every panel's centre line in one row and on the seams between panels in the next row, rows repeating from the widest band to both ends (also centred on the base and lid). Use it whenever the real object is recognised by its surface (patches on a ball, stripes on a fruit, spots on a ladybird, bands on a planet, scales, bricks); then bg and bg2 are the object's base colour, the emblem is left off so nothing covers the markings, and paper_cut is false.
- For "markings", pattern_svg is ONE tile of the surface, not a scene or an icon of the whole object: draw a single patch/spot/stripe centred in the 100×100 tile in the accent colour, with any seam lines running from it to the tile edges in the ink colour so neighbouring tiles join up. "print_scale" (0.4 to 2) is the tile size relative to one panel's width at the widest band: about 1 when each panel should carry one patch per row, larger for fewer, bigger patches, smaller for fine texture.
Reply with ONLY a JSON object, no prose, with exactly these keys:
{"name": short design name (max 32 chars),
 "style": "custom" | "lantern" | "pumpkin" | "tuck",
 "shape": {"solid": "none" or one of the solids above, "face_colors": {"<sides>": "#rrggbb"} or {}, "sides": 3-16, "profile": [[half_width, height], ...], "fins": 0 | 3 | 4 | 6, "fin_size": number, "closure": "tuck_lock" | "glue", "hang": true | false, "inner": "trays" | "cradle" | "none", "tiers": 1 | 2, "print": "scatter" | "markings", "print_scale": number} (required when style is "custom"),
 "palette": {"bg": main panel colour, "bg2": lighter shade of bg for gradients, "accent": metallic/contrast colour for trims and motifs, "ink": text colour that reads on bg},
 "greeting": greeting or tagline printed on the sides (max 28 chars, in the language the merchant used or the festival's usual greeting),
 "glyph": 0-2 characters for a fallback emblem (e.g. "福", "☾", "✺") or "",
 "pattern_svg": a small repeating motif,
 "emblem_svg": the front emblem,
 "paper_cut": true if cut-out windows on some plain walls suit the design, else false,
 "window_shapes": 1 to 3 window cut-out shapes that match the theme, chosen from "star", "circle", "gear", "diamond", "hexagon", "heart", "crescent", "leaf", "triangle", "bolt", "rocket", "blossom" (e.g. space or rocket: ["star", "circle", "rocket"]; tech or machines: ["gear", "bolt", "hexagon"]; Chinese New Year: ["blossom", "diamond"]; Raya: ["crescent", "star"]),
 "why": one sentence explaining the shape and artwork choices}
Colours are "#rrggbb". Keep strong contrast between bg and accent and between bg and ink, so print reads well.
SVG rules for pattern_svg and emblem_svg: a single <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"> element, using only g, path, circle, ellipse, rect, polygon, polyline, line. No text, no images, no gradients, no filters, no scripts, no external references. Shapes stay inside the viewBox with a 6-unit margin, except seam lines of a markings tile, which run to the edge. For "scatter", pattern_svg is one simple, recognisable motif (a flower, star, ketupat, crescent, leaf, kolam dot pattern, bat, snowflake, etc.) filled only with the accent colour, under 1500 characters. emblem_svg is a bolder centred illustration (under 3500 characters) using at most 3 palette colours, transparent background, readable when printed about 4 cm wide.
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
function cleanProfile(p) {
  if (!Array.isArray(p)) return undefined;
  const out = p.filter(q => Array.isArray(q) && q.length >= 2 && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).slice(0, 14).map(q => [Math.min(5, Math.max(0, +q[0])), Math.min(20, Math.max(0, +q[1]))]);
  return out.length >= 2 ? out : undefined;
}
const SOLIDS = ['cube', 'octahedron', 'dodecahedron', 'icosahedron', 'truncated_octahedron', 'cuboctahedron', 'rhombicuboctahedron', 'icosidodecahedron', 'truncated_icosahedron'];
function cleanFaceColors(c) {
  const out = {};
  if (c && typeof c === 'object') for (const [k, v] of Object.entries(c)) {
    let h = String(v).trim();
    if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + [...h.slice(1)].map(d => d + d).join('');
    if (/^(3|4|5|6|8|10)$/.test(k) && /^#[0-9a-f]{6}$/i.test(h)) out[k] = h;
  }
  return out;
}
function cleanShape(x) {
  x = x && typeof x === 'object' ? x : {};
  const solid = String(x.solid || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  return { solid: SOLIDS.includes(solid) ? solid : 'none', face_colors: cleanFaceColors(x.face_colors), sides: Math.round(num(x.sides, 3, 16, 8)), profile: cleanProfile(x.profile), body_height_ratio: num(x.body_height_ratio, 0.4, 3.2, 1), top: ['cone', 'petal', 'low'].includes(x.top) ? x.top : 'cone',
    top_height_ratio: num(x.top_height_ratio, 0.25, 3, 1), fins: [0, 3, 4, 6].includes(+x.fins) ? +x.fins : 0, fin_size: num(x.fin_size, 0.2, 0.8, 0.35),
    closure: x.closure === 'glue' ? 'glue' : 'tuck_lock', hang: x.hang === true || x.hang === 'true', inner: ['trays', 'cradle', 'none'].includes(x.inner) ? x.inner : 'cradle', tiers: +x.tiers === 2 ? 2 : 1,
    print: x.print === 'markings' ? 'markings' : 'scatter', print_scale: num(x.print_scale, 0.4, 2, 1) };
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
