/* ===== custom shapes from the AI: N-sided body + cone / petal / low top + optional fins, all on one sheet ===== */
let customSpec=null;
function geomCustom(L,W,H,sup,tb=0,pcut=false,S={}){
  const N=Math.round(Math.min(12,Math.max(3,+S.sides||6)));
  const a0=Math.hypot(L,W)/2,PH=H,lh=Math.min(PH*.25,20);
  let a=a0+tb/2+(sup?tb+.5:0);
  H=Math.max(H,Math.min(3.2,Math.max(.4,+S.body_height_ratio||1))*2*a);const Hp=H;H+=2*tb;if(sup)H+=lh+tb;
  const s=2*a*Math.tan(Math.PI/N),R=a/Math.cos(Math.PI/N),g=Math.min(12,s*.3),top=['cone','petal','low'].includes(S.top)?S.top:'cone';
  const hc=top==='petal'?a*.57:top==='low'?a*.22:Math.min(3,Math.max(.25,+S.top_height_ratio||1))*2*a;
  const l=Math.hypot(a,hc),th=Math.asin(a/l),bul=top==='petal'?.07:.025;
  const T=l, B=T+H, x0=g, P=[], creases=[];
  const petal=x=>{const xm=x+s/2,pts=[[x,T]],seg=(A,Bp)=>{const dx=Bp[0]-A[0],dy=Bp[1]-A[1],n=Math.hypot(dx,dy);for(let i=1;i<=12;i++){const t=i/12,b=Math.sin(Math.PI*t)*s*bul;pts.push([A[0]+dx*t+dy/n*b,A[1]+dy*t-dx/n*b])}};seg([x,T],[xm,T-l]);seg([xm,T-l],[x+s,T]);pts[pts.length-1]=[x+s,T];return pts};
  for(let i=0;i<N;i++){const x=x0+i*s;
    P.push({id:'p'+i,poly:[[x,T],[x+s,T],[x+s,B],[x,B]],pivot:[x,T],parent:i?'p'+(i-1):null,ax:'y',dir:1,ang:2*Math.PI/N,st:0});
    P.push({id:'pt'+i,poly:petal(x),pivot:[x,T],parent:'p'+i,ax:'x',dir:-1,ang:th,st:3,win:i%2?[.45,1]:[0,.55]});
    creases.push([[x,T],[x,B]],[[x,T],[x+s,T]]);}
  const greetW=[...new Set([Math.round(N/4),Math.round(3*N/4)])].filter(i=>i>0&&i<N),brandW=Math.floor(N/2);
  if(pcut)for(let i=1;i<N;i+=2){if(greetW.includes(i)||i===brandW)continue;const p=P.find(q=>q.id==='p'+i),c=paperCut(x0+i*s+s/2,T+H/2,s,H);if(c.length)p.cutouts=c}
  P.push({id:'glue',poly:[[x0,T],[x0,B],[0,B-g*.6],[0,T+g*.6]],pivot:[x0,T],parent:'p0',ax:'y',dir:-1,ang:2*Math.PI/N,st:0,off:[.5,0,-.5]});
  const bi=Math.min(N-1,Math.max(0,Math.ceil((a-s/2-x0)/s))),xb=x0+bi*s,cx=xb+s/2,cy=B+a,poly=[];for(let k=0;k<N;k++){const an=-Math.PI/2-Math.PI/N+k*2*Math.PI/N;poly.push([cx+R*Math.cos(an),cy+R*Math.sin(an)])}
  P.push({id:'base',poly,pivot:[xb,B],parent:'p'+bi,ax:'x',dir:1,st:1,off:[0,.8,0]});creases.push([[xb,B],[xb+s,B]]);
  let SW=g+N*s,SH=Math.max(B+a+R,B+2*a);
  // fins: separate pieces with a glue tab, glued on body corners; their tips reach below the base so the box stands on them
  const nf=[0,3,4,6].includes(+S.fins)?+S.fins:0,ext=Hp*.12;let finH=0;
  if(nf){const fe=Math.min(H*.45,Math.max(25,H*Math.min(.6,Math.max(.2,+S.fin_size||.35)))),fs=Math.max(18,a*Math.min(1.2,Math.max(.4,(+S.fin_size||.35)*2))),tw=Math.min(12,fe*.2),gap=6;
    let ox=Math.max(...poly.map(q=>q[0]))+gap,oy=B+gap;if(ox+nf*(tw+fs+gap)>SW){ox=gap;oy=SH+gap}
    for(let j=0;j<nf;j++){const x=ox+j*(tw+fs+gap)+tw,y=oy,ci=Math.round(j*N/nf)%N,tc=(ci+.5)*2*Math.PI/N,
        pos=[s/2+R*Math.sin(tc),-H+fe,-a+R*Math.cos(tc)];
      P.push({id:'fin'+j,poly:[[x,y],[x+fs*.85,y+fe*.5],[x+fs,y+fe+ext],[x+fs*.55,y+fe+ext],[x,y+fe]],pivot:[x,y],free:{pos,rot:[0,tc-Math.PI/2,0],st:4,win:[0,1]},fin:true});
      P.push({id:'ftab'+j,poly:[[x,y],[x,y+fe],[x-tw,y+fe-tw*.6],[x-tw,y+tw*.6]],pivot:[x,y],parent:'fin'+j,ax:'y',dir:-1,ang:Math.PI/2-Math.PI/N,st:4,win:[0,.4],glue:true});
      creases.push([[x,y],[x,y+fe]])}
    finH=fe+ext;SW=Math.max(SW,ox+nf*(tw+fs+gap));SH=Math.max(SH,oy+fe+ext+2)}
  const shape=`${N}-sided body, ${top==='cone'?'cone':top==='petal'?'petal':'low pyramid'} top${nf?`, ${nf} fins`:''}`;
  const G={clear:l*1.05+ext,kind:'custom',N,a,s,l,th,g,T,B,SW,SH,P,creases,H,x0,fc:[s/2,(hc-H-ext)/2,-a],dim:[2*R+(nf?2*a:0),2*R,H+hc+ext],packY:SH-2,
    steps:[`Fold the ${N} walls, glue the seam`,'Fold the base up','Drop in the cradle and wall liner',top==='cone'?'Close the cone, petal by petal':'Close the top petals',nf?`Glue on the ${nf} fins`:'Done'],
    tb,a0,greetW,brandW,top,shape,size:`${(2*a0).toFixed(0)} × ${Hp.toFixed(0)}`,sizeL:`${shape}; free space across × tall, mm (fits ${L.toFixed(0)}×${W.toFixed(0)} footprint)`};
  if(!nf)G.steps.pop();
  const aL=a0+(sup?.5+tb/2:0),ac=a-tb/2-.5,Rc=ac/Math.cos(Math.PI/N),plat=[],sl=2*aL*Math.tan(Math.PI/N);for(let k=0;k<N;k++){const an=-Math.PI/2-Math.PI/N+k*2*Math.PI/N;plat.push([Rc*Math.cos(an),Rc*Math.sin(an)])}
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
