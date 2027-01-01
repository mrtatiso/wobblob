/* wobblob. Required Notice: Copyright (c) 2026 tat (https://github.com/mrtatiso/wobblob) · PolyForm Strict 1.0.0, ver LICENSE */
"use strict";
const cv=document.getElementById('c'),g=cv.getContext('2d'),$=i=>document.getElementById(i);
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* números de blobie: physics.js y fx.js */
const GRAV=1500,OVER=330,KEEP=.38,SQ={max:.32,by:.0003,land:.12,decay:.002},DROP=1100,SWELL=.42,TINTA='#141414',TONOS=[TINTA,TINTA,'#333333'];
let serie=0,rastros=[],roces=[],turno=0;const DURA=25;let agita=0,mic=null,voz=0,calla=0,W,H,D,B=[],parts=[],rings=[],stains=[],shake=0,modo='inicio',ini=0,sale=0,yo=null,mano=null,grav=[0,1],puntero=null,lleno=0,junta=0,tronados=0;
/* ---- ruido: todo lo que haces, en crudo ---- */
const MIOS=['toques','trazos','empujones','teclas','movimientos','sonidos'];let mios=0,ruido=[],cuentas={};const anota=(que,...v)=>{if(modo!=='juego'||ruido.length>90000)return;cuentas[que]=(cuentas[que]||0)+1;if(MIOS.includes(que))mios+=(v.length+1)*32;ruido.push(performance.now(),...v)};
function medir(){D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D}addEventListener('resize',()=>{medir();if(yo){yo.x=W/2;yo.y=document.body.classList.contains('abre')?H*.15:centro()}});medir();
const centro=()=>H*.32,formas=[];
function nace(s,x,y,R){return {id:++serie,vecino:0,inf:0,flojo:rand(.7,1.35),fuerza:0,lanza:0,sigVe:0,amigo:null,vistazo:[0,0],camino:[],s,x,y,R,r:R*.86,vx:0,vy:0,a:0,va:0,sq:0,eje:0,pop:9,popA:.14,ojo:rand(1,4),lx:0,ly:0,susto:0,mira:null,s1:1,vs:0,fase:rand(0,6),aire:1,cal:0,t0:-1,esp:0,quieto:0}}
const pop=(b,k=.12)=>{b.pop=0;b.popA=clamp(k*1.3,.03,.24)};
/* se hincha y truena: burst() y boom() de fx.js */
const hincha=(b,espera=0)=>{if(b.t0<0){b.t0=0;b.esp=espera;if(mano?.b===b)mano=null}};
function boom(b,pocas){const R=b.R*(1.3+b.fuerza*.5),k=Math.sqrt(R/60),n=Math.round((60+R*1.3)*(pocas?.4:1)*(calma?.4:1));
  for(let i=0;i<n;i++){const a=rand(0,6.283),v=620*k*rand(.3,1.2),tr=i%6===0;parts.push({x:b.x+rand(-R,R)*.4,y:b.y+rand(-R,R)*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-180*k,r:(tr?7:4.6)*k*rand(.5,1.4),c:TONOS[i%3],rot:rand(0,6),vr:rand(-14,14),poly:tr?Array.from({length:5},(_,j)=>[Math.cos(j*1.257)*rand(.6,1.2),Math.sin(j*1.257)*rand(.6,1.2)]):null})}
  rings.push({x:b.x,y:b.y,r:R/2,max:R*3.2,life:1});
  if(!calma)shake=Math.max(shake,11*k);navigator.vibrate?.(14);
  if(modo==='juego')for(const o of B){if(o.t0>=0||o===mano?.b)continue;const cerca=Math.hypot(o.x-b.x,o.y-b.y)-b.r-o.r,al=R*(.45+b.fuerza*1.25);if(cerca<al){o.inf+=(.2+b.fuerza*.68)*o.flojo*(1-Math.max(0,cerca)/al*.6)}}
  for(const o of B){const dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy)||.01,rad=R*6;if(d>rad||o.t0>=0)continue;const f=1-d/rad;o.mira={x:b.x,y:b.y,t:rand(1.6,3)};o.susto=.6;o.vx+=dx/d*420*f;o.vy+=dy/d*260*f-(200+420*f)*.55;o.va+=rand(-3,3)*f}}
