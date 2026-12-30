'use strict';
// One shared front. The renderer samples both armies independently of the counts here.
class Siege {
 static zones=[1,0,2,3,4,5,6];
 static goals=[22,26,34,40,47,55,65];
 constructor(wave,events=()=>{}){
  this.siege=true;this.wave=wave;this.events=events;this.zone=Siege.zones[wave-1];
  this.time=this.x=this.aim=this.cooldown=this.kills=this.reserve=this.surge=this.freeze=this.breaches=0;
  this.frost=14;this.status='live';this.shots=[];this.blues=[];this.lanes=[0,0,0];
  this.total=this.left=[58000,85000,116000,143000,172000,203000,238000][wave-1];
  this.pressure=2680+wave*75;this.nextRush=13-wave*.5;
  this.distance=8.3;this.flipped=false;this.trail=0;this.slot=0;this.packets=0;
  this.gates=[10,99,3].map((mult,i)=>({
   mult,need:[8,[54,60,66,72,80,90,99][wave-1],0][i],hits:0,flash:0,wait:0,
   salvo:0,timer:0
  }))
 }
 // Mirroring is its own inverse. In-flight shots keep a physical lane.
 lane(i){return this.flipped?2-i:i}
 get selected(){return this.lane(Math.round(this.x)+1)}
 get breached(){return this.distance<=2.2}
 get remaining(){return this.gates[1].need-this.gates[1].hits}
 power(){
  if(this.frost<14||this.status!=='live'||this.freeze>0)return false;
  this.frost=0;this.freeze=3;this.distance=Math.min(15,this.distance+1.5);
  this.events('freeze',1);return true
 }
 send(i,mult){
  this.blues.push({i:this.lane(i),p:0,slot:(this.slot++%20)*80,mult,n:mult*99});
 }
 hit(i){
  const g=this.gates[i];g.flash=1;
  if(i===2){
   this.frost=Math.min(14,this.frost+1);this.send(i,3);return
  }
  // A cooling gate passes a single soldier. The upper gate still applies.
  if(g.wait>0){this.send(i,1);return}
  if(++g.hits<g.need){this.events('charge',i,g.hits);return}
  g.hits=0;g.salvo=i===0?9:5+Math.ceil(this.wave/2);g.timer=0;g.wait=i===0?4.2:1.65;
  if(i===1)this.packets++;
  this.events('unlock',this.lane(i),g.mult)
 }
 step(dt){
  if(this.status!=='live')return;
  this.time+=dt;this.x+=Math.max(-6*dt,Math.min(6*dt,this.aim-this.x));
  this.cooldown-=dt;
  if(this.cooldown<=0){
   this.cooldown+=.16;const i=this.lane(this.selected);
   this.shots.push({x:this.x,p:0,i});this.events('fire',i)
  }
  for(const g of this.gates){
   g.wait=Math.max(0,g.wait-dt);g.flash=Math.max(0,g.flash-5*dt)
  }
  while(this.shots.length&&this.shots[0].p>=1)this.hit(this.lane(this.shots.shift().i));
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
   if(this.wave>=4)this.flipped=!this.flipped;
   this.surge=2.8;this.nextRush+=14-this.wave*.65;this.events('rush',1)
  }
  // Distance is in seconds at normal pressure. The final 2.2 seconds are on the ramp.
  const was=this.breached;
  const speed=(this.surge>0?1.55:1)*(this.freeze>0?.12:1);
  const loss=Math.min(this.total-this.kills,this.reserve,this.pressure*2.7*dt);
  this.reserve-=loss;this.kills+=loss;this.left=Math.max(0,Math.ceil(this.total-this.kills-1e-7));
  this.distance=Math.min(15,this.distance+loss/this.pressure-dt*speed);

  if(!was&&this.breached){this.breaches++;this.events('breach',1)}
  if(!this.left){this.kills=this.total;this.status='won'}
  else if(this.distance<=0)this.status='lost'
 }
}
if(typeof module!=='undefined')module.exports=Siege;
