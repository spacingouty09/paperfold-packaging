/* ---------- polyhedron boxes: real solids (a football is a truncated icosahedron) unfolded into one net ----------
   The AI names a solid; the engine builds it, stands it on its largest face, sizes it so the product fits inside and
   through the lid, unfolds it into a non-overlapping net with glue tabs, and makes the top face a tuck-lock lid. */
const POLY_SOLIDS=['cube','octahedron','dodecahedron','icosahedron','truncated_octahedron','cuboctahedron','rhombicuboctahedron','icosidodecahedron','truncated_icosahedron'];
const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2])};
V3.norm=a=>V3.mul(a,1/V3.len(a));
function polyPoints(name){
  const F=(1+Math.sqrt(5))/2,pts=[],signs=v=>{let o=[[]];for(const x of v)o=o.flatMap(q=>x?[[...q,x],[...q,-x]]:[[...q,0]]);return o},
    cyc=v=>[[v[0],v[1],v[2]],[v[1],v[2],v[0]],[v[2],v[0],v[1]]],perm=v=>[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(p=>p.map(i=>v[i])),one=v=>[v],
    add=(v,g)=>g(v).forEach(b=>signs(b).forEach(s=>{if(!pts.some(q=>V3.len(V3.sub(q,s))<1e-6))pts.push(s)}));
  switch(name){
    case 'cube':add([1,1,1],one);break;
    case 'octahedron':add([1,0,0],perm);break;
    case 'icosahedron':add([0,1,F],cyc);break;
    case 'dodecahedron':add([1,1,1],one);add([0,1/F,F],cyc);break;
    case 'truncated_octahedron':add([0,1,2],perm);break;
    case 'cuboctahedron':add([1,1,0],perm);break;
    case 'rhombicuboctahedron':add([1,1,1+Math.SQRT2],perm);break;
    case 'icosidodecahedron':add([0,0,F],cyc);add([.5,F/2,F*F/2],cyc);break;
    default:add([0,1,3*F],cyc);add([1,2+F,2*F],cyc);add([F,2,F*F*F],cyc);   // truncated icosahedron: 12 pentagons, 20 hexagons
  }
  return pts}
// convex hull faces (every vertex of these solids is on the hull), each ordered counter-clockwise seen from outside
function polyHull(P){
  const n=P.length,faces=[],seen=new Set();
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){
    let nm=V3.cross(V3.sub(P[j],P[i]),V3.sub(P[k],P[i]));const l=V3.len(nm);if(l<1e-9)continue;nm=V3.mul(nm,1/l);let d=V3.dot(nm,P[i]);
    let pos=0,neg=0;const on=[];for(let m=0;m<n;m++){const s=V3.dot(nm,P[m])-d;if(s>1e-6)pos++;else if(s<-1e-6)neg++;else on.push(m)}
    if(pos&&neg)continue;if(pos){nm=V3.mul(nm,-1);d=-d}
    const key=on.join(',');if(seen.has(key))continue;seen.add(key);
    const c=V3.mul(on.reduce((t,m)=>V3.add(t,P[m]),[0,0,0]),1/on.length),u=V3.norm(V3.sub(P[on[0]],c)),w=V3.cross(nm,u);
    on.sort((a,b)=>{const pa=V3.sub(P[a],c),pb=V3.sub(P[b],c);return Math.atan2(V3.dot(pa,w),V3.dot(pa,u))-Math.atan2(V3.dot(pb,w),V3.dot(pb,u))});
    faces.push({v:on,n:nm,d,c})}
  return faces}
// 2D helpers for the net
const P2={sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],add:(a,b)=>[a[0]+b[0],a[1]+b[1]],mul:(a,k)=>[a[0]*k,a[1]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1],len:a=>Math.hypot(a[0],a[1])};
function satOverlap(A,B,tol){ // convex polygons overlap by more than tol (touching along an edge is fine)
  for(const Q of [A,B])for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],nx=b[1]-a[1],ny=a[0]-b[0],l=Math.hypot(nx,ny);if(l<1e-9)continue;
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of A){const t=(p[0]*nx+p[1]*ny)/l;a0=Math.min(a0,t);a1=Math.max(a1,t)}for(const p of B){const t=(p[0]*nx+p[1]*ny)/l;b0=Math.min(b0,t);b1=Math.max(b1,t)}
    if(Math.min(a1,b1)-Math.max(a0,b0)<tol)return false}
  return true}
