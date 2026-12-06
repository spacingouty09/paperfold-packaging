/* ===== custom shapes from the AI: N-sided body + cone / petal / low top + optional fins, all on one sheet ===== */
let customSpec=null;
function geomCustom(L,W,H,sup,tb=0,pcut=false,S={}){
  const N=Math.round(Math.min(12,Math.max(3,+S.sides||6))),C=Math.PI/N;
  const closure=S.closure==='glue'?'glue':'tuck_lock',hang=!!S.hang;let inner=['cradle','trays','none'].includes(S.inner)?S.inner:'cradle';
  if(hang&&inner==='cradle')inner='trays';const tiers=+S.tiers===2?2:1;if(inner==='none')sup=false;
  const a0=Math.hypot(L,W)/2,PH=H,lh=inner==='cradle'?Math.min(PH*.25,20):0;
  let a=a0+tb/2+(sup?tb+.5:0);
  H=Math.max(H,Math.min(3.2,Math.max(.4,+S.body_height_ratio||1))*2*a);const Hp=H;H+=2*tb;if(sup)H+=lh+tb;
  const s=2*a*Math.tan(C),R=a/Math.cos(C),g=Math.min(12,s*.3),top=['cone','petal','low'].includes(S.top)?S.top:'cone',zip=top!=='petal';
  const hc=top==='petal'?a*.57:top==='low'?a*.22:Math.min(3,Math.max(.25,+S.top_height_ratio||1))*2*a;
  const l=Math.hypot(a,hc),th=Math.asin(a/l),bul=top==='petal'?.07:0,hr=2.5;
  // cord opening at the cone tip: trim the petals so the tip leaves a small hole for the cord
  const ro=hang&&zip?3.2:0,wt=ro?2*ro*Math.tan(C):0,dt=ro?wt/s*l:0;
  const T=l, B=T+H, x0=g, P=[], creases=[];
  const petal=x=>{const xm=x+s/2,pts=[[x,T]],seg=(A,Bp)=>{const dx=Bp[0]-A[0],dy=Bp[1]-A[1],n=Math.hypot(dx,dy);for(let i=1;i<=12;i++){const t=i/12,b=Math.sin(Math.PI*t)*s*bul;pts.push([A[0]+dx*t+dy/n*b,A[1]+dy*t-dx/n*b])}};seg([x,T],[xm,T-l]);seg([xm,T-l],[x+s,T]);pts[pts.length-1]=[x+s,T];return pts};
  const zipTabs=[];
  for(let i=0;i<N;i++){const x=x0+i*s,xm=x+s/2;
    P.push({id:'p'+i,poly:[[x,T],[x+s,T],[x+s,B],[x,B]],pivot:[x,T],parent:i?'p'+(i-1):null,ax:'y',dir:1,ang:2*Math.PI/N,st:0});
    let poly;
    if(!zip)poly=petal(x);
    else{const tl=ro?[xm-wt/2,T-l+dt]:[xm,T-l],tr=ro?[xm+wt/2,T-l+dt]:null,Ae=[x+s,T],Be=tr||tl,Le=Math.hypot(Be[0]-Ae[0],Be[1]-Ae[1]),e=[(Be[0]-Ae[0])/Le,(Be[1]-Ae[1])/Le],n=[-e[1],e[0]];
      // zip tab (glue tab) on the right edge of each cone panel: glues under the next panel, so the cone closes into a solid point
      const gam=2*Math.atan(s/2/l),u0=Le*.28,u1=Le*.9,h=Math.max(4,Math.min(9,.8*u0*Math.sin(gam),(u1-u0)/3)),pt=(u,v)=>[Ae[0]+e[0]*u+n[0]*v,Ae[1]+e[1]*u+n[1]*v];
      const P0=pt(u0,0),P1=pt(u1,0);poly=[[x,T],tl].concat(tr?[tr]:[]).concat([P1,P0,Ae]);
      zipTabs.push({id:'zt'+i,poly:[P0,P1,pt(u1-h*.6,h),pt(u0+h*.6,h)],pivot:P0,parent:'pt'+i,phi:Math.atan2(-e[1],e[0]),ax:'x',dir:1,ang:2*C+.1,st:3,win:[.5,1],glue:true});creases.push([P0,P1])}
    P.push({id:'pt'+i,poly,pivot:[x,T],parent:'p'+i,ax:'x',dir:-1,ang:th,st:3,win:i%2?[.45,1]:[0,.55]});
    creases.push([[x,T],[x,B]],[[x,T],[x+s,T]]);}
  P.push(...zipTabs);
  // base: N-gon hinged on wall bi. Closure: tuck flap with lock tab through a lock slot (preferred), or glue tabs
  const hb=Math.min(10,s*.3),bR=a+(closure==='glue'?hb:0),bi=Math.min(N-1,Math.max(0,Math.ceil((bR-s/2-x0)/s))),xb=x0+bi*s,cx=xb+s/2,cy=B+a,poly=[];
  for(let k=0;k<N;k++){const an=-Math.PI/2-C+k*2*C;poly.push([cx+R*Math.cos(an),cy+R*Math.sin(an)])}
  P.push({id:'base',poly,holes:hang?[[cx,cy,hr]]:undefined,pivot:[xb,B],parent:'p'+bi,ax:'x',dir:1,st:1,off:[0,.8,0]});creases.push([[xb,B],[xb+s,B]]);
  const frame=(A,Bq)=>{const ex=Bq[0]-A[0],ey=Bq[1]-A[1],el=Math.hypot(ex,ey),mx=(A[0]+Bq[0])/2-cx,my=(A[1]+Bq[1])/2-cy,nl=Math.hypot(mx,my);return {u:[ex/el,ey/el],n:[mx/nl,my/nl],phi:Math.atan2(-mx/nl,-my/nl),mid:[(A[0]+Bq[0])/2,(A[1]+Bq[1])/2]}};
  let slit=null,lockW=null,lw=0,h1=0,h2=0,nbt=0;
  if(closure==='glue'){const ks=N<=5?[...Array(N-1)].map((_,i)=>i+1):[...Array(N-3)].map((_,i)=>i+2);
    for(const k of ks){const A=poly[k],Bq=poly[(k+1)%N],{u,n,phi}=frame(A,Bq),tp=.6;
      P.push({id:'bt'+k,poly:[A,Bq,[Bq[0]+n[0]*hb-u[0]*hb*tp,Bq[1]+n[1]*hb-u[1]*hb*tp],[A[0]+n[0]*hb+u[0]*hb*tp,A[1]+n[1]*hb+u[1]*hb*tp]],pivot:A,parent:'base',phi,ax:'x',dir:-1,ang:Math.PI/2,st:1,win:[0,.35],glue:true});creases.push([A,Bq]);nbt++}}
  else{const K=Math.floor(N/2),A=poly[K],Bq=poly[(K+1)%N],{u,n,phi,mid}=frame(A,Bq),pt=(o,du,dn)=>[o[0]+u[0]*du+n[0]*dn,o[1]+u[1]*du+n[1]*dn];
    lw=Math.min(s*.32,14);h1=Math.min(20,Math.max(10,a*.45),H*.25);h2=h1+Math.max(6,lw*.6);
    P.push({id:'tuck',poly:[A,Bq,pt(Bq,-h1*.35,h1),pt(mid,lw/2,h1),pt(mid,lw/2-1.5,h2),pt(mid,-lw/2+1.5,h2),pt(mid,-lw/2,h1),pt(A,h1*.35,h1)],pivot:A,parent:'base',phi,ax:'x',dir:1,ang:Math.PI/2-.07,st:1,win:[.4,1]});creases.push([A,Bq]);
    lockW=(bi+K)%N;const xs=x0+lockW*s+s/2,ys=B-h1-1;slit=[[xs-lw/2-.5,ys],[xs+lw/2+.5,ys]]}
  const greetW=[...new Set([Math.round(N/4),Math.round(3*N/4)])].filter(i=>i>0&&i<N),brandW=Math.floor(N/2);
  if(pcut)for(let i=1;i<N;i+=2){if(greetW.includes(i)||i===brandW||i===lockW)continue;const p=P.find(q=>q.id==='p'+i),c=paperCut(x0+i*s+s/2,T+H/2,s,H);if(c.length)p.cutouts=c}
  P.push({id:'glue',poly:[[x0,T],[x0,B],[0,B-g*.6],[0,T+g*.6]],pivot:[x0,T],parent:'p0',ax:'y',dir:-1,ang:2*Math.PI/N,st:0,off:[.5,0,-.5]});
  const lowPts=P.filter(p=>/^(base|bt|tuck)/.test(p.id)).flatMap(p=>p.poly);
  let SW=g+N*s,SH=Math.max(...lowPts.map(q=>q[1]))+2;
  // fins: separate pieces with a glue tab, glued on body corners; their tips reach below the base so the box stands on them
  const nf=[0,3,4,6].includes(+S.fins)?+S.fins:0,ext=Hp*.12;let finH=0;
  if(nf){const fe=Math.min(H*.45,Math.max(25,H*Math.min(.6,Math.max(.2,+S.fin_size||.35)))),fs=Math.max(18,a*Math.min(1.2,Math.max(.4,(+S.fin_size||.35)*2))),tw=Math.min(12,fe*.2),gap=6;
    let ox=Math.max(...lowPts.map(q=>q[0]))+gap+tw,oy=B+gap;if(ox+nf*(tw+fs+gap)>SW){ox=gap+tw;oy=SH+gap}
    for(let j=0;j<nf;j++){const x=ox+j*(tw+fs+gap),y=oy,ci=Math.round(j*N/nf)%N,tc=(ci+.5)*2*Math.PI/N,
        pos=[s/2+R*Math.sin(tc),-H+fe,-a+R*Math.cos(tc)];
      P.push({id:'fin'+j,poly:[[x,y],[x+fs*.85,y+fe*.5],[x+fs,y+fe+ext],[x+fs*.55,y+fe+ext],[x,y+fe]],pivot:[x,y],free:{pos,rot:[0,tc-Math.PI/2,0],st:4,win:[0,1]},fin:true});
      P.push({id:'ftab'+j,poly:[[x,y],[x,y+fe],[x-tw,y+fe-tw*.6],[x-tw,y+tw*.6]],pivot:[x,y],parent:'fin'+j,ax:'y',dir:-1,ang:Math.PI/2-Math.PI/N,st:4,win:[0,.4],glue:true});
      creases.push([[x,y],[x,y+fe]])}
    finH=fe+ext;SW=Math.max(SW,ox+nf*(tw+fs+gap));SH=Math.max(SH,oy+fe+ext+2)}
  const shape=`${N}-sided body, ${top==='cone'?'cone':top==='petal'?'petal':'low pyramid'} top${nf?`, ${nf} fins`:''}`;
  const innerStep=inner==='trays'?(hang?'Glue in the washer, drop in the '+(tiers>1?'2 trays':'tray'):'Drop in the '+(tiers>1?'2 trays':'tray')):'Drop in the cradle and wall liner';
  const G={clear:l*1.05+ext,kind:'custom',N,a,s,l,th,g,T,B,SW,SH,P,creases,slits:slit?[slit]:[],H,x0,bi,closure,hang,inner,tiers,zip,nbt,lockW,lw,h1,h2,hr,ro,fc:[s/2,(hc-H-ext)/2,-a],dim:[2*R+(nf?2*a:0),2*R,H+hc+ext],packY:SH-2,
    steps:[`Fold the ${N} walls, glue the seam`,closure==='glue'?`Fold the base up, glue its ${nbt} tabs`:'Close the base: tuck flap in, lock tab through the slot',innerStep,zip?`Close the ${top==='cone'?'cone':'top'}, glue its ${N} zip tabs`:'Close the top petals',nf?`Glue on the ${nf} fins`:'Done'],
    tb,a0,greetW,brandW,top,shape,size:`${(2*a0).toFixed(0)} × ${Hp.toFixed(0)}`,sizeL:`${shape}; free space across × tall, mm (fits ${L.toFixed(0)}×${W.toFixed(0)} footprint)`};
  if(!nf)G.steps.pop();
  if(hang){G.steps.push('Thread the cord up through every hole and out of the tip, knot it under the base');G.deco={top:[s/2,hc*(1-dt/l),-a],bot:[s/2,-H-(nf?ext:0),-a],r:Math.max(3,ro),cord:H+hc}}
  const aL=a0+(sup?.5+tb/2:0),ac=a-tb/2-.5,Rc=ac/Math.cos(C),plat=[],sl=2*aL*Math.tan(C);for(let k=0;k<N;k++){const an=-Math.PI/2-C+k*2*C;plat.push([Rc*Math.cos(an),Rc*Math.sin(an)])}
  if(inner==='trays'){const tH=Math.min((H-2*tb-2)/tiers,Math.max(15,Hp/tiers*.5)),trays=[...Array(tiers)].map((_,j)=>({plat,h:tH,hole:hang?hr:0,label:tiers>1?`Tray ${j+1}`:'Tray',pos:[s/2,-H+tb+.4+j*(tH+.8),-a],win:j?[.5,1]:[.2,.65]}));
    G.trayH=tH;const washers=hang?[{R:Math.min(20,a*.45),hr,pos:[s/2,-H+.7,-a],win:[0,.22]}]:null;G.wR=hang?Math.min(20,a*.45):0;
    return finish(G,sup,{trays,washers})}
  return finish(G,sup,{plat,legH:lh,floor:[s/2,-H,-a],liner:{N,sl,h:H-lh-1-tb,pos:[s/2-sl/2,-H+lh+tb+(H-lh-1-tb)+.3,-(a-aL)]}});
}
function paintCustom(G,th,brand,prod){
  const k=Math.min(2048/G.SW,2048/G.SH,8),cv=document.createElement('canvas');cv.width=Math.round(G.SW*k);cv.height=Math.round(G.SH*k);
  const c=cv.getContext('2d');c.scale(k,k);const lt=th.bg2,dk=th.bg,{s,T,B,H,x0,N}=G;
  const path=p=>{c.beginPath();p.poly.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()};
  for(const p of G.P){if(p.insert!==undefined)continue;path(p);
    if(p.id==='glue'||p.glue){c.fillStyle='#d9cdb8';c.fill();continue}
    const xs=p.poly.map(q=>q[0]),xa=Math.min(...xs),xb=Math.max(...xs),gr=c.createLinearGradient(xa,0,xb,0);
    if(p.fin){gr.addColorStop(0,th.gold);gr.addColorStop(1,dk);c.fillStyle=gr;c.fill();c.save();path(p);c.clip();c.strokeStyle=th.ink;c.globalAlpha=.5;c.lineWidth=1.2;c.stroke();c.restore();continue}
    if(p.id.startsWith('pt')&&G.top==='cone'){const i=+p.id.slice(2);gr.addColorStop(0,i%2?th.gold:lt);gr.addColorStop(.5,i%2?'#ffffff':th.gold);gr.addColorStop(1,i%2?th.gold:lt);c.fillStyle=gr;c.fill();continue}
    if(p.id==='base'){c.fillStyle=dk;c.fill();continue}
    gr.addColorStop(0,dk);gr.addColorStop(.5,lt);gr.addColorStop(1,dk);c.fillStyle=gr;c.fill();
    if(/^p\d/.test(p.id)){c.save();path(p);c.clip();c.globalAlpha=.18;const unit=Math.max(8,s/3);for(let y=T+unit/2;y<B;y+=unit*1.2)motif(c,th,p.pivot[0]+s/2+((y/unit|0)%2?-s/4:s/4),y,unit*.32,0);c.globalAlpha=1;
      c.fillStyle=th.gold;c.fillRect(p.pivot[0],T,s,Math.max(1.5,H*.012));c.fillRect(p.pivot[0],B-Math.max(1.5,H*.012),s,Math.max(1.5,H*.012));c.restore()}
  }
  cutOutline(c,G,th.gold);
  const cx=x0+s/2,er=Math.min(s*.42,H*.3);emblem(c,th,cx,T+H*.38,er);
  text(c,brand,cx,T+H*.38+er*1.25,s*.9,Math.min(s*.13,H*.08),th.ink,800);
  const side=(i,str,col,sz)=>{const x=x0+i*s+s/2;c.save();c.translate(x,T+H/2);c.rotate(-Math.PI/2);text(c,str,0,0,H*.85,sz,col,800);c.restore()};
  G.greetW.forEach(i=>{if(i!==G.brandW)side(i,th.greet,th.gold,s*.2)});
  if(G.brandW>0){const xb=x0+G.brandW*s+s/2;c.save();c.translate(xb,T+H/2);c.rotate(-Math.PI/2);text(c,brand,0,-s*.12,H*.85,s*.18,th.ink,800);text(c,prod,0,s*.16,H*.85,s*.1,th.ink,400);c.restore()}
  paintInserts(c,G);return cv;
}
/* themed paper-cut windows: a column of AI-chosen shapes; 8 mm from every fold, at least 4 mm of board between cuts */
const WIN_SHAPES=['star','circle','gear','diamond','hexagon','heart','crescent','leaf','triangle','bolt','rocket','blossom'];
function shapePoly(kind,r){const P=[],ring=(n,f)=>{for(let i=0;i<n;i++){const t=i/n*2*Math.PI-Math.PI/2;P.push([f(t,i)*Math.cos(t),f(t,i)*Math.sin(t)])}return P};
  switch(kind){
    case 'star':return ring(10,(t,i)=>i%2?r*.45:r);
    case 'gear':return ring(48,(t,i)=>(i%4<2)?r:r*.78);
    case 'diamond':return [[0,-r],[r*.65,0],[0,r],[-r*.65,0]];
    case 'hexagon':return ring(6,()=>r);
    case 'triangle':return [[0,-r],[r*.87,r*.5],[-r*.87,r*.5]];
    case 'heart':for(let i=0;i<48;i++){const t=i/48*2*Math.PI,x=16*Math.sin(t)**3,y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);P.push([x*r/17,-y*r/17+r*.1])}return P;
    case 'crescent':{for(let i=0;i<=24;i++){const t=-Math.PI*.8+i/24*Math.PI*1.6;P.push([-r*Math.cos(t)+r*.1,r*Math.sin(t)])}const ax=P[P.length-1],bx=P[0];for(let i=1;i<24;i++){const t=Math.PI*.8-i/24*Math.PI*1.6;P.push([-r*.72*Math.cos(t)+r*.42,r*.86*Math.sin(t)])}return P}
    case 'leaf':for(let i=0;i<=16;i++){const u=-1+2*i/16;P.push([r*.42*Math.cos(Math.PI*u/2),u*r])}for(let i=15;i>0;i--){const u=-1+2*i/16;P.push([-r*.42*Math.cos(Math.PI*u/2),u*r])}return P;
    case 'bolt':return [[r*.15,-r],[-r*.5,r*.1],[-r*.02,r*.1],[-r*.2,r],[r*.5,-r*.15],[r*.05,-r*.15],[r*.3,-r]].map(([x,y])=>[x,y]);
    case 'rocket':return [[0,-r],[r*.3,-r*.55],[r*.3,r*.35],[r*.55,r*.75],[r*.55,r],[r*.2,r*.7],[-r*.2,r*.7],[-r*.55,r],[-r*.55,r*.75],[-r*.3,r*.35],[-r*.3,-r*.55]];
    case 'blossom':return ring(60,t=>r*(.58+.42*Math.abs(Math.cos(2.5*(t+Math.PI/2)))));
    default:return ring(40,()=>r);}}
