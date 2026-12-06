/* ===== site additions: downloads, Hi3D product model, Hi3D showcase ===== */
let hideCookies=false;
const P3={raw:null,obj:null,shown:false};
function onFold(p){if(P3.obj)P3.obj.visible=$('prodshow').checked&&p>.5}
window.__afterBuild=()=>fitProduct();
function say(id,t){$(id).textContent=t}
function dl(name,data,type){const b=data instanceof Blob?data:new Blob([data],{type});const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function fname(ext){const slug=($('brand').value||'box').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'box';return `${slug}-${G.kind}-${$('theme').value}-${G.SW.toFixed(0)}x${G.SH.toFixed(0)}mm.${ext}`}
const loadJS=src=>new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('load '+src));document.head.appendChild(s)});
$('dlsvg').onclick=()=>{dl(fname('svg'),svgExport,'image/svg+xml');say('copymsg','SVG saved at true size in mm: open it in Illustrator or Inkscape.')};
$('dldxf').onclick=()=>{dl(fname('dxf'),dxfOf(G),'application/dxf');say('copymsg','DXF saved: CUT and CREASE layers in mm, for the cutting table.')};
$('dlpng').onclick=()=>{if(!ready){say('copymsg','3D preview is not available on this device.');return}renderer.render(scene,camera);renderer.domElement.toBlob(b=>{dl(fname('png').replace('.png','-3d.png'),b);say('copymsg','3D picture saved.')},'image/png')};
$('dlpdf').onclick=async()=>{const btn=$('dlpdf');btn.disabled=true;say('copymsg','Making the PDF…');
  try{await loadJS('vendor/jspdf.umd.min.js');await loadJS('vendor/svg2pdf.umd.min.js');
    const el=new DOMParser().parseFromString(svgExport,'image/svg+xml').documentElement,vb=el.getAttribute('viewBox').split(/\s+/).map(Number),w=vb[2],h=vb[3];
    const doc=new window.jspdf.jsPDF({unit:'mm',format:[w,h],orientation:w>h?'landscape':'portrait',compress:true});
    const host=document.createElement('div');host.style.cssText='position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:hidden';host.appendChild(el);document.body.appendChild(host);
    try{await doc.svg(el,{x:0,y:0,width:w,height:h})}finally{host.remove()}
    doc.setProperties({title:'Dieline '+fname(''),creator:'BoxFold AI'});dl(fname('pdf'),doc.output('blob'));say('copymsg',`PDF saved, ${w.toFixed(0)} × ${h.toFixed(0)} mm page at 100%. Print with no scaling.`)}
  catch(e){console.error(e);say('copymsg','PDF could not be made here. Use the SVG instead.')}
  btn.disabled=false};

/* ---- product model inside the box ---- */
function fitProduct(){
  if(!P3.raw||!scene)return;
  if(P3.obj)scene.remove(P3.obj);
  const num=id=>Math.min(400,Math.max(15,+$(id).value||15)),L=num('L'),W=num('W'),H=num('H');
  const box=new THREE.Box3().setFromObject(P3.raw),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
  const s=Math.min(L/size.x,H/size.y,W/size.z);
  const inner=new THREE.Group();inner.add(P3.raw);P3.raw.position.set(-c.x,-c.y,-c.z);inner.scale.setScalar(s);
  const g=new THREE.Group();g.add(inner);scene.add(g);P3.obj=g;
  hideCookies=true;cookies.forEach(m=>m.visible=false);
  onFold(cur);
}
function useModel(gltf,label){
  const m=gltf.scene;m.traverse(o=>{if(o.isMesh){o.renderOrder=-1;if(o.material){o.material.side=THREE.DoubleSide}}});
  P3.raw=m;$('prodlbl').hidden=false;$('prodshow').checked=true;
  if(cur<.999){setFold(1)}
  if(!$('xray').checked){$('xray').checked=true;setXray()}
  fitProduct();say('h3msg',label);
}
$('prodshow').onchange=()=>{onFold(cur);if($('prodshow').checked&&!$('xray').checked){$('xray').checked=true;setXray()}};
function loadGLB(url,label){return new Promise((ok,no)=>{if(!THREE.GLTFLoader){no(new Error('no loader'));return}new THREE.GLTFLoader().load(url,g=>{useModel(g,label);ok()},undefined,no)})}