function geomPoly(L,W,H,sup,tb=0,S={}){
  const name=POLY_SOLIDS.includes(S.solid)?S.solid:'truncated_icosahedron';
  let pts=polyPoints(name),faces=polyHull(pts);
  // stand it on its largest face (most sides): rotate that face's normal to straight down
  const nv=Math.max(...faces.map(f=>f.v.length)),bot=faces.findIndex(f=>f.v.length===nv);
  {const a=faces[bot].n,b=[0,-1,0],ax=V3.cross(a,b),s=V3.len(ax),c=V3.dot(a,b);
   if(s>1e-9){const k=V3.mul(ax,1/s),th=Math.atan2(s,c),rot=v=>V3.add(V3.add(V3.mul(v,Math.cos(th)),V3.mul(V3.cross(k,v),Math.sin(th))),V3.mul(k,V3.dot(k,v)*(1-Math.cos(th))));pts=pts.map(rot)}
   else if(c<0)pts=pts.map(v=>[v[0],-v[1],-v[2]]);
   faces=polyHull(pts)}
  const B0=faces.findIndex(f=>f.n[1]<-1+1e-6),top=faces.reduce((b,f,i)=>f.n[1]>faces[b].n[1]?i:b,0),F=faces.length;
  const e0=V3.len(V3.sub(pts[faces[0].v[0]],pts[faces[0].v[1]]));                        // unit edge length
  // edges and neighbours
  const edges=new Map(),ek=(a,b)=>a<b?a+'_'+b:b+'_'+a;
  faces.forEach((f,i)=>f.v.forEach((a,j)=>{const b=f.v[(j+1)%f.v.length],k=ek(a,b);if(!edges.has(k))edges.set(k,{a,b,f:[]});edges.get(k).f.push(i)}));
  const nbr=i=>[...edges.values()].filter(e=>e.f.includes(i)).map(e=>e.f[0]===i?e.f[1]:e.f[0]);
  // the opening: just the top face, or (on solids with many small faces) the top face with its ring of neighbours as one domed lid
  const caps=[[top]];if(1+nbr(top).length<=F/4)caps.push([top,...nbr(top)]);
  const hull2=Q=>{const p=Q.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
    for(const q of p){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}for(const q of p.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}return lo.slice(0,-1).concat(up.slice(0,-1))};
  const openingOf=cap=>{const vs=new Set();for(const e of edges.values())if(cap.includes(e.f[0])!==cap.includes(e.f[1])){vs.add(e.a);vs.add(e.b)}return hull2([...vs].map(m=>[pts[m][0],pts[m][2]]))};
  // size: the product (L×W×H, any turn about the vertical) sits on the base inside every face, and passes through the opening on its smallest side
  // product bottom: on the base (t=1), or lifted towards the middle on a cradle (t<1), which lets round solids shrink a lot
  const yb=k=>-faces[B0].d*k+tb+.6,y0Of=(k,t)=>t>=1?yb(k):(1-t)*(-H/2)+t*yb(k);
  const inside=(k,ang,t=1)=>{const c=Math.cos(ang),s=Math.sin(ang),y0=y0Of(k,t),cs=[],put=(x,z,y)=>cs.push([x*c-z*s,y,x*s+z*c]);
    if(t<1&&y0-.8-(-faces[B0].d*k+tb)<10)return false;                                   // cradle legs need room
    for(const sx of [-1,1])for(const sz of [-1,1]){put(sx*L/2,sz*W/2,y0);put(sx*L/2,sz*W/2,y0+H);if(t<1)put(sx*(L/2+1),sz*(W/2+1),y0-1)}
    return faces.every(f=>cs.every(p=>V3.dot(f.n,p)<=f.d*k-tb-.5))};
  const dims=[[L,W],[L,H],[W,H]].sort((a,b)=>a[0]*a[1]-b[0]*b[1])[0];
  const through=(k,ang,op)=>{const pl=op.map(q=>[q[0]*k,q[1]*k]),c=Math.cos(ang),s=Math.sin(ang);
    return [[1,1],[1,-1],[-1,1],[-1,-1]].every(([sx,sz])=>{const x=sx*dims[0]/2,z=sz*dims[1]/2,q=[x*c-z*s,x*s+z*c];
      for(let i=0;i<pl.length;i++){const a=pl[i],b=pl[(i+1)%pl.length];if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])<-1e-6)return false}return true})};
  const sizeFor=(op,t)=>{const ok=k=>{let a=false,b=false;for(let i=0;i<12&&!(a&&b);i++){const ang=i*Math.PI/24;a=a||inside(k,ang,t);b=b||through(k,ang,op)}return a&&b};
    let lo=1,hi=2000;for(let i=0;i<50;i++){const m=(lo+hi)/2;if(ok(m))hi=m;else lo=m}return hi};
  // pick the lid (top face, or a domed cap when that is clearly smaller) and the product height (on the base, or centred on a cradle when that is clearly smaller)
  const ts=sup&&S.inner!=='none'?[1,.6,.3,0]:[1];let pick=null;
  caps.forEach((cp,ci)=>{const op=openingOf(cp);let kb=0;for(const t of ts){const k=sizeFor(op,t);if(t===1)kb=k;const sc=k/(ci?.85:1)/(t<1?.9:1);if(!pick||sc<pick.sc)pick={sc,k,ci,t,kb}}});
  const ci=pick.ci,cap=caps[ci],K=pick.k,tC=pick.t,E=e0*K;
  const inCap=i=>cap.includes(i),crossing=e=>inCap(e.f[0])!==inCap(e.f[1]);
  const X=pts.map(v=>V3.mul(v,K)),Fd=faces.map(f=>({...f,d:f.d*K,c:V3.mul(f.c,K)}));
  const extAng=(i,j)=>Math.acos(Math.max(-1,Math.min(1,V3.dot(Fd[i].n,Fd[j].n))));
  // tab, tuck and slot sizes
  const tabH=Math.min(8,Math.max(5,E*.22)),lw=Math.min(E*.32,14),h1=Math.min(16,Math.max(8,E*.4)),h2=h1+Math.max(5,lw*.55);
  const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(12345);
  // lay faces out across a spanning tree of shared edges (each child unfolded about the edge into its parent's plane)
  function layout(par){
    const pos=Array(F),order=[B0],kids=Array.from({length:F},()=>[]);par.forEach((p,i)=>{if(p)kids[p.f].push(i)});
    {const f=Fd[B0],u=V3.norm(V3.sub(X[f.v[1]],X[f.v[0]])),w=V3.cross(f.n,u);pos[B0]=new Map(f.v.map(m=>{const r=V3.sub(X[m],f.c);return [m,[V3.dot(r,u),-V3.dot(r,w)]]}))}
    for(let q=0;q<order.length;q++){const i=order[q];for(const g of kids[i]){const {a,b}=par[g],A2=pos[i].get(a),Bb=pos[i].get(b),e2=P2.mul(P2.sub(Bb,A2),1/P2.len(P2.sub(Bb,A2)));
        const fc2=[...pos[i].values()].reduce((t,p)=>P2.add(t,p),[0,0]).map(v=>v/pos[i].size);let m2=[-e2[1],e2[0]];if(P2.dot(P2.sub(fc2,A2),m2)>0)m2=P2.mul(m2,-1);
        const f=Fd[g],ee=V3.norm(V3.sub(X[b],X[a]));let mg=V3.norm(V3.cross(f.n,ee));if(V3.dot(V3.sub(f.c,X[a]),mg)<0)mg=V3.mul(mg,-1);
        pos[g]=new Map(f.v.map(m=>{const r=V3.sub(X[m],X[a]);return [m,P2.add(P2.add(A2,P2.mul(e2,V3.dot(r,ee))),P2.mul(m2,V3.dot(r,mg)))]}));order.push(g)}}
    return {pos,order}}
  const polyOf=(pos,i)=>Fd[i].v.map(m=>pos[i].get(m));
  const cen=pl=>pl.reduce((t,p)=>P2.add(t,p),[0,0]).map(v=>v/pl.length);
  const link=(i,k)=>{const e=edges.get(k),fi=Fd[i].v,fwd=fi[(fi.indexOf(e.a)+1)%fi.length]===e.b;return {f:i,a:fwd?e.a:e.b,b:fwd?e.b:e.a,k}};
  const edgeOf=(i,j)=>[...edges].find(([k,e])=>e.f.includes(i)&&e.f.includes(j))[0];
  const cross=[...edges].filter(([k,e])=>crossing(e));
  function attempt(){
    // steepest-edge unfolding of the body: cut every vertex's steepest edge towards a slightly tilted "up"; uncut body edges join the body faces
    const c=V3.norm([(rnd()-.5)*.9,1,(rnd()-.5)*.9]),cut=new Set();
    X.forEach((v,i)=>{let best=null,bv=-1e9;for(const [k,e] of edges){if(e.a!==i&&e.b!==i)continue;const o=e.a===i?e.b:e.a,s=V3.dot(c,V3.norm(V3.sub(X[o],v)));if(s>bv){bv=s;best=k}}if(bv>1e-9)cut.add(best)});
    const par=Array(F).fill(null),seen=new Set([B0]),q=[B0];
    while(q.length){const i=q.shift();for(const [k,e] of edges){if(cut.has(k)||!e.f.includes(i)||crossing(e)||inCap(e.f[0]))continue;const g=e.f[0]===i?e.f[1]:e.f[0];if(seen.has(g))continue;seen.add(g);par[g]=link(i,k);q.push(g)}}
    if(seen.size!==F-cap.length)return null;
    // the lid hangs on one hinge; a domed lid is its top face with the ring faces folded down from it
    const [hk,he]=cross[Math.floor(rnd()*cross.length)],hb=inCap(he.f[0])?he.f[1]:he.f[0],hc=inCap(he.f[0])?he.f[0]:he.f[1];
    par[hc]=link(hb,hk);if(cap.length>1){if(hc!==top)par[top]=link(hc,edgeOf(hc,top));for(const r of cap)if(r!==top&&r!==hc)par[r]=link(top,edgeOf(top,r))}
    const tree=new Set(par.filter(Boolean).map(p=>p.k));
    const {pos,order}=layout(par),polys=order.map(i=>polyOf(pos,i));
    for(let i=0;i<polys.length;i++)for(let j=i+1;j<polys.length;j++)if(satOverlap(polys[i],polys[j],.4))return null;
    // tuck flap on the opening edge farthest from the hinge, lock slot in the body face across it
    const shapes=polys.slice(),tabs=[];let tuck=null,slit=null;
    {const hm=V3.mul(V3.add(X[he.a],X[he.b]),.5);let tk=null,bd=-1;for(const [k,e] of cross){if(k===hk)continue;const d=V3.len(V3.sub(V3.mul(V3.add(X[e.a],X[e.b]),.5),hm));if(d>bd){bd=d;tk=[k,e]}}
     const [,te]=tk,cf=inCap(te.f[0])?te.f[0]:te.f[1],Qf=inCap(te.f[0])?te.f[1]:te.f[0],a=te.a,b=te.b,A=pos[cf].get(a),Bq=pos[cf].get(b),e=P2.mul(P2.sub(Bq,A),1/P2.len(P2.sub(Bq,A))),lc=cen(polyOf(pos,cf));let m=[-e[1],e[0]];if(P2.dot(P2.sub(lc,A),m)>0)m=P2.mul(m,-1);
     const mid=P2.mul(P2.add(A,Bq),.5),pt=(o,al,out)=>P2.add(P2.add(o,P2.mul(e,al)),P2.mul(m,out));
     const qPoly=polyOf(pos,Qf),qa=pos[Qf].get(a),qb=pos[Qf].get(b),qe=P2.mul(P2.sub(qb,qa),1/P2.len(P2.sub(qb,qa))),qc=cen(qPoly);let qm=[-qe[1],qe[0]];if(P2.dot(P2.sub(qc,qa),qm)<0)qm=P2.mul(qm,-1);
     const depth=Math.min(...qPoly.map(p=>P2.dot(P2.sub(p,qa),qm)).filter(v=>v>1)),hh1=Math.min(h1,depth*.55),hh2=Math.min(h2,depth*.8);
     tuck={poly:[A,Bq,pt(Bq,-hh1*.35,hh1),pt(mid,lw/2,hh1),pt(mid,lw/2-1.5,hh2),pt(mid,-lw/2+1.5,hh2),pt(mid,-lw/2,hh1),pt(A,hh1*.35,hh1)],a,b,cf,f:Qf,h1:hh1};
     const qmid=P2.mul(P2.add(qa,qb),.5),sc0=P2.add(qmid,P2.mul(qm,hh1));slit=[P2.add(sc0,P2.mul(qe,-(lw+1)/2)),P2.add(sc0,P2.mul(qe,(lw+1)/2))];
     if(polys.some(p=>satOverlap(p,tuck.poly.slice(0,2).concat([pt(Bq,-hh1*.35,hh1),pt(A,hh1*.35,hh1)]),.4)))return null;shapes.push(tuck.poly)}
    // a glue tab tapers at each end to stay inside the free wedge of sheet there (at a net corner the gap can be only a few degrees)
    const wedge=(Pt,dir,m)=>{let a=Math.PI/2;for(const sh of shapes)sh.forEach((q,j)=>{if(P2.len(P2.sub(q,Pt))>1e-6)return;for(const o of [sh[(j+1)%sh.length],sh[(j+sh.length-1)%sh.length]]){const v=P2.sub(o,Pt),ph=Math.atan2(P2.dot(v,m),P2.dot(v,dir));if(ph>1e-6&&ph<a)a=ph}});return a};
    const taper=(A,Bq,inPt)=>{const L2=P2.len(P2.sub(Bq,A)),e=P2.mul(P2.sub(Bq,A),1/L2);let m=[-e[1],e[0]];if(P2.dot(P2.sub(inPt,A),m)>0)m=P2.mul(m,-1);
      const ang=a=>a>.3?Math.min(a-.09,.87):a*.6,bA=ang(wedge(A,e,m)),bB=ang(wedge(Bq,P2.mul(e,-1),m)),cp=L2/(1/Math.tan(bA)+1/Math.tan(bB)),h=Math.min(tabH,cp*.85);
      if(h<2.5)return null;return [A,Bq,P2.add(Bq,P2.add(P2.mul(e,-h/Math.tan(bB)),P2.mul(m,h))),P2.add(A,P2.add(P2.mul(e,h/Math.tan(bA)),P2.mul(m,h)))]};
    // glue tabs on every open edge except the lid opening
    for(const [k,e] of edges){if(tree.has(k)||crossing(e))continue;
      let placed=false;for(const fi of (rnd()<.5?e.f:[...e.f].reverse())){const A=pos[fi].get(e.a),Bq=pos[fi].get(e.b),t=taper(A,Bq,cen(polyOf(pos,fi)));if(!t)continue;
        if(shapes.some(s=>satOverlap(s,t,.3)))continue;shapes.push(t);tabs.push({poly:t,f:fi,g:e.f.find(x=>x!==fi),a:e.a,b:e.b});placed=true;break}
      if(!placed)return null}
    return {par,pos,order,tabs,tuck,slit,shapes,hc}}
  let net=null;for(let t=0;t<800&&!net;t++)net=attempt();
  if(!net)return null;
  // turn the net for the smallest sheet, then shift it to the margin
  const all=net.shapes.flat();let bestA=0,bestS=1e18;for(let t=0;t<36;t++){const a=t*Math.PI/36,c=Math.cos(a),s=Math.sin(a),xs=all.map(p=>p[0]*c-p[1]*s),ys=all.map(p=>p[0]*s+p[1]*c),S2=(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys));if(S2<bestS){bestS=S2;bestA=a}}
  const ca=Math.cos(bestA),sa=Math.sin(bestA),rx=all.map(p=>p[0]*ca-p[1]*sa),ry=all.map(p=>p[0]*sa+p[1]*ca),mx=Math.min(...rx)-8,my=Math.min(...ry)-8;
  const T2=p=>[p[0]*ca-p[1]*sa-mx,p[0]*sa+p[1]*ca-my];
  let SW=Math.max(...rx)-mx+8,SH=Math.max(...ry)-my+8;const lidSt=tC<1?2:1;
  // pieces: faces in tree order (parents first), then tabs, lid, tuck
  const P=[],creases=[],fid=i=>'f'+i,hingeOf=(A,Bq,body)=>{const E2=[Bq[0]-A[0],-(Bq[1]-A[1])],C2=[body[0]-A[0],-(body[1]-A[1])];return E2[0]*C2[1]-E2[1]*C2[0]>0?[A,Bq]:[Bq,A]};
  const posT=net.pos.map(m=>m&&new Map([...m].map(([k,v])=>[k,T2(v)])));
  for(const i of net.order){const poly=Fd[i].v.map(m=>posT[i].get(m)),pc={id:fid(i),poly,face:i,sides:Fd[i].v.length};
    if(i===B0)pc.pivot=poly[0];
    else{const p=net.par[i],[A,Bq]=hingeOf(posT[i].get(p.a),posT[i].get(p.b),cen(poly));Object.assign(pc,{pivot:A,phi:Math.atan2(-(Bq[1]-A[1]),Bq[0]-A[0]),parent:fid(p.f),ax:'x',dir:-1,ang:extAng(p.f,i),st:i===net.hc?lidSt:0,win:i===net.hc?[.35,1]:[0,1]});creases.push([A,Bq])}
    P.push(pc)}
  net.tabs.forEach((t,k)=>{const poly=t.poly.map(T2),[A,Bq]=hingeOf(poly[0],poly[1],cen(poly));P.push({id:'zt'+k,poly,pivot:A,phi:Math.atan2(-(Bq[1]-A[1]),Bq[0]-A[0]),parent:fid(t.f),ax:'x',dir:-1,ang:extAng(t.f,t.g)+.07,st:0,win:[0,.6],glue:true});creases.push([A,Bq])});
  {const t=net.tuck,poly=t.poly.map(T2),[A,Bq]=hingeOf(poly[0],poly[1],cen(poly));P.push({id:'tuck',poly,pivot:A,phi:Math.atan2(-(Bq[1]-A[1]),Bq[0]-A[0]),parent:fid(t.cf),ax:'x',dir:-1,ang:extAng(t.cf,t.f)+.07,st:lidSt,win:[0,.4]});creases.push([A,Bq])}
  const slit=net.slit.map(T2);
  // folded frame: the base is the root piece; local = M·(p − p0) + L0, its outside facing +z
  const rf=Fd[B0],r0=X[rf.v[0]],r1=X[rf.v[1]],l0=posT[B0].get(rf.v[0]),l1=posT[B0].get(rf.v[1]),piv=P[0].pivot;
  const L0=[l0[0]-piv[0],-(l0[1]-piv[1]),0],L1=[l1[0]-piv[0],-(l1[1]-piv[1]),0];
  const e1=V3.norm(V3.sub(r1,r0)),e3=rf.n,e2=V3.cross(e3,e1),f1=V3.norm(V3.sub(L1,L0)),f3=[0,0,1],f2=V3.cross(f3,f1);
  const M=[0,1,2].map(r=>[0,1,2].map(c=>f1[r]*e1[c]+f2[r]*e2[c]+f3[r]*e3[c])),Mv=v=>M.map(row=>V3.dot(row,v));
  const fc=V3.add(Mv(V3.mul(r0,-1)),L0),ys=X.map(v=>v[1]),xs=X.map(v=>v[0]),zs=X.map(v=>v[2]);
  const dim=[Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),Math.max(...zs)-Math.min(...zs)];
  // cradle: a platform under the product with 4 legs that fold down and lean in to stand on the base face, packed into a gap in the net
  let cradle=null;
  if(tC<1){
    const ang=[...Array(12)].map((_,i)=>i*Math.PI/24).find(a=>inside(K,a,tC))||0,y0=y0Of(K,tC),yP=y0-.4,floor=-Fd[B0].d+tb,legH=yP-floor-.4;
    const fb=Fd[B0],rIn=Math.min(...fb.v.map((m,j)=>V3.len(V3.sub(V3.mul(V3.add(X[m],X[fb.v[(j+1)%fb.v.length]]),.5),fb.c))));
    const a=L/2+1,b=W/2+1,cc=Math.max(4,Math.min((rIn-2)/1.32,a,b)),wf=cc*.85,lx=Math.hypot(a-cc,legH),ly=Math.hypot(b-cc,legH),ax=Math.PI/2+Math.atan2(a-cc,legH),ay=Math.PI/2+Math.atan2(b-cc,legH);
    const plat=[[-a,-b],[a,-b],[a,b],[-a,b]],legs=[
      {A:[a,-b],B:[a,b],poly:[[a,-b],[a,b],[a+lx,wf],[a+lx,-wf]],ang:ax},{A:[a,b],B:[-a,b],poly:[[a,b],[-a,b],[-wf,b+ly],[wf,b+ly]],ang:ay},
      {A:[-a,b],B:[-a,-b],poly:[[-a,b],[-a,-b],[-a-lx,-wf],[-a-lx,wf]],ang:ax},{A:[-a,-b],B:[a,-b],poly:[[-a,-b],[a,-b],[wf,-b-ly],[-wf,-b-ly]],ang:ay}];
    const crs=[plat,...legs.map(l=>l.poly)],bb=q=>{const X2=q.map(v=>v[0]),Y2=q.map(v=>v[1]);return [Math.min(...X2),Math.min(...Y2),Math.max(...X2),Math.max(...Y2)]},cb=bb(crs.flat());
    const netSh=net.shapes.map(sh=>sh.map(T2)),nb=netSh.map(bb),gap=4;
    const fits=(ox,oy)=>{for(const cp of crs){const q=cp.map(v=>[v[0]+ox,v[1]+oy]),qb=bb(q);for(let i=0;i<netSh.length;i++){const b2=nb[i];if(qb[0]>b2[2]+gap||qb[2]<b2[0]-gap||qb[1]>b2[3]+gap||qb[3]<b2[1]-gap)continue;if(satOverlap(q,netSh[i],-gap))return false}}return true};
    let off=null;for(let oy=8-cb[1];oy+cb[3]<=SH-8&&!off;oy+=4)for(let ox=8-cb[0];ox+cb[2]<=SW-8;ox+=4)if(fits(ox,oy)){off=[ox,oy];break}
    if(!off){const wC=cb[2]-cb[0],hC=cb[3]-cb[1],aR=(SW-2+wC+8)*Math.max(SH,hC+16),aB=Math.max(SW,wC+16)*(SH-2+hC+8);
      if(aR<=aB){off=[SW-2-cb[0],8-cb[1]];SW=SW-2+wC+8;SH=Math.max(SH,hC+16)}else{off=[8-cb[0],SH-2-cb[1]];SH=SH-2+hC+8;SW=Math.max(SW,wC+16)}}
    const mv=v=>[v[0]+off[0],v[1]+off[1]];
    // its pose in the base's frame: platform x along the product's x, platform +z (legs fold to -z) pointing up
    const cs=Math.cos(ang),sn=Math.sin(ang),bw=[[cs,0,sn],[sn,0,-cs],[0,1,0]],R=[0,1,2].map(r=>[0,1,2].map(cl=>V3.dot(M[r],bw[cl])));
    const gl=Math.abs(R[0][2])>.9999,ey=Math.asin(Math.max(-1,Math.min(1,R[0][2]))),ex=gl?Math.atan2(R[2][1],R[1][1]):Math.atan2(-R[1][2],R[2][2]),ez=gl?0:Math.atan2(-R[0][1],R[0][0]);
    P.push({id:'cradle',insert:'Cradle',poly:plat.map(mv),pivot:mv([0,0]),free:{pos:V3.add(Mv([0,yP,0]),fc),rot:[ex,ey,ez],st:1,win:[.3,.85],up:Mv([0,1,0])}});
    legs.forEach((l,i)=>{const poly=l.poly.map(mv),[A,Bq]=hingeOf(mv(l.A),mv(l.B),cen(poly));P.push({id:'leg'+i,insert:'',poly,pivot:A,phi:Math.atan2(-(Bq[1]-A[1]),Bq[0]-A[0]),parent:'cradle',ax:'x',dir:-1,ang:l.ang,st:1,win:[0,.3]});creases.push([A,Bq])});
    cradle={legH,foot:2*cc,gain:1-K/pick.kb,plat:[2*a,2*b],yP,ang,cc,wf}}
  const nice=name.replace(/_/g,' '),counts={};Fd.forEach(f=>counts[f.v.length]=(counts[f.v.length]||0)+1);
  const faceTxt=Object.entries(counts).sort((a,b)=>a[0]-b[0]).map(([s,n])=>`${n} ${({3:'triangles',4:'squares',5:'pentagons',6:'hexagons',8:'octagons',10:'decagons'})[s]||s+'-gons'}`).join(' + ');
  const shape=`${nice}: ${faceTxt}, edge ${E.toFixed(0)} mm`;
  const G={kind:'custom',poly:true,solid:name,P,creases,slits:[slit],SW,SH,T:0,B:SH,H:dim[1],s:E,x0:0,N:F,a:dim[0]/2,lid:true,lidClosure:'tuck_lock',closure:'tuck_lock',lw,h1:net.tuck.h1,
    lockFace:net.tuck.f,cap:cap.map(fid),capFace:fid(net.hc),ntab:net.tabs.length,counts,faceTxt,clear:dim[1]*.6+20,fc,q3:[0,1,2].map(r=>[0,1,2].map(c=>M[c][r])),dim,packY:SH-2,tb,greetW:[],brandW:-1,shape,
    print:S.print,fcol:S.face_colors&&typeof S.face_colors==='object'?S.face_colors:{},steps:[`Fold every crease and close the ${nice} face by face, gluing each hatched tab inside its neighbour`,...(cradle?['Fold the cradle legs down and drop the cradle in: it stands on the base face']:[]),(cap.length>1?`Put the product in, swing the domed lid (${cap.length} faces) over`:'Put the product in through the top, close the lid')+': tuck flap in, lock tab through the slot'],
    size:`${dim[0].toFixed(0)} × ${dim[1].toFixed(0)}`,sizeL:`${shape}; outside across × tall, mm (fits ${L.toFixed(0)}×${W.toFixed(0)}×${H.toFixed(0)}, which also passes through the lid${cradle?', held centred on a cradle':''})`,surf:{},cradle};
  G.fl=[G.SW/2-piv[0],-(G.SH/2-piv[1]),0];
  return G}