/* cada quien aguanta distinto (flojo). Se infla con tu dedo, con tu grito, con la barra o con lo que truena cerca */
let soplo=0,murmullo=0,viento=0;
function infla(b,dt){if(b.t0>=0)return;const antesInf=b.inf,m=b===mano?.b&&!mano.mueve&&performance.now()-mano.t>150;if(m)b.inf+=dt*1.25;else if(soplo>.3)b.inf+=dt*soplo*1.5*b.flojo;else if(viento>.2){b.inf+=dt*viento*.42*b.flojo;b.vy-=dt*viento*(3600+b.inf*1500)*b.flojo;b.vx+=Math.sin(t0s()/180+b.fase)*dt*900*viento;b.mira={x:b.x,y:H+200,t:.2};b.aire=1}else if(murmullo>.35&&b.inf<.28*b.flojo)b.inf+=dt*murmullo*.5;else if(b!==mano?.b)b.inf=Math.max(0,b.inf-dt*.16);
  if(b.inf>.3)b.susto=Math.max(b.susto,.15);if((antesInf*8|0)!==(b.inf*8|0))anota('infladas',b.id,b.inf,b.x,b.y,b.r);if(b.inf>=1)truena(b,m?1:.35)}
function truena(b,f=0){if(b.t0>=0)return;b.fuerza=Math.max(f,b.inf*.8);hincha(b);b.t0=SWELL*Math.min(.96,b.inf);tronados++;$('n').textContent=tronados}
const t0s=()=>performance.now();
const suelo=b=>b.R*.94;
function paso(dt){
  for(const b of [...B]){b.vs+=((1-b.s1)*170-b.vs*16)*dt;b.s1=Math.max(0,b.s1+b.vs*dt);b.sq*=Math.pow(SQ.decay,dt);if(!b.fijo&&b!==yo&&modo==='juego')infla(b,dt);b.r=b.R*.86*(1+.55*Math.max(b.inf,b.t0>=0?Math.min(1,b.t0/SWELL)**2:0));b.pop+=dt;b.aire+=dt;b.cal+=((calma||b.t0>=0||b.aire>.15&&!b.fijo&&b!==yo?0:1)-b.cal)*Math.min(1,dt*2.5);b.susto=Math.max(0,b.susto-dt);b.ojo-=dt;if(b.ojo<-.14){b.ojo=rand(2,6);anota('parpadeos',b.id,b.x,b.y)}if(b.mira&&(b.mira.t-=dt)<=0)b.mira=null;
    if(b.t0>=0){if((b.esp-=dt)<=0)b.t0+=dt;if(b.t0>=SWELL){B.splice(B.indexOf(b),1);boom(b,modo!=='juego'||parts.length>900);continue}}
    if(b===yo||b.fijo)continue;
    if(b===mano?.b&&mano.mueve){b.vx=(mano.x-b.x)*18;b.vy=(mano.y-b.y)*18;b.w1=(b.w1||0)+dt*14;b.a=Math.sin(b.w1*.5)*.08}else{b.vx+=grav[0]*GRAV*dt;b.vy+=grav[1]*GRAV*dt}
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;b.va*=Math.pow(.15,dt);b.a-=b.a*dt*3;
    const pega=(v,eje)=>{const d=Math.abs(v);if(d>OVER){b.sq=Math.min(SQ.max,d*SQ.by);b.eje=eje;anota('golpes',b.x,b.y,v);return -v*KEEP}if(d>70&&b.aire>.15)b.sq=Math.max(b.sq,SQ.land),b.eje=eje;return 0};const f=suelo(b)*(1+.5*b.inf),l=b.R*.94*(1+.5*b.inf);
    if(b.y>H-f){b.y=H-f;if(b.vy>0){b.vy=pega(b.vy,0);b.vx*=1-Math.min(1,dt*6)}b.aire=0}if(b.x<l){b.x=l;if(b.vx<0)b.vx=pega(b.vx,1)}if(b.x>W-l){b.x=W-l;if(b.vx>0)b.vx=pega(b.vx,1)}if(b.y<-H)b.y=-H}
  for(let k=0;k<5;k++)for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const p=B[i],q=B[j];if(p.fijo||p===yo||q===yo)continue;const dx=q.x-p.x,dy=q.y-p.y,R=p.r+q.r;if(Math.abs(dx)>R||Math.abs(dy)>R)continue;const d=Math.hypot(dx,dy)||1,m=R-d;if(m<=0)continue;
    const nx=dx/d,ny=dy/d,mp=p.R*p.R,mq=q.R*q.R,fp=p===mano?.b?.1:mq/(mp+mq);p.x-=nx*m*fp*.9;p.y-=ny*m*fp*.9;q.x+=nx*m*(1-fp)*.9;q.y+=ny*m*(1-fp)*.9;const v=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;
    if(!k&&modo==='juego'){if(p.vecino!==q.id&&q.vecino!==p.id&&(p.sigT||0)<antes&&(q.sigT||0)<antes){p.vecino=q.id;q.vecino=p.id;p.sigT=q.sigT=antes+.35;anota('roces',p.id*1000+q.id,p.x+nx*p.r,p.y+ny*p.r,d);if(roces.length<2500)roces.push([p.x+nx*p.r,p.y+ny*p.r])}}if(ny>.3)p.aire=0;if(ny<-.3)q.aire=0;if(v<0){const f=v*(v<-OVER?1.3:1);p.vx+=nx*f*fp;p.vy+=ny*f*fp;q.vx-=nx*f*(1-fp);q.vy-=ny*f*(1-fp);if(!k&&modo==='juego'&&p.t0<0&&q.t0<0){const h=mano?.mueve?(p===mano.b?p:q===mano.b?q:null):null;if(h){if(v<-330){const o=h===p?q:p;truena(o,.15);h.inf+=.09;anota('golpazos',h.id,o.id,v)}}else if(v<(agita>0?-430:p.lanza>t0s()||q.lanza>t0s()?-600:-1e9)&&p.y>0&&q.y>0)truena(p.R<q.R?p:q)}if(v<-OVER&&!k){const eje=Math.abs(nx)>Math.abs(ny)?1:0;for(const b of[p,q]){b.sq=Math.max(b.sq,Math.min(.24,-v*.00025));b.eje=eje}anota('golpes',v,p.x,q.y)}}}
  for(const b of B)if(!b.fijo&&b!==yo){const l=b.R*.94*(1+.5*b.inf);b.x=clamp(b.x,l,W-l);if(b.y>H-l)b.y=H-l}
  for(const b of B)if(b.aire<.1&&b!==mano?.b){const k=1-Math.min(1,dt*4);b.vx*=k;b.vy*=k;b.va*=k}
  agita=Math.max(0,agita-dt);if(modo==='juego'){if(barra)carga(dt);if(mic)escucha(dt);const a=barra>.18?clamp((barra-.18)*2.2,0,1.3):0;soplo=Math.max(a,voz);if(soplo>.5&&!calma)shake=Math.max(shake,soplo*3)}else soplo=0;
  shake=shake<.3?0:shake*Math.exp(-dt*9);
  if(junta){junta+=dt;for(const p of parts){p.k=Math.min(1,(p.k||-p.d)+dt*2.1);const e=Math.max(0,p.k)**3;p.x=p.x0+(W/2-p.x0)*e;p.y=p.y0+(centro()-p.y0)*e}parts=parts.filter(p=>p.k<1)}
  else for(let i=parts.length;i--;){const p=parts[i];p.vx+=grav[0]*DROP*dt;p.vy+=DROP*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;if(p.y>H+30)parts.splice(i,1)}
  if(parts.length>1500)parts.splice(0,parts.length-1500);
  for(let i=rings.length;i--;){const r=rings[i];r.life-=dt*2.4;r.r+=(r.max-r.r)*Math.min(1,dt*8);if(r.life<=0)rings.splice(i,1)}for(let i=stains.length;i--;)if((stains[i].life-=dt/4)<=0)stains.splice(i,1)}