function themedCut(list,cx,cy,w,h){const iw=w-16,ih=h-16,gap=5;if(iw<10||ih<10)return [];
  const d=Math.min(iw,ih,Math.max(10,iw*.8)),n=Math.max(1,Math.min(5,Math.floor((ih+gap)/(d+gap))));if(d<10)return [];
  const out=[],y0=cy-(n*d+(n-1)*gap)/2+d/2;
  for(let i=0;i<n;i++){const k=list[i%list.length],sz=(i%2&&list.length>1)?d*.8:d;out.push(shapePoly(k,sz/2).map(([x,y])=>[cx+x,y0+i*(d+gap)+y]))}
  return out}
/* numbered callouts and zoomed details for AI custom shapes, same numbering as the lantern:
   1 glue flap, 2 glue tabs, 3 tuck flap + lock tab, 4 lock slot, 5 cord holes, 6 washer, 7 tray side walls, 8 paper-cut windows, 9 fins */
function notesCustom(G){
  const pc=id=>G.P.find(p=>p.id===id),box=ps=>{const q=ps.flatMap(p=>p.poly);const X=q.map(v=>v[0]),Y=q.map(v=>v[1]);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]},
    cen=p=>{const b=box([p]);return [(b[0]+b[2])/2,(b[1]+b[3])/2]},vb=(b,m)=>[b[0]-m,b[1]-m,b[2]-b[0]+2*m,b[3]-b[1]+2*m];
  const marks=[],add=(n,to,dx,dy)=>marks.push({n,to,at:[to[0]+dx,to[1]+dy]}),det=[],{s,x0,T,B,N}=G;
  const base=pc('base'),tuck=pc('tuck'),bts=G.P.filter(p=>/^bt/.test(p.id)),zts=G.P.filter(p=>/^zt/.test(p.id)),fin=pc('fin0'),ftab=pc('ftab0'),tray=pc('tray0'),w=pc('washer0');
  add(1,cen(pc('glue')),-12,-14);
  det.push({n:[1],title:'Glue flap (糊口)',text:`Glued inside wall ${N} to close the ring of walls.`,vb:vb([0,T,x0+s*.7,Math.min(B,T+s*2.2)],6)});
  if(zts.length){const z=zts[1]||zts[0];add(2,cen(z),12,6);
    det.push({n:[2],title:`Zip tabs (粘片) on the ${G.top==='cone'?'cone':'top'}`,text:`${zts.length} hatched tabs, one on each top panel, glue under the next panel so the ${G.top==='cone'?'nose cone':'top'} stays shut and keeps its shape.${G.ro?' The trimmed tip leaves a Ø'+(2*G.ro).toFixed(0)+' mm opening for the cord.':''}`,vb:vb(box([pc('pt0'),pc('pt1'),zts[0],zts[1]||zts[0]]),5)})}
  if(bts.length){add(2,cen(bts[Math.floor(bts.length/2)]),0,12);
    det.push({n:[2],title:'Base glue tabs (粘片)',text:`${bts.length} tabs fold up and glue inside the lower walls, so the base is locked for good.`,vb:vb(box([base,...bts]),6)})}
  if(tuck){add(3,cen(tuck),G.a*.6+12,0);
    det.push({n:[3],title:'Tuck flap (插舌) with lock tab (卡舌)',text:`The base folds up, the tuck flap slides inside wall ${G.lockW+1}. Its narrow end is the lock tab. The box opens and closes here, with no glue.`,vb:vb(box([base,tuck]),6)});
    const sl=G.slits[0],m=[(sl[0][0]+sl[1][0])/2,sl[0][1]];add(4,m,s*.35,-14);
    det.push({n:[4],title:'Lock slot (卡槽)',text:`A ${(G.lw+1).toFixed(0)} mm slit ${(G.h1+1).toFixed(0)} mm above the bottom of wall ${G.lockW+1}. The lock tab pokes through it, so the base can't drop open under the product's weight.`,vb:vb([m[0]-s*.55,m[1]-G.h1-6,m[0]+s*.55,B+4],3)})}
  if(G.hang){G.P.flatMap(p=>p.holes||[]).forEach(([x,y])=>add(5,[x,y],-11,-11));
    det.push({n:[5],title:'Cord holes (穿绳孔)',text:`Ø${2*G.hr} mm holes on one centre line in the base${tray?', trays':''}${w?' and washer':''}. The cord runs up through them and out of the tip.`,vb:vb(box([base]),6)})}
  if(w){const b=box([w]);add(6,cen(w),0,(b[3]-b[1])/2+11);det.push({n:[6],title:'Washer (垫片)',text:'Glued inside the base around the hole, so the knot cannot tear through.',vb:vb([b[0],b[1]-8,b[2],b[3]+19],5)})}
  if(tray){const tw=pc('tw0_2')||pc('tw0_0');add(7,cen(tw),14,0);
    det.push({n:[7],title:'Tray side walls (托盘侧墙)',text:`${G.N} walls fold up 90°, ${G.trayH.toFixed(0)} mm high, so the product sits centred and never touches the outer walls${G.tiers>1?'. 2 trays stack':''}.`,vb:vb(box(G.P.filter(p=>p.id==='tray0'||/^tw0_/.test(p.id))),5)})}
  const wc=G.P.find(p=>/^p\d/.test(p.id)&&p.cutouts);if(wc){const i=+wc.id.slice(1);add(8,[x0+(i+.5)*s,T+G.H/2],0,-(G.H/2+12));
    det.push({n:[8],title:'Paper-cut windows (剪纸窗花)',text:'Theme shapes on the plain walls only. Every cut stays 8 mm from a fold, with board left between cuts.',vb:vb([x0+(i-.25)*s,T-4,x0+(i+1.25)*s,B+4],2)})}
  if(fin){add(9,cen(fin),14,-6);det.push({n:[9,2],title:'Fins with glue tabs',text:'Each fin glues on a corner by its hatched tab. Fin tips reach below the base, so the box stands on them.',vb:vb(box([fin,ftab]),5)})}
  return {marks,det};
}
function customAsm(G,NO){
  const keys=[[1,'Glue flap (糊口)',`glued inside wall ${G.N} at the factory to close the ring.`]];
  const zts=G.P.filter(p=>/^zt/.test(p.id)).length,bts=G.nbt,fts=G.P.filter(p=>/^ftab/.test(p.id)).length;
  if(zts||bts||fts)keys.push([2,'Glue tabs (粘片), hatched',[zts?`${zts} zip tabs close the ${G.top==='cone'?'nose cone':'top'}`:'',bts?`${bts} tabs fix the base`:'',fts?`${fts} tabs fix the fins`:''].filter(Boolean).join(', ')+'.']);
  if(G.closure!=='glue'){keys.push([3,'Tuck flap (插舌) with lock tab (卡舌)',`on the base, slides inside wall ${G.lockW+1}. This is where the product goes in.`]);
    keys.push([4,'Lock slot (卡槽)',`a ${(G.lw+1).toFixed(0)} mm slit in wall ${G.lockW+1}: the lock tab pushes through it, so the base stays shut with no glue.`])}
  if(G.hang)keys.push([5,`Cord holes (穿绳孔), Ø${2*G.hr} mm`,'in the base and trays, all on the centre line, with the cord leaving through the trimmed tip.']);
  if(G.wR)keys.push([6,'Washer (垫片)','glued inside the base around the hole, so the knot cannot tear through.']);
  if(G.P.some(p=>p.id==='tray0'))keys.push([7,'Tray side walls (托盘侧墙)',`fold up 90° and hold the product centred${G.tiers>1?' on 2 levels':''}.`]);
  else if(G.P.some(p=>p.id==='cradle'))keys.push([7,'Cradle and wall liner','the cradle legs fold down and lift the product; the liner stiffens the walls.']);
  if(G.cutPct)keys.push([8,'Paper-cut windows (剪纸窗花)',`theme shapes on the plain walls only, removing ${G.cutPct}% of the wall. Walls with print, and the wall with the lock slot, stay solid.`]);
  if(G.P.some(p=>p.id==='fin0'))keys.push([9,'Fins','glued on the corners; their tips are the feet.']);
  return `<h3>How it goes together</h3><ol class="keys">${keys.map(([n,t,d])=>`<li><span class="nb">${n}</span><span><b>${t}</b>: ${d}</span></li>`).join('')}</ol>
    <h3>Details</h3><div class="details">${NO.det.map(d=>`<div class="dcard"><svg viewBox="${d.vb.map(v=>v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${d.title}"><use href="#dlmain"/></svg><b>${d.n.map(n=>`<span class="nb">${n}</span>`).join(' ')} ${d.title}</b><span>${d.text}</span></div>`).join('')}</div>`;
}