/* ---- Hi3D: photo to 3D ---- */
let photo=null;
$('photo').onchange=()=>{const f=$('photo').files[0];if(!f)return;photo=f;const t=$('thumb');t.src=URL.createObjectURL(f);t.hidden=false;$('make3d').disabled=false;say('h3msg','Photo ready. Plain background, product filling the frame works best.')};
async function shrink(file,max=1024){const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.9))}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
$('make3d').onclick=async()=>{if(!photo)return;const btn=$('make3d');btn.disabled=true;
  try{say('h3msg','Sending your photo to Hi3D…');const body=await shrink(photo);
    let r=await fetch('/api/hi3d',{method:'POST',headers:{'content-type':'image/jpeg'},body});let j=await r.json().catch(()=>({}));
    if(r.status===501){say('h3msg','Live Hi3D is not switched on for this site yet.'+($('sample3d').hidden?'':' Try the sample model instead.'));btn.disabled=false;return}
    if(!r.ok)throw new Error(j.error||('HTTP '+r.status));
    const id=j.id,t0=Date.now();
    for(;;){await sleep(4000);const el=Math.round((Date.now()-t0)/1000);
      r=await fetch('/api/hi3d?id='+encodeURIComponent(id));j=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(j.error||('HTTP '+r.status));
      if(j.state==='success'){say('h3msg','Model ready, loading it into the box…');await loadGLB('/api/hi3d?id='+encodeURIComponent(id)+'&file=glb',`Hi3D model ready after ${Math.floor(el/60)}:${String(el%60).padStart(2,'0')}, scaled to your size and placed inside the box.`);break}
      if(j.state==='failed')throw new Error('Hi3D could not model this photo. Try a clearer photo on a plain background.');
      say('h3msg',`Hi3D is modelling your product (${j.state||'queued'}), ${Math.floor(el/60)}:${String(el%60).padStart(2,'0')}. This usually takes a few minutes.`);
      if(el>900)throw new Error('Hi3D is taking too long. Please try again later.')}
  }catch(e){console.error(e);say('h3msg',e.message||'Something went wrong.')}
  btn.disabled=false};
fetch('models/product-sample.glb',{method:'HEAD'}).then(r=>{if(r.ok&&/model|octet/.test(r.headers.get('content-type')||''))$('sample3d').hidden=false}).catch(()=>{});
$('sample3d').onclick=()=>{say('h3msg','Loading the sample Hi3D model…');loadGLB('models/product-sample.glb','Sample product made with Hi3D, scaled to your size and placed inside the box.').catch(()=>say('h3msg','Sample model could not load.'))};

/* ---- Hi3D showcase viewer ---- */
(function(){const host=$('h3view');if(!host)return;let started=false;
  const start=()=>{if(started||!window.THREE||!THREE.GLTFLoader)return;started=true;
    const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.outputEncoding=THREE.sRGBEncoding;
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,50);cam.position.set(1.4,.5,2.4);
    sc.add(new THREE.HemisphereLight(0xffffff,0x8a8070,1));const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(2,3,3);sc.add(d);
    const ctl=new THREE.OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.autoRotate=!matchMedia('(prefers-reduced-motion: reduce)').matches;ctl.autoRotateSpeed=1.2;ctl.enableZoom=false;
    new THREE.GLTFLoader().load('models/lantern-hi3d.glb',g=>{const m=g.scene,b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3());m.position.sub(c);sc.add(m);host.prepend(r.domElement);$('h3poster').hidden=true},undefined,e=>console.warn('showcase model',e));
    const ro=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()});ro.observe(host);
    let vis=true;new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(host);
    (function loop(){requestAnimationFrame(loop);if(!vis)return;ctl.update();r.render(sc,cam)})()};
  new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();start()}},{rootMargin:'300px'}).observe(host);
})();

