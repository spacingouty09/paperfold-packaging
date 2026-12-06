/* ===== custom shapes from the AI: N-sided body + cone / petal / low top + optional fins, all on one sheet ===== */
let customSpec=null;
/* AI shape = a side silhouette ("profile": [[half-width, height], ...] bottom to top) turned into an N-sided faceted solid.
   One straight belt sits at the widest ring; panels (gores) run up and down from it, each band a flat trapezoid. */
function profileOf(S){
  let pr=Array.isArray(S.profile)?S.profile.filter(q=>Array.isArray(q)&&q.length>=2&&isFinite(+q[0])&&isFinite(+q[1])).map(q=>[Math.max(0,+q[0]),+q[1]]):[];
  if(pr.length<2){const r=Math.min(3.2,Math.max(.4,+S.body_height_ratio||1))*2,t=S.top==='low'?.22:S.top==='petal'?.57:Math.min(3,Math.max(.25,+S.top_height_ratio||1))*2;
    pr=S.top==='petal'?[[1,0],[1,r],[.92,r+t*.45],[.7,r+t*.8],[0,r+t]]:[[1,0],[1,r],[0,r+t]]}
  pr.sort((p,q)=>p[1]-q[1]);const out=[];for(const p of pr){if(out.length&&p[1]-out[out.length-1][1]<1e-3){out[out.length-1][0]=Math.max(out[out.length-1][0],p[0]);continue}out.push(p.slice())}
  let m=Math.max(...out.map(p=>p[0]))||1,h0=out[0][1];let q=out.slice(0,14).map(p=>[p[0]/m,(p[1]-h0)/m]);
  // smooth: a sparse curve (a ball given as 5 points) would fold as a barrel, so long curved gaps get extra rings on a Catmull-Rom spline; straight walls stay straight
  const sm=[q[0]];for(let i=0;i<q.length-1;i++){const p0=q[Math.max(0,i-1)],p1=q[i],p2=q[i+1],p3=q[Math.min(q.length-1,i+2)],dh=p2[1]-p1[1];
    const n=Math.abs(p2[0]-p1[0])<.02||q.length<3?1:Math.min(4,Math.ceil(dh/.22));
    for(let j=1;j<n;j++){const t=j/n,t2=t*t,t3=t2*t,cr=k=>.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);
      const h=cr(1);if(h>sm[sm.length-1][1]+.02&&h<p2[1]-.02)sm.push([Math.max(0,cr(0)),h])}
    sm.push(p2.slice())}
  m=Math.max(...sm.map(p=>p[0]))||1;return sm.slice(0,22).map(p=>[p[0]/m,p[1]/m]);
}
function geomCustom(L,W,H,sup,tb=0,pcut=false,S={}){
  if(POLY_SOLIDS.includes(S.solid)){const G=geomPoly(L,W,H,sup,tb,S);if(G)return G}
  const N=Math.round(Math.min(16,Math.max(3,+S.sides||8))),C=Math.PI/N,tn=Math.tan(C);
  const closure=S.closure==='glue'?'glue':'tuck_lock',hang=!!S.hang;let inner=['cradle','trays','none'].includes(S.inner)?S.inner:'cradle';
  if(hang&&inner==='cradle')inner='trays';const tiers=+S.tiers===2?2:1;if(inner==='none')sup=false;
  const a0=Math.hypot(L,W)/2,Hp=H+2*tb+(sup&&inner==='cradle'?Math.min(H*.25,20)+tb:0);
  let pr=profileOf(S);
  pr[0][0]=Math.max(pr[0][0],.3);                      // it has to stand: a flat base at least 30% of the widest width
  // belt: a straight band at the widest ring (holds the print, the walls join along it)
  {let k=pr.reduce((b,p,i)=>p[0]>pr[b][0]+1e-6?i:b,0);const nx=pr[k+1];
   if(!(nx&&Math.abs(nx[0]-pr[k][0])<.02&&nx[1]-pr[k][1]>=.2)){const bh=.25;pr=pr.map((p,i)=>i>k?[p[0],p[1]+bh]:p);pr.splice(k+1,0,[pr[k][0],pr[k][1]+bh])}
   pr.beltK=k}
  const e=pr.beltK;
  // scale: the product (a0 across, Hp tall) must fit standing on the base
  const need=a0+tb/2+(sup?tb+.5:0),fits=Sc=>{const top=pr[pr.length-1][1]*Sc;if(top<Hp+2)return false;for(let i=0;i<=24;i++){const y=Hp*i/24/Sc;let r=0;for(let k=0;k<pr.length-1;k++)if(y>=pr[k][1]-1e-9&&y<=pr[k+1][1]+1e-9){const t=(y-pr[k][1])/((pr[k+1][1]-pr[k][1])||1);r=pr[k][0]+(pr[k+1][0]-pr[k][0])*t;break}if(r*Sc<need)return false}return true};
  let lo=need,hi=need*40;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(fits(m))hi=m;else lo=m}const Sc=hi;
  let Rk=pr.map(p=>p[0]*Sc),Yk=pr.map(p=>p[1]*Sc);
  const K=Rk.length-1,hr=2.5;
  if(Rk[K]<Math.max(6,Sc*.06))Rk[K]=hang?3.2:0;          // pointed tip (or a small cord opening when it hangs)
  const lid=Rk[K]>3.3,a=Rk[e],w=Rk.map(r=>2*r*tn),s=w[e],g=Math.min(12,s*.3),Hb=Yk[e+1]-Yk[e];
  const Lk=[],phi=[];for(let k=0;k<K;k++){Lk.push(Math.hypot(Yk[k+1]-Yk[k],Rk[k+1]-Rk[k]));phi.push(Math.atan2(Rk[k+1]-Rk[k],Yk[k+1]-Yk[k]))}
  const topOpen=lid,baseClosure=topOpen?'glue':closure,lidClosure=topOpen?closure:null;
  const lw=Math.min(Math.min(w[0],w[K]||w[0])*.32,14),h1=Math.min(20,Math.max(10,Math.min(Rk[0],lid?Rk[K]:Rk[0])*.45)),h2=h1+Math.max(6,lw*.6);
  const upLen=Lk.slice(e+1).reduce((t,v)=>t+v,0),downLen=Lk.slice(0,e).reduce((t,v)=>t+v,0);
  const lidH=lid?Rk[K]/Math.cos(C)+Rk[K]+(lidClosure==='tuck_lock'?h2:Math.min(10,w[K]*.3))+4:0;
  const T=upLen+lidH+4,B=T+Hb,x0=g,P=[],creases=[],yTop=[],yBot=[];
  // band edges in the sheet: upper ring k (k>e) at y=T-sum, lower ring k (k<=e) at y=B+sum
  {let y=T;yTop[e+1]=T;for(let k=e+1;k<K;k++){y-=Lk[k];yTop[k+1]=y}y=B;yBot[e]=B;for(let k=e-1;k>=0;k--){y+=Lk[k];yBot[k]=y}}
  const ringY=k=>k>e?yTop[k]:yBot[k];
  const zipTab=(id,parent,A,Bq,u0f,u1f,gapAt)=>{const Le=Math.hypot(Bq[0]-A[0],Bq[1]-A[1]);if(Le<12)return null;const ev=[(Bq[0]-A[0])/Le,(Bq[1]-A[1])/Le],n=[-ev[1],ev[0]],nn=n[0]>0?n:[-n[0],-n[1]];
    const u0=Le*u0f,u1=Le*u1f,h=Math.min(8,.85*Math.min(gapAt(u0),gapAt(u1)),(u1-u0)/3);if(h<3)return null;const pt=(u,v)=>[A[0]+ev[0]*u+nn[0]*v,A[1]+ev[1]*u+nn[1]*v];
    return {P0:pt(u0,0),P1:pt(u1,0),piece:{id,poly:[pt(u0,0),pt(u1,0),pt(u1-h*.6,h),pt(u0+h*.6,h)],pivot:pt(u0,0),parent,phi:Math.atan2(-ev[1],ev[0]),ax:'x',dir:1,ang:2*C+.1,st:3,win:[.5,1],glue:true}}};
  const zips=[];
  for(let i=0;i<N;i++){const x=x0+i*s,xc=x+s/2;
    P.push({id:'p'+i,poly:[[x,T],[x+s,T],[x+s,B],[x,B]],pivot:[x,T],parent:i?'p'+(i-1):null,ax:'y',dir:1,ang:2*C,st:0});
    creases.push([[x,T],[x,B]]);
    // upward bands
    let par='p'+i,prevPhi=0;
    for(let k=e+1;k<K;k++){const yb=yTop[k],yt=yTop[k+1],A=[xc+w[k]/2,yb],Bq=[xc+w[k+1]/2,yt],gap=u=>{const t=u/Lk[k];return s-(w[k]+(w[k+1]-w[k])*t)};
      const z=zipTab('zu'+k+'_'+i,'u'+k+'_'+i,A,Bq,.12,.88,gap);
      const poly=[[xc-w[k]/2,yb]].concat(w[k+1]>.01?[[xc-w[k+1]/2,yt],[xc+w[k+1]/2,yt]]:[[xc,yt]]).concat(z?[z.P1,z.P0]:[]).concat([A]);
      P.push({id:'u'+k+'_'+i,poly,pivot:[xc-w[k]/2,yb],parent:par,ax:'x',dir:-1,ang:prevPhi-phi[k],st:3,win:[(k-e-1)*.15,Math.min(1,.55+(k-e-1)*.15)]});
      creases.push([[xc-w[k]/2,yb],[xc+w[k]/2,yb]]);if(z){zips.push(z.piece);creases.push([z.P0,z.P1])}
      par='u'+k+'_'+i;prevPhi=phi[k]}
    // downward bands
    par='p'+i;prevPhi=0;
    for(let k=e-1;k>=0;k--){const yt=yBot[k+1],yb=yBot[k],A=[xc+w[k+1]/2,yt],Bq=[xc+w[k]/2,yb],gap=u=>{const t=u/Lk[k];return s-(w[k+1]+(w[k]-w[k+1])*t)};
      const z=zipTab('zd'+k+'_'+i,'d'+k+'_'+i,A,Bq,.12,.88,gap);
      const poly=[[xc-w[k+1]/2,yt],A].concat(z?[z.P0,z.P1]:[]).concat([[xc+w[k]/2,yb],[xc-w[k]/2,yb]]);
      P.push({id:'d'+k+'_'+i,poly,pivot:[xc-w[k+1]/2,yt],parent:par,ax:'x',dir:1,ang:phi[k]-prevPhi,st:1,win:[0,.5]});
      creases.push([[xc-w[k+1]/2,yt],[xc+w[k+1]/2,yt]]);if(z){z.piece.st=1;z.piece.win=[.3,.8];z.piece.dir=-1;zips.push(z.piece);creases.push([z.P0,z.P1])}
      par='d'+k+'_'+i;prevPhi=phi[k]}
  }
  if(e===K-1&&!lid&&Rk[K]===0){} // nothing above belt (unlikely)
  P.push(...zips);
  const lowId=i=>e>0?'d0_'+i:'p'+i,topId=i=>K-1>e?'u'+(K-1)+'_'+i:'p'+i,yLow=yBot[0],yHigh=K-1>e?yTop[K]:T;
  // an N-gon end cap with tuck flap + lock slot, or glue tabs
  let slit=null,lockW=null,nbt=0;const R0=Rk[0];
  const cap=(id,i0,yEdge,Rap,down,mode,stp)=>{const xc=x0+i0*s+s/2,Rc=Rap/Math.cos(C),cy=down?yEdge+Rap:yEdge-Rap,poly=[];
    for(let k=0;k<N;k++){const an=(down?-Math.PI/2:Math.PI/2)-C+k*2*C;poly.push([xc+Rc*Math.cos(an),cy+Rc*Math.sin(an)])}
    const parent=down?lowId(i0):topId(i0),angTo=down?Math.PI/2-phi[0]:Math.PI/2+phi[K-1];
    P.push({id,poly,holes:hang&&down?[[xc,cy,hr]]:undefined,pivot:[xc-w[down?0:K]/2,yEdge],parent,ax:'x',dir:down?1:-1,ang:angTo,st:stp,win:down?undefined:[.6,1],off:[0,down?.8:-.8,0]});creases.push([[xc-w[down?0:K]/2,yEdge],[xc+w[down?0:K]/2,yEdge]]);
    const frame=(A,Bq)=>{const ex=Bq[0]-A[0],ey=Bq[1]-A[1],el=Math.hypot(ex,ey),mx=(A[0]+Bq[0])/2-xc,my=(A[1]+Bq[1])/2-cy,nl=Math.hypot(mx,my);return {u:[ex/el,ey/el],n:[mx/nl,my/nl],phi:Math.atan2(-mx/nl,-my/nl),mid:[(A[0]+Bq[0])/2,(A[1]+Bq[1])/2]}};
    if(mode==='glue'){const hb=Math.min(10,w[down?0:K]*.3),ks=N<=5?[...Array(N-1)].map((_,i)=>i+1):[...Array(N-3)].map((_,i)=>i+2);
      for(const k of ks){const A=poly[k],Bq=poly[(k+1)%N],{u,n,phi:ph}=frame(A,Bq),tp=.6;
        P.push({id:(down?'bt':'lt')+k,poly:[A,Bq,[Bq[0]+n[0]*hb-u[0]*hb*tp,Bq[1]+n[1]*hb-u[1]*hb*tp],[A[0]+n[0]*hb+u[0]*hb*tp,A[1]+n[1]*hb+u[1]*hb*tp]],pivot:A,parent:id,phi:ph,ax:'x',dir:-1,ang:Math.PI/2,st:stp,win:[0,.35],glue:true});creases.push([A,Bq]);if(down)nbt++}}
    else{const Kq=Math.floor(N/2),A=poly[Kq],Bq=poly[(Kq+1)%N],{u,n,phi:ph,mid}=frame(A,Bq),pt=(o,du,dn)=>[o[0]+u[0]*du+n[0]*dn,o[1]+u[1]*du+n[1]*dn];
      P.push({id:'tuck',poly:[A,Bq,pt(Bq,-h1*.35,h1),pt(mid,lw/2,h1),pt(mid,lw/2-1.5,h2),pt(mid,-lw/2+1.5,h2),pt(mid,-lw/2,h1),pt(A,h1*.35,h1)],pivot:A,parent:id,phi:ph,ax:'x',dir:down?1:-1,ang:Math.PI/2-.07,st:stp,win:[.4,1]});creases.push([A,Bq]);
      lockW=((down?i0+Kq:i0-Kq)%N+N)%N;const xs=x0+lockW*s+s/2,ys=down?yEdge-h1-1:yEdge+h1+1;slit=[[xs-lw/2-.5,ys],[xs+lw/2+.5,ys]]}};
  const bi=Math.min(N-1,Math.max(0,Math.ceil((R0/Math.cos(C)+10-s/2-x0)/s)));
  cap('base',bi,yLow,R0,true,baseClosure,1);
  if(lid)cap('lid',Math.floor(N/2),yHigh,Rk[K],false,lidClosure,3);
  const lockBand=lockW===null?null:(lid?topId(lockW):lowId(lockW));
  const greetW=[...new Set([Math.round(N/4),Math.round(3*N/4)])].filter(i=>i>0&&i<N),brandW=Math.floor(N/2);
  if(pcut&&Hb>40)for(let i=1;i<N;i+=2){if(greetW.includes(i)||i===brandW||(lockBand==='p'+i))continue;const p=P.find(q=>q.id==='p'+i),c=paperCut(x0+i*s+s/2,T+Hb/2,s,Hb);if(c.length)p.cutouts=c}
  P.push({id:'glue',poly:[[x0,T],[x0,B],[0,B-g*.6],[0,T+g*.6]],pivot:[x0,T],parent:'p0',ax:'y',dir:-1,ang:2*C,st:0,off:[.5,0,-.5]});
  let SW=Math.max(g+N*s+10,...P.flatMap(p=>p.poly.map(q=>q[0]+2))),SH=Math.max(...P.flatMap(p=>p.poly.map(q=>q[1])))+2;
  // 3D frame: origin at the belt's top-left corner; y up
  const y3=k=>Yk[k]-Yk[e+1],floorY=y3(0),topY=y3(K);
  const nf=[0,3,4,6].includes(+S.fins)?+S.fins:0,ext=nf?Hp*.12:0;
  if(nf){const bodyH=Yk[K]-Yk[0],fe=Math.max(25,bodyH*Math.min(.45,Math.max(.15,+S.fin_size||.35))),fs=Math.max(18,a*Math.min(1.2,Math.max(.4,(+S.fin_size||.35)*2))),tw=Math.min(12,fe*.2),gap=6;
    let ox=gap+tw,oy=SH+gap;
    for(let j=0;j<nf;j++){const x=ox+j*(tw+fs+gap),y=oy,ci=Math.round(j*N/nf)%N,tc=(ci+.5)*2*Math.PI/N,R=Rk[0]/Math.cos(C),
        pos=[s/2+R*Math.sin(tc),floorY+fe,-a+R*Math.cos(tc)];
      P.push({id:'fin'+j,poly:[[x,y],[x+fs*.85,y+fe*.5],[x+fs,y+fe+ext],[x+fs*.55,y+fe+ext],[x,y+fe]],pivot:[x,y],free:{pos,rot:[0,tc-Math.PI/2,0],st:4,win:[0,1]},fin:true});
      P.push({id:'ftab'+j,poly:[[x,y],[x,y+fe],[x-tw,y+fe-tw*.6],[x-tw,y+tw*.6]],pivot:[x,y],parent:'fin'+j,ax:'y',dir:-1,ang:Math.PI/2-C,st:4,win:[0,.4],glue:true});
      creases.push([[x,y],[x,y+fe]])}
    SW=Math.max(SW,ox+nf*(tw+fs+gap));SH=Math.max(SH,oy+fe+ext+2)}
  const ztN=zips.length,shape=`${N}-sided, ${K} rings traced from the AI's silhouette${nf?`, ${nf} fins`:''}`;
  const innerStep=inner==='trays'?(hang?'Glue in the washer, drop in the '+(tiers>1?'2 trays':'tray'):'Drop in the '+(tiers>1?'2 trays':'tray')):'Drop in the cradle';
  const G={clear:(topY-floorY)*.6+ext+20,kind:'custom',N,a,s,g,T,B,SW,SH,P,creases,slits:slit?[slit]:[],H:Hb,x0,bi,closure,hang,inner,tiers,zip:ztN>0,ztN,nbt,lockW,lockBand,lidClosure,baseClosure,lid,lw,h1,h2,hr,ro:hang&&!lid?3.2:0,top:'profile',
    fc:[s/2,(topY+floorY-ext)/2,-a],dim:[2*a/Math.cos(C)+(nf?2*a:0),2*a/Math.cos(C),topY-floorY+ext],packY:SH-2,
    steps:[`Fold the ${N} walls, glue the seam`,(e>0?'Fold the lower panels in, ':'')+(baseClosure==='glue'?`fold the base up, glue its ${nbt} tabs`:'close the base: tuck flap in, lock tab through the slot'),innerStep,
      (K-1>e?`Fold the upper panels in${ztN?', glue the zip tabs':''}`:'Fold the top')+(lid?(lidClosure==='glue'?', glue the lid shut':', close the lid: lock tab through the slot'):''),nf?`Glue on the ${nf} fins`:'Done'],
    tb,a0,greetW,brandW,shape,surf:{mk:S.print==='markings',sc:Math.min(2,Math.max(.4,+S.print_scale||1)),trim:S.trim===true||(S.trim!==false&&S.print!=='markings')},size:`${(2*a0).toFixed(0)} × ${(Hp).toFixed(0)}`,sizeL:`${shape}; product space across × tall, mm (fits ${L.toFixed(0)}×${W.toFixed(0)} footprint)`};
  G.steps[1]=G.steps[1][0].toUpperCase()+G.steps[1].slice(1);
  if(!nf)G.steps.pop();
  if(hang){G.steps.push('Thread the cord up through every hole and out of the tip, knot it under the base');G.deco={top:[s/2,topY,-a],bot:[s/2,floorY-ext,-a],r:4,cord:topY-floorY}}
  const ac=Math.min(R0,a)-tb/2-.5,Rc=ac/Math.cos(C),plat=[];for(let k=0;k<N;k++){const an=-Math.PI/2-C+k*2*C;plat.push([Rc*Math.cos(an),Rc*Math.sin(an)])}
  if(inner==='trays'){const tH=Math.max(12,Math.min(Hp/tiers*.5,(topY-floorY)/tiers*.4)),trays=[...Array(tiers)].map((_,j)=>({plat,h:tH,hole:hang?hr:0,label:tiers>1?`Tray ${j+1}`:'Tray',pos:[s/2,floorY+tb+.4+j*(tH+.8),-a],win:j?[.5,1]:[.2,.65]}));
    G.trayH=tH;const wR=Math.min(20,R0*.45);G.wR=hang?wR:0;
    return finish(G,sup,{trays,washers:hang?[{R:wR,hr,pos:[s/2,floorY+.7,-a],win:[0,.22]}]:null})}
  return finish(G,sup,{plat,legH:Math.min(H*.25,20),floor:[s/2,floorY,-a]});
}
function paintCustom(G,th,brand,prod){
  if(G.poly)return paintPoly(G,th,brand,prod);
  const k=Math.min(2048/G.SW,2048/G.SH,8),cv=document.createElement('canvas');cv.width=Math.round(G.SW*k);cv.height=Math.round(G.SH*k);
  const c=cv.getContext('2d');c.scale(k,k);const lt=th.bg2,dk=th.bg,{s,T,B,H,x0,N}=G;
  const path=p=>{c.beginPath();p.poly.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()};
  const SF=G.surf||{},mk=SF.mk,d=s*(SF.sc||1),yEq=(T+B)/2,colOf=id=>{const m=/^p(\d+)$/.exec(id)||/^[ud]\d+_(\d+)$/.exec(id);return m?+m[1]:-1};
  // markings: the AI's tile is the object's own surface (a ball's patches, a fruit's stripes), so it is printed solid and laid out like a globe:
  // rows every d from the widest band, tiles on each panel's centre line in even rows and on the seams in odd rows; panel width w(y) sets the spacing
  const cols={};if(mk)for(const p of G.P){const i=colOf(p.id);if(i>=0)(cols[i]=cols[i]||[]).push(p.poly)}
  const wAt=(poly,y)=>{const xs=[];for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];if((y-a[1])*(y-b[1])<=0&&a[1]!==b[1])xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}return xs.length>1?Math.max(...xs)-Math.min(...xs):0};
  const colW=(i,y)=>{let best=0,bd=1e9;for(const q of cols[i]||[]){const ys=q.map(v=>v[1]),lo=Math.min(...ys),hi=Math.max(...ys),yy=Math.min(hi,Math.max(lo,y)),dd=Math.abs(yy-y);const w=wAt(q,yy);if(w>0&&(dd<bd||(dd===bd&&w>best))){bd=dd;best=w}}return best};
  const tile=(x,y,r,a)=>{if(r<.8)return;if(th.patternImg){c.save();c.translate(x,y);c.rotate(a);c.drawImage(th.patternImg,-r,-r,2*r,2*r);c.restore()}else motif(c,th,x,y,r*.8,a)};
  const markings=(p,i)=>{const ys=p.poly.map(q=>q[1]),dy=d*.866,y0=Math.min(...ys)-d,y1=Math.max(...ys)+d,xc=x0+i*s+s/2;
    for(let j=Math.floor((y0-yEq)/dy);yEq+j*dy<=y1;j++){const y=yEq+j*dy,w=colW(i,y);if(w<2)continue;const dw=(colW(i,y+1)-colW(i,y-1))/2;
      // tiles about one tile apart around the ring: every st-th panel, st a divisor of N so the ring closes evenly; odd rows shift half a step (a hex lattice)
      let st=1;for(let k=1;k<=N;k++)if(N%k===0&&Math.abs(k*w-d)<Math.abs(st*w-d))st=k;const r=d/2*Math.min(1,st*w/d),o=(j&1)?st/2:0,U=Math.ceil(r/w)+1;if(r<d*.22)continue;
      for(let h=-2*U;h<=2*U;h++){const u=h/2,t=i+u-o,m=((t%st)+st)%st;if(Math.min(m,st-m)>1e-6)continue;tile(xc+u*w,y,r,-Math.atan(u*dw))}}};
  for(const p of G.P){if(p.insert!==undefined)continue;path(p);
    if(p.id==='glue'||p.glue){c.fillStyle='#d9cdb8';c.fill();continue}
    if(mk&&(p.id==='base'||p.id==='lid'||p.id==='tuck')){c.fillStyle=lt;c.fill();if(p.id!=='tuck'){const cx=p.poly.reduce((t,q)=>t+q[0],0)/p.poly.length,cy=p.poly.reduce((t,q)=>t+q[1],0)/p.poly.length,ir=Math.min(...p.poly.map(q=>Math.hypot(q[0]-cx,q[1]-cy)));c.save();path(p);c.clip();tile(cx,cy,Math.min(d/2,ir*.95),0);c.restore()}continue}
    const xs=p.poly.map(q=>q[0]),ys=p.poly.map(q=>q[1]),xa=Math.min(...xs),xb=Math.max(...xs),gr=c.createLinearGradient(xa,0,xb,0);
    if(p.fin){gr.addColorStop(0,th.gold);gr.addColorStop(1,dk);c.fillStyle=gr;c.fill();c.save();path(p);c.clip();c.strokeStyle=th.ink;c.globalAlpha=.5;c.lineWidth=1.2;c.stroke();c.restore();continue}
    if(p.id==='base'||p.id==='lid'||p.id==='tuck'){c.fillStyle=dk;c.fill();continue}
    gr.addColorStop(0,dk);gr.addColorStop(.5,lt);gr.addColorStop(1,dk);c.fillStyle=gr;c.fill();
    if(mk&&colOf(p.id)>=0){c.save();path(p);c.clip();markings(p,colOf(p.id));c.restore();continue}
    if(/^(p\d|u|d)/.test(p.id)){c.save();path(p);c.clip();c.globalAlpha=.2;const unit=Math.max(8,s/3),cx=(xa+xb)/2;for(let y=Math.min(...ys)+unit/2;y<Math.max(...ys);y+=unit*1.2)motif(c,th,cx+((y/unit|0)%2?-s/4:s/4),y,unit*.32,0);c.globalAlpha=1;
      const bw=Math.max(1.2,s*.03);c.fillStyle=th.gold;if(SF.trim!==false&&/^p\d/.test(p.id)){c.fillRect(xa,T,s,bw);c.fillRect(xa,B-bw,s,bw)}c.restore()}
  }
  cutOutline(c,G,th.gold);
  const cx=x0+s/2,er=Math.min(s*.42,H*.32);if(!mk)emblem(c,th,cx,T+H*.42,er);
  if(!mk&&H>er*2.9)text(c,brand,cx,T+H*.42+er*1.25,s*.9,Math.min(s*.13,H*.08),th.ink,800);
  const side=(i,str,col,sz)=>{if(sz<3)return;const x=x0+i*s+s/2;c.save();c.translate(x,T+H/2);c.rotate(-Math.PI/2);text(c,str,0,0,H*.85,sz,col,800);c.restore()};
  G.greetW.forEach(i=>{if(i!==G.brandW)side(i,th.greet,th.gold,Math.min(s*.2,H*.12))});
  if(G.brandW>0&&Math.min(s*.18,H*.1)>=3){const xb=x0+G.brandW*s+s/2;c.save();c.translate(xb,T+H/2);c.rotate(-Math.PI/2);text(c,brand,0,-s*.12,H*.85,Math.min(s*.18,H*.1),th.ink,800);text(c,prod,0,s*.16,H*.85,Math.min(s*.1,H*.07),th.ink,400);c.restore()}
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
  if(G.poly)return notesPoly(G);
  const pc=id=>G.P.find(p=>p.id===id),box=ps=>{const q=ps.flatMap(p=>p.poly);const X=q.map(v=>v[0]),Y=q.map(v=>v[1]);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]},
    cen=p=>{const b=box([p]);return [(b[0]+b[2])/2,(b[1]+b[3])/2]},vb=(b,m)=>[b[0]-m,b[1]-m,b[2]-b[0]+2*m,b[3]-b[1]+2*m];
  const marks=[],add=(n,to,dx,dy)=>marks.push({n,to,at:[to[0]+dx,to[1]+dy]}),det=[],{s,x0,T,B,N}=G;
  const base=pc('base'),tuck=pc('tuck'),bts=G.P.filter(p=>/^bt/.test(p.id)),zts=G.P.filter(p=>/^z[ud]/.test(p.id)),fin=pc('fin0'),ftab=pc('ftab0'),tray=pc('tray0'),w=pc('washer0');
  add(1,cen(pc('glue')),-12,-14);
  det.push({n:[1],title:'Glue flap (糊口)',text:`Glued inside panel ${N} to close the ring of panels.`,vb:vb([0,T,x0+s*.7,Math.min(B,T+s*2.2)],6)});
  if(zts.length){const z=zts[0],pid=z.parent,pi=G.P.find(q=>q.id===pid),pj=G.P.find(q=>q.id===pid.replace(/_\d+$/,'_1'));add(2,cen(z),12,6);
    det.push({n:[2],title:'Zip tabs (粘片) between panels',text:`${zts.length} hatched tabs on the shaped panels glue under the next panel, so the curved body keeps its silhouette.${G.ro?' The tip leaves a Ø'+(2*G.ro).toFixed(0)+' mm opening for the cord.':''}`,vb:vb(box([pi,pj||pi,z]),5)})}
  if(bts.length){add(2,cen(bts[Math.floor(bts.length/2)]),0,12);
    det.push({n:[2],title:'Base glue tabs (粘片)',text:`${bts.length} tabs fold up and glue inside the lower walls, so the base is locked for good.`,vb:vb(box([base,...bts]),6)})}
  if(tuck){add(3,cen(tuck),G.a*.6+12,0);
    const capP=G.lid&&G.lidClosure==='tuck_lock'?pc('lid'):base;det.push({n:[3],title:'Tuck flap (插舌) with lock tab (卡舌)',text:`The ${capP.id} folds over, the tuck flap slides inside panel ${G.lockW+1}. Its narrow end is the lock tab. The box opens and closes here, with no glue.`,vb:vb(box([capP,tuck]),6)});
    const sl=G.slits[0],m=[(sl[0][0]+sl[1][0])/2,sl[0][1]];add(4,m,s*.35,-14);
    det.push({n:[4],title:'Lock slot (卡槽)',text:`A ${(G.lw+1).toFixed(0)} mm slit ${(G.h1+1).toFixed(0)} mm from the fold on panel ${G.lockW+1}. The lock tab pokes through it, so the ${G.lid?'lid':'base'} can't spring open.`,vb:vb([m[0]-s*.6,m[1]-G.h1-8,m[0]+s*.6,m[1]+G.h1+8],3)})}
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
  if(G.poly)return polyAsm(G,NO);
  const keys=[[1,'Glue flap (糊口)',`glued inside panel ${G.N} at the factory to close the ring.`]];
  const zts=G.P.filter(p=>/^z[ud]/.test(p.id)).length,bts=G.nbt,fts=G.P.filter(p=>/^ftab/.test(p.id)).length;
  if(zts||bts||fts)keys.push([2,'Glue tabs (粘片), hatched',[zts?`${zts} zip tabs join the shaped panels`:'',bts?`${bts} tabs fix the base`:'',fts?`${fts} tabs fix the fins`:''].filter(Boolean).join(', ')+'.']);
  if(G.closure!=='glue'){const w=G.lid?'lid':'base';keys.push([3,'Tuck flap (插舌) with lock tab (卡舌)',`on the ${w}, slides inside panel ${G.lockW+1}. This is where the product goes in.`]);
    keys.push([4,'Lock slot (卡槽)',`a ${(G.lw+1).toFixed(0)} mm slit in panel ${G.lockW+1}: the lock tab pushes through it, so the ${w} stays shut with no glue.`])}
  if(G.hang)keys.push([5,`Cord holes (穿绳孔), Ø${2*G.hr} mm`,'in the base and trays, all on the centre line, with the cord leaving through the trimmed tip.']);
  if(G.wR)keys.push([6,'Washer (垫片)','glued inside the base around the hole, so the knot cannot tear through.']);
  if(G.P.some(p=>p.id==='tray0'))keys.push([7,'Tray side walls (托盘侧墙)',`fold up 90° and hold the product centred${G.tiers>1?' on 2 levels':''}.`]);
  else if(G.P.some(p=>p.id==='cradle'))keys.push([7,'Cradle','its legs fold down and hold the product centred on the base.']);
  if(G.cutPct)keys.push([8,'Paper-cut windows (剪纸窗花)',`theme shapes on the plain walls only, removing ${G.cutPct}% of the wall. Walls with print, and the wall with the lock slot, stay solid.`]);
  if(G.P.some(p=>p.id==='fin0'))keys.push([9,'Fins','glued on the corners; their tips are the feet.']);
  return `<h3>How it goes together</h3><ol class="keys">${keys.map(([n,t,d])=>`<li><span class="nb">${n}</span><span><b>${t}</b>: ${d}</span></li>`).join('')}</ol>
    <h3>Details</h3><div class="details">${NO.det.map(d=>`<div class="dcard"><svg viewBox="${d.vb.map(v=>v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${d.title}"><use href="#dlmain"/></svg><b>${d.n.map(n=>`<span class="nb">${n}</span>`).join(' ')} ${d.title}</b><span>${d.text}</span></div>`).join('')}</div>`;
}
