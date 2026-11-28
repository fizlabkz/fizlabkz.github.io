/* Модельдер: жалпы көмекші функциялар */
import { View3D, THREE, heatColor } from "./view3d.js";
import { locale } from "./i18n.js";
/* ---------- жалпы көмекші функциялар ---------- */
const $ = id => document.getElementById(id);
let COL = {};
function readColors(){
  const s = getComputedStyle(document.documentElement);
  ["bg","panel","ink","muted","line","accent","hot","cold","dye","sim-bg","particle","accent-soft"].forEach(k=>COL[k]=s.getPropertyValue("--"+k).trim());
}
readColors();
export {readColors};
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",readColors);
new MutationObserver(readColors).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

function prep(cv){
  const W = +cv.getAttribute("width"), H = +cv.getAttribute("height");
  const dpr = Math.min(2, window.devicePixelRatio||1);
  cv.width = W*dpr; cv.height = H*dpr;
  cv.style.aspectRatio = W+" / "+H;
  const ctx = cv.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx, W, H};
}
const fmt = (x,d=0) => x.toLocaleString(locale(),{minimumFractionDigits:d,maximumFractionDigits:d});
function gauss(){ let u=0,v=0; while(!u) u=Math.random(); while(!v) v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
const R = 8.314;

/* екі өлшемді серпімді соқтығысу (массалары әртүрлі) */
function collide2D(ps, onHit){
  const n = ps.length;
  for(let i=0;i<n;i++){
    const a = ps[i];
    for(let j=i+1;j<n;j++){
      const b = ps[j];
      const dx=b.x-a.x, dy=b.y-a.y, rr=a.r+b.r;
      if(dx>rr||dx<-rr||dy>rr||dy<-rr) continue;
      const d2=dx*dx+dy*dy;
      if(d2>=rr*rr||d2===0) continue;
      const d=Math.sqrt(d2), nx=dx/d, ny=dy/d;
      const vn=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      const ov=(rr-d), ma=a.m, mb=b.m, mt=ma+mb;
      a.x-=nx*ov*mb/mt; a.y-=ny*ov*mb/mt; b.x+=nx*ov*ma/mt; b.y+=ny*ov*ma/mt;
      if(vn<=0) continue;
      const J=2*vn/mt;
      a.vx-=J*mb*nx; a.vy-=J*mb*ny; b.vx+=J*ma*nx; b.vy+=J*ma*ny;
      if(onHit) onHit(a,b);
    }
  }
}
function walls2D(p, x0,y0,x1,y1){
  let h=0;
  if(p.x<x0+p.r){p.x=x0+p.r; if(p.vx<0){p.vx=-p.vx; h+=2*p.m*p.vx;}}
  if(p.x>x1-p.r){p.x=x1-p.r; if(p.vx>0){h+=2*p.m*p.vx; p.vx=-p.vx;}}
  if(p.y<y0+p.r){p.y=y0+p.r; if(p.vy<0){p.vy=-p.vy; h+=2*p.m*p.vy;}}
  if(p.y>y1-p.r){p.y=y1-p.r; if(p.vy>0){h+=2*p.m*p.vy; p.vy=-p.vy;}}
  return h;
}
function axes(ctx, L, T, Wd, Ht, xr, yr, xlab, ylab){
  ctx.strokeStyle=COL.line; ctx.lineWidth=1; ctx.fillStyle=COL.muted;
  ctx.font="11px "+getComputedStyle(document.body).getPropertyValue("--f-mono");
  ctx.textAlign="center"; ctx.textBaseline="top";
  const nx=xr.ticks, ny=yr.ticks;
  for(let i=0;i<=nx;i++){ const v=xr.min+(xr.max-xr.min)*i/nx, x=L+Wd*i/nx;
    ctx.beginPath(); ctx.moveTo(x,T); ctx.lineTo(x,T+Ht); ctx.globalAlpha=i?0.5:1; ctx.stroke(); ctx.globalAlpha=1;
    ctx.fillText(xr.f(v), x, T+Ht+5); }
  ctx.textAlign="right"; ctx.textBaseline="middle";
  for(let i=0;i<=ny;i++){ const v=yr.min+(yr.max-yr.min)*i/ny, y=T+Ht-Ht*i/ny;
    ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+Wd,y); ctx.globalAlpha=i?0.5:1; ctx.stroke(); ctx.globalAlpha=1;
    ctx.fillText(yr.f(v), L-6, y); }
  ctx.textAlign="right"; ctx.textBaseline="bottom"; ctx.fillText(xlab, L+Wd, T+Ht-3);
  ctx.textAlign="left"; ctx.textBaseline="top"; ctx.fillText(ylab, L+4, T+2);
}

