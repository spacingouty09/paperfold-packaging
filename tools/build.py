import re,io
src=open('tools/prototype.html').read().split('\n')
style='\n'.join(src[5:69])   # inside <style> lines 6..69
script='\n'.join(src[163:619])
head=open('tools/parts/head.html').read(); body=open('tools/parts/body.html').read(); extra=open('tools/parts/custom.js').read()+'\n'+open('tools/parts/poly.js').read()+'\n'+open('tools/parts/extra.js').read(); css=open('tools/parts/extra.css').read()
# wiring changes
import re as _r
script='\n'.join(l for l in script.split('\n') if not l.startswith("$('copydxf').onclick"))
script=script.replace("$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(svgExport);$('copymsg').textContent='SVG copied, at true size in mm. Paste into a .svg file or Illustrator.'}catch(e){$('copymsg').textContent='Copy was blocked here. Select the drawing and use your browser to save it.'}};","")
script=script.replace("init3D();\n(document.fonts","window.__app={get G(){return G},get svg(){return svgExport},dxfOf,setFold,get cur(){return cur},get scene(){return scene},get root(){return root},get cookies(){return cookies},get ready(){return ready},get camera(){return camera},get renderer(){return renderer},get controls(){return controls},rebuild};\n"+extra+"\ninit3D();\n(document.fonts")
script=script.replace("  build3D(cv,resetCam);\n}","  build3D(cv,resetCam);window.__afterBuild&&window.__afterBuild();\n}")
script=script.replace('`width="${G.SW.toFixed(2)}mm" height="${G.SH.toFixed(2)}mm"`','`width="${(G.SW+2*pad).toFixed(2)}mm" height="${(G.SH+2*pad).toFixed(2)}mm"`')
script=script.replace('cookies.forEach(m=>m.visible=p*n-2>.3)','cookies.forEach(m=>m.visible=p*n-2>.3&&!hideCookies);onFold(p)')
# AI theme: custom pattern and emblem images
old_m="function motif(c,th,x,y,r,a){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=th.gold;c.strokeStyle=th.gold;c.lineWidth=r*.12;\n  if(th.motif==='blossom')"
new_m="function motif(c,th,x,y,r,a){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=th.gold;c.strokeStyle=th.gold;c.lineWidth=r*.12;\n  if(th.motif==='custom'){c.rotate(-a);if(th.patternImg)c.drawImage(th.patternImg,-r,-r,2*r,2*r);else{c.beginPath();c.arc(0,0,r*.3,0,7);c.fill()}}\n  else if(th.motif==='blossom')"
assert old_m in script; script=script.replace(old_m,new_m)
old_e="function emblem(c,th,x,y,r){c.save();c.translate(x,y);"
new_e=old_e+"if(th.emblemImg){c.fillStyle=th.gold;c.beginPath();c.arc(0,0,r*.95,0,7);c.fill();c.fillStyle=th.bg;c.beginPath();c.arc(0,0,r*.86,0,7);c.fill();c.save();c.beginPath();c.arc(0,0,r*.86,0,7);c.clip();c.drawImage(th.emblemImg,-r*.8,-r*.8,r*1.6,r*1.6);c.restore();c.restore();return}"
assert old_e in script; script=script.replace(old_e,new_e)
# custom AI shapes
R2=[("o.position.lerpVectors(d.flat,d.to,t1);o.position.y=t<.6?lerp(d.flat.y,top,t1):lerp(top,d.to.y,t2);",
  "if(f.up){const hi=d.to.clone().addScaledVector(new THREE.Vector3(...f.up),G.clear);if(t<.6)o.position.lerpVectors(d.flat,hi,t1);else o.position.lerpVectors(hi,d.to,t2)}else{o.position.lerpVectors(d.flat,d.to,t1);o.position.y=t<.6?lerp(d.flat.y,top,t1):lerp(top,d.to.y,t2)}"),
 ("  root.position.set(-lerp(G.fl[0],G.fc[0],e),-lerp(G.fl[1],G.fc[1],e),-lerp(G.fl[2],G.fc[2],e));",
  "  root.position.set(-lerp(G.fl[0],G.fc[0],e),-lerp(G.fl[1],G.fc[1],e),-lerp(G.fl[2],G.fc[2],e));\n  if(G.q3){const r=G.q3,q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(r[0][0],r[0][1],r[0][2],0,r[1][0],r[1][1],r[1][2],0,r[2][0],r[2][1],r[2][2],0,0,0,0,1)),qe=new THREE.Quaternion().slerp(q,e);root.quaternion.copy(qe);root.position.applyQuaternion(qe)}else root.quaternion.set(0,0,0,1);"),
 ("G=pk?geomPumpkin(","G=sty==='custom'?geomCustom(L,W,H,sup,tb,$('pcut').checked,customSpec||{}):pk?geomPumpkin("),
 ("const cv=(pk?paintPumpkin:ln?paintLantern:paint)(","const cv=(sty==='custom'?paintCustom:pk?paintPumpkin:ln?paintLantern:paint)(")]