/* ---- dibujo: el aplaste, la respiración y los ojos de draw.js ---- */
function rastrea(){if(modo!=='juego'||!B.length)return;for(let i=0;i<3;i++){const b=B[turno++%B.length];anota('posturas',b.id,b.x,b.y,b.lx,b.ly,b.a,b.sq,b.inf);const c=b.camino,u=c[c.length-1];if(!u||Math.hypot(u[0]-b.x,u[1]-b.y)>5)c.push([b.x,b.y]);if(!b.enLista){b.enLista=1;rastros.push(c)}}}
function pinta(t,dt){g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.save();g.translate(rand(-shake,shake),rand(-shake,shake));
  g.fillStyle='#1e14281f';for(let x=W/2%70;x<W;x+=70)for(let y=35;y<H;y+=70){g.beginPath();g.arc(x,y,1.7,0,7);g.fill()}
  const oval=(x,y,a,b)=>{g.beginPath();g.ellipse(x,y,Math.max(0,a),Math.max(0,b),0,0,6.283)};
  for(const b of B){const s=b.s,R=b.R,h=b.t0>=0?Math.min(1,b.t0/SWELL):0,held=b===mano?.b,pie=s.bottom,rep=Math.sin(t*2.2+b.fase)*.015*b.cal,po=b.pop<.6?b.popA*Math.exp(-b.pop*7)*Math.cos(b.pop*32):0;
    let sx=1+b.sq-po*.7,sy=1-b.sq+rep+po;if(h)sx=sy=1;else if(b.eje)[sx,sy]=[1-b.sq,1+b.sq];const f=Math.max(h*h,b.inf*.8),e=R*2*b.s1*(1+f*.75),te=Math.max(h,b.inf*b.inf);
    g.save();g.translate(b.x+rand(-3,3)*te,b.y+rand(-1.5,1.5)*te);g.rotate(b.a+Math.sin((t+b.fase)*70)*.087*te);g.scale(e,e);if(!b.eje&&!h){g.translate(0,pie);g.scale(sx,sy);g.translate(0,-pie)}else g.scale(sx,sy);
    let c=s.c2d;if(b===yo||b.fijo){const w=calma?0:.009;c=new Path2D(curve(s.p.map((q,i)=>{const a=i/N*6.2832,k=(Math.sin(a*3+t*2.1)+Math.sin(a*2-t*1.47))*w;return [q[0]+Math.cos(a-1.57)*k,q[1]+Math.sin(a-1.57)*k]})))}
    g.fillStyle=TINTA;g.fill(c);
    let gx=0,gy=0;const ve=(x,y,d=110)=>{const a=x-b.x,o=y-b.y,l=Math.hypot(a,o)||1,k=Math.min(1,l/d);gx=a/l*k;gy=o/l*k};if(held&&mano.mueve){gx=Math.cos(b.w1*.45)*.9;gy=Math.sin(b.w1*.58)*.8}else if(b.mira)ve(b.mira.x,b.mira.y);else if(puntero&&t-puntero.t<2.5&&Math.hypot(puntero.x-b.x,puntero.y-b.y)<(b===yo||b.fijo?700:200))ve(puntero.x,puntero.y);else if(b.vy>120)gy=1;else{if(t>b.sigVe){b.sigVe=t+rand(2,5);b.amigo=null;const c=Math.random();b.vistazo=c>.45&&c<.75?[rand(-1,1),rand(-.6,.6)]:[0,0];if(c<.45){const L=B.filter(o=>o!==b&&Math.hypot(o.x-b.x,o.y-b.y)<300);b.amigo=L[Math.floor(Math.random()*L.length)]}anota('miradas',b.id,b.amigo?b.amigo.id:-1,b.vistazo[0],b.vistazo[1])}if(b.amigo&&B.includes(b.amigo))ve(b.amigo.x,b.amigo.y);else [gx,gy]=b.vistazo}
    const q=Math.min(1,dt*8);b.lx+=(gx-b.lx)*q;b.ly+=(gy-b.ly)*q;const miedo=te>.05?1+Math.max(h,b.inf)/2:held&&mano.mueve||b.susto&&b.aire>.12?1.25:1,cierra=b.ojo<0&&!h?.12:1;g.fillStyle='#fff';for(const [x,y,r] of s.eyes){const o=Math.max(r,.06);oval(x+b.lx*o*.55,y+b.ly*o*.55,o*miedo,o*miedo*cierra);g.fill()}g.restore()}
  for(const s of stains){g.globalAlpha=.2*Math.min(1,s.life*2);g.fillStyle=TINTA;oval(s.x,s.y,s.r,s.r*.28);g.fill()}
  for(const r of rings){g.globalAlpha=Math.max(0,r.life)/2;g.strokeStyle=TINTA;g.lineWidth=5*r.life+1;oval(r.x,r.y,r.r,r.r*(r.flat?.28:1));g.stroke()}g.globalAlpha=1;
  for(const p of parts){const r=p.r;g.fillStyle=p.c;if(p.poly){const co=Math.cos(p.rot),si=Math.sin(p.rot);g.beginPath();p.poly.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](p.x+(a*co-b*si)*r,p.y+(a*si+b*co)*r));g.closePath()}else oval(p.x,p.y,r,r*(1+Math.min(.8,Math.abs(p.vy)/900)));g.fill()}
  g.restore()}