function paintPoly(G,th,brand,prod){
  const k=Math.min(2048/G.SW,2048/G.SH,8),cv=document.createElement('canvas');cv.width=Math.round(G.SW*k);cv.height=Math.round(G.SH*k);
  const c=cv.getContext('2d');c.scale(k,k);
  const path=p=>{c.beginPath();p.poly.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()};
  const faces=G.P.filter(p=>p.face!==undefined),cnt={};faces.forEach(p=>cnt[p.sides]=(cnt[p.sides]||0)+1);
  const main=+Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0],fcol=G.fcol||{},colOf=n=>fcol[n]||(n===main||Object.keys(cnt).length<2?th.bg2:th.gold);
  const cenOf=p=>p.poly.reduce((t,q)=>[t[0]+q[0],t[1]+q[1]],[0,0]).map(v=>v/p.poly.length),inr=p=>{const o=cenOf(p);return Math.min(...p.poly.map((a,i)=>{const b=p.poly[(i+1)%p.poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return Math.abs((b[0]-a[0])*(a[1]-o[1])-(a[0]-o[0])*(b[1]-a[1]))/l}))};
  for(const p of G.P){if(p.insert!==undefined)continue;path(p);
    if(p.glue){c.fillStyle='#d9cdb8';c.fill();continue}
    if(p.id==='tuck'){c.fillStyle=colOf(G.P.find(q=>q.id===p.parent).sides);c.fill();continue}
    const col=colOf(p.sides),o=cenOf(p),r=inr(p),g=c.createRadialGradient(o[0],o[1],r*.1,o[0],o[1],r*1.25);g.addColorStop(0,col);g.addColorStop(1,shade(col,-.12));c.fillStyle=g;c.fill();
    if(G.print!=='markings'&&col===th.bg2&&th.patternImg){c.save();path(p);c.clip();c.globalAlpha=.25;c.drawImage(th.patternImg,o[0]-r*.6,o[1]-r*.6,r*1.2,r*1.2);c.restore()}
  }
  // seams: every face edge printed as a stitched line, like the panels of a real ball
  c.strokeStyle=th.ink;c.lineWidth=Math.max(.6,G.s*.035);c.lineJoin='round';
  for(const p of faces){path(p);c.stroke()}
  // brand and greeting on two light faces round the middle (not the base or lid)
  const light=faces.filter(p=>!G.cap.includes(p.id)&&p.parent&&colOf(p.sides)===th.bg2).sort((a,b)=>inr(b)-inr(a));
  const put=(p,str,wt,sz)=>{if(!p||!str.trim())return;const o=cenOf(p),r=inr(p);text(c,str,o[0],o[1],r*1.6,Math.min(r*.32,sz),th.ink,wt)};
  put(light[Math.floor(light.length/3)],brand,800,G.s*.22);put(light[Math.floor(2*light.length/3)],th.greet||'',700,G.s*.16);
  paintInserts(c,G);return cv}
