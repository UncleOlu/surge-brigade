'use strict';
class Scene{
 constructor(output,terrain,atlas,backend){
  this.bg=terrain;this.atlas=atlas;this.b=backend;this.burstID=0;this.slots=new WeakMap();
  this.shown=new Float32Array(27);this.bars=new Float32Array(3);
  this.fx=Array.from({length:330},()=>({ttl:0}));this.cursor=0;
  this.noise=new Float32Array(5000);this.phase=new Float32Array(5000);
  const random=rng32(9934);
  for(let i=0;i<5000;i++){this.noise[i]=random()-.5;this.phase[i]=random()*6.28}
  this.sines=new Float32Array(64);this.zoom=0;this.clock=0
 }
 bind(world){
  this.a=world;this.frontage=world.distance;this.lastImpact=0;this.classic=!world.rows;this.zone=world.zone||0;
  this.gun=world.gun||0;this.bars.set(world.lanes);
  for(let i=0;i<27;i++)this.shown[i]=this.classic?world.lanes[Math.floor(i/9)]:world.rows[i];
  for(const p of this.fx)p.ttl=0;this.zoom=0;this.zoomTime=0;this.jet=0;this.timeScale=1;this.clock=0;
  this.resize()
 }
 resize(){
  this.w=innerWidth;this.h=innerHeight;
  const w=this.w,h=this.h;
  const d=this.dpr=Math.min(devicePixelRatio||1,Math.sqrt(8500000/(w*h)));
  this.B=Math.min(w*.909,h*.86);this.HG=Math.min(this.B*.122,h*.091);
  this.line=.492-this.HG/h;this.size=Math.min(this.B*.266,h*.144);
  this.b.resize(w,h,d);Art.background(w,h,this.B,d,this.zone,this.bg,this.a.siege);
  this.staticKey=null;this.cam=1;this.bg.parentElement.style.transform='none'
 }
 width(y){return this.B*(1+(y-.47)*.72)}
 at(x,y){return this.w/2+x*this.width(y)/3}
 gateCenter(i){const d=this.a.offset||0;return i-1+(i===1?d:d*.5)}
 front(i){return this.line-(1-this.bars[i]*.84)*.165}
 emit(key,x,y,size,life,dx=0,dy=0,stretch=1,fall=0,expand=0){
  let p=this.fx[this.cursor++%this.fx.length];p.key=key;p.x=x;p.y=y;p.size=size;p.life=p.ttl=life;p.dx=dx;p.dy=dy;p.stretch=stretch;p.fall=fall;p.expand=expand
 }
 effect(e,i,n){
  if(this.a.siege){
   const x=this.w/2+(i-1)*this.B*.345,y=.58*this.h,u=this.B*.22;
   if(e==='bonus'||e==='crack'||e==='jam'||e==='armor'){
    const tag=e==='bonus'?this.a.wave===2?'SAVED':'BONUS':e==='jam'?'HOT':'BREAK';
    this.emit('tag'+tag,x,this.h*.458,u,.68,0,-u*.8,.36);
    return
   }
   if(e==='unlock'){
    this.emit('blast',x,y,u*1.5,.33);this.emit('ring',x,y,u*.35,.36,0,0,1,0,u*1.34);
    if(!this.reduced)for(let j=0;j<12;j++)this.emit('gold',x,y,u*.06,.48,Math.random()*240-120,-Math.random()*225,1,570)
   }
   if(e==='reinforce'&&n>300){
    this.emit(n===9801?'pulse':'spark',this.w/2,this.h*.405,u,.22);
    if(n===9801&&this.lastImpact!==this.a.packets){
     this.lastImpact=this.a.packets;this.emit('num9801',this.w/2,this.h*.37,u*.31,.89,0,-65)
    }
   }
   if(e==='freeze'||e==='rush'||e==='breach')this.emit(e==='freeze'?e:e.toUpperCase(),this.w/2,this.h*.351,u*1.25,.9,0,-25,.36);
   return
  }
  let f=this.front(i),x=this.at(i-1,f),y=f*this.h,b=this.B/3;
  if(e==='open'||e==='burn'||e==='break'||e==='brick'){
   let u=this.at(this.gateCenter(i),.492);
   this.emit('blast',u,.49*this.h,b,.31);
   if(e!=='brick')this.emit(e==='open'?'×'+n:e==='break'?'BOOM!':'LAVA',u,.43*this.h,b*.69,.6,0,-44,.36);
   return
  }
  if(e==='shield'){this.emit('SHIELD',this.w/2,this.h*.62,b,.8,0,-56,.36);return}
  if(e==='strike'){this.jet=1;return}
  if(e==='chain'||e==='heal'||e==='skill'||e==='down'){
   this.emit(e==='chain'?'CHAIN!':e==='heal'?'+35':e==='skill'?'BOSS':'BOOM!',x,y,b*.65,.75,0,-50,.36);return
  }
  if(e==='arc'||e==='pierce'){
   for(let j=0;j<=17;j++){
    let q=j/17,v=f+(this.front(n)-f)*q;
    this.emit(e==='arc'?'spark':'pulse',this.at(i-1+q*(n-i),v),v*this.h+this.noise[j]*9,b*.18,.135)
   }
   return
  }
  if(e!=='impact'&&e!=='bomb'&&e!=='boss')return;
  let big=n>=450||e!=='impact',r=big?.96:n>=90?.56:.29;
  this.emit('blast',x,y,r*b,.23);
  if(big&&!this.reduced){this.emit('ring',x,y,10,.35,0,0,1,0,b*1.1);this.zoomTime=.52}
  if(n>=90)this.emit('num'+n,x,y-b*.12,b*.15,.52,0,-b*.33);
  const many=this.reduced?3:big?45:n>70?16:6;
  for(let j=0;j<many;j++){
   let t=Math.random()*Math.PI*2;
   this.emit(j%6?j%2?'gold':'white':0,x+b*(Math.random()-.5)*.34,y,j%6?b*.034:b*.122,.23+Math.random()*.3,
    Math.cos(t)*r*b*1.1,Math.sin(t)*r*b-b*.5,1,3.4*b)
  }
 }
 army(t){
  const a=this.a,b=this.b,h=this.h,C=this.classic;
  let troops=0;
  for(let k=0;k<64;k++)this.sines[k]=Math.sin(t*10+k*.5);
  for(let j=65;j>=0;j--){
   const q=j/66,cols=j<3?10:j<8?14:j<16?18:24;
   const fall=.455*(q*.81+.19*Math.sqrt(q));
   for(let i=0;i<3;i++){
    const lane=i-1;
    let lead=this.front(i);
    if(lead-fall<-.015)continue;
    const qty=C?Math.max(0,Math.ceil((a.left-i)/3)):a.amount[i];
    const earlier=j<3?j*10:j<8?30+(j-3)*14:j<16?100+(j-8)*18:244+(j-16)*24;
    let count=Math.min(cols,qty-earlier);
    if(count<=0)continue;
    for(let k=0;k<count;k++){
     const id=j*72+i*24+k,m=(k+.5)/count-.5;
     let column=i*9+Math.floor((m+.5)*9);
     let v=this.shown[column];
     if(!C&&!a.strength[column])v=this.bars[i]-.19;
     const y=this.line-(1-.84*v)*.165-fall-.036*m*m;
     if(y<-.006)continue;
     let width=this.width(y),s=width/(3*cols)*(j<4?1.48:1.35);
     let py=y*h+s*(this.noise[id]*.23+this.sines[id&63]*.043);
     let px=this.w/2+(lane+m*.946)*width/3+s*(this.noise[4999-id]*.128+(j%2-.5)*.2);
     let pose=(Math.floor(t*10)+id)&3;
     b.draw(pose,px-s*.5,py-s*.93,s,s*1.172,1,id);troops++
    }
   }
  }
  this.troops=troops;
  if(C)return;
  for(let i=0;i<3;i++){
   const f=this.front(i),x=this.at(i-1,f),y=f*h;
   if(a.special[i]>0&&a.amount[i]){
    let s=Math.min(this.B*.079,h*.065)*(a.types[i]===3?1.35:1);
    let side=a.boss?.hp&&a.boss.lane===i?-1:0;
    b.draw(20+a.types[i],x-s*.5+side*s,y-s*.91+Math.sin(t*7)*2,s,s*1.17)
   }
   if(a.boss?.hp&&a.boss.lane===i){
    let s=Math.min(this.B*.169,h*.117);
    b.draw(30+a.zone,x-s*.5,y-s*.88+Math.sin(t*5)*2,s,s*1.05);
    this.bar(x,y-s*.9,s,a.boss.hp/a.boss.max,'red')
   }
  }
 }
 bar(x,y,w,v,col){
  const h=Math.max(5,w*.066);
  this.b.draw('shadow',x-w/2-2,y-2,w+4,h+4);
  if(v>0)this.b.draw(col,x-w/2,y,w*v,h)
 }
 forces(t,ready){
  let a=this.a,h=this.h,u=Math.min(this.B/21,h*.04),b=this.b;
  const offset=a.offset||0;
  if(ready){
   for(let j=0;j<5;j++)for(let k=0;k<7-j;k++){
    let s=u*1.23;
    b.draw(4+((k+j)&3),this.w/2+(k-(6-j)/2)*u*.91-s/2,h*(.522+j*.026)-s*.64+Math.cos(t*4+k)*1.3,s,s*1.17,1,15400+j*7+k)
   }
  }
  for(const s of a.blues){
   if(!this.slots.has(s))this.slots.set(s,(this.burstID++%10)*1000+5000);
   const slot=this.slots.get(s);
   let start=s.from??s.i,from=this.gateCenter(start);
   const count=Math.min(999,s.n),cols=count>=500?27:count>=70?13:7;
   const end=this.front(s.i);
   for(let j=0;j<count;j++){
    let v=s.p-j/count*(s.n>=500?.56:.29);if(v<0)break;
    let y=this.line-v*.165;
    let q=clamp((this.line-y)/Math.max(.01,this.line-end),0,1),m=(((j*5)%cols+.5)/cols-.5);
    let lane=from+(s.i-1-from)*(q*q*(3-2*q));
    if(!this.classic){
     const cover=a.obstacles[s.i];
     const bend=(s.target-4)*.078;
     m=m*(1-.62*q)+bend*q;
     if(cover!==-1){
      const dx=m-(cover-4)/9;
      const detour=Math.max(0,1-Math.abs(y-(this.line-.072))/.051);
      m+=Math.sign(dx||1)*Math.max(0,.165-Math.abs(dx))*detour
     }
     const c=s.i*9+clamp(Math.floor((m+.5)*9),0,8);
     const target=this.line-(1-this.shown[c]*.84)*.165;
     if(!a.strength[c])m*=1-.62*q;
     if(a.special[s.i]>0||a.boss?.lane===s.i&&a.boss.hp){
      m+=Math.sign(m||1)*.17*q*q;y-=.017*q*q*(1-Math.abs(m))
     }
     if(y<target-.025)continue
    }
    const size=Math.min(u*1.05,this.width(y)/(cols*3)*1.46);
    b.draw(4+((Math.floor(t*14)+j)%4),this.at(lane+m*.91,y)-size/2,y*h+this.noise[j]*size*.38-size*.82,size,size*1.17,1,slot+j);
    this.troops++
   }
  }
  let shot=15500;for(let s of a.shots){
   let y=.665-.159*s.p,sz=u*1.34;
   let x=this.at(s.x*(1-s.p)+this.gateCenter(s.i)*s.p,y);
   b.draw(4+(Math.floor(t*12)%4),x-sz/2,h*y-sz*.8,sz,sz*1.17,1,shot++)
  }
 }
 gates(t,ready){
  const a=this.a,b=this.b,h=this.h,base=this.B/3,y=.492*h,gh=this.HG,off=a.offset||0;
  const selected=targetLane(a.x-off);
  for(let i=0;i<3;i++){
   const w=base*(i===1?1:i===0?1+off:1-off),x=this.at(this.gateCenter(i),.492),g=a.gates[i],hot=g.burst>0,live=this.classic||a.live(i);
   if(selected===i&&!ready)b.draw('spark',x-w*.58,y-gh*1.59,w*1.16,gh*2.5,.87);
   b.draw('g'+g.mult+'-'+Number(hot),x-w*.52,y-gh*1.052,w*1.04,gh*1.26);
   if(g.need)this.bar(x,y-gh*.06,w*.795,hot?g.burst/g.maxBurst:g.hits/g.need,hot?'aqua':'gold');
   if(g.flash>0)b.draw('white',x-w*.45,y-gh*.93,w*.9,gh*.82,g.flash*.42);
   if(selected===i&&!ready)b.draw('aqua',x-w*.36,y+gh*.21,w*.72,4);
   let tag='';
   if(!this.classic&&a.obstacles[i]!==-1&&live){
    const z=base*.22,cy=this.line-.072;
    b.draw('rock',this.at(i-1+(a.obstacles[i]-4)/9,cy)-z/2,cy*h-z/2,z,z)
   }
   if(!this.classic){
    if(!live&&!(a.zone===5&&a.hazard===i))tag='CLEAR';
    else if(a.wall[i]>0){
     for(let j=0;j<a.wall[i];j++){const z=w*.161;b.draw('rock',x+(j-a.wall[i]*.5)*z,y-gh-z*.88,z,z)}
     tag='WALL'
    }else if(a.pauseGate>0&&i===a.ice)tag='ICE';
    else if(i===a.hazard&&a.zone>=3)tag=['RUSH','LAVA','PORTAL','SHELL'][a.zone-3];
    else if(a.zone===4&&a.heat>0&&i===(a.hazard+1)%3)tag='LAVA';
    else if(i===a.modLane)tag=a.mod;
    else if(i===a.rushLane)tag='RUSH';
    if(tag==='PORTAL'){
     let v=this.at(a.dest(i)-1,.35);
     for(let j=0;j<14;j++){let q=(j/14+t*.82)%1;b.draw('pulse',x+(v-x)*q-10,this.line*h-10-Math.sin(q*2.3)*h*.087,20,20)}
    }
   }
   if(tag){
    let z=Math.min(w*.72,gh*1.82);
    b.draw(tag,x-z*.5,y+gh*.22,z,z*.36)
   }
   if(a.lanes[i]>.66){
    const side=this.at(i-1,this.line);
    this.bar(side,y-gh-7,w*.76,clamp((a.lanes[i]-.61)/.39,0,1),'red');
    b.draw('!',side-w*.15,y-gh-31,w*.30,23,this.reduced?1:.81+.18*Math.cos(t*12))
   }
  }
  for(let i=0;i<4;i++){
   let x=this.at(i-1.5+(i===1||i===2?off:0),.492);
   b.draw('post',x-gh*.175,y-gh*1.11,gh*.35,gh*1.26)
  }
  if(a.shield>0)b.draw('aqua',this.w/2-this.B*.5,y-gh-7,this.B,9,.77)
 }
 render(dt,ready,phase=0){
  this.phaseFactor=phase;
  const b=this.b,h=this.h,a=this.a;
  this.clock+=dt;const t=this.clock;
  const blend=this.reduced?1:1-Math.exp(-dt*17);
  for(let i=0;i<3;i++)this.bars[i]+=(a.lanes[i]-this.bars[i])*blend;
  for(let j=0;j<27;j++)this.shown[j]+=((this.classic?a.lanes[Math.floor(j/9)]:a.rows[j])-this.shown[j])*blend;
  b.begin(t,dt,this.reduced);
  if(a.siege){
   this.frontage+=(a.distance-this.frontage)*blend;drawFort(this,t,ready)
  }else{
  if(b instanceof Brigade.Field){
   for(let i=0;i<7;i++){
    const level=.09+i*.143,w=this.width(level),s=w*.054;
    for(const side of [-1,1])b.draw('beacon',this.w/2+side*w*.511-s*.5,level*h-s*.8,s,s)
   }
  }
  this.army(t);this.forces(t,ready);this.gates(t,ready);
  }
  const step=this.classic?1/120:1/60;const px=a.x+clamp(a.aim-a.x,-step*6*this.phaseFactor,step*6*this.phaseFactor);
  let x=this.at(px,.712),y=h*.712,s=this.size;
  const recoil=clamp(a.cooldown/.145,0,1);
  if(ready){
   let v=s*(1.17+(this.reduced?0:.07*Math.sin(t*4)));
   b.draw('grip',x-v*.92,y-s*.18,1.84*v,s*.44,.90)
  }
  b.draw(10+this.gun,x-s/2,y-s/2+s*.05*recoil,s,s);
  if(recoil>.59)b.draw(this.gun>=4?'spark':'blast',x-s*.23,y-s*.69,s*.46,s*.46,recoil);
  for(const p of this.fx){
   if(p.ttl<=0)continue;p.ttl-=dt;if(p.ttl<=0)continue;
   p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=p.fall*dt;
   let r=1-p.ttl/p.life,z=p.size+p.expand*r,opacity=Math.min(1,2.6*(1-r));
   if(typeof p.key==='string'&&p.key.startsWith('num')){
    let n=p.key.slice(3);for(let j=0;j<n.length;j++)b.draw('d'+n[j],p.x+(j-n.length*.5)*z*.8,p.y-z,z,z*1.36,opacity)
   }else b.draw(p.key,p.x-z/2,p.y-z*p.stretch*.5,z,z*p.stretch,opacity)
  }
  if(this.jet>0){
   let z=this.B*.27;b.draw('jet',this.w*.5-z*.5,this.jet*h*1.3-z,z,z);
   this.jet-=dt*1.45
  }
  this.zoomTime=Math.max(0,this.zoomTime-dt);
  let zoom=this.reduced?1:1+.044*Math.sin(Math.PI*this.zoomTime/.52);
  if(zoom!==this.cam){
   this.cam=zoom;this.bg.parentElement.style.transform=zoom===1?'none':'scale('+zoom.toFixed(4)+')'
  }
  b.end()
 }
}