/* ---- la lluvia ---- */
function lluvia(t,dt){const q=t-ini;$('bar').style.transform=`scaleX(${clamp(1-q/DURA,0,1)})`;if((sale-=dt)<=0&&B.length<95){const s=formas[Math.floor(rand(0,formas.length))],R=clamp(Math.sqrt(W*H)*rand(.05,.098),27,76);B.push(Object.assign(nace(s,rand(R,W-R),-R*1.2,R),{va:rand(-2,2)}));sale=1/(4+q/DURA*4)}
  const arriba=B.some(b=>b.t0<0&&b!==mano?.b&&b.y-b.R<64&&b.y>0&&Math.hypot(b.vx,b.vy)<270&&b.aire<.05);lleno=arriba?lleno+dt:Math.max(0,lleno-dt*2);document.body.classList.toggle('casi',lleno>.15);
  if(lleno>1.1)acaba('Se llenó.');else if(q>=DURA)acaba('Aguantaste.')}
let antes=0;function cuadro(ms){const t=ms/1000,dt=Math.min(.032,t-antes||.016);antes=t;if(modo==='juego'){lluvia(t,dt);rastrea()}paso(dt/2);paso(dt/2);pinta(t,dt);requestAnimationFrame(cuadro)}requestAnimationFrame(cuadro);
/* ---- manos ---- */
const quien=(x,y)=>{let m=null,d=1e9;for(const b of B){if(b.t0>=0||b.fijo||b===yo)continue;const k=Math.hypot(b.x-x,b.y-y);if(k<b.R*1.2&&k<d){m=b;d=k}}return m};let rastro=[];
cv.onpointerdown=e=>{const x=e.clientX,y=e.clientY;puntero={x,y,t:performance.now()/1000};if(modo!=='juego'){const f=B.find(b=>Math.hypot(b.x-x,b.y-y)<b.R);if(f)pop(f);return}anota('toques',x,y,e.pressure||0,e.width||0);const b=quien(x,y);if(!b||mano)return;cv.setPointerCapture(e.pointerId);mano={b,t:performance.now(),id:e.pointerId,x,y,x0:x,y0:y};rastro=[[x,y,performance.now()]]};
/* el mouse es un cuerpo más: despacio no hace nada, rápido los empuja, y de un latigazo los avienta contra los otros */
let raton=[];function empuja(e){const n=performance.now(),x=e.clientX,y=e.clientY,u=raton[raton.length-1];if(!u||n-u[2]>90){raton=[[x,y,n]];return}raton.push([x,y,n]);while(raton.length>2&&n-raton[0][2]>50)raton.shift();const a=raton[0],s=Math.max(.012,(n-a[2])/1000),vx=clamp((x-a[0])/s,-3200,3200),vy=clamp((y-a[1])/s,-3200,3200),v=Math.hypot(vx,vy);if(v<320)return;
  const dx=x-u[0],dy=y-u[1],L=dx*dx+dy*dy||1;for(const b of B){if(b.t0>=0||b===mano?.b||n<(b.sigE||0))continue;const k=clamp(((b.x-u[0])*dx+(b.y-u[1])*dy)/L,0,1),d=Math.hypot(b.x-u[0]-dx*k,b.y-u[1]-dy*k),al=b.r+10;if(d>al)continue;
    const f=(1-d/al*.55)*clamp(46/b.R,.6,1.35);b.vx+=(vx*.8-b.vx)*f*.8;b.vy+=(vy*.8-b.vy)*f*.8;b.va+=rand(-4,4)*f;b.sigE=n+70;b.susto=.5;b.aire=1;if(v>1500)b.lanza=n+700;anota('empujones',b.id,vx,vy,d)}}
