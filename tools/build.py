import re,io
src=open('tools/prototype.html').read().split('\n')
style='\n'.join(src[5:69])   # inside <style> lines 6..69
script='\n'.join(src[163:619])
head=open('tools/parts/head.html').read(); body=open('tools/parts/body.html').read(); extra=open('tools/parts/extra.js').read(); css=open('tools/parts/extra.css').read()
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
# paper-cut windows on every box style, not only the lantern
R=[("function geom(L,W,H,sup){","function geom(L,W,H,sup,pcut=false){"),
 ("  const lh=Math.min(H*.2,15),hl=(L-3)/2,hw=(W-3)/2;","  if(pcut)for(const id of ['side1','side2']){const p=P.find(q=>q.id===id),xa=p.poly[0][0],xb=p.poly[1][0],c=paperCut((xa+xb)/2,(T+B)/2,xb-xa,H);if(c.length)p.cutouts=c}\n  const lh=Math.min(H*.2,15),hl=(L-3)/2,hw=(W-3)/2;"),
 ("function geomPumpkin(L,W,H,sup,N=8,tb=0){","function geomPumpkin(L,W,H,sup,N=8,tb=0,pcut=false){"),
 ("  P.push({id:'glue',poly:[[x0,T],[x0,B],[0,B-g*.6],[0,T+g*.6]],pivot:[x0,T],parent:'p0',ax:'y',dir:-1,ang:2*Math.PI/N,st:0,off:[.5,0,-.5]});",
  "  if(pcut)for(const i of [1,3,5,7]){if(i>=N)continue;const p=P.find(q=>q.id==='p'+i),c=paperCut(x0+i*s+s/2,T+H/2,s,H);if(c.length)p.cutouts=c}\n  P.push({id:'glue',poly:[[x0,T],[x0,B],[0,B-g*.6],[0,T+g*.6]],pivot:[x0,T],parent:'p0',ax:'y',dir:-1,ang:2*Math.PI/N,st:0,off:[.5,0,-.5]});"),
 ("G=pk?geomPumpkin(L,W,H,sup,8,tb):ln?geomLantern(L,W,H,sup,8,tb,$('pcut').checked):geom(L+tb,W+tb,H+tb,sup);",
  "G=pk?geomPumpkin(L,W,H,sup,8,tb,$('pcut').checked):ln?geomLantern(L,W,H,sup,8,tb,$('pcut').checked):geom(L+tb,W+tb,H+tb,sup,$('pcut').checked);"),
 ("  side(2,th.greet,fg,s*.2);side(6,th.greet,fg,s*.2);",
  "  side(2,th.greet,fg,s*.2);side(6,th.greet,fg,s*.2);\n  for(const p of G.P)(p.cutouts||[]).forEach(cu=>{c.beginPath();cu.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.strokeStyle=fg;c.lineWidth=1.8;c.stroke()});"),
 ("  [[x2,x3],[x4,x5]].forEach(([a,b])=>{c.save();",
  "  for(const p of G.P)(p.cutouts||[]).forEach(cu=>{c.beginPath();cu.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.strokeStyle=th.gold;c.lineWidth=1.8;c.stroke()});\n  [[x2,x3],[x4,x5]].filter(([a])=>!G.P.some(p=>p.cutouts&&p.poly[0][0]===a)).forEach(([a,b])=>{c.save();"),
]
for a,b in R:
    assert script.count(a)==1,a[:50]; script=script.replace(a,b)
assert 'onFold(p)' in script
assert 'G.SW+2*pad' in script
assert "__afterBuild" in script and "__app" in script
out=head.replace('/*STYLE*/',style+'\n'+css)+body+'\n<script src="vendor/three.min.js"></script>\n<script src="vendor/OrbitControls.js"></script>\n<script src="vendor/GLTFLoader.js"></script>\n<script>\n'+script+'\n</script>\n</body>\n</html>\n'
open('public/index.html','w').write(out)
print(len(out))