for a,b in R2:
    assert script.count(a)==1,a; script=script.replace(a,b)
a="function paperCut(cx,cy,w,h){"
assert script.count(a)==1; script=script.replace(a,a+"if($('theme').value==='ai'&&THEMES.ai&&THEMES.ai.windows&&THEMES.ai.windows.length)return themedCut(THEMES.ai.windows,cx,cy,w,h);")
# 3D flicker fix: (1) fit the depth range to the model every frame, (2) push glue tabs behind the wall they sit on
R3=[("ready=true;(function loop(){requestAnimationFrame(loop);controls.update();renderer.render(scene,camera)})();",
  "ready=true;(function loop(){requestAnimationFrame(loop);controls.update();fitDepth();renderer.render(scene,camera)})();"),
 ("const ins=p.insert!==undefined;inner.add(new THREE.Mesh(geo,ins?mOutI:mOut),new THREE.Mesh(geo,ins?mInI:mIn));",
  "const ins=p.insert!==undefined,back=p.glue||/^(glue|lglue|ftab|zt|zu|zd|bt|lt)/.test(p.id);inner.add(new THREE.Mesh(geo,back?glueM[0]:ins?mOutI:mOut),new THREE.Mesh(geo,back?glueM[1]:ins?mInI:mIn));"),
 ("  frees=[];root=new THREE.Group();scene.add(root);groups={};",
  "  const glueM=[mOut,mIn].map(m=>{const c=m.clone();c.polygonOffset=true;c.polygonOffsetFactor=2;c.polygonOffsetUnits=4;return c});mats.push(...glueM);\n  depthR=Math.max(Math.hypot(G.SW,G.SH),Math.hypot(...G.dim))*.6+50;\n  frees=[];root=new THREE.Group();scene.add(root);groups={};"),
]
for a,b in R3:
    assert script.count(a)==1,a[:60]; script=script.replace(a,b)
# structure details for AI custom shapes: callouts, details, hatched glue on all glue tabs
R4=[("  if(G.kind!=='lantern')return null;","  if(G.kind==='custom')return notesCustom(G);\n  if(G.kind!=='lantern')return null;"),
 ("G.P.filter(p=>/^(glue|bt|washer)/.test(p.id))","G.P.filter(p=>/^(glue|bt|lt|zt|zu|zd|ftab|washer)/.test(p.id))"),
 ("$('asm').innerHTML=NO?`<h3>How it goes together","$('asm').innerHTML=NO&&G.kind==='custom'?customAsm(G,NO):NO?`<h3>How it goes together")]
for a,b in R4:
    assert script.count(a)==1,a[:60]; script=script.replace(a,b)
