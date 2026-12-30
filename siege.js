'use strict';
// One shared front. The renderer samples both armies independently of the counts here.
class Siege {
 static zones=[1,0,2,3,4,5,6];
 static goals=[20,22,25,38,50,51,65];
 static titles=['First Stand','Castaways','Gold Rush','Lockdown','Meltdown','Phase Shift','Iron King'];
 static lessons=[
  'Open ×10 with 8 hits. Then charge ×99.',
  'Rescue both crews with 4 hits on each side.',
  'Hit the moving gem 4 times for a boost.',
  'When the center shuts, ×3 charges it.',
  'Switch lanes before the gates overheat.',
  'Follow ×99 as all three gates rotate.',
  'Shoot the marked lane to crack each shield.'
 ];
 static rules=[
  'Your first ×10 volley buys two extra seconds. Use that time to build your first double ×99.',
  'Each life ring needs four hits. Both crews must be safe to finish. Each rescue sends 3,960 troops and adds six hits to ×99.',
  'A gem visits one gate at a time. Four hits before it moves send 2,970 troops and add eight hits to ×99.',
  'The side gates trade places during a rush. The steel shutter blocks the middle. Each hit on ×3 then adds two hits to ×99.',
  'The ×10 and ×99 gates heat up as you fire. A full heat bar locks that gate until it cools. Shoot ×3 or use Freeze to cool both.',
  'All gates rotate one lane to the right on each rush. Hits on ×99 count twice during the rush. Shots land where you fired.',
  'The King raises armor at 80%, 50% and 20%. Each shield stops your army until you hit the marked lane six times. Your reserve carries over.'
 ];
 constructor(wave,events=()=>{},expert=false){
  this.expert=expert;
  this.turn=0;this.crews=[4,0,4];this.gem=0;this.gemHits=0;this.gemTime=expert?3:4;this.prizes=0;
  this.heats=[0,0];this.jammed=[false,false];this.shieldHits=0;this.phase=0;this.first=true;

  this.siege=true;this.wave=wave;this.events=events;this.zone=Siege.zones[wave-1];
  this.time=this.x=this.aim=this.cooldown=this.kills=this.reserve=this.surge=this.freeze=this.breaches=0;
  this.frost=14;this.status='live';this.shots=[];this.blues=[];this.lanes=[0,0,0];
  this.total=this.left=[58000,85000,116000,143000,172000,203000,238000][wave-1];
  this.pressure=2680+wave*75;this.nextRush=13-wave*.5;
  this.combatRate=this.pressure*2.7;
  if(expert)this.pressure*=1.08;
  this.distance=wave===1?8.7:8.3;this.trail=0;this.slot=0;this.packets=0;
  this.gates=[10,99,3].map((mult,i)=>({
   mult,need:[8,[54,60,66,72,80,90,99][wave-1],0][i],hits:0,flash:0,wait:0,
   salvo:0,timer:0
  }))
 }
 // Gate identities and physical lanes are separate. Shots keep their physical lane.
 get flipped(){return this.wave===4&&this.turn%2===1}
 get rotate(){return this.wave===6}
 get shutter(){return this.wave===4&&this.surge>0}
 get armorLane(){return [2,0,1][this.phase-1]}
 get rescue(){return this.wave===2&&(this.crews[0]>0||this.crews[2]>0)}
 lane(i){return this.rotate?(i+this.turn)%3:this.flipped?2-i:i}
 gateAt(i){return this.rotate?(i+3-this.turn%3)%3:this.flipped?2-i:i}
 get selected(){return this.gateAt(Math.round(this.x)+1)}
 get marked(){
  if(this.shieldHits)return this.armorLane;
  if(this.wave===3&&this.gemHits<4)return this.gem;
  if(this.shutter)return 2;
  if(this.wave===6)return 1;
  return -1
 }
 bonus(i,hits,n){
  this.prizes++;this.reserve+=n;this.trail=.32;
  this.events('bonus',this.lane(i),n);
  this.charge(hits)
 }
 charge(n){
  const g=this.gates[1];
  g.hits+=n;
  if(g.hits>=g.need)this.open(1)
 }
 open(i){
  const g=this.gates[i];
  g.hits=0;g.salvo=i===0?9:5+Math.ceil(this.wave/2);g.timer=0;g.wait=i===0?4.2:1.65;
  if(i===1)this.packets++;
  if(this.wave===1&&i===0&&this.first){this.distance=Math.min(15,this.distance+2);this.first=false}
  this.events('unlock',this.lane(i),g.mult)
 }
 cool(n){
  for(let i=0;i<2;i++){
   this.heats[i]=Math.max(0,this.heats[i]-n);
   if(this.heats[i]<=.02)this.jammed[i]=false
  }
 }
 get breached(){return this.distance<=2.2}
 get remaining(){return this.gates[1].need-this.gates[1].hits}
 power(){
  if(this.frost<14||this.status!=='live'||this.freeze>0)return false;
  this.frost=0;this.freeze=3;this.cool(2);this.distance=Math.min(15,this.distance+1.5);
  this.events('freeze',1);return true
 }
 send(i,mult){
  this.blues.push({i:this.lane(i),p:0,slot:(this.slot++%20)*80,mult,n:mult*99});
 }
 hit(i){
  const g=this.gates[i];g.flash=1;
  if(this.wave===2&&this.crews[i]>0&&!--this.crews[i])this.bonus(i,6,3960);
  if(this.wave===3&&i===this.gem&&this.gemHits<4&&++this.gemHits===4)this.bonus(i,8,2970);
  if(this.shieldHits&&i===this.armorLane&&!--this.shieldHits){
   this.distance=Math.min(15,this.distance+1);this.events('crack',i,0)
  }
  if(this.wave===5){
   if(i===2)this.cool(.16);
   else if(this.jammed[i])return;
   else if(!g.wait){
    this.heats[i]=Math.min(1,this.heats[i]+.103);
    if(this.heats[i]>=1){this.jammed[i]=true;this.events('jam',i)}
   }
  }
  if(this.shutter&&i===1)return;
  if(i===2){
   if(this.shutter)this.charge(2);
   this.frost=Math.min(14,this.frost+1);this.send(i,3);return
  }
  // A cooling gate passes a single soldier. The upper gate still applies.
  if(g.wait>0){this.send(i,1);return}
  g.hits+=i===1&&this.rotate&&this.surge>0?2:1;
  if(g.hits<g.need)this.events('charge',i,g.hits);
  else this.open(i)
 }
 step(dt){
  if(this.status!=='live')return;
  this.time+=dt;this.x+=Math.max(-6*dt,Math.min(6*dt,this.aim-this.x));
  if(this.wave===5)this.cool(dt*.34);
  if(this.wave===3&&((this.gemTime-=dt)<=0)){
   this.gemTime+=this.expert?3:4;this.gemHits=0;this.gem=(this.gem+2)%3
  }
  this.cooldown-=dt;
  if(this.cooldown<=0){
   this.cooldown+=.16;const i=this.lane(this.selected);
   this.shots.push({x:this.x,p:0,i});this.events('fire',i)
  }
  for(const g of this.gates){
   g.wait=Math.max(0,g.wait-dt);g.flash=Math.max(0,g.flash-5*dt)
  }
  while(this.shots.length&&this.shots[0].p>=1)this.hit(this.gateAt(this.shots.shift().i));
  for(const s of this.shots)s.p+=dt/.31;
  for(let i=0;i<2;i++){
   const g=this.gates[i];
   if(g.salvo&&((g.timer-=dt)<=0)){
    this.send(i,g.mult);g.timer+=i===0?.12:.17;g.salvo--
   }
  }
  this.trail=Math.max(0,this.trail-dt);
  for(const s of this.blues)s.p+=dt/.55;
  while(this.blues.length&&this.blues[0].p>=1){
   const s=this.blues.shift();this.reserve+=s.n;this.trail=.31;this.events('reinforce',s.i,s.n)
  }
  this.freeze=Math.max(0,this.freeze-dt);this.surge=Math.max(0,this.surge-dt);
  if(this.time>=this.nextRush){
   this.turn++;
   this.surge=this.rotate?2.3:2.8;this.nextRush+=(this.rotate?7.5:14-this.wave*.65)*(this.expert?.86:1);this.events('rush',1)
  }
  // Distance is in seconds at normal pressure. The final 2.2 seconds are on the ramp.
  const was=this.breached;
  const speed=(this.shieldHits?1.6:1)*(this.surge>0?1.55:1)*(this.freeze>0?.12:1);
  const wall=this.wave===7&&this.phase<3?Math.round(this.total*[.2,.5,.8][this.phase]):this.total;
  const cap=this.rescue?this.total-1:wall;
  const loss=this.shieldHits?0:Math.max(0,Math.min(cap-this.kills,this.reserve,this.combatRate*dt));
  this.reserve-=loss;this.kills+=loss;this.left=Math.max(0,Math.ceil(this.total-this.kills-1e-7));
  this.distance=Math.min(15,this.distance+loss/this.pressure-dt*speed);

  if(this.wave===7&&this.phase<3&&!this.shieldHits&&this.kills>=wall-1e-7){
   this.phase++;this.shieldHits=6;this.events('armor',this.armorLane)
  }
  if(!was&&this.breached){this.breaches++;this.events('breach',1)}
  if(!this.left){this.kills=this.total;this.status='won'}
  else if(this.distance<=0||this.expert&&this.breached)this.status='lost'
 }
}
if(typeof module!=='undefined')module.exports=Siege;
