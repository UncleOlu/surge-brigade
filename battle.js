// Simulation runs at a fixed step, independent of screen refresh rate.
class Battle {
 constructor(wave,events=()=>{}){
  this.wave=wave;this.time=0;this.cooldown=0;this.events=events;
  this.x=this.aim=0;this.total=this.left=2400+(wave-1)*1400;
  this.gates=[[99,8,7],[20,0,0],[999,22,2]].map(([mult,need,maxBurst])=>({mult,need,maxBurst,hits:0,burst:0,flash:0}));
  if(wave>1)for(let n=0;n<(wave-1)%3;n++)this.gates.push(this.gates.shift());
  this.lanes=[.24,.36,.24];this.status='live';this.shots=[];this.blues=[];this.kills=0
 }
 hit(i){
  let g=this.gates[i];g.flash=1;
  if(g.need){
   if(!g.burst){
    g.hits++;if(g.hits===g.need){g.burst=g.maxBurst;g.hits=0;this.events('open',i,g.mult)}
    else {this.events('charge',i);return}
   }
   g.burst--;
  }
  this.blues.push({i,p:0,n:g.mult});this.events('burst',i,g.mult)
 }
 step(dt){
  if(this.status!=='live')return;
  this.time+=dt;
  this.x+=Math.max(-dt*6,Math.min(this.aim-this.x,dt*6));
  this.cooldown-=dt;
  if(this.cooldown<=0){
   this.cooldown+=.145;let i=Math.max(0,Math.min(2,Math.round(this.x)+1));
   this.shots.push({x:this.x,p:0,i});this.events('fire',i)
  }
  for(let g of this.gates)g.flash=Math.max(0,g.flash-dt*5);
  this.shots=this.shots.filter(s=>{
   s.p+=dt/.44;if(s.p<1)return true;
   this.hit(s.i);return false
  });
  this.blues=this.blues.filter(s=>{
   s.p+=dt/.56;if(s.p<1-this.lanes[s.i]*.82)return true;
   let loss=Math.min(s.n,this.left);this.left-=loss;this.kills+=loss;
   this.events('impact',s.i,loss);
   for(let j=0;j<3;j++){
    let knock=s.n===999?.63:s.n===99?.205:.055;
    this.lanes[j]=Math.max(-.38,this.lanes[j]-knock*(j===s.i?1:(s.n===20?.022:.068)))
   }
   return false
  });
  if(this.left<=0){this.status='won';return}
  for(let i=0;i<3;i++){
   let rush=this.wave>1 && (Math.floor(this.time/4)+this.wave)%3===i;
   this.lanes[i]+=dt*(.058+Math.min(.04,(this.wave-1)*.004))*(rush?1.43:1);
   if(this.lanes[i]>=1){this.status='lost';this.breach=i}
  }
 }
}
if(typeof module!=='undefined')module.exports=Battle;