cv.onpointerleave=()=>{raton=[]};
cv.onpointermove=e=>{const x=e.clientX,y=e.clientY;if(modo==='juego'&&e.pointerType==='mouse')empuja(e);puntero={x,y,t:performance.now()/1000};anota('trazos',x,y);if(mano?.id!==e.pointerId)return;mano.x=x;mano.y=y;if(Math.hypot(x-mano.x0,y-mano.y0)>8)mano.mueve=true;rastro.push([x,y,performance.now()]);if(rastro.length>8)rastro.shift()};
const suelta=e=>{if(mano?.id!==e.pointerId)return;const m=mano,n=performance.now();mano=null;anota('toques',e.clientX,e.clientY);if(m.mueve){const f=rastro.find(q=>n-q[2]<90)||rastro[0],s=Math.max(.016,(n-f[2])/1000);m.b.vx=clamp((e.clientX-f[0])/s,-2400,2400);m.b.vy=clamp((e.clientY-f[1])/s,-1800,1600);m.b.lanza=n+900}else if(e.type==='pointerup'&&modo==='juego')truena(m.b)};
cv.onpointerup=suelta;cv.onpointercancel=suelta;
function mov(e){const a=e.accelerationIncludingGravity;if(!a||a.x===null)return;const s=/iP(hone|ad|od)/.test(navigator.userAgent)?-1:1,x=-a.x*s/9.81,y=a.y*s/9.81,t=(screen.orientation?.angle??0)*Math.PI/180,X=x*Math.cos(t)+y*Math.sin(t),Y=-x*Math.sin(t)+y*Math.cos(t);anota('movimientos',a.x,a.y,a.z);if(modo==='juego')grav=[clamp(X,-1.4,1.4),clamp(Math.max(Y,.35),.35,1.4)];
  const l=e.acceleration,f=l&&l.x!==null?Math.hypot(l.x,l.y,l.z):0;if(f>9&&modo==='juego'){agita=.45;const k=l?[l.x*s,-l.y*s]:[0,0];for(const b of B)if(!b.fijo&&b!==yo){b.vx+=k[0]*22+rand(-1,1)*f*20;b.vy+=k[1]*22-rand(0,1)*f*20;b.susto=.6}}}