/* ---- AI design from the merchant's own words ---- */
const EXAMPLES=[
  ['Raya kuih','Hari Raya kuih raya box, emerald green with gold songket lines and ketupat'],
  ['Mid-Autumn','Mid-Autumn mooncake gift, midnight blue sky, full moon and jade rabbits'],
  ['Deepavali','Deepavali murukku box, magenta and marigold with a kolam dot pattern'],
  ['Gawai','Hari Gawai rice cookie box, earthy red and paddy gold, hornbill'],
  ['Minimal','Minimal matcha cookie box, sage green and cream, small leaf motif']];
EXAMPLES.forEach(([t,p])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.title=p;b.onclick=()=>{$('dprompt').value=p;makeDesign()};$('dchips').appendChild(b)});
const designCache=new Map();
function svgImg(s,px){return new Promise(ok=>{if(!s)return ok(null);
  try{const d=new DOMParser().parseFromString(s,'image/svg+xml'),el=d.documentElement;if(el.nodeName!=='svg'||d.querySelector('parsererror'))return ok(null);
    if(!el.getAttribute('viewBox'))el.setAttribute('viewBox','0 0 100 100');el.setAttribute('width',px);el.setAttribute('height',px);
    const im=new Image();im.onerror=()=>ok(null);
    im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.drawImage(im,0,0,px,px);x.getImageData(0,0,1,1);ok(c)}catch(e){ok(null)}};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(el))}catch(e){ok(null)}})}
let lastAI=null;
async function applyDesign(d){lastAI=d;
  const [pi,ei]=await Promise.all([svgImg(d.pattern_svg,256),svgImg(d.emblem_svg,512)]),p=d.palette;
  THEMES.ai={bg:p.bg,bg2:p.bg2,gold:p.accent,ink:p.ink,greet:d.greeting||d.name,motif:'custom',glyph:d.glyph||'',patternImg:pi,emblemImg:ei,windows:(d.window_shapes||[]).filter(x=>WIN_SHAPES.includes(x))};
  const o=$('aiopt');o.hidden=false;o.textContent='AI: '+d.name;$('theme').value='ai';if(d.style==='custom'){customSpec=d.shape||{};const co=$('customopt');co.hidden=false;co.textContent='AI shape: '+(d.name||'custom')}$('style').value=d.style;
  $('pcut').checked=!!d.paper_cut;
  rebuild(true);
  const m=$('dmsg');m.textContent='';const card=document.createElement('div');card.className='dcard2';
  if(ei){const im=document.createElement('img');im.alt='';im.src=ei.toDataURL('image/png');card.appendChild(im)}
  const tx=document.createElement('div'),h=document.createElement('b');h.textContent=d.name+' ';tx.appendChild(h);
  [p.bg,p.bg2,p.accent,p.ink].forEach(col=>{const s=document.createElement('span');s.className='sw';s.style.background=col;s.title=col;tx.appendChild(s)});
  const w=document.createElement('div');w.textContent=d.why||'';tx.appendChild(w);
  const st={lantern:'Chinese lantern',pumpkin:'8-sided petal box',tuck:'reverse tuck end box'}[d.style]||G.shape||'custom shape';
  const f=document.createElement('small');f.textContent=`Structure: ${st}. The dieline stays print-ready; board and inner parts are below.`;tx.appendChild(f);
  if(d.modelName||d.model){const mm=document.createElement('small');mm.textContent=`Made by ${d.modelName||d.model}${d.secs?` in ${d.secs} s`:''}.`;tx.appendChild(mm)}
  card.appendChild(tx);m.appendChild(card);
}
async function makeDesign(){
  const prompt=$('dprompt').value.trim(),btn=$('dgo');
  if(prompt.length<3){say('dmsg','Describe your box in a few words first, or tap an example.');$('dprompt').focus();return}
  const num=id=>Math.min(400,Math.max(15,+$(id).value||15)),body={prompt,L:num('L'),W:num('W'),H:num('H'),model:$('dmodel').value||undefined};
  const key=JSON.stringify(body);if(designCache.has(key))return applyDesign(designCache.get(key));
  btn.disabled=true;btn.textContent='Designing…';const t0=Date.now();
  const tick=setInterval(()=>say('dmsg',`The AI is choosing a structure, colours and motifs for your box… ${Math.round((Date.now()-t0)/1000)} s`),1000);
  say('dmsg','The AI is choosing a structure, colours and motifs for your box…');
  try{const r=await fetch('/api/design',{method:'POST',headers:{'content-type':'application/json'},body:key});const j=await r.json().catch(()=>({}));
    clearInterval(tick);
    if(r.status===501||r.status===404||r.status===405)throw new Error('AI design is not switched on for this site yet. Pick a preset below.');
    if(r.status===402&&j.needsCredit){markCredit(j.model);throw new Error(j.error)}
    if(!r.ok)throw new Error(j.error||'Could not make a design. Please try again.');
    j.secs=Math.round((Date.now()-t0)/1000);
    designCache.set(key,j);await applyDesign(j)}
  catch(e){clearInterval(tick);console.error(e);say('dmsg',e.message||'Could not make a design. Please try again.')}
  btn.disabled=false;btn.textContent='Generate design'}
