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
assert 'onFold(p)' in script
assert 'G.SW+2*pad' in script
assert "__afterBuild" in script and "__app" in script
out=head.replace('/*STYLE*/',style+'\n'+css)+body+'\n<script src="vendor/three.min.js"></script>\n<script src="vendor/OrbitControls.js"></script>\n<script src="vendor/GLTFLoader.js"></script>\n<script>\n'+script+'\n</script>\n</body>\n</html>\n'
open('public/index.html','w').write(out)
print(len(out))