/* ---- barra espaciadora: cada golpe agita; apretada, se carga y truena todo ---- */
let barra=0,lado=1;const sacude=()=>{agita=.45;lado=-lado;for(const b of B)if(!b.fijo&&b!==yo&&b.t0<0){b.vx+=lado*rand(250,620)+rand(-160,160);b.vy-=rand(260,720);b.va+=rand(-3,3);b.susto=.6}if(!calma)shake=Math.max(shake,7)};
addEventListener('keydown',e=>{if(e.code!=='Space'||modo!=='juego')return;e.preventDefault();if(e.repeat||barra)return;barra=.001;anota('teclas',1,e.timeStamp);sacude()});
addEventListener('keyup',e=>{if(e.code!=='Space')return;if(modo==='juego'){e.preventDefault();anota('teclas',0,e.timeStamp)}barra=0;});addEventListener('blur',()=>{barra=0});
function carga(dt){barra+=dt}
/* ---- gritar: el sonido se mide y se olvida, no se graba ---- */
async function prende(){try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();const an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.3;ac.createMediaStreamSource(st).connect(an);mic={st,ac,an,d:new Float32Array(1024),base:.01,alto:0};return true}catch{mic=null;return false}}
const apaga=()=>{if(mic){mic.st.getTracks().forEach(t=>t.stop());mic.ac.close();mic=null}voz=murmullo=viento=0};
function escucha(dt){const m=mic;m.an.getFloatTimeDomainData(m.d);let e=0;for(const v of m.d)e+=v*v;let gv=0,to=1e-12;m.f||=new Float32Array(m.an.frequencyBinCount);m.an.getFloatFrequencyData(m.f);const hz=m.ac.sampleRate/m.an.fftSize;for(let i=1;i<m.f.length&&i*hz<9000;i++){const p=10**(m.f[i]/10);if(isFinite(p)){to+=p;if(i*hz<150)gv+=p}}oye(Math.sqrt(e/m.d.length),dt,gv/to);if((m.n=(m.n||0)+1)%6===0)anota('sonidos',m.d[7],m.d[300],m.d[611],m.d[1002])}
/* n: volumen de 0 a 1. Se compara con el ruido del lugar, para que en un bar también haya que gritar */
function oye(n,dt,grave=0){const m=mic;m.env=(m.env||0)+(n-(m.env||0))*Math.min(1,dt*9);m.ref??=.28;m.gr=(m.gr||0)+(grave-(m.gr||0))*Math.min(1,dt*10);
  /* soplar pega directo en el micrófono y suena casi todo grave: eso no es gritar, es viento */
  const v=m.gr>.72&&m.env>.06?clamp(m.env*4,.35,1):0;viento+=(v-viento)*Math.min(1,dt*10);if(v){voz*=Math.pow(.01,dt);murmullo=0;return}
  /* ref es "hablar normal" para esta voz y este micrófono. Gritar es pasarse bastante de ahí. Si gritas seguido, ref sube y se te acaba el aire; si te callas, vuelve */
  const q=m.env/m.ref;m.ref+=(m.env-m.ref)*Math.min(1,dt*(q>1.5?.32:q>1?1.6:.3));m.ref=clamp(m.ref,.07,.45);voz+=(clamp((q-1.4)/.35,0,1.4)-voz)*Math.min(1,dt*14);murmullo=m.env>.03?clamp(q,0,1):0}
