'use strict';
// The same profile defines the edge of the plaza for the painter and for both crowds.
const fortWidth=y=>y<.41?.46+.63*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,y-.17)/.24,2))):
 y<.54?.46+.58*Math.sqrt(1-Math.pow((.54-y)/.13,2)):1.04+.69*(y-.54);

function fortDeck(c,b,h,zone,rnd){
 const floor=['#ffd693','#e0f5ff','#ffce8b','#b5d4d8','#c79784','#b6a8f0','#cfdbaf'][zone];
 const dark=['#bb8760','#82b7dc','#c68d59','#6a92a3','#894f4b','#685e99','#7c936e'][zone];
 function path(pad){
  c.beginPath();
  for(let side of [1,-1])for(let i=0;i<=400;i++){
   let y=side>0?i/400:1-i/400;c.lineTo(side*b*(fortWidth(y)*.5+pad),y*h)
  }c.closePath()
 }
 for(const [pad,col] of [[.061,'#07213c55'],[.05,'#0e2a4a'],[.043,'#6891a3'],[.037,'#faffff'],[.025,'#a6b8cb'],[.02,'#355477'],[.009,'#1e3556']]){
  path(pad);c.fillStyle=col;c.fill()
 }
 const grad=c.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,dark);grad.addColorStop(.34,floor);grad.addColorStop(.52,dark);grad.addColorStop(.7,floor);grad.addColorStop(1,dark);
 path(0);c.save();c.clip();c.fillStyle=grad;c.fillRect(-b,0,2*b,h);
 for(let r=0;r<20;r++){
  const y=r*h/20;c.fillStyle='#18345125';c.fillRect(-b,y,b*2,2);
  c.fillStyle='#ffffff59';c.fillRect(-b,y+2,b*2,1);
  for(let j=-4;j<=4;j++){
   c.fillStyle='#05254915';c.fillRect((j+r%2*.5)*b*.21,y,1,h/20)
  }
 }
 for(let n=0;n<2250;n++){
  c.fillStyle=n%2?'#15396a14':'#ffffff3d';c.fillRect((rnd()-.5)*b*1.26,rnd()*h,1+rnd()*4,1)
 }
 path(-.02);c.lineWidth=b*.009;c.strokeStyle='#fff3bc';c.stroke();
 c.lineWidth=b*.006;c.strokeStyle='#ffffffa6';c.setLineDash([b*.023,b*.019]);
 for(let i of [-1,1]){
  c.beginPath();c.moveTo(i*b*.16,.54*h);c.lineTo(i*b*.27,h);c.stroke()
 }
 c.restore();
 for(let i=-1;i<=1;i++){
  c.save();c.translate(i*.356*b,h*.613);
  for(let j=0;j<2;j++){
   c.beginPath();c.moveTo(-.04*b,0);c.lineTo(0,-.024*b);c.lineTo(.04*b,0);
   c.strokeStyle='#fcffffaa';c.lineWidth=.011*b;c.stroke();c.translate(0,.027*b)
  }c.restore()
 }
}

function fortArt(a,rect,text){
 for(const [key,label,colors] of [
  ['royal','×99',['#f398ff','#993cff','#5322cc']],
  ['ten','×10',['#ffe980','#ffaa07','#eb650a']],
  ['three','×3',['#74faff','#08a8fc','#1257df']],
  ['cool','×1',['#c4d6ed','#688aa9','#345779']]
 ]){
  a.make(key,320,108,c=>{
   const g=c.createLinearGradient(0,4,0,100);colors.forEach((v,i)=>g.addColorStop(i/2,v));
   rect(c,1,5,318,102,14,'#091d3d');rect(c,6,3,308,93,11,g);
   rect(c,12,7,296,6,3,'#fffeebbd');rect(c,12,85,296,5,2,colors[0]);
   for(const x of [17,285]){rect(c,x,21,18,57,8,'#08103850');rect(c,x+4,29,10,38,4,'#ffffe8')}
   text(c,label,160,49,80,'#fff','#151044',212)
  })
 }
 a.make('brace',96,48,c=>{
  rect(c,0,2,96,46,6,'#0a2540');rect(c,4,4,88,33,4,'#657c94');rect(c,4,5,88,7,3,'#c4e3ef');
  rect(c,25,15,46,17,3,'#ffab22');rect(c,30,16,32,5,1,'#ffef76')
 });
 a.make('freeze',172,62,c=>{rect(c,3,4,166,54,15,'#134e9d');text(c,'FREEZE',86,31,36,'#fff')})
}