script=script.replace("function build3D(cv,resetCam){","let depthR=1000;function fitDepth(){const d=camera.position.distanceTo(controls.target),n=Math.max(.5,d-depthR),f=d+depthR;if(Math.abs(camera.near-n)>.5||Math.abs(camera.far-f)>.5){camera.near=n;camera.far=f;camera.updateProjectionMatrix()}}\nfunction build3D(cv,resetCam){",1)
assert 'onFold(p)' in script
assert 'G.SW+2*pad' in script
assert "__afterBuild" in script and "__app" in script
out=head.replace('/*STYLE*/',style+'\n'+css)+body+'\n<script src="vendor/three.min.js"></script>\n<script src="vendor/OrbitControls.js"></script>\n<script src="vendor/GLTFLoader.js"></script>\n<script>\n'+script+'\n</script>\n</body>\n</html>\n'
open('public/index.html','w').write(out)
print(len(out))

# ---- Split: landing page (index.html, lantern demo) and the tool (make.html) ----
def cut(s, a, b=None):
    i = s.index(a); j = s.index(b, i) if b else len(s); return s[i:j]
nav_old = cut(body, '<header class="nav">', '<section class="band hero"')
hero_old = cut(body, '<section class="band hero"', '<section class="band app"')
app_sheet = cut(body, '<section class="band app"', '<section class="band hi3d"')
hi3d = cut(body, '<section class="band hi3d"', '<section class="band how"')
how = cut(body, '<section class="band how"', '<footer')
foot = cut(body, '<footer')
viewer = cut(hi3d, '<div class="h3view"', '\n    <div>')
assert viewer.strip().endswith('</div></div>')

nav_land = nav_old.replace('href="#top"', 'href="./"').replace(
    '<a href="#make">Make a box</a>', '<a href="make.html">Make your own</a>')
nav_make = nav_old.replace('href="#top"', 'href="./"').replace(
    '<a href="#make">Make a box</a><a href="#hi3d">Hi3D</a><a href="#how">How it works</a>',
    '<a href="./">Home</a><a href="./#hi3d">Hi3D</a><a href="./#how">How it works</a>')
assert nav_land != nav_old and nav_make != nav_old

hero_text = cut(hero_old, '<p class="eyebrow">', '\n</div></section>')
hero_text = hero_text.replace('<a class="cta" href="#make">Design my box</a>', '<a class="cta" href="make.html">Make your own box</a>')
assert 'make.html' in hero_text
hero_land = ('<section class="band hero land" id="top"><div class="wrap">\n<div class="ltext">\n  ' + hero_text +
             '\n</div>\n' + viewer.replace('Drag to turn', 'Our lantern box, modelled by Hi3D. Drag to turn') + '\n</div></section>\n\n')
hi3d_land = hi3d.replace(viewer, '').replace('<div class="h3grid">', '<div class="h3grid solo">')
cta_band = ('<section class="band ctaband"><div class="wrap">\n  <h2>Your product, your festival, your shape.</h2>\n'
            '  <p>Describe the box in your own words. Get a true-size dieline, a 3D fold-up and your product inside it.</p>\n'
            '  <div class="ctas"><a class="cta" href="make.html">Make your own box</a></div>\n</div></section>\n\n')
make_head = ('<section class="band mkhead" id="top"><div class="wrap">\n  <h1 class="mkt">Make your own box</h1>\n'
             '  <p class="lede">Type your product size, describe the box, then fold it in 3D and download a print-ready dieline.</p>\n</div></section>\n\n')