/* ---- la licuadora: tu ruido XOR el azar que usa Wobdoo, pedido al final ---- */
let LIC=null,donde=0,pasos=[],crudo=null;const deSistema=crypto.getRandomValues.bind(crypto);
const mezclado=a=>{deSistema(a);if(!LIC||donde+a.length>LIC.length)throw new Error('sin mezcla');const sis=[...a],mio=[];for(let i=0;i<a.length;i++){mio.push(LIC[donde]);a[i]^=LIC[donde++]}pasos.push({sis,mio,sal:[...a]});return a};
async function licua(){crudo=new Uint8Array(new Float32Array(ruido).buffer);const h=await crypto.subtle.digest('SHA-256',new Float64Array(ruido).buffer),k=await crypto.subtle.importKey('raw',h,'HKDF',false,['deriveBits']);LIC=new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info:new TextEncoder().encode('wobdoo blend 1')},k,8192));donde=0}
/* vuelve a escoger con los mismos bits, para enseñar de dónde sale cada sílaba */
/* 15 palabras de 2 sílabas, dificultad 1 de Wobdoo: 256 bits. Mismo sorteo y misma regla que draw() */
const dado=n=>{const lim=65536-65536%n;for(;;){const [h,l]=mezclado(new Uint8Array(2)),x=h<<8|l;if(x<lim)return x%n;pasos[pasos.length-1].tira=1}};
function quince(){const S=WOB.syllables(1),out=[];for(let i=0;i<15;i++){const a=S[dado(S.length)];pasos[pasos.length-1].sil=a;const L=S.filter(s=>s[0]!==a.at(-1)),b=L[dado(L.length)];pasos[pasos.length-1].sil=b;out.push(a+b)}return out}
/* ---- enseñar el ruido ---- */
const bin=a=>a.map(x=>x.toString(2).padStart(8,'0')).join(''),unos=a=>{let n=0;for(let x of a)while(x){n+=x&1;x>>=1}return a.length?Math.round(n/a.length/8*100):0};
function cuadroBits(id,a){const c=$(id),L=64;c.width=c.height=L;const x=c.getContext('2d'),I=x.createImageData(L,L);for(let i=0;i<L*L;i++){const b=a.length>i>>3?a[i>>3]>>(7-(i&7))&1:0,v=b?255:40;I.data.set([v,v,v,255],i*4)}x.putImageData(I,0,0)}
let guardado=null;
function ensena(){const {f,P}=guardado,a=crudo.subarray(0,512),b=LIC.subarray(512,1024),s=deSistema(new Uint8Array(512)),m=b.map((x,i)=>x^s[i]);cuadroBits('q1',a);cuadroBits('q2',b);cuadroBits('q3',m);$('u1').textContent=unos(a)+'% unos';$('u2').textContent=unos(b)+'% unos';$('u3').textContent=unos(m)+'% unos';
  const lista=L=>L.filter(([k])=>cuentas[k]).map(([k,t])=>`${cuentas[k].toLocaleString('es-MX')} ${t}`).join(' · ');
  $('st').innerHTML=`<b>Tú:</b> ${lista([['toques','toques'],['trazos',matchMedia('(pointer:fine)').matches?'puntos del mouse':'puntos del dedo'],['empujones','empujones'],['teclas','teclazos'],['movimientos','lecturas de movimiento'],['sonidos','pedacitos de sonido']])||'nada'}<br><b>Ellos:</b> ${lista([['golpes','golpes'],['roces','roces'],['infladas','infladas'],['golpazos','golpazos'],['miradas','miradas'],['parpadeos','parpadeos'],['posturas','posturas']])}<br>Datos: ${mios.toLocaleString('es-MX')} bits tuyos y ${(crudo.length*8-mios).toLocaleString('es-MX')} de ellos. Tus 15 palabras usan 256.`;
  $('pn').hidden=false;const rc=$('ra'),rw=rc.clientWidth,rh=Math.round(rw*Math.min(1,H/W)),x=rc.getContext('2d'),kk=Math.min(rw/W,rh/H);rc.style.height=rh+'px';rc.width=rw*2;rc.height=rh*2;x.setTransform(2*kk,0,0,2*kk,(rw-W*kk),(rh-H*kk));x.lineWidth=1/kk;x.lineJoin='round';x.strokeStyle='#ffffff70';for(const c of rastros){x.beginPath();c.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke()}x.fillStyle='#ff9a66';for(const p of roces){x.beginPath();x.arc(p[0],p[1],1.5/kk,0,7);x.fill()}
  $('tab').innerHTML=P.map(p=>`<div class="${p.sil?'':'x'}"><code>${bin(p.mio)}</code><code>${bin(p.sis)}</code><code>${bin(p.sal)}</code><b>${p.sil||'se tira'}</b></div>`).join('');$('pn').hidden=false;$('pn').scrollTop=0;$('cx').focus()}
