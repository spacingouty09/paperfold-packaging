# BoxFold AI: festive packaging that folds from one sheet

BoxFold AI lets a small seller type their product's size, **describe the box they want in their own words** (any festival, any style), and get:

- a **true-size dieline** (cut, crease, glue and artwork layers) as **PDF, SVG and DXF**, ready for a print shop or cutting table;
- a **3D preview** that folds the sheet up step by step, with a "see inside" view of the inner trays, liners and supports;
- their **own product inside the box**, modelled by **Hi3D** from one photo and scaled to the size they typed, to check the fit before printing.

Built for the ATOX × TAMAPUSC Malaysia AI & MVP Hackathon 2026 (Hi3D special track; SMEs & cross-border commerce).

## The problem

Small Malaysian sellers (kuih, cookies, gifts) need festive packaging for Chinese New Year, Hari Raya, Deepavali and Christmas. Custom boxes need a structural designer to draw a dieline, and stock boxes rarely fit the product. BoxFold AI turns product size into a cuttable one-sheet design with festival artwork in a few seconds.

## Where AI is used

| Stage | What | Tool |
|---|---|---|
| Design from a prompt | The seller describes the box ("Mid-Autumn mooncake gift, midnight blue, jade rabbits"). The model picks the box structure that suits the product size, a print-safe palette, a greeting and original vector motifs (pattern and emblem as SVG). The folding engine then lays that artwork onto the true-size dieline, so the AI never draws cut lines | Qwen 4 35B (free tier) via Vercel AI Gateway; Claude Sonnet 5.5 with paid credit (`api/design.js`) |
| Product modelling | The seller's product photo becomes a textured 3D model (GLB), scaled to the typed size and placed inside the folded box | Hi3D image-to-3D API (`api/hi3d.js`) |
| Showcase / proof | Our lantern box design, rendered once, turned into a 3D model by Hi3D v3.0 Quality: [model page](https://www.hi3d.ai/3d-model/9d8c86c0cf1d44b782b95429c746fde0) | Hi3D (via the Hi3D MCP in Claude Code) |
| Building | Geometry engine, fold animation and site written with Claude Code | Claude |

## Box styles

- **Chinese lantern** (8 sides) with two fold-up cookie trays, cord holes, washer, tuck and lock tab, and paper-cut (剪纸) windows.
- **Pumpkin** (8 sides) with petal top, cradle and wall liner.
- **Reverse tuck end** carton with cradle and dividers.

All parts of a style come from one sheet. Board thickness (350 gsm card, E-flute, B-flute) is allowed for, so the inside size stays the same.

## How it works

- `public/index.html`: the whole app. Geometry is computed in millimetres; every crease is a hinge, so the same data draws the flat SVG and drives the three.js fold.
- `api/design.js`: a Vercel function that sends the seller's prompt and product size to the model through Vercel AI Gateway (authenticated with the deployment's OIDC token, so no API key is stored). It returns a design spec as JSON. The SVG motifs are checked against an allow-list of shape elements (no scripts, links, text or images) before they reach the browser, and colours must be `#rrggbb`. The browser rasterises them and paints them onto the lantern, pumpkin or tuck box artwork. The five festival presets stay available.
- `api/hi3d.js`: a Vercel function that holds the Hi3D API keys server-side. `POST /api/hi3d` (image body) submits an image-to-3D task; `GET /api/hi3d?id=` polls it; `GET /api/hi3d?id=&file=glb` streams the finished model.
- `tools/`: the prototype source and the build script that produces `public/index.html`.

### Environment variables (Vercel)

| Name | Purpose |
|---|---|
| `HI3D_ACCESS_KEY`, `HI3D_SECRET_KEY` | Hi3D platform API keys (platform.hi3d.ai). Without them, live photo-to-3D is switched off. |
| `HI3D_MODEL`, `HI3D_RESOLUTION` | Defaults `hitem3dv2.1` and `1536fast` (25 credits per run). `hi3dv3.0` + `2048quality` is 45 credits. |
| `HI3D_FACE` | Target face count, default 150000. |
| `HI3D_MAX_PER_IP` | Runs per visitor per hour (per server instance), default 3. |
| `DEMO_CODE` | Optional: require this code in the `x-demo-code` header. |
| `AI_GATEWAY_MODEL` | Model for prompt-to-design, default `alibaba/qwen4-35b-a3b` (covered by the AI Gateway free tier). `anthropic/claude-sonnet-5.5` gives richer motifs, about 3 US cents per design, and needs paid AI Gateway credit. |
| (model picker) | The design box lists every language model in the live AI Gateway catalog (`GET /api/design?models`), cheapest first, so models can be compared on the same prompt. The server only accepts models from that catalog. Models the gateway refuses on the free tier are marked "needs paid credit". |
| `AI_GATEWAY_API_KEY` | Only needed outside Vercel; on Vercel the OIDC token is used. |
| `DESIGN_MAX_PER_IP` | Designs per visitor per hour (per server instance), default 20. |

## Testing so far

- Pumpkin crease pattern checked in Rabbit Ear (`graph.validate`, no errors) and Origami Simulator (folds to 100% with near-zero strain).
- DXF output checked with ezdxf (audit clean).
- PDF export checked: page size equals the sheet at 100% scale.

## Limitations and next steps

- Dielines are prototypes: test-cut a sample before a print run. Petal locks and rounded die corners are not drawn yet.
- AI artwork is limited to a palette, a repeating motif, an emblem and a greeting placed by fixed layout rules; next step is per-panel layouts and the seller's own logo.
- More box styles (pillow, gable, ketupat, pelita).

## Credits and licences

- three.js r128 (MIT), jsPDF (MIT), svg2pdf.js (MIT), vendored in `public/vendor/`.
- Archivo font (SIL OFL) from Google Fonts.
- 3D models generated with Hi3D (hi3d.ai).