EMPTY_JS = r"""
(function(){const b=document.body,$=id=>document.getElementById(id),show=()=>{if(!b.classList.contains('empty'))return;b.classList.remove('empty');requestAnimationFrame(()=>window.__app.rebuild(true))};
  const ad=window.applyDesign;window.applyDesign=applyDesign=async function(d){b.classList.remove('empty');return ad(d)};
  $('tabpre').addEventListener('click',show);['style','theme'].forEach(id=>$(id).addEventListener('input',show));
  document.querySelector('.dlbar').addEventListener('click',e=>{if(b.classList.contains('empty')&&e.target.closest('button')){e.preventDefault();e.stopImmediatePropagation();$('copymsg').textContent='Make a design first, then download it.'}},true);
})();
"""
split_css = '''
/* landing vs tool pages */
.hero.land .h3view{width:100%;max-height:none;margin-top:24px}
.h3grid.solo{grid-template-columns:minmax(0,1fr);max-width:980px}
.ctaband{border-top:1px solid var(--line);text-align:center}
.ctaband h2{font-stretch:112%;font-weight:800;font-size:clamp(24px,3vw,34px);margin:0 0 10px;line-height:1.1}
.ctaband .ctas{justify-content:center}
.mkhead{padding-block:22px 6px}
.mkhead .mkt{font-stretch:112%;font-weight:800;font-size:clamp(26px,3vw,38px);margin:0 0 6px;line-height:1.1}
.mkhead .lede{margin:0;max-width:70ch}
.case .ctl{display:none}
.case .top{grid-template-columns:minmax(0,1fr)!important}
.casehead{border-top:1px solid var(--line);padding-bottom:0}
.casehead h2{font-stretch:112%;font-weight:800;font-size:clamp(24px,3vw,34px);margin:0 0 10px;line-height:1.1}
.casehead .lede{max-width:80ch}
.casehead a{color:var(--crease)}
.estate{display:none}
body.empty .estate{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:24px;color:var(--mute)}
body.empty .estate b{color:var(--ink);font-size:20px}
body.empty .stage canvas,body.empty .stage .steps,body.empty .stage .hud,body.empty .stage .msg,body.empty .dlbar,body.empty .band.sheet{display:none!important}
@media(min-width:821px){
  .case .right{position:relative;top:auto;height:min(720px,80vh)}
  .hero.land .wrap{align-items:center}
  .hero.land h1{margin-bottom:18px}
  .hero.land .h3view{margin-top:0;aspect-ratio:1/1;max-height:min(620px,72vh)}
}
'''

case_head = ('<section class="band casehead" id="case"><div class="wrap">\n  <p class="eyebrow">Case study</p>\n'
             '  <h2>CNY lantern box: what you get</h2>\n'
             '  <p class="lede">An 8-sided Chinese New Year lantern for 12 cookies, 90 × 90 × 70 mm. Fold it below, turn it, look inside, then scroll for the true-size dieline, how it goes together and the files a print shop needs. <a href="make.html">Make your own box</a> to get the same for your product.</p>\n'
             '</div></section>\n\n')
case_app = app_sheet.replace('<section class="band app" id="make">', '<section class="band app case">', 1)
assert case_app != app_sheet
land_body = nav_land + '\n' + hero_land + case_head + case_app + hi3d_land + how + cta_band + foot
landing = out.replace(body, land_body).replace('</style>', split_css + '</style>', 1)
assert landing != out
make = out.replace(body, nav_make + '\n' + make_head + app_sheet + foot)
assert make != out
make = make.replace('</style>', split_css + '</style>', 1)
make = make.replace('<title>BoxFold AI: festive packaging that folds from one sheet</title>', '<title>Make your own box · BoxFold AI</title>')
make = make.replace('<body>', '<body class="empty">', 1)
make = make.replace('<div class="msg" id="msg">', '<div class="estate" id="estate"><b>No box yet</b><span>Describe your box and press Generate design, or pick a preset.</span></div>\n      <div class="msg" id="msg">', 1)
make = make.replace('<input id="brand" value="Rumah Kuih Aminah"', '<input id="brand" value="" placeholder="Your brand"', 1)
make = make.replace('<input id="prod" value="Lucky cookies, 12 pcs"', '<input id="prod" value="" placeholder="Your product line"', 1)
assert 'class="empty"' in make and 'id="estate"' in make and 'placeholder="Your brand"' in make
make = make.replace('</body>', '<script>\n' + EMPTY_JS + '\n</script>\n</body>', 1)
open('public/index.html', 'w').write(landing)
open('public/make.html', 'w').write(make)
print('landing', len(landing), 'make', len(make))