$('cx').onclick=()=>{$('pn').hidden=true;$('vr').focus()};addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pn').hidden)$('cx').click()});
/* ---- partida ---- */
async function empieza(conMic){apaga();try{if(typeof DeviceMotionEvent?.requestPermission==='function')await DeviceMotionEvent.requestPermission()}catch{}
  removeEventListener('devicemotion',mov);addEventListener('devicemotion',mov);while(formas.length<24)haz();for(const b of B)hincha(b);if(conMic===true&&!await prende())$('av').textContent='Sin micrófono';else $('av').textContent='';agita=0;calla=0;barra=0;document.body.classList.remove('nada');ruido=[];mios=0;cuentas={};rastros=[];roces=[];turno=0;pasos=[];guardado=null;yo=null;junta=0;lleno=0;tronados=0;grav=[0,1];sale=.5;$('n').textContent='0';$('al').textContent=$('frase').textContent='';document.body.className='juega';ini=performance.now()/1000;modo='juego'}
function acaba(como){if(modo!=='juego')return;modo='fin';const conM=!!mic;apaga();$('otra').onclick=()=>empieza(conM);mano=null;grav=[0,1];document.body.className='';document.body.classList.add('nada');for(const b of B)hincha(b,rand(0,.5));
  setTimeout(async()=>{try{await licua();const alias=WOB.alias();pasos=[];const f=quince();guardado={f,P:pasos};if(parts.length<60)for(let i=0;i<90;i++)parts.push({x:rand(0,W),y:H+rand(0,60),r:rand(3,9),c:TINTA,vy:0,rot:0,life:9});for(const p of parts){p.x0=p.x;p.y0=p.y;p.d=rand(0,.25);p.k=0;p.vy=0}rings=[];stains=[];junta=.001;
    setTimeout(()=>{const s=shape(alias);s.c2d=new Path2D(curve6(s.p));yo=nace(s,W/2,centro(),clamp(Math.min(W,H)*.22,70,120));yo.s1=.1;yo.vs=8;B=[yo];parts=[];junta=0;modo='listo';$('co').textContent=`${como} Tronaste ${tronados}.`;$('al').textContent=alias;document.body.className='listo';$('ver').hidden=false;$('ver').focus({preventScroll:true})},620)}
    catch(x){console.error(x);document.body.className='';modo='inicio';$('err').textContent='No se pudo crear aquí. Ábrelo con https.'}},1150)}
const curve6=p=>curve(p);function haz(){const s=shape('ruido'+Math.floor(rand(0,1e9)));s.c2d=new Path2D(curve6(s.p));formas.push(s)}
$('ya').onclick=()=>empieza();$('mi').onclick=()=>empieza(true);if(!navigator.mediaDevices?.getUserMedia)$('mi').hidden=true;$('ver').onclick=()=>{$('frase').innerHTML=guardado.f.map((w,i)=>`<li style="animation-delay:${i*45}ms"><small>${i+1}</small>${w}</li>`).join('');document.body.classList.add('abre');yo.R=clamp(Math.min(W*.13,H*.095),44,84);yo.y=H*.15;$('ver').hidden=true;pop(yo,.18);$('vr').focus({preventScroll:true})};$('vr').onclick=ensena;
['mono','tapo','luri'].forEach((n,i)=>{const s=shape(n);s.c2d=new Path2D(curve6(s.p));B.push(Object.assign(nace(s,W/2+(i-1)*Math.min(125,W*.29),centro()+(i-1?14:0),Math.min(60,W*.14)),{fijo:1}))});
(function poco(){if(formas.length<24){haz();setTimeout(poco,30)}})();
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