/* үш өлшемді серпімді соқтығысу және қабырғалар */
function collide3D(ps, onHit){
  const n=ps.length;
  for(let i=0;i<n;i++){ const a=ps[i];
    for(let j=i+1;j<n;j++){ const b=ps[j];
      const rr=a.r+b.r, dx=b.x-a.x; if(dx>rr||dx<-rr) continue;
      const dy=b.y-a.y; if(dy>rr||dy<-rr) continue;
      const dz=b.z-a.z; if(dz>rr||dz<-rr) continue;
      const d2=dx*dx+dy*dy+dz*dz; if(d2>=rr*rr||d2===0) continue;
      const d=Math.sqrt(d2), nx=dx/d, ny=dy/d, nz=dz/d, ov=rr-d, ma=a.m, mb=b.m, mt=ma+mb;
      a.x-=nx*ov*mb/mt; a.y-=ny*ov*mb/mt; a.z-=nz*ov*mb/mt; b.x+=nx*ov*ma/mt; b.y+=ny*ov*ma/mt; b.z+=nz*ov*ma/mt;
      const vn=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny+(a.vz-b.vz)*nz; if(vn<=0) continue;
      const J=2*vn/mt;
      a.vx-=J*mb*nx; a.vy-=J*mb*ny; a.vz-=J*mb*nz; b.vx+=J*ma*nx; b.vy+=J*ma*ny; b.vz+=J*ma*nz;
      if(onHit) onHit(a,b);
    }
  }
}
function walls3D(p,x0,y0,z0,x1,y1,z1){
  let h=0;
  if(p.x<x0+p.r){p.x=x0+p.r; if(p.vx<0){p.vx=-p.vx; h+=2*p.m*p.vx;}}
  if(p.x>x1-p.r){p.x=x1-p.r; if(p.vx>0){h+=2*p.m*p.vx; p.vx=-p.vx;}}
  if(p.y<y0+p.r){p.y=y0+p.r; if(p.vy<0){p.vy=-p.vy; h+=2*p.m*p.vy;}}
  if(p.y>y1-p.r){p.y=y1-p.r; if(p.vy>0){h+=2*p.m*p.vy; p.vy=-p.vy;}}
  if(p.z<z0+p.r){p.z=z0+p.r; if(p.vz<0){p.vz=-p.vz; h+=2*p.m*p.vz;}}
  if(p.z>z1-p.r){p.z=z1-p.r; if(p.vz>0){h+=2*p.m*p.vz; p.vz=-p.vz;}}
  return h;
}
export { collide3D, walls3D };