$('dgo').onclick=makeDesign;
$('dprompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();makeDesign()}});

/* ---- AI and preset are separate modes ---- */
const preset={style:$('style').value,theme:$('theme').value};
$('style').addEventListener('input',()=>{preset.style=$('style').value});
$('theme').addEventListener('input',()=>{if($('theme').value!=='ai')preset.theme=$('theme').value});
function setMode(ai){$('tabai').setAttribute('aria-selected',ai);$('tabpre').setAttribute('aria-selected',!ai);$('paneai').hidden=!ai;$('panepre').hidden=ai;
  if(ai){if(lastAI)applyDesign(lastAI)}
  else{$('style').value=preset.style;$('theme').value=preset.theme;rebuild(true)}}
$('tabai').onclick=()=>setMode(true);$('tabpre').onclick=()=>setMode(false);

/* ---- AI model picker: every language model in the live AI Gateway catalog ---- */
const fmtCost=c=>c<=0?'free':c<.001?'<0.1¢':c<.01?`${(c*100).toFixed(1)}¢`:`${(c*100).toFixed(0)}¢`;
function markCredit(id){const o=[...$('dmodel').options].find(x=>x.value===id);if(o&&!/needs paid credit/.test(o.textContent))o.textContent+=' · needs paid credit'}
fetch('/api/design?models').then(r=>r.ok?r.json():null).then(j=>{if(!j||!j.models)return;
  const sel=$('dmodel');sel.textContent='';const groups={};
  const add=(g,m)=>{if(!groups[g]){groups[g]=document.createElement('optgroup');groups[g].label=g}const o=document.createElement('option');o.value=m.id;
    o.textContent=`${m.name}${m.id===j.default?' (default)':''} · ${m.free?'free':'~'+fmtCost(m.cost)+' per design'}${m.needsCredit?' · needs paid credit':''}`;groups[g].appendChild(o)};
  j.models.filter(m=>m.free&&!m.needsCredit).forEach(m=>add('Free on this site',m));
  j.models.filter(m=>!(m.free&&!m.needsCredit)).sort((a,b)=>a.owner.localeCompare(b.owner)||a.cost-b.cost).forEach(m=>add(`${m.owner} (may need paid credit)`,m));
  Object.values(groups).forEach(g=>sel.appendChild(g));
  const saved=localStorage.getItem('dmodel');sel.value=saved&&j.models.some(m=>m.id===saved)?saved:j.default;
  $('dmhint').textContent=`${j.models.length} models from Vercel AI Gateway. Same prompt, different model: compare them. Free ones run on this site's free credit; the rest show their rough cost and need paid credit.`;
}).catch(()=>{});
$('dmodel').onchange=()=>localStorage.setItem('dmodel',$('dmodel').value);
