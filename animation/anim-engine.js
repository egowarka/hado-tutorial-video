/* ===================== HADO tutorial — deterministic animation engine =====================
   Everything is a pure function of time t (seconds). window.seek(t) renders the frame.
   No CSS animations / timers, so frame capture is deterministic.
   Depends on helpers defined in anim.html (SCENES, TOTAL, trail, ball, fig, player, visorStage,
   scoreboard, hud, ammoRow, shieldBar, petalInd, label, pill, star, VX, VY). */

const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const rng=(u,a,b)=>cl((u-a)/(b-a));
const eo=x=>1-Math.pow(1-x,3);
const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const lerp=(a,b,k)=>a+(b-a)*k;
const popS=k=>k<=0?0:k>=1?1:eo(k)*(1+.2*Math.sin(k*Math.PI));
const f1=v=>(+v).toFixed(1), f2=v=>(+v).toFixed(2);
const S={}; SCENES.forEach(s=>S[s.n]=s);
const SFX=[]; const sfx=(t,name,db=-6)=>SFX.push([+t.toFixed(3),name,db]);
const $=id=>document.getElementById(id);
const op=(el,o)=>{el.style.opacity=f2(o);};

/* ---------- shared animated pieces ---------- */
function burst(x,y,u,th,col="#FFFFFF",R=70,sw=5){
  if(u<th) return ""; const k=rng(u,th,th+.45); if(k>=1) return "";
  const r=lerp(R*.3,R,eo(k)), o=f2(1-k);
  let s=`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${col}" stroke-width="${f1(sw*1.3*(1-k)+sw*.2)}" opacity="${o}"/><g stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="${o}">`;
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.3,r1=r*.95,r2=r*1.3; s+=`<path d="M${f1(x+Math.cos(a)*r1)} ${f1(y+Math.sin(a)*r1)} L${f1(x+Math.cos(a)*r2)} ${f1(y+Math.sin(a)*r2)}"/>`;}
  return s+`</g>`;
}
function shot(u,t0,dur,x1,y1,x2,y2,s1,s2,tw=40){
  if(u<t0||u>t0+dur) return "";
  const k=rng(u,t0,t0+dur), x=lerp(x1,x2,k), y=lerp(y1,y2,k), kb=Math.max(0,k-.35), sc=lerp(s1,s2,k);
  let o="";
  if(k>.03) o+=trail(lerp(x1,x2,kb),lerp(y1,y2,kb),x,y,tw*sc/s1);
  return o+ball(f1(x),f1(y),f2(sc));
}
function petals(x,y,s,team,u,o={}){
  let out=`<g transform="translate(${f1(x)},${f1(y)}) scale(${s})" filter="url(#glow)" opacity="${f2(o.op??1)}">`;
  for(let i=0;i<4;i++){
    const a=(o.rot||0)+i*90, kt=o.knock?o.knock[i]:null;
    let d=40, sp=0, opc=1, sc=1, shards="";
    if(kt!=null && u>=kt){
      if(o.regrow!=null && u>=o.regrow){ sc=eo(rng(u,o.regrow,o.regrow+.45)); }
      else {
        const k=rng(u,kt,kt+.8); d=40+120*eo(k); sp=80*k; opc=1-k;
        const kk=eo(k);
        if(k<1) shards=`<g transform="rotate(${f1(a)})" fill="${team==="R"?"#FF6B80":"#6BE6FF"}" opacity="${f2(1-k)}">
          <path transform="translate(${f1(-30*kk-10)},${f1(-40-60*kk)})" d="M0 0 l7 -3 l-2 8z"/>
          <path transform="translate(${f1(30*kk+10)},${f1(-40-70*kk)})" d="M0 0 l-6 -4 l1 8z"/>
          <path transform="translate(${f1(8*kk)},${f1(-30-95*kk)})" d="M0 0 l5 5 l-7 1z"/></g>`;
      }
    }
    out+=shards;
    if(sc<=0||opc<=0) continue;
    out+=`<use href="#petal${team}f" transform="rotate(${f1(a)}) translate(0,${f1(-d)}) rotate(${f1(sp)}) scale(${f2(sc)})" opacity="${f2(opc)}"/>`;
  }
  return out+`</g>`;
}
function stunFx(x,y,u,a,b,s=1){
  if(u<a||u>b) return "";
  const o=f2(rng(u,a,a+.2)*(1-rng(u,b-.2,b)));
  const cy=y-108*s, rx=62*s, ry=16*s;
  let st="";
  [3,2.3,1.8].forEach((z,i)=>{const g=u*4.2+i*2.1; st+=star(f1(x-8*s+Math.cos(g)*rx),f1(cy+Math.sin(g)*ry),f2(z*s),"#FFD23A");});
  return `<g opacity="${o}"><ellipse cx="${f1(x-8*s)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="none" stroke="#FFB21E" stroke-width="${f1(5*s)}" stroke-dasharray="${f1(12*s)} ${f1(9*s)}"/><g filter="url(#glow)">${st}</g></g>`;
}
function lockRing(x,y,u,t0){
  if(u<t0) return ""; const k=rng(u,t0,t0+.45); if(k>=1) return "";
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(lerp(110,38,eo(k)))}" fill="none" stroke="#C3F332" stroke-width="5" opacity="${f2(1-k*.6)}" filter="url(#glow)"/>`;
}
function ammoAt(u,shots,base=6,delay=.7,dur=.7){
  let avail=base-shots.filter(s=>u>=s).length, end=-1;
  for(const s of shots){ if(u<s) break; const st=Math.max(s+delay,end); end=st+dur; avail+=rng(u,st,end); }
  avail=Math.min(6,avail);
  return [0,1,2,3,4,5].map(i=>cl(avail-i));
}
function refillStarts(shots,delay,dur){ let end=-1; return shots.map(s=>{const st=Math.max(s+delay,end); end=st+dur; return st;}); }
const gp=(o,sty)=>`<g opacity="${f2(o)}"${sty?` style="${sty}"`:""}>`;
function roundTimer(t){ const s=Math.max(0,66-Math.floor(t)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; }

/* ======================= SCENE 1 — HOOK (global time g) ======================= */
const T1={launch:1.15, hit:2.0};
sfx(0.05,"logo_sting",-5); sfx(T1.launch,"ball_launch",-7); sfx(T1.hit,"hit",-7); sfx(T1.hit,"petal_break",-10);
function sc1(g){
  const rot=g*30;
  let o=fig(250,712+6*1.7,1.7,"#DCE5EC")+petals(250,712,1.7,"B",g,{rot});
  o+=fig(1670,712+6*1.7,1.7,"#C9B9BE")+petals(1670,712,1.7,"R",g,{rot:-rot,knock:[T1.hit,null,null,null],regrow:T1.hit+1.3});
  o+=shot(g,T1.launch,T1.hit-T1.launch,360,708,1590,708,3.4,3.4,46);
  if(g>T1.launch+.2&&g<T1.hit) o+=`<g stroke="#9FF3FF" stroke-width="4" stroke-linecap="round" opacity=".6"><path d="M${f1(lerp(360,1590,rng(g,T1.launch,T1.hit))-260)} 660 h120 M${f1(lerp(360,1590,rng(g,T1.launch,T1.hit))-330)} 760 h150"/></g>`;
  o+=burst(1660,705,g,T1.hit,"#FF8E9E",120,7);
  [[1460,640,3],[1500,780,2.2],[1420,770,1.6],[420,600,2.4],[520,800,1.8]].forEach(([x,y,z],i)=>{o+=star(x,y,f2(z*(.75+.35*Math.sin(g*4+i*1.7))),i%2?"#22D3FF":"#C3F332");});
  $("sc1svg").innerHTML=o;
  $("sc1hado").style.transform=`scale(${f2(1+.035*Math.sin(Math.PI*rng(g,T1.hit,T1.hit+.35)))})`;
}

/* ======================= SCENE 2 — GOAL (glasses view) ======================= */
const U2={inc:1.75, flash:2.2, lock:3.95, shots:[4.35,4.95,5.55,6.15], fl:.35};
U2.hits=U2.shots.map(s=>s+U2.fl); U2.stunA=U2.hits[3]; U2.stunB=U2.stunA+2; U2.score=U2.stunA+.75;
{ const B=S[2].start;
  sfx(B+U2.inc,"ball_launch",-12); sfx(B+U2.flash,"hit",-8); sfx(B+U2.flash,"red_flash",-5); sfx(B+U2.lock,"lock_on",-6);
  U2.shots.forEach((s,i)=>{sfx(B+s,"ball_launch",-9); sfx(B+U2.hits[i],"hit",-8); sfx(B+U2.hits[i]+.02,"petal_break",-9);});
  sfx(B+U2.stunA+.05,"stun",-6); sfx(B+U2.score,"plus_one",-5); }
function sc2(u,t){
  const C={x:VX(100),y:455}, s=2.1;
  const stunned=u>=U2.stunA&&u<U2.stunB;
  let inner=fig(C.x,C.y+6*s,s,stunned?"#8E9AA5":"#B8A6AC",stunned?-6+3*Math.sin(u*7):0);
  inner+=petals(C.x,C.y,s,"R",u,{rot:u*22,knock:U2.hits,regrow:U2.stunB});
  inner+=stunFx(C.x,C.y+40,u,U2.stunA,U2.stunB,1);
  inner+=shot(u,U2.inc,U2.flash-U2.inc,C.x+30,C.y,C.x+170,C.y+210,1.4,7,26);
  U2.shots.forEach((s0,i)=>{inner+=shot(u,s0,U2.fl,1010,800,C.x+10,C.y+10,2.6,1.3,50)+burst(C.x,C.y,u,U2.hits[i],"#FFFFFF",85);});
  inner+=`<use href="#cross" transform="translate(${C.x},${C.y+4}) scale(3.8)"/>`+lockRing(C.x,C.y+4,u,U2.lock);
  const blink=u>=U2.flash&&u<U2.flash+.9&&Math.floor((u-U2.flash)*8)%2===1;
  inner+=hud(ammoAt(u,U2.shots),.4,[1,1,(u<U2.flash||blink)?1:0,1]);
  const fk=u>=U2.flash?1-rng(u,U2.flash,U2.flash+.75):0;
  if(fk>0) inner+=`<rect x="0" y="0" width="1920" height="1080" fill="url(#gRedFlash)" opacity="${f2(fk)}"/>`;
  let over=scoreboard(C.x,198,1,3,5,u>=U2.score?6:5,roundTimer(t));
  if(u>=U2.score&&u<U2.score+.8){const k=rng(u,U2.score,U2.score+.8); over+=`<rect x="${C.x+40}" y="198" width="180" height="96" fill="none" stroke="#22D3FF" stroke-width="${f1(6*(1-k)+1)}" opacity="${f2(1-k)}" filter="url(#glow)"/>`;}
  if(u>=U2.stunA+.1&&u<U2.score){const k=eo(rng(u,U2.stunA+.1,U2.score)); over+=`<text x="${f1(lerp(C.x+70,C.x+130,k))}" y="${f1(lerp(C.y-40,272,k))}" text-anchor="middle" font-family="Unbounded" font-weight="900" font-size="${f1(lerp(110,46,k))}" fill="url(#gBrand)" filter="url(#glow)">+1</text>`;}
  over+=gp(rng(u,.3,.7)*(1-rng(u,3.5,3.8)))+pill(C.x,648,"ЛЕПЕСТКИ = ЗДОРОВЬЕ","#7FB0FF",26)+`</g>`;
  if(u>=U2.flash) over+=gp(rng(u,U2.flash,U2.flash+.15)*(1-rng(u,U2.flash+1.4,U2.flash+1.7)))+pill(VX(172)-6,500,"−1 ЛЕПЕСТОК","#FF8E9E",22)+`</g>`;
  if(u>=U2.stunA) over+=gp(rng(u,U2.stunA,U2.stunA+.2)*(1-rng(u,U2.stunB,U2.stunB+.3)))+pill(C.x,648,"ВСЕ 4 ВЫБИТЫ!","#FF8E9E",26)+`</g>`;
  $("sc2svg").innerHTML=visorStage("vc2",inner,over);
  const kc=eo(rng(u,.3,.8)); const card=$("sc2card"); op(card,kc); card.style.transform=`translateX(${f1((1-kc)*50)}px)`;
  const frac=u<U2.stunA?1:1-rng(u,U2.stunA,U2.stunB);
  $("sc2arc").setAttribute("stroke-dasharray",`${f1(351.9*frac)} 400`);
  $("sc2num").textContent=stunned?Math.max(1,Math.ceil(U2.stunB-u)):"2";
  op($("sc2r1"),u>=U2.stunA?1:.4); op($("sc2r2"),u>=U2.score?1:.4);
}

/* ======================= SCENE 3 — ATTACK ======================= */
const U3={turnA:.55, turnB:2.2, lock:2.3, p:[4.0,5.4]};
{ const B=S[3].start; sfx(B+U3.lock,"lock_on",-6);
  U3.p.forEach(p=>{sfx(B+p,"whoosh_punch",-6); sfx(B+p+.08,"ball_launch",-8); sfx(B+p+.5,"hit",-8); sfx(B+p+.52,"petal_break",-10);}); }
function punchExt(u){ let e=0; U3.p.forEach(p=>{e=Math.max(e,eo(rng(u,p,p+.12))*(1-eio(rng(u,p+.55,p+.85))));}); return e; }
function sc3fig(u){
  const e=punchExt(u), R=[[56,48],[44,68],[62,60]], P=[[56,48],[82,50],[104,50]];
  const pt=R.map((r,i)=>[lerp(r[0],P[i][0],e),lerp(r[1],P[i][1],e)]);
  const el=pt[1], wr=pt[2], ang=Math.atan2(wr[1]-el[1],wr[0]-el[0]), L=Math.hypot(wr[0]-el[0],wr[1]-el[1]);
  const fist=[wr[0]+Math.cos(ang)*4,wr[1]+Math.sin(ang)*4], sen=[lerp(el[0],wr[0],.72),lerp(el[1],wr[1],.72)];
  let o=`<use href="#figS" transform="translate(4,0)"/>
    <path d="M${pt.map(p=>p.map(f1).join(" ")).join(" L")}" stroke="#DCE5EC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <rect x="-3" y="-5" width="6" height="10" rx="1.5" fill="#C3F332" transform="translate(${f1(sen[0])},${f1(sen[1])}) rotate(${f1(ang*180/Math.PI)})"/>
    <circle cx="${f1(fist[0])}" cy="${f1(fist[1])}" r="5.5" fill="#DCE5EC"/>`;
  U3.p.forEach(p=>{
    if(u>=p&&u<p+.35) o+=`<circle cx="${f1(sen[0])}" cy="${f1(sen[1])}" r="${f1(6+10*rng(u,p,p+.35))}" fill="none" stroke="#C3F332" stroke-width="2" opacity="${f2(1-rng(u,p,p+.35))}"/>`;
    if(u>=p+.06&&u<p+.6){const k=rng(u,p+.06,p+.6), x=lerp(114,205,eo(k));
      o+=`<rect x="${f1(Math.max(110,x-56))}" y="45" width="${f1(Math.min(52,x-110))}" height="10" rx="5" fill="url(#gTrail)" opacity="${f2(1-k*.5)}"/><use href="#ball" transform="translate(${f1(x)},50)" opacity="${f2(1-rng(u,p+.45,p+.6))}"/>`;}
  });
  if(e>.7) o+=`<g stroke="#C3F332" stroke-width="2" stroke-linecap="round" opacity="${f2((e-.7)/.3*.85)}"><path d="M70 38 L88 38 M66 62 L84 62"/></g>`;
  o+=`<text x="112" y="80" font-family="Manrope" font-weight="800" font-size="10" fill="#C3F332">датчик</text><path d="M110 72 L${f1(sen[0]+2)} ${f1(sen[1]+6)}" stroke="#C3F332" stroke-width="1.4"/>`;
  return o;
}
function sc3(u,t){
  const C={x:VX(100),y:445};
  const ox=340*(1-eio(rng(u,U3.turnA,U3.turnB)));
  let inner=fig(C.x+ox,C.y+6*2.1,2.1,"#B8A6AC")+petals(C.x+ox,C.y,2.1,"R",u,{rot:Math.sin(u*1.4)*10,knock:[null,U3.p[0]+.5,null,U3.p[1]+.5],regrow:9});
  U3.p.forEach(p=>{inner+=shot(u,p+.08,.42,1010,800,C.x+8,C.y+12,2.6,1.3,55)+burst(C.x,C.y,u,p+.5,"#FFFFFF",85);});
  inner+=`<use href="#cross" transform="translate(${C.x},${C.y}) scale(3.8)"/>`+lockRing(C.x,C.y,u,U3.lock);
  inner+=hud(ammoAt(u,U3.p.map(p=>p+.08),5),.55,[1,1,1,1]);
  const turning=u>=U3.turnA&&u<U3.turnB+.1;
  const aR=turning?1:.55, aL=turning?.35:.55, wob=turning?0:Math.sin(u*3)*4;
  let over=`<g fill="none" stroke-linecap="round" stroke="#C3F332">
      <path d="M${VX(44)+wob} ${VY(40)} Q${VX(31)} ${VY(33)} ${VX(18)} ${VY(40)}" stroke-width="${turning?6:7}" opacity="${aL}" marker-end="url(#arrL)"/>
      <path d="M${VX(156)-wob} ${VY(40)} Q${VX(169)} ${VY(33)} ${VX(182)} ${VY(40)}" stroke-width="${turning?9:7}" opacity="${aR}" marker-end="url(#arrL)"/></g>
    ${gp(aL+.2)}${label(VX(31),VY(33)-26,"ГОЛОВОЙ","#C3F332",22)}</g>${gp(Math.min(1,aR+.2))}${label(VX(169),VY(33)-26,"ГОЛОВОЙ","#C3F332",22)}</g>
    ${scoreboard(C.x,198,1,3,5,6,roundTimer(t))}
    ${gp(rng(u,1.0,1.4))}${label(566,386,"ШАР ЛЕТИТ","#C3F332",26,"end")}${label(566,420,"В КРЕСТИК","#C3F332",26,"end")}
    <path d="M576 404 L664 436" stroke="#C3F332" stroke-width="3" stroke-linecap="round"/></g>`;
  $("sc3svg").innerHTML=visorStage("vc3",inner,over);
  $("sc3fig").innerHTML=sc3fig(u);
  const kc=eo(rng(u,.2,.7)); const card=$("sc3card"); op(card,kc); card.style.transform=`translateX(${f1((1-kc)*50)}px)`;
  op($("sc3s1"),u<3.46?1:.45); op($("sc3s2"),u>=3.3?1:.45);
}

/* ======================= SCENE 4 — LEAD (infographic) ======================= */
const U4={moveA:.3, moveB:4.3, miss:.9, missDur:.7, leadA:1.9, path:2.4, lead:3.4, rapid:[4.75,5.05,5.35,5.65], rf:.5};
U4.refill=refillStarts(U4.rapid,.5,.55);
{ const B=S[4].start; sfx(B+U4.miss,"ball_launch",-8); sfx(B+U4.leadA,"lock_on",-6); sfx(B+U4.lead,"ball_launch",-7);
  sfx(B+U4.moveB,"hit",-7); sfx(B+U4.moveB+.02,"petal_break",-9);
  U4.rapid.forEach((r,i)=>{sfx(B+r,"ball_launch",-11); sfx(B+r+U4.rf,"hit",-11); if(i<3) sfx(B+r+U4.rf+.02,"petal_break",-12);});
  sfx(B+U4.rapid[3]+U4.rf+.05,"stun",-9);
  U4.refill.forEach(s=>sfx(B+s,"reload_clicks",-7)); }
const bz=(t,a,c,b)=>(1-t)*(1-t)*a+2*t*(1-t)*c+t*t*b;
function sc4(u){
  const O0=470,O1=1110,Y=430,P={x:1110,y:430};
  const ox=v=>lerp(O0,O1,rng(v,U4.moveA,U4.moveB));
  const x=ox(u), moving=u>U4.moveA&&u<U4.moveB;
  const G0=[300,640],GC=[720,560],G2=[P.x-62,P.y+80];
  const BP=k=>[bz(k,G0[0],GC[0],G2[0]),bz(k,G0[1],GC[1],G2[1])];
  const knock=[U4.moveB,U4.rapid[0]+U4.rf,U4.rapid[1]+U4.rf,U4.rapid[2]+U4.rf];
  const stunA=U4.rapid[3]+U4.rf;
  let o=`<defs><pattern id="dots4" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.8" fill="rgba(255,255,255,.10)"/></pattern>
      <marker id="arrR" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0 L10 5 L0 10 L2.5 5Z" fill="#FF8E9E"/></marker></defs>
    <rect x="48" y="186" width="1296" height="668" rx="28" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.12)" stroke-width="2"/>
    <rect x="48" y="186" width="1296" height="668" rx="28" fill="url(#dots4)"/>`;
  // lead target (future position)
  const kl=popS(rng(u,U4.leadA,U4.leadA+.4))*(1-rng(u,U4.moveB+.1,U4.moveB+.5));
  if(kl>0) o+=`<g transform="translate(${P.x},${P.y}) scale(${f2(Math.max(.01,kl))})" opacity="${f2(Math.min(1,kl))}">
      <circle r="124" fill="rgba(195,243,50,.06)" stroke="#C3F332" stroke-width="5" stroke-dasharray="14 12" transform="rotate(${f1(u*20)})"/>
      <g opacity=".33">${fig(0,6*1.6,1.6,"#B8A6AC")+petals(0,0,1.6,"R",0,{})}</g></g>`;
  if(moving){ o+=fig(ox(u-.6),Y+9.6,1.6,"#B8A6AC",0,.14)+petals(ox(u-.6),Y,1.6,"R",u,{op:.14}); o+=fig(ox(u-.3),Y+9.6,1.6,"#B8A6AC",0,.3)+petals(ox(u-.3),Y,1.6,"R",u,{op:.3}); }
  o+=fig(x,Y+9.6,1.6,"#C9B9BE")+petals(x,Y,1.6,"R",u,{rot:moving?Math.sin(u*9)*6:0,knock,regrow:stunA+2});
  o+=stunFx(x,Y+30,u,stunA,stunA+2,.8);
  const ka=rng(u,U4.moveA,U4.moveA+.4)*(1-rng(u,U4.moveB,U4.moveB+.4));
  o+=gp(ka)+`<path d="M${f1(x-190)} 280 H${f1(x+150)}" stroke="#FF8E9E" stroke-width="10" stroke-linecap="round" marker-end="url(#arrR)"/>${label(f1(x-20),244,"СОПЕРНИК ДВИЖЕТСЯ","#FF8E9E",28)}</g>`;
  // miss
  const XM=ox(U4.miss), km=rng(u,U4.miss+U4.missDur,U4.miss+U4.missDur+.2)*(1-rng(u,U4.moveB-.3,U4.moveB));
  o+=shot(u,U4.miss,U4.missDur,300,612,XM,Y+20,1.5,1.2,30);
  if(km>0) o+=gp(km)+`<path d="M300 612 L${f1(XM-12)} ${Y+28}" stroke="#FF6B80" stroke-width="5" stroke-dasharray="10 10" stroke-linecap="round" opacity=".85"/>
      <g transform="translate(${f1(XM)},${Y+20}) scale(${f2(popS(rng(u,U4.miss+U4.missDur,U4.miss+U4.missDur+.3)))})" stroke="#FF3D57" stroke-width="9" stroke-linecap="round"><path d="M-16 -16 L16 16 M16 -16 L-16 16"/></g>
      ${pill(f1(XM),Y+95,"МИМО","#FF6B80",24)}</g>`;
  // trajectory reveal
  const fr=rng(u,U4.path,U4.path+.5);
  if(fr>0){ const pts=[]; for(let i=0;i<=40;i++){const p=BP(i/40*fr); pts.push(p.map(f1).join(" "));}
    o+=`<path d="M${pts.join(" L")}" fill="none" stroke="#C3F332" stroke-width="7" stroke-dasharray="18 14" stroke-linecap="round" opacity="${f2(1-.6*rng(u,U4.moveB,U4.moveB+.5))}" ${fr>=1?'marker-end="url(#arrL)"':""}/>`; }
  // balls along trajectory
  const along=(t0,dur,size)=>{ if(u<t0||u>t0+dur) return ""; const k=rng(u,t0,t0+dur), p=BP(k), q=BP(Math.max(0,k-.22)); return (k>.03?trail(q[0],q[1],p[0],p[1],40):"")+ball(f1(p[0]),f1(p[1]),size); };
  o+=along(U4.lead,U4.moveB-U4.lead,2.1);
  U4.rapid.forEach(r=>{o+=along(r,U4.rf,1.8);});
  o+=burst(P.x,P.y,u,U4.moveB,"#FFFFFF",110);
  U4.rapid.forEach(r=>{o+=burst(P.x,P.y,u,r+U4.rf,"#FFFFFF",80,4);});
  // crosshair
  let cx,cy; if(u<U4.miss){cx=x;cy=Y;} else if(u<U4.leadA){cx=XM;cy=Y;} else {const k=eio(rng(u,U4.leadA,U4.leadA+.5)); cx=lerp(XM,P.x,k); cy=Y;}
  o+=`<use href="#cross" transform="translate(${f1(cx)},${f1(cy)}) scale(4)"/>`+lockRing(P.x,P.y,u,U4.leadA+.5);
  o+=gp(rng(u,2.1,2.5))+label(P.x,P.y+176,"ЦЕЛЬСЯ СЮДА","#C3F332",36)+label(P.x,P.y+218,"туда, где он будет","#E2E8EE",28,"middle","Manrope",800)+`</g>`;
  o+=fig(210,690+6*1.3,1.3,"#DCE5EC")+petals(210,690,1.3,"B",u,{rot:u*20})+label(210,812,"ТЫ","#7FB0FF",30);
  $("sc4svg").innerHTML=o;
  // side card: ammo
  const kc=eo(rng(u,.2,.7)); const card=$("sc4card"); op(card,kc); card.style.transform=`translateX(${f1((1-kc)*50)}px)`;
  op($("sc4blk1"),u<4.5?1:.4); op($("sc4blk2"),u<4.4?.4:1);
  const am=ammoAt(u,U4.rapid,6,.5,.55), filling=am.findIndex(v=>v>0&&v<1);
  const refilling=U4.refill.some(s=>u>=s&&u<s+.55);
  let a=ammoRow(6,34,50,78,10,am)+`<g transform="translate(404,73) rotate(${f1(refilling?u*360:0)})" stroke="#FFB21E" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)" opacity="${refilling?1:.5}">
      <path d="M18 -6 A20 20 0 1 1 4 -19"/><path d="M-1 -27 L5 -19 L-4 -12"/></g>`;
  if(filling>=0) a+=label(6+filling*60+25,24,"+","#FFD23A",30,"middle","Unbounded",900);
  $("sc4ammo").innerHTML=a;
}

/* ======================= SCENE 5 — SHIELD ======================= */
const U5={badge:.12, note:2.2, brace:[2.6,3.6], cards:[.6,.9,1.2], A:7.15, B:12.15, C:15.15,
  aFill:[7.6,10.0], aMove:[10.12,10.3], bFill:[12.45,13.95], bMove:[14.08,14.24], cFill:[15.5,16.9], cInc:16.6, cHit:17.0};
{ const B=S[5].start; sfx(B+U5.badge,"tick",-4); sfx(B+U5.brace[0],"transition",-12);
  sfx(B+U5.aFill[0],"shield_charge",-9); sfx(B+U5.aMove[0],"whoosh_punch",-8); sfx(B+U5.aMove[1],"shield_up",-5);
  sfx(B+U5.bFill[0],"shield_charge",-9); sfx(B+U5.bMove[0],"whoosh_punch",-8); sfx(B+U5.bMove[1],"shield_up",-5);
  sfx(B+U5.cFill[0],"shield_charge",-10); sfx(B+U5.cInc,"ball_launch",-11); sfx(B+U5.cHit,"hit",-7); sfx(B+U5.cHit,"red_flash",-4); sfx(B+U5.cHit+.15,"shield_reset",-5); }
const SK="#FFD2B0", JB="#2F74FF", JB2="#1F55C8", PANT="#1E2A3A";
const toonBody=`
    <path d="M50 50 L40 68 L44 84" stroke="${JB2}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="44" cy="87" r="5" fill="#E8B898"/>
    <path d="M44 92 L37 119 M53 92 L60 118" stroke="${PANT}" stroke-width="11" stroke-linecap="round" fill="none"/>
    <ellipse cx="35" cy="123" rx="8.5" ry="4.5" fill="#C3F332"/><ellipse cx="64" cy="122" rx="8.5" ry="4.5" fill="#C3F332"/>
    <rect x="35" y="40" width="31" height="56" rx="14" fill="${JB}"/><path d="M37 68 H64" stroke="#C3F332" stroke-width="3"/>
    <circle cx="51" cy="22" r="16" fill="${SK}"/>
    <path d="M35 21 Q35 5 52 6 Q65 7 67 17 Q57 11 46 14 Q40 16 35 21Z" fill="#3A2A22"/>
    <path d="M36 19.5 H52" stroke="#0A0F15" stroke-width="3"/>
    <rect x="50" y="14" width="20" height="11" rx="5.5" fill="#0A0F15"/><rect x="60" y="16.5" width="8" height="6" rx="3" fill="#22D3FF"/>
    <circle cx="57" cy="29" r="2.4" fill="#FF9C8A" opacity=".7"/>
    <path d="M59 31 Q63 35 67 30" stroke="#7A3B2A" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
const POSE={down:[[55,48],[58,72],[60,93]], up:[[55,48],[74,63],[80,37]]};
function arm(pts,ghost,glow){
  const c=ghost?["#2C4A7E","#8C7466","#647A34"]:[JB,SK,"#C3F332"];
  const el=pts[1], wr=pts[2], ang=Math.atan2(wr[1]-el[1],wr[0]-el[0]);
  const hand=[wr[0]+Math.cos(ang)*4,wr[1]+Math.sin(ang)*4], br=[lerp(el[0],wr[0],.6),lerp(el[1],wr[1],.6)];
  let s=`<path d="M${pts.map(p=>p.map(f1).join(" ")).join(" L")}" stroke="${c[0]}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <circle cx="${f1(hand[0])}" cy="${f1(hand[1])}" r="6" fill="${c[1]}"/>
    <rect x="-2.75" y="-5" width="5.5" height="10" rx="1.6" fill="${c[2]}" transform="translate(${f1(br[0])},${f1(br[1])}) rotate(${f1(ang*180/Math.PI)})"/>`;
  if(glow>0) s+=`<circle cx="${f1(br[0])}" cy="${f1(br[1])}" r="9" fill="none" stroke="#C3F332" stroke-width="2" opacity="${f2(glow)}" filter="url(#glow)"/>`;
  return s;
}
const nb=(x,y,n,c,o=1)=>`<g transform="translate(${x},${y})" opacity="${f2(o)}"><circle r="6.2" fill="${c}"/><text y="3.2" text-anchor="middle" font-family="Unbounded" font-weight="900" font-size="8" fill="#05070a">${n}</text></g>`;
function gestureSvg(u,kind){
  const A=kind==="A", fillR=A?U5.aFill:U5.bFill, mvR=A?U5.aMove:U5.bMove;
  const p1=A?POSE.down:POSE.up, p2=A?POSE.up:POSE.down, col=A?"#C3F332":"#22D3FF";
  const fill=rng(u,fillR[0],fillR[1]), mv=eio(rng(u,mvR[0],mvR[1])), done=u>=mvR[1];
  const pts=p1.map((p,i)=>[lerp(p[0],p2[i][0],mv),lerp(p[1],p2[i][1],mv)]);
  const charging=fill>0&&fill<1&&mv===0;
  let o=toonBody;
  if(mv>.2) o+=arm(p1,true,0);
  o+=arm(pts,false,charging?.45+.35*Math.sin(u*14):0);
  if(mv>0&&mv<1){ o+=`<g stroke="${col}" stroke-width="2" stroke-linecap="round" opacity=".8">${A?'<path d="M86 80 L90 70 M94 86 L98 76"/>':'<path d="M86 50 L90 60 M94 44 L98 54"/>'}</g>`; }
  const ao=rng(u,mvR[0]-.25,mvR[0]);
  o+=A?`<path d="M73 104 Q99 86 91 44" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round" marker-end="url(#arrL)" opacity="${f2(ao)}"/>`
      :`<path d="M92 32 Q106 66 78 102" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round" marker-end="url(#arrC)" opacity="${f2(ao)}"/>`;
  o+=A?nb(72,90,1,"#9DABB8")+nb(95,26,2,col,ao):nb(95,22,1,"#9DABB8")+nb(70,113,2,col,ao);
  const ks=popS(rng(u,mvR[1],mvR[1]+.35));
  if(ks>0) o+=`<g transform="translate(127,70) scale(${f2(ks)}) translate(-127,-70)"><g filter="url(#glow)"><rect x="118" y="20" width="18" height="100" rx="3" fill="url(#scanS)" stroke="#7EEBFF" stroke-width="2"/></g>
      <text x="127" y="12" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="9.5" fill="#7EEBFF">ЩИТ!</text></g>`;
  else o+=`<rect x="118" y="20" width="18" height="100" rx="3" fill="none" stroke="rgba(126,235,255,.25)" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  o+=`<rect x="8" y="128" width="72" height="8" rx="4" fill="#1B2430" stroke="#3A4656" stroke-width="1"/>`;
  if(fill>0) o+=`<rect x="8" y="128" width="${f1(72*fill)}" height="8" rx="4" fill="url(#gBrand)"/>`;
  o+=`<text x="86" y="135" font-family="Manrope" font-weight="800" font-size="9" fill="${fill>=1?"#C3F332":"#9DABB8"}">${Math.round(fill*100)}%</text>`;
  return o;
}
function hitSvg(u){
  const hit=u>=U5.cHit, charge=hit?.72*(1-rng(u,U5.cHit,U5.cHit+.15)):.72*rng(u,U5.cFill[0],U5.cFill[1]);
  const red=hit?lerp(1,.55,rng(u,U5.cHit,U5.cHit+.6)):0;
  let o=`<use href="#visor" fill="url(#gScene)"/><g clip-path="url(#visorClip)">
      <g stroke="#22C4FF" stroke-width=".7" opacity=".25"><path d="M0 70 H200 M0 80 H200 M0 92 H200"/>
        <path d="M100 58 L20 110 M100 58 L60 110 M100 58 L140 110 M100 58 L180 110 M100 58 L-40 110 M100 58 L240 110"/></g>
      <g transform="translate(52,50) scale(.34)"><use href="#figF" style="color:#B8A6AC" transform="translate(0,6)"/><use href="#flowerR"/></g>`;
  if(red>0) o+=`<rect x="0" y="0" width="200" height="110" fill="url(#gRedFlash)" opacity="${f2(red)}"/>`;
  if(u>=U5.cInc&&u<U5.cHit){const k=rng(u,U5.cInc,U5.cHit); o+=`<g transform="translate(${f1(lerp(58,118,k))},${f1(lerp(46,52,k))}) scale(${f2(lerp(.35,1.6,k*k))})"><use href="#ball"/></g>`;}
  if(hit&&u<U5.cHit+.5){const k=rng(u,U5.cHit,U5.cHit+.5); o+=`<g transform="translate(118,52) scale(${f2(1.6+k)})" opacity="${f2(1-k)}"><use href="#ball"/></g><circle cx="118" cy="52" r="${f1(10+30*k)}" fill="none" stroke="#fff" stroke-width="${f1(3*(1-k)+.3)}" opacity="${f2(1-k)}"/>`;}
  o+=`<g transform="translate(34,76)">${[0,1,2,3,4,5].map(i=>i<2?`<rect x="${i*10}" y="0" width="8" height="5" rx="1.2" fill="url(#gAmmo)"/>`:`<rect x="${i*10}" y="0" width="8" height="5" rx="1.2" fill="none" stroke="#FFB21E" stroke-width=".9" opacity=".6"/>`).join("")}</g>
      <rect x="34" y="84" width="58" height="5" rx="2.5" fill="#152030" stroke="${hit?"#FF3D57":"#2F4258"}" stroke-width="1"/>`;
  if(charge>0) o+=`<rect x="34" y="84" width="${f1(58*charge)}" height="5" rx="2.5" fill="url(#gBrand)"/>`;
  if(hit) o+=`<rect x="34" y="84" width="${f1(58*.72)}" height="5" rx="2.5" fill="none" stroke="#FF8E9E" stroke-width=".8" stroke-dasharray="2 1.6" opacity="${f2(rng(u,U5.cHit+.1,U5.cHit+.3))}"/>`;
  o+=`<text x="34" y="99" font-family="Unbounded" font-weight="800" font-size="7" fill="#FFF">ЩИТ ${hit?0:Math.round(charge*100)}%</text>
      ${petalInd(168,78,17,[1,1,hit?0:1,1],"B")}</g>
    <use href="#visor" fill="none" stroke="${hit?"#FF3D57":"#3A4E66"}" stroke-width="2.4"/>
    ${scoreboard(100,8,.2,3,5,6,"")}`;
  return {svg:o,charge,hit};
}
function sc5(u){
  const b=$("sc5badge"); b.style.transform=`scale(${f2(popS(rng(u,U5.badge,U5.badge+.4)))})`; op(b,rng(u,U5.badge,U5.badge+.15));
  const n=$("sc5note"), kn=rng(u,U5.note,U5.note+.4); op(n,kn); n.style.transform=`scale(${f2(lerp(.9,1,eo(kn))*(1+.04*Math.sin(Math.PI*rng(u,U5.note+.4,U5.note+1))))})`;
  const kb=rng(u,U5.brace[0],U5.brace[1]); $("sc5brace").style.transform=`scaleX(${f2(Math.cos(kb*Math.PI*2))})`;
  const active=u<U5.A?-1:u<U5.B?0:u<U5.C?1:2;
  ["sc5ca","sc5cb","sc5cc"].forEach((id,i)=>{const e=$(id), k=eo(rng(u,U5.cards[i],U5.cards[i]+.45));
    op(e,k*(active<0||active===i?1:.42)); e.style.transform=`translateY(${f1((1-k)*40)}px) scale(${active===i?1.015:1})`;
    e.style.borderColor=active===i?(i===2?"rgba(255,61,87,.9)":"rgba(195,243,50,.6)"):"";});
  $("sc5a").innerHTML=gestureSvg(u,"A"); $("sc5b").innerHTML=gestureSvg(u,"B");
  const h=hitSvg(u); $("sc5c").innerHTML=h.svg;
  $("sc5fill").style.width=f1(h.charge*100)+"%"; $("sc5ghost").style.display=h.hit?"block":"none";
  const pct=$("sc5pct"); pct.textContent=h.hit?"0% · СБРОС!":Math.round(h.charge*100)+"%"; pct.style.color=h.hit?"#FF3D57":"#C3F332";
  const tx=$("sc5txt"); op(tx,h.hit?1:.35);
}

/* ======================= SCENE 6 — FINAL ======================= */
const U6={logo:-.6, hado:-.55, t1:-.35, cnt:[-.3,1.0], t2:.1, ball:[2.4,3.2], go:4.88};
{ const B=S[6].start; for(let k=0;k<6;k++) sfx(B+U6.cnt[0]+.05+k*.25,"tick",-9);
  sfx(B+U6.t2,"plus_one",-9); sfx(B+U6.ball[0],"ball_launch",-9); sfx(B+U6.go,"whoosh_punch",-6); sfx(TOTAL-.78,"transition",-7); }
function sc6(u){
  const rot=u*30;
  let o=fig(210,640+6*2.1,2.1,"#DCE5EC")+petals(210,640,2.1,"B",u,{rot})+fig(1710,640+6*2.1,2.1,"#C9B9BE")+petals(1710,640,2.1,"R",u,{rot:-rot});
  o+=shot(u,U6.ball[0],U6.ball[1]-U6.ball[0],300,300,1660,300,2.2,2.2,30);
  [[380,330,3],[1540,820,2.4],[330,860,2],[1600,200,2]].forEach(([x,y,z],i)=>{o+=star(x,y,f2(z*(.75+.35*Math.sin(u*4+i*1.9))),i%2?"#22D3FF":"#C3F332");});
  if(u>=U6.go&&u<U6.go+.6){const k=rng(u,U6.go,U6.go+.6); o+=`<circle cx="960" cy="600" r="${f1(200+900*eo(k))}" fill="none" stroke="url(#gBrand)" stroke-width="${f1(30*(1-k)+2)}" opacity="${f2(1-k)}"/>`;}
  $("sc6svg").innerHTML=o;
  const lg=$("sc6logo"); op(lg,eo(rng(u,U6.logo,U6.logo+.4)));
  const hd=$("sc6hado"), kh=eo(rng(u,U6.hado,U6.hado+.5)); op(hd,kh); hd.style.transform=`scale(${f2(lerp(1.25,1,kh))})`;
  const pulse=1+.05*Math.sin(Math.PI*rng(u,U6.go,U6.go+.4));
  [["sc6t1",U6.t1],["sc6t2",U6.t2]].forEach(([id,a])=>{const e=$(id), k=rng(u,a,a+.45); op(e,cl(k*3)); e.style.transform=`scale(${f2(popS(k)*pulse)})`;});
  $("sc6num").textContent=Math.round(80*eo(rng(u,U6.cnt[0],U6.cnt[1])));
}

/* ======================= timeline / compositor ======================= */
const LOOP_A=TOTAL-.78;
const WIN=SCENES.map((s,i)=>({n:s.n,a:i===0?0:s.start-.6}));
WIN.forEach((w,i)=>{w.b=i<WIN.length-1?WIN[i+1].a+.35:TOTAL+1;});
const RENDER={1:(u,t)=>sc1(u),2:sc2,3:sc3,4:sc4,5:sc5,6:sc6};
const SUBS=SCENES.flatMap(s=>s.subs);
function seek(t){
  gid=0;
  const vis={};
  WIN.forEach((w,i)=>{ if(t>=w.a&&t<=w.b){
    const kin=i===0?1:eo(rng(t,w.a,w.a+.45));
    let o=kin*(1-rng(t,w.b-.35,w.b));
    if(w.n===6) o=kin*(1-rng(t,LOOP_A,LOOP_A+.6));
    vis[w.n]={o,k:kin,u:w.n===1?t:t-S[w.n].start};
  }});
  if(t>=LOOP_A){ vis[1]={o:eo(rng(t,LOOP_A,LOOP_A+.6)),k:1,u:0}; }
  for(let n=1;n<=6;n++){
    const el=$("sc"+n), v=vis[n];
    if(!v||v.o<=0.001){el.style.display="none"; continue;}
    el.style.display="block"; el.style.opacity=f2(v.o);
    el.style.transform=`translateY(${f1((1-v.k)*26)}px)`;
    RENDER[n](v.u,t);
  }
  // top bar
  let cur=WIN[0]; WIN.forEach(w=>{if(t>=w.a) cur=w;});
  let topO=0; for(let n=2;n<=5;n++) if(vis[n]) topO+=vis[n].o;
  const top=$("top"); top.style.display=topO>0.001?"flex":"none"; top.style.opacity=f2(Math.min(1,topO));
  const tn=Math.min(5,Math.max(2,cur.n));
  if(cur.n>=2&&cur.n<=5){ $("topNum").textContent=cur.n-1; $("topTitle").textContent=S[cur.n].title; }
  [...$("dots").children].forEach((d,i)=>{d.className=(i+1===tn?"on":(i+1<tn?"done":""));});
  // subtitle
  let sub=null; for(const s of SUBS) if(t>=s[1]-.05&&t<s[2]+.3) sub=s;
  const se=$("sub");
  if(sub){ se.textContent=sub[0]; se.style.opacity=f2(rng(t,sub[1]-.05,sub[1]+.1)*(1-rng(t,sub[2]+.15,sub[2]+.3))); }
  else se.textContent="";
  // progress
  const pr=$("prog"); pr.style.width=f1(Math.min(1,t/TOTAL)*1920)+"px"; pr.style.opacity=f2(1-rng(t,LOOP_A,LOOP_A+.5));
  window.__t=t;
}
window.seek=seek; window.SFX=SFX; window.TOTAL=TOTAL;
