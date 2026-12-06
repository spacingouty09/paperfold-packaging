import re,io
src=open('tools/prototype.html').read().split('\n')
style='\n'.join(src[5:69])   # inside <style> lines 6..69
script='\n'.join(src[163:619])
head=open('tools/parts/head.html').read(); body=open('tools/parts/body.html').read(); extra=open('tools/parts/custom.js').read()+'\n'+open('tools/parts/extra.js').read(); css=open('tools/parts/extra.css').read()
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
R2=[("G=pk?geomPumpkin(","G=sty==='custom'?geomCustom(L,W,H,sup,tb,$('pcut').checked,customSpec||{}):pk?geomPumpkin("),
 ("const cv=(pk?paintPumpkin:ln?paintLantern:paint)(","const cv=(sty==='custom'?paintCustom:pk?paintPumpkin:ln?paintLantern:paint)(")]
for a,b in R2:
    assert script.count(a)==1,a; script=script.replace(a,b)
a="function paperCut(cx,cy,w,h){"
assert script.count(a)==1; script=script.replace(a,a+"if($('theme').value==='ai'&&THEMES.ai&&THEMES.ai.windows&&THEMES.ai.windows.length)return themedCut(THEMES.ai.windows,cx,cy,w,h);")
assert 'onFold(p)' in script
assert 'G.SW+2*pad' in script
assert "__afterBuild" in script and "__app" in script
out=head.replace('/*STYLE*/',style+'\n'+css)+body+'\n<script src="vendor/three.min.js"></script>\n<script src="vendor/OrbitControls.js"></script>\n<script src="vendor/GLTFLoader.js"></script>\n<script>\n'+script+'\n</script>\n</body>\n</html>\n'
open('public/index.html','w').write(out)
print(len(out))