function shade(hex,f){const m=/^#?([0-9a-f]{6})$/i.exec(hex||'');if(!m)return hex;const n=parseInt(m[1],16),ch=s=>Math.max(0,Math.min(255,Math.round(((n>>s)&255)*(1+f))));return `rgb(${ch(16)},${ch(8)},${ch(0)})`}
function notesPoly(G){
  const pc=id=>G.P.find(p=>p.id===id),box=ps=>{const q=ps.flatMap(p=>p.poly);const X=q.map(v=>v[0]),Y=q.map(v=>v[1]);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]},
    cen=p=>{const b=box([p]);return [(b[0]+b[2])/2,(b[1]+b[3])/2]},vb=(b,m)=>[b[0]-m,b[1]-m,b[2]-b[0]+2*m,b[3]-b[1]+2*m];
  const marks=[],add=(n,to,dx,dy)=>marks.push({n,to,at:[to[0]+dx,to[1]+dy]}),det=[];
  const tabs=G.P.filter(p=>/^zt/.test(p.id)),z=tabs[Math.floor(tabs.length/2)],lid=G.P.filter(p=>G.cap.includes(p.id)),tuck=pc('tuck'),qf=G.P.find(p=>p.face===G.lockFace);
  if(z){add(2,cen(z),10,8);det.push({n:[2],title:'Glue tabs (粘片)',text:`${tabs.length} hatched tabs, one on every open edge. Each folds in and glues under the neighbouring face, so the ${G.solid.replace(/_/g,' ')} closes edge to edge.`,vb:vb(box([pc(z.parent),z]),5)})}
  if(tuck){add(3,cen(tuck),14,-8);det.push({n:[3],title:'Tuck flap (插舌) with lock tab (卡舌)',text:(G.cap.length>1?`The domed lid (${G.cap.length} faces glued together) swings over`:'The lid face folds over')+' and its tuck flap slides inside the face next to it. The narrow end is the lock tab. This is where the product goes in, with no glue.',vb:vb(box([...lid,tuck]),6)});
    const sl=G.slits[0],m=[(sl[0][0]+sl[1][0])/2,(sl[0][1]+sl[1][1])/2];add(4,m,14,10);
    det.push({n:[4],title:'Lock slot (卡槽)',text:`A ${(G.lw+1).toFixed(0)} mm slit ${G.h1.toFixed(0)} mm in from the lid edge. The lock tab pokes through it, so the lid can't spring open.`,vb:vb(box([qf]),6)})}
  const cr=pc('cradle');if(cr&&G.cradle){const C=G.cradle,cb=box([cr]);add(5,[cb[0]+(cb[2]-cb[0])*.22,cb[1]+(cb[3]-cb[1])*.22],-14,-12);
    det.push({n:[5],title:'Cradle (托架)',text:`A ${C.plat[0].toFixed(0)} × ${C.plat[1].toFixed(0)} mm platform on 4 legs (${C.legH.toFixed(0)} mm tall) that fold down and lean in to stand on the base face. It holds the product in the middle, where the ${G.solid.replace(/_/g,' ')} is widest, so the box is ${Math.round(C.gain*100)}% smaller than with the product sitting on the base.`,vb:vb(box(G.P.filter(p=>p.id==='cradle'||/^leg/.test(p.id))),5)})}
  return {marks,det}}