export function mountMaxwell(){
  const hist = prep($("mxHist"));
  const N=260, r=7, BW=640, BH=340, BD=220, U0=2.2;
  const v3=new View3D($("mxBox"),{box:[BW,BH,BD],cam:[0.45,0.35,1.0]}); v3.box(BW,BH,BD);
  const P=v3.particles(N,r,COL.accent);
  let T=300, M=28, paused=false, ps=[];
  const vrmsReal=(T,M)=>Math.sqrt(3*R*T/(M/1000));
  const K = vrmsReal(300,28)/U0;            // (м/с) / (бірлік/кадр)
  const NB=34, FR=50; let ring=[], ri=0;
  function simRms(){ return vrmsReal(T,M)/K; }
  function init(sameSpeed){
    ps=[]; const u=simRms();
    for(let i=0;i<N;i++){
      let vx,vy,vz;
      if(sameSpeed){ vx=gauss();vy=gauss();vz=gauss(); const s=Math.hypot(vx,vy,vz); vx*=u/s; vy*=u/s; vz*=u/s; }
      else { const s=u/Math.sqrt(3); vx=gauss()*s; vy=gauss()*s; vz=gauss()*s; }
      ps.push({x:r+Math.random()*(BW-2*r), y:r+Math.random()*(BH-2*r), z:r+Math.random()*(BD-2*r), vx,vy,vz});
    }
    ring=[]; ri=0;
  }
  function rescale(f){ for(const p of ps){p.vx*=f;p.vy*=f;p.vz*=f;} ring=[]; ri=0; }
  function step(){
    let vmax=0; for(const p of ps){ const s=Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.vz); if(s>vmax)vmax=s; }
    const sub=Math.max(1,Math.ceil(vmax/(r*0.9))), dt=1/sub;
    for(let k=0;k<sub;k++){
      for(const p of ps){
        p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
        if(p.x<r){p.x=r;p.vx=Math.abs(p.vx);} else if(p.x>BW-r){p.x=BW-r;p.vx=-Math.abs(p.vx);}
        if(p.y<r){p.y=r;p.vy=Math.abs(p.vy);} else if(p.y>BH-r){p.y=BH-r;p.vy=-Math.abs(p.vy);}
        if(p.z<r){p.z=r;p.vz=Math.abs(p.vz);} else if(p.z>BD-r){p.z=BD-r;p.vz=-Math.abs(p.vz);}
      }
      const d0=2*r, d02=d0*d0;
      for(let i=0;i<N;i++){ const a=ps[i];
        for(let j=i+1;j<N;j++){ const b=ps[j];
          const dx=b.x-a.x; if(dx>d0||dx<-d0) continue;
          const dy=b.y-a.y; if(dy>d0||dy<-d0) continue;
          const dz=b.z-a.z; const d2=dx*dx+dy*dy+dz*dz;
          if(d2>=d02||d2===0) continue;
          const d=Math.sqrt(d2), nx=dx/d, ny=dy/d, nz=dz/d;
          const vn=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny+(a.vz-b.vz)*nz;
          if(vn<=0) continue;
          a.vx-=vn*nx; a.vy-=vn*ny; a.vz-=vn*nz; b.vx+=vn*nx; b.vy+=vn*ny; b.vz+=vn*nz;
        }
      }
    }
  }
  function vAxisMax(){ return Math.max(1500, Math.ceil(3.4*Math.sqrt(2*R*T/(M/1000))/500)*500); }
  function f(v,T,M){ const m=M/1000, a=m/(2*R*T); return 4*Math.PI*Math.pow(a/Math.PI,1.5)*v*v*Math.exp(-a*v*v); }
  function sample(){
    const vm=vAxisMax(), bins=new Float64Array(NB);
    let sum=0;
    for(const p of ps){ const v=Math.hypot(p.vx,p.vy,p.vz)*K; sum+=v; const b=Math.floor(v/vm*NB); if(b>=0&&b<NB) bins[b]++; }
    ring[ri%FR]=bins; ri++;
    return sum/N;
  }
  let meanSim=0, fc=0;
  function drawBox(){
    const vp=Math.sqrt(2/3)*simRms(), recolor=fc%3===0;
    for(let i=0;i<N;i++){ const p=ps[i]; P.set(i,p.x,BH-p.y,p.z,i===0?1.6:1);
      if(recolor) P.color(i, i===0? COL.ink : heatColor(Math.hypot(p.vx,p.vy,p.vz)/vp/2.2)); }
    P.done(); v3.render();
  }
  function drawHist(){
    const {ctx,W,H}=hist; ctx.fillStyle=COL["sim-bg"]; ctx.fillRect(0,0,W,H);
    const L=52,Tp=26,Wd=W-L-16,Ht=H-Tp-30, vm=vAxisMax(), bw=vm/NB;
    const acc=new Float64Array(NB); const nf=Math.min(ring.length,FR);
    for(let k=0;k<nf;k++){ const b=ring[k]; for(let i=0;i<NB;i++) acc[i]+=b[i]; }
    const dens=[...acc].map(c=>nf? c/(N*nf*bw):0);
    let fmax=f(Math.sqrt(2*R*T/(M/1000)),T,M);
    fmax=Math.max(fmax, ...dens, (T!==300||M!==28)?f(Math.sqrt(2*R*300/0.028),300,28):0)*1.12;
    const xs=v=>L+v/vm*Wd, ys=y=>Tp+Ht-y/fmax*Ht;
    axes(ctx,L,Tp,Wd,Ht,{min:0,max:vm,ticks:5,f:v=>fmt(v)},{min:0,max:fmax,ticks:4,f:v=>(v*1000).toFixed(1)},"v, м/с","f(v)·10⁻³, с/м");
    ctx.fillStyle=COL.accent; ctx.globalAlpha=0.55;
    for(let i=0;i<NB;i++){ const x=xs(i*bw), w=Wd/NB-1.5, y=ys(dens[i]); ctx.fillRect(x+0.75,y,w,Tp+Ht-y); }
    ctx.globalAlpha=1;
    const curve=(TT,MM,color,dash)=>{ ctx.strokeStyle=color; ctx.lineWidth=2; ctx.setLineDash(dash); ctx.beginPath();
      for(let i=0;i<=200;i++){ const v=vm*i/200, x=xs(v), y=ys(f(v,TT,MM)); i?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.stroke(); ctx.setLineDash([]); };
    if(T!==300||M!==28) curve(300,28,COL.muted,[5,4]);
    curve(T,M,COL.hot,[]);
    const vp=Math.sqrt(2*R*T/(M/1000));
    ctx.strokeStyle=COL.ink; ctx.lineWidth=1; ctx.setLineDash([2,3]);
    ctx.beginPath(); ctx.moveTo(xs(vp),Tp); ctx.lineTo(xs(vp),Tp+Ht); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle=COL.ink; ctx.textAlign="left"; ctx.textBaseline="top"; ctx.fillText("vы",xs(vp)+4,Tp+2);
  }
  function readouts(){
    const m=M/1000;
    $("mxVp").textContent=fmt(Math.sqrt(2*R*T/m))+" м/с";
    $("mxVa").textContent=fmt(Math.sqrt(8*R*T/(Math.PI*m)))+" м/с";
    $("mxVaM").textContent=fmt(meanSim)+" м/с";
    $("mxVr").textContent=fmt(Math.sqrt(3*R*T/m))+" м/с";
    const p=ps[0]; $("mxOne").textContent=fmt(Math.hypot(p.vx,p.vy,p.vz)*K)+" м/с";
  }
  function frame(){ if(!paused){ step(); meanSim=sample(); } drawBox(); drawHist(); if(fc++%6===0) readouts(); }
  $("mxT").addEventListener("input",e=>{ const nT=+e.target.value; rescale(Math.sqrt(nT/T)); T=nT; $("mxTo").textContent=nT+" К"; });
  $("mxGas").addEventListener("change",e=>{ const nM=+e.target.value; rescale(Math.sqrt(M/nM)); M=nM; });
  $("mxSame").addEventListener("click",()=>init(true));
  $("mxPause").addEventListener("click",e=>{ paused=!paused; e.target.textContent=paused?"Жалғастыру":"Тоқтату"; });
  init(true);
  return {frame, dispose(){ v3.dispose(); }};
}
export function mountBrown(){
  const gr=prep($("brGraph"));
  const W=640, H=420, D=240, N=520, r=3, BIG=22;
  const v3=new View3D($("brBox"),{box:[W,H,D],cam:[0.4,0.4,1.0]}); v3.box(W,H,D);
  const P=v3.particles(N,r,COL.particle,8);
  const bigM=v3.sphere(BIG,COL.dye,{emissive:new THREE.Color(COL.hot||"#d33"),emissiveIntensity:0.25});
  const TR=v3.line(4000,COL.hot);
  let T=300, Mb=40, ps=[], big, trail=[], hist=[], hits=0, hitRate=0, t=0, start;
  const u=()=>1.7*Math.sqrt(T/300);
  function init(){
    ps=[]; big={x:W/2,y:H/2,z:D/2,vx:0,vy:0,vz:0,r:BIG,m:Mb,big:true}; ps.push(big);
    const s=u()/Math.sqrt(3);
    while(ps.length<N+1){ const x=r+Math.random()*(W-2*r), y=r+Math.random()*(H-2*r), z=r+Math.random()*(D-2*r);
      if(Math.hypot(x-big.x,y-big.y,z-big.z)<BIG+r+2) continue;
      ps.push({x,y,z,vx:gauss()*s,vy:gauss()*s,vz:gauss()*s,r,m:1}); }
    trail=[{x:big.x,y:big.y,z:big.z}]; hist=[]; t=0; start={x:big.x,y:big.y,z:big.z};
  }
  function rescale(f){ for(const p of ps){ if(!p.big){p.vx*=f;p.vy*=f;p.vz*=f;} } }
  function step(){
    let vmax=0; for(const p of ps){ const s=Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.vz); if(s>vmax) vmax=s; }
    const sub=Math.max(1,Math.ceil(vmax/(r*0.9))), dt=1/sub;
    for(let k=0;k<sub;k++){
      for(const p of ps){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; walls3D(p,0,0,0,W,H,D); }
      collide3D(ps,(a,b)=>{ if(a.big||b.big) hits++; });
    }
    t++; if(t%2===0){ trail.push({x:big.x,y:big.y,z:big.z}); if(trail.length>4000) trail.shift(); }
    if(t%60===0){ hitRate=hits; hits=0; }
    hist.push(Math.hypot(big.x-start.x,big.y-start.y,big.z-start.z)); if(hist.length>1200) hist.shift();
  }
  function draw(){
    const hide=$("brHide").checked;
    P.visible(!hide);
    if(!hide){ for(let i=1;i<ps.length;i++){ const p=ps[i]; P.set(i-1,p.x,p.y,p.z); } P.done(); }
    bigM.position.set(big.x,big.y,big.z);
    TR.obj.visible=$("brTrail").checked; if(TR.obj.visible) TR.set(trail);
    v3.render();
    $("brTag").textContent= hide? "Микроскоп астындағы көрініс · 3D":"Сұйықтағы бөлшек · 3D модель";
    const G=gr.ctx, L=46, Tp=22, Wd=gr.W-L-14, Ht=gr.H-Tp-26; G.fillStyle=COL["sim-bg"]; G.fillRect(0,0,gr.W,gr.H);
    const ymax=Math.max(40,Math.ceil(Math.max(0,...hist)/40)*40);
    axes(G,L,Tp,Wd,Ht,{min:0,max:20,ticks:4,f:v=>fmt(v)},{min:0,max:ymax,ticks:2,f:v=>fmt(v)},"t, с","r, шартты бірлік");
    G.strokeStyle=COL.hot; G.lineWidth=1.8; G.beginPath();
    hist.forEach((v,i)=>{ const x=L+i/1200*Wd, y=Tp+Ht-v/ymax*Ht; i?G.lineTo(x,y):G.moveTo(x,y); }); G.stroke();
    if(t%6===0){ $("brDist").textContent=fmt(Math.hypot(big.x-start.x,big.y-start.y,big.z-start.z))+" бірлік"; $("brHits").textContent=fmt(hitRate); }
  }
  $("brT").addEventListener("input",e=>{ const n=+e.target.value; rescale(Math.sqrt(n/T)); T=n; $("brTo").textContent=n+" К"; });
  $("brM").addEventListener("input",e=>{ Mb=+e.target.value; big.m=Mb; $("brMo").textContent=Mb+" m₀"; });
  $("brReset").addEventListener("click",init);
  $("brClear").addEventListener("click",()=>{ trail=[{x:big.x,y:big.y,z:big.z}]; hist=[]; start={x:big.x,y:big.y,z:big.z}; });
  init();
  return {frame(){ step(); draw(); }, dispose(){ v3.dispose(); }};
}
export function mountGas(){
  const gr=prep($("gsGraph"));
  const X0=10, Y0=10, HH=200, DZ=200, Lref=300, u0=2.0, Nref=150, r=4, NMAX=300;
  const v3=new View3D($("gsBox"),{box:[640,220,220],cam:[0.25,0.45,0.95]});
  const walls=v3.box(1,HH,DZ,COL.ink,0,Y0,0); const P=v3.particles(NMAX,r,COL.accent,10);
  const piston=new THREE.Mesh(new THREE.BoxGeometry(10,HH+12,DZ+12),new THREE.MeshStandardMaterial({color:new THREE.Color(COL.muted||"#888"),roughness:0.5,metalness:0.3}));
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(5,5,1,16),new THREE.MeshStandardMaterial({color:new THREE.Color(COL.muted||"#888"),metalness:0.5,roughness:0.4}));
  rod.rotation.z=Math.PI/2; v3.root.add(piston,rod);
  let N=150, T=300, V=1.0, L=Lref, Ltarget=Lref, ps=[], pEMA=0, hitsEMA=0, recs=[], proc="T", axesMode="pV", isoRef=null;
  const C = 100/(Nref*u0*u0/(3*Lref*HH*DZ));      // кПа / (модель бірлігі)
  const theoryP=()=>100*(N/Nref)*(T/300)/V;
  function add(n){ const s=u0*Math.sqrt(T/300)/Math.sqrt(3);
    for(let i=0;i<n;i++) ps.push({x:X0+r+Math.random()*(L-2*r), y:Y0+r+Math.random()*(HH-2*r), z:r+Math.random()*(DZ-2*r), vx:gauss()*s, vy:gauss()*s, vz:gauss()*s, r, m:1}); }
  function setN(n){ if(n>ps.length) add(n-ps.length); else ps.length=n; N=n; }
  function thermostat(){ let ke=0; for(const p of ps) ke+=p.vx*p.vx+p.vy*p.vy+p.vz*p.vz; const target=ps.length*u0*u0*(T/300);
    if(ke>0){ const f=Math.sqrt(target/ke); for(const p of ps){p.vx*=f;p.vy*=f;p.vz*=f;} } }
  function step(){
    Ltarget=Lref*V; L+= (Ltarget-L)*0.12; if(Math.abs(L-Ltarget)<0.05) L=Ltarget;
    let vmax=0; for(const p of ps){ const s=Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.vz); if(s>vmax) vmax=s; }
    const sub=Math.max(1,Math.ceil(vmax/(r*1.5))), dt=1/sub; let imp=0, hits=0;
    for(let k=0;k<sub;k++) for(const p of ps){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; const h=walls3D(p,X0,Y0,0,X0+L,Y0+HH,DZ); if(h){imp+=h;hits++;} }
    thermostat();
    const Le=L-2*r, He=HH-2*r, De=DZ-2*r;
    const pInst = imp/(2*(Le*He+Le*De+He*De))*C*(Le*He*De)/(L*HH*DZ);
    const a=0.006; pEMA = pEMA? pEMA+(pInst-pEMA)*a : theoryP(); hitsEMA = hitsEMA? hitsEMA+(hits*60-hitsEMA)*a : hits*60;
  }
  let fc=0;
  function drawBox(){
    walls.scale.x=L; walls.position.x=X0+L/2;
    piston.position.set(X0+L+5,Y0+HH/2,DZ/2);
    const rl=640-(X0+L+10); rod.scale.y=Math.max(1,rl); rod.position.set(X0+L+10+rl/2,Y0+HH/2,DZ/2);
    const c=heatColor((T-100)/500);
    P.count(ps.length);
    for(let i=0;i<ps.length;i++){ const p=ps[i]; P.set(i,p.x,p.y,p.z); if(fc%10===0) P.color(i,c); }
    P.done(); v3.render(); fc++;
  }
  function ranges(){
    const pts=recs.concat([{p:pEMA,V,T}]);
    const pmax=Math.max(200,Math.ceil(Math.max(...pts.map(q=>q.p),theoryP())*1.15/100)*100);
    return {p:{min:0,max:pmax,ticks:4,f:v=>fmt(v)}, V:{min:0,max:2,ticks:4,f:v=>fmt(v,1)}, T:{min:0,max:700,ticks:7,f:v=>fmt(v)}};
  }
  function drawGraph(){
    const {ctx,W,H}=gr; ctx.fillStyle=COL["sim-bg"]; ctx.fillRect(0,0,W,H);
    const Lm=52,Tp=24,Wd=W-Lm-16,Ht=H-Tp-30, rg=ranges();
    const [xk,yk] = axesMode==="pV"?["V","p"]:axesMode==="VT"?["T","V"]:["T","p"];
    const lab={p:"p, кПа",V:"V, л",T:"T, К"};
    axes(ctx,Lm,Tp,Wd,Ht,rg[xk],rg[yk],lab[xk],lab[yk]);
    const xs=v=>Lm+(v-rg[xk].min)/(rg[xk].max-rg[xk].min)*Wd, ys=v=>Tp+Ht-(v-rg[yk].min)/(rg[yk].max-rg[yk].min)*Ht;
    ctx.save(); ctx.beginPath(); ctx.rect(Lm,Tp,Wd,Ht); ctx.clip();
    ctx.strokeStyle=COL.hot; ctx.lineWidth=2; ctx.setLineDash([6,4]); ctx.beginPath();
    const nRT = 100*(N/Nref)/300;
    for(let i=0;i<=200;i++){
      let x,y;
      if(axesMode==="pV"){ x=0.2+1.8*i/200; y=nRT*T/x; }
      else if(axesMode==="VT"){ x=700*i/200; y=nRT*x/theoryP(); }
      else { x=700*i/200; y=nRT*x/V; }
      i?ctx.lineTo(xs(x),ys(y)):ctx.moveTo(xs(x),ys(y));
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle=COL.accent;
    recs.forEach(q=>{ ctx.beginPath(); ctx.arc(xs(q[xk]),ys(q[yk]),4.5,0,Math.PI*2); ctx.fill(); });
    const cur={p:pEMA,V,T}; ctx.strokeStyle=COL.ink; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(xs(cur[xk]),ys(cur[yk]),6,0,Math.PI*2); ctx.stroke();
    ctx.restore();
  }
  function table(){
    const tb=$("gsTable").querySelector("tbody"); tb.innerHTML="";
    recs.forEach((q,i)=>{ const tr=document.createElement("tr");
      [i+1, fmt(q.p,1), fmt(q.V,2), fmt(q.T), fmt(q.p*q.V,1), fmt(q.p/q.T,3), fmt(q.V/q.T*1000,2)+"·10⁻³"].forEach(v=>{ const td=document.createElement("td"); td.textContent=v; tr.appendChild(td); });
      tb.appendChild(tr); });
    $("gsEmpty").hidden = recs.length>0;
  }
  function syncUI(){
    $("gsV").disabled = proc==="V" || proc==="p";
    $("gsT").disabled = proc==="T";
    $("gsN").disabled = proc!=="free";
    $("gsVo").textContent=fmt(V,2)+" л"; $("gsTo").textContent=fmt(Math.round(T))+" К"; $("gsNo").textContent=N;
    $("gsV").value=V; $("gsT").value=T;
    $("gsGTag").textContent={pV:"p–V диаграммасы",VT:"V–T диаграммасы",pT:"p–T диаграммасы"}[axesMode];
  }
  $("gsProc").addEventListener("change",e=>{ proc=e.target.value; isoRef={V,T,p:theoryP()}; if(proc==="T") axesMode="pV"; if(proc==="V") axesMode="pT"; if(proc==="p") axesMode="VT"; $("gsAxes").value=axesMode; syncUI(); });
  $("gsAxes").addEventListener("change",e=>{ axesMode=e.target.value; syncUI(); });
  $("gsV").addEventListener("input",e=>{ V=+e.target.value; syncUI(); });
  $("gsT").addEventListener("input",e=>{ const nT=+e.target.value;
    if(proc==="p"){ const want=V*nT/T, nV=Math.min(1.8,Math.max(0.5,want)); T = (nV===want)? nT : T*nV/V; V=nV; }
    else T=nT;
    syncUI(); });
  $("gsN").addEventListener("input",e=>{ setN(+e.target.value); syncUI(); });
  $("gsRec").addEventListener("click",()=>{ recs.push({p:pEMA,V,T}); table(); });
  $("gsClr").addEventListener("click",()=>{ recs=[]; table(); });
  add(N); syncUI(); table();
  let fk=0;
  return {frame(){ step(); drawBox(); drawGraph();
    if(fk++%6===0){ $("gsP").textContent=fmt(pEMA,1)+" кПа"; $("gsPt").textContent=fmt(theoryP(),1)+" кПа"; $("gsHits").textContent=fmt(hitsEMA); } },
    dispose(){ v3.dispose(); }};
}
export function mountDiffusion(){
  const gr=prep($("dfGraph"));
  const gap=40, BWd=260, BHt=260, DZ=260, W=BWd*2+gap, r=4, NS=260, ND=70;
  const v3=new View3D($("dfBox"),{box:[W,BHt,DZ],cam:[0.2,0.55,1.05]});
  let T1=280, T2=370, paused=false, t=0;
  const boxes=[{x0:0,T:()=>T1,ps:[],hist:[],col:"cold"},{x0:BWd+gap,T:()=>T2,ps:[],hist:[],col:"hot"}];
  boxes.forEach((b,i)=>{ v3.box(BWd,BHt,DZ,COL[b.col],b.x0,0,0);
    b.dye=v3.particles(ND,r+1,COL.dye,10); b.sol=v3.particles(NS,r,COL.particle,8);
    const lb=v3.label(i?"Ыстық су":"Суық су",COL[b.col],22); lb.position.set(b.x0+BWd/2,BHt+24,DZ/2); });
  function fill(b){
    b.ps=[]; const cx=b.x0+BWd/2, cy=BHt/2, cz=DZ/2;
    for(let i=0;i<ND;i++){ let x,y,z; do{ x=(Math.random()*2-1); y=(Math.random()*2-1); z=(Math.random()*2-1);}while(x*x+y*y+z*z>1);
      b.ps.push({x:cx+x*22,y:cy+y*22,z:cz+z*22,dye:true}); }
    for(let i=0;i<NS;i++) b.ps.push({x:b.x0+r+Math.random()*(BWd-2*r),y:r+Math.random()*(BHt-2*r),z:r+Math.random()*(DZ-2*r),dye:false});
    b.hist=[];
  }
  function reset(){ boxes.forEach(fill); t=0; }
  function spread(b){ const cx=b.x0+BWd/2, cy=BHt/2, cz=DZ/2; let s=0,n=0; for(const p of b.ps) if(p.dye){ s+=(p.x-cx)**2+(p.y-cy)**2+(p.z-cz)**2; n++; } return Math.sqrt(s/n); }
  /* Стокс–Эйнштейн: D ~ T/η(T); судың тұтқырлығы η = A·10^(B/(T−C)) */
  const eta=TT=>2.414e-5*Math.pow(10,247.8/(TT-140));
  const Dsim=TT=>0.5*(TT/eta(TT))/(280/eta(280));   // бірлік²/кадр, 280 К-де 0,5
  const refl=(v,a,b)=> v<a? 2*a-v : v>b? 2*b-v : v;
  function step(){
    for(const b of boxes){
      const sd=Math.sqrt(2*Dsim(b.T()));
      for(const p of b.ps){
        const k=p.dye?1:0.6;
        p.x=refl(p.x+gauss()*sd*k,b.x0+r,b.x0+BWd-r); p.y=refl(p.y+gauss()*sd*k,r,BHt-r); p.z=refl(p.z+gauss()*sd*k,r,DZ-r);
      }
      if(t%3===0){ b.hist.push(spread(b)); if(b.hist.length>800) b.hist.shift(); }
    }
    t++;
  }
  function draw(){
    const showS=$("dfSolv").checked;
    boxes.forEach(b=>{ let i=0,j=0; for(const p of b.ps){ if(p.dye) b.dye.set(i++,p.x,p.y,p.z); else b.sol.set(j++,p.x,p.y,p.z); }
      b.dye.done(); b.sol.done(); b.sol.visible(showS); });
    v3.render();
    const G=gr.ctx, L=46, Tp=22, Wd=gr.W-L-14, Ht=gr.H-Tp-28; G.fillStyle=COL["sim-bg"]; G.fillRect(0,0,gr.W,gr.H);
    const tmax=40, ymax=150;
    axes(G,L,Tp,Wd,Ht,{min:0,max:tmax,ticks:6,f:v=>fmt(v)},{min:0,max:ymax,ticks:3,f:v=>fmt(v)},"t, с","радиус, бірлік");
    boxes.forEach(b=>{ G.strokeStyle=COL[b.col]; G.lineWidth=2; G.beginPath();
      b.hist.forEach((v,i)=>{ const x=L+(i*3/60)/tmax*Wd, y=Tp+Ht-Math.min(v,ymax)/ymax*Ht; i?G.lineTo(x,y):G.moveTo(x,y); }); G.stroke(); });
    if(t%6===0){ $("dfTime").textContent=fmt(t/60,1)+" с"; $("dfR1").textContent=fmt(spread(boxes[0]))+" бірлік"; $("dfR2").textContent=fmt(spread(boxes[1]))+" бірлік"; $("dfD").textContent=fmt(Dsim(T2)/Dsim(T1),1)+" есе"; }
  }
  $("dfT1").addEventListener("input",e=>{ T1=+e.target.value; $("dfT1o").textContent=T1+" К"; });
  $("dfT2").addEventListener("input",e=>{ T2=+e.target.value; $("dfT2o").textContent=T2+" К"; });
  $("dfReset").addEventListener("click",reset);
  $("dfPause").addEventListener("click",e=>{ paused=!paused; e.target.textContent=paused?"Жалғастыру":"Тоқтату"; });
  reset();
  return {frame(){ if(!paused && t<40*60) step(); draw(); }, dispose(){ v3.dispose(); }};
}

export { prep, axes, COL, fmt, gauss, $, R };