function drawFort(s,t,ready){
 const a=s.a,b=s.b,B=s.B,h=s.h,X=s.w/2,u=Math.min(B*.05,h*.029);
 const arch=.415,base=.548,barrier=.589;
 const wave=s.reduced?0:t,pose=Math.floor(wave*11);
 const noise=s.noise;
 s.troops=0;
 // The first ranks are meshes. Smaller ranks use the same pre-lit running poses as Campaign.
 const troop=(blue,id,x,y,size,alpha=1)=>{
  b.draw((blue?4:0)+((id+pose)&3),x-size*.5,h*y-size*.8,size,size*1.17,alpha,id);s.troops++
 };
 if(b instanceof Brigade.Field)for(let side of [-1,1])for(let j=0;j<6;j++){
  const y=[.25,.359,.406,.49,.56,.71][j],d=.062*B;
  b.draw('beacon',X+side*B*(fortWidth(y)/2+.028)-d*.5,y*h-d*.81,d,d)
 }
 const v=Math.max(0,Math.min(1,(s.frontage-2.2)/12.8));
 const line=.407-.238*v;
 const rows=Math.min(57,Math.ceil(a.left/58),Math.ceil(line*h/(B*.009)));
 const combat=a.reserve>0;
 const edge=m=>line+(1-v)*.007-.035*m*m+Math.sin(10*m+wave*2)*.004;
 for(let row=rows-1;row>=0;row--){
  const q=row/Math.max(1,rows-1);
  const y0=line-(line+.01)*(q*.77+.23*Math.sqrt(q))*Math.min(1,a.left/2300);
  const cols=row<3?25:row<10?36:55;
  for(let k=0;k<cols;k++){
   let id=row*60+k,m=(k+.5)/cols-.5;
   if(row*55+k>=a.left)break;
   const y=y0+edge(m)-line+noise[id]*.005;
   if(y<-.012)continue;
   let w=fortWidth(y)*B*.94;
   const z=Math.min(u,w/cols*1.38);
   troop(false,id,X+m*w+noise[4100-id]*z*.28,y,z)
  }
 }
 const back=.408;
 const depth=Math.min(back-line,Math.max(0,a.reserve/11500)*.24);
 const blueRows=Math.min(32,Math.ceil(depth*h/(B*.014)));
 for(let r=0;r<blueRows;r++){
  const y0=line+.008+r/blueRows*depth,cols=r<3?25:36;
  for(let k=0;k<cols;k++){
   const id=r*38+k,m=(k+.5)/cols-.5;
   const y=y0+(edge(m)-line)*(1-r/blueRows)+noise[id]*.005;
   const span=B*fortWidth(y)*.93;
   troop(true,3600+id,X+m*span+noise[2000-id]*u*.17,y,Math.min(u,span*1.36/cols))
  }
 }
 if(a.trail>0&&line+depth<back-.016){
  const span=back-line-depth,rows=Math.max(2,Math.min(18,Math.ceil(span*h/u*1.9)));
  for(let j=0;j<rows;j++){
   let f=(j+((wave*5)%1))/rows,y=back-f*span;
   for(let k=0;k<11;k++){
    let id=j*11+k;
    troop(true,8200+id,X+B*(.30+.31*f)*((k-5)*.087+noise[id]*.073),y,u*.82,Math.min(1,a.trail*9))
   }
  }
 }
 if(combat)for(let j=0;j<25;j++){
  const m=(j+.5)/25-.5,y=edge(m),size=B*(.025+.045*((wave*3+j*.47)%1));
  b.draw(j%4?'spark':'blast',X+m*fortWidth(y)*B*.92-size*.5,y*h-size*.5,size,size,.81)
 }
 for(const p of a.blues){
  const col=p.i-1;
  const n=p.mult===1?1:p.mult===99?74:p.mult;
  for(let k=0;k<n;k++){
   let f=p.p-k/n*.23;if(f<0)continue;
   let y=base-(base-arch)*f;
   let x=X+B*(col*.346*(1-f*f*.85)+noise[k]*(p.mult===99?.275:.125));
   troop(true,6000+p.slot+k,x,y,u*.92)
  }
 }
 if(!s.reduced&&a.wave>=4&&a.nextRush-a.time<2){
  for(let side of [-1,1])for(let j=0;j<5;j++){
   const z=B*(.032+.021*((t*2+j*.2)%1));
   b.draw('blast',X+side*B*(.25+j*.05)-z/2,h*.485-z*.5,z,z)
  }
 }
 if(a.breached){
  const to=.42+.27*(1-Math.max(0,a.distance/2.2));
  for(let j=0;j<380;j++){
   const y=.41+(to-.41)*j/380;
   const m=noise[j]*Math.min(.77,.32+2.5*(y-.41));
   troop(false,5000+j,X+B*m,y,u)
  }
 }
 function gate(key,x,y,w,hot){
  const height=Math.min(h*.049,w*.34);
  if(hot)b.draw('spark',x-w*.65,y*h-height*1.6,w*1.3,height*2.3,.91);
  b.draw(key,x-w*.5,y*h-height,w,height);
  for(const sign of [-1,1])b.draw('post',x+sign*w*.5-height*.18,y*h-height*1.15,height*.36,height*1.32)
 }
 if(!a.breached)gate('royal',X,arch,B*.442,combat);
 else for(let i=0;i<2;i++)b.draw('rock',X+(i-.5)*B*.405-u*.65,h*arch-u*.9,u*1.3,u);
 if(a.freeze>0)b.draw('ice',X-B*.244,h*arch,B*.488,7,.95);
 for(let i=0;i<3;i++){
  const g=a.gates[i],x=X+(a.lane(i)-1)*B*.345,w=B*(i===1?.36:.311);
  if(a.selected===i&&!ready){
   b.draw('spark',x-w*.52,h*base-w*.33,w*1.04,w,.72);
   b.draw('aqua',x-w*.34,h*(barrier+.017),w*.68,4)
  }
  gate(g.salvo?['ten','royal'][i]:g.wait?'cool':['ten','royal','three'][i],x,base,w,!!g.salvo);
  if(g.flash)b.draw('white',x-w*.45,h*base-w*.27,w*.9,w*.25,g.flash*.37);
  if(!g.need)continue;
  if(g.wait){
   s.bar(x,h*(base+.012),w*.86,1-g.wait/(i===0?4.2:1.65),'aqua');
   continue
  }
  const n=Math.min(35,g.hits),bend=g.hits/g.need;
  for(let j=0;j<n;j++){
   const row=Math.floor(j/7),m=((j*3)%7-3)*.102;
   troop(true,13400+i*50+j,x+w*m,barrier-.005-.023*bend*(1-4*m*m)+row*u*.65/h,u*.89)
  }
  for(let j=-4;j<=4;j++){
   const m=j/9;
   b.draw('brace',x+(m-.061)*w,h*(barrier-.024*bend*(1-4*m*m))-u*.41,w*.125,u*.61)
  }
  const digits=String(g.need-g.hits),sz=u*1.12;
  for(let j=0;j<digits.length;j++)b.draw('d'+digits[j],x+(j-digits.length/2)*sz*.83,h*(barrier-.024*bend)-sz*.88,sz,sz*1.36)
 }
 let id=15000;
 for(const p of a.shots){
  const y=.677-.081*p.p;
  troop(true,id++,X+B*(p.x*.38*(1-p.p)+(p.i-1)*.345*p.p),y,u*1.2)
 }
}