function polyAsm(G,NO){
  const keys=[[2,'Glue tabs (粘片), hatched',`${G.ntab} tabs close the ${G.faceTxt} edge to edge.`],
    [3,'Tuck flap (插舌) with lock tab (卡舌)','on the top face (the lid): it slides inside the next face. This is where the product goes in.'],
    [4,'Lock slot (卡槽)',`a ${(G.lw+1).toFixed(0)} mm slit in the face beside the lid: the lock tab pushes through it, so the lid stays shut with no glue.`]];
  if(G.cradle)keys.push([5,'Cradle (托架)','its 4 legs fold down and lean in to stand on the base face; the product sits on it in the middle of the solid, so nothing rattles and the box stays small.']);
  return `<h3>How it goes together</h3><ol class="keys">${keys.map(([n,t,d])=>`<li><span class="nb">${n}</span><span><b>${t}</b>: ${d}</span></li>`).join('')}</ol>
    <h3>Details</h3><div class="details">${NO.det.map(d=>`<div class="dcard"><svg viewBox="${d.vb.map(v=>v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${d.title}"><use href="#dlmain"/></svg><b>${d.n.map(n=>`<span class="nb">${n}</span>`).join(' ')} ${d.title}</b><span>${d.text}</span></div>`).join('')}</div>`}
