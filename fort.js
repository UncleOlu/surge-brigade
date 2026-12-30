'use strict';
// The road profile and the traffic share the same coordinates.
function fortWidth(y,z){
 if(y>=.54)return 1.04+.69*(y-.54);
 const p=Math.min(1,Math.max(0,(.41-y)/.17)),d=Math.abs(.41-y);
 if(y>=.41)return .46+.58*Math.sqrt(1-Math.pow((.54-y)/.13,2));
 switch(z){
  case 0:return .46+.61*Math.sin(p*Math.PI/2);
  case 2:return .46+Math.min(.52,d*3.8)+.04*Math.sin(y*69);
  case 3:return d<.045?.50:d<.09?.75:.98;
  case 4:return .46+.5*p+.056*Math.sin(76*y)*p;
  case 5:return .46+.5*Math.min(1,d*6)+.095*Math.cos(y*37)*p;
  case 6:return .46+.49*Math.min(1,d*8)+(Math.floor(y*21)%2)*.09*p;
  default:return .46+.63*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,y-.17)/.24,2)))
 }
}
function divide(y,z){
 if(y<.08||y>.36)return 0;
 const v=Math.abs((y-.22)/.14);
 if(z===0)return .32*Math.sqrt(Math.max(0,1-v*v));
 if(z===2)return .38*(1-v);
 if(z===5)return .28*Math.min(1,2.6*(1-v));
 return 0
}
function roadX(m,y,z){
 const gap=divide(y,z);
 return m*(fortWidth(y,z)-gap)*.94+(gap?Math.sign(m||1)*gap*.5:0)
}
function scenery(c,b,h,z,rnd){
 const accent=['#79fbcc','#d8ffff','#ffd25a','#ffd43c','#ff7321','#60faff','#ffe9a4'][z];
 const shape=(col,pts,stroke=0)=>{
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i]*b,pts[i+1]*h);
  if(stroke){c.lineWidth=stroke*b;c.strokeStyle=col;c.stroke()}
  else{c.closePath();c.fillStyle=col;c.fill()}
 };
 const ellipse=(x,y,rx,ry,col)=>{
  c.fillStyle=col;c.beginPath();c.ellipse(x*b,y*h,rx*b,ry*h,0,0,Math.PI*2);c.fill()
 };
 // Paint scenery only when a level loads or the screen size changes.
 c.save();
 if(z===0||z===2||z===5){
  const pts=[];
  for(const side of [-1,1])for(let i=0;i<=64;i++){
   const y=.22+.14*(i/32-1)*side;
   pts.push(side*divide(y,z)/2,y)
  }
  pts.push(pts[0],pts[1]);shape('#18263e',pts,.03);shape(accent,pts,.014);
  shape(['#08aabf','','#a96322','','','#170952'][z],pts);
 }
 if(z===0){
  for(let j=0;j<26;j++){
   const x=(rnd()-.5)*.19,y=.134+rnd()*.15;
   shape('#ffffff78',[x-.018,y,x+.018,y],.003)
  }
  ellipse(0,.23,.105,.067,'#57e7d6');ellipse(0,.23,.091,.059,'#ffce69');ellipse(0,.225,.081,.053,'#fff2b6');
  for(const side of [-1,1]){
   const x=side*.032,y=side<0?.201:.245;
   shape('#77392a',[0,y+.047,x,y],.015);
   for(let j=0;j<7;j++){
    const dx=.09*Math.cos(j*.898),dy=.037*Math.sin(j*.898);
    shape(j%2?'#037d60':'#00ab6e',[x,y,x+dx*.56-dy*.5,y+dy*.56+dx*.12-.012,x+dx,y+dy,x+dx*.6+dy*.43,y+dy*.64-dx*.085-.006]);
    shape('#96ed52',[x,y,x+dx*.54,y+dy*.51-.006,x+dx,y+dy],.003)
   }
  }
 }else if(z===2){
  for(let j=0;j<4;j++){
   const x=.14-j*.028,y=.224-.003*j,v=.063-j*.013;
   shape('#733120',[-x,y,0,y-v,x,y,0,y+v]);shape('#e18a2c',[-x,y-.006,0,y-v-.006,x,y-.006,0,y+v-.006]);
   shape('#ffdc63',[-x,y-.006,0,y-v-.006,x,y-.006,0,y-.011])
  }
  shape('#00ffff',[-.04,.208,0,.18,.04,.208,0,.235]);shape('white',[-.04,.208,0,.18,0,.21])
 }else if(z===5){
  for(let j=0;j<9;j++){
   const y=.14+j*.021;
   shape(j%2?'#ff55ed':'#26dbff',[-.085,y,0,y-.017,.085,y],.013)
  }
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  if(z===1){
   for(let j=0;j<12;j++){
    const x=rnd()*.41,y=.42+rnd()*.53;
    shape('#f9ffff99',[x,y,x-.04,y+.024,x-.022,y+.046,x-.06,y+.067],.003)
   }
  }
  if(z===3){
   for(let i=0;i<18;i++){
    const y=.09+.052*i,x=.5*fortWidth(y,z);
    shape('#153145',[x-.065,y,x-.009,y,x-.009,y+.036,x-.065,y+.036]);
    for(let j=0;j<3;j++){let v=y+.012*j;shape(accent,[x-.062,v+.005,x-.012,v+.001,x-.012,v+.007,x-.062,v+.011])}
   }
  }
  if(z===4){
   for(let i=0;i<7;i++){
    const x=.10+.30*rnd(),y=.35+.092*i;
    const pts=[x,y,x-.067,y+.044,x-.022,y+.037,x-.08,y+.081];
    shape('#72122b',pts,.028);shape('#fa5115',pts,.015);shape('#ffed76',pts,.005)
   }
  }
  if(z===5||z===6){
   for(let k=0;k<3;k++){
    let x=.23+.064*k;
    shape(z===5&&k===1?'#ff69ed':accent,[x-.11,.41,x-.11,.443,x,.48,x,.72,x+.18,1],k===1?.012:.004)
   }
  }
  c.restore()
 }
 c.restore()
}
function fortDeck(c,b,h,zone,rnd){
 const floor=['#ffd693','#e0f5ff','#ffce8b','#b5d4d8','#7d4858','#4548ac','#9ba786'][zone];
 const dark=['#bb8760','#82b7dc','#c68d59','#6a92a3','#42142e','#171438','#425840'][zone];
 function path(pad){
  c.beginPath();
  for(let side of [1,-1])for(let i=0;i<=400;i++){
   let y=side>0?i/400:1-i/400;c.lineTo(side*b*(fortWidth(y,zone)*.5+pad),y*h)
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
 c.setLineDash([]);scenery(c,b,h,zone,rnd);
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
 for(const key of ['ringBuoy','jewel','target','heat','cog','shift','frostStar']){
  a.make(key,104,104,c=>{
   const col={ringBuoy:'#ff5330',jewel:'#1fffe7',target:'#ff404a',heat:'#ff7c19',cog:'#ffdc33',shift:'#ff70ef',frostStar:'#60f8ff'}[key];
   c.translate(52,52);c.lineCap='round';
   const ring=(r,w,f)=>{c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()};
   const line=(x,y,u,v,w,f)=>{c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
   const poly=(p,f)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill()};
   ring(23,46,'#081d38');ring(42,5,col);
   if(key==='ringBuoy'){
    ring(29,19,'white');for(let j=0;j<4;j++){c.rotate(Math.PI/2);line(0,27,0,31,18,col)}
   }else if(key==='jewel'){
    poly([-35,-10,-20,-25,20,-25,35,-10,0,32],'#1f7aff');poly([-35,-10,-20,-25,20,-25,35,-10],col);
    poly([-15,-10,15,-10,0,32],'#00ffca');poly([-15,-10,0,-25,15,-10],'#fff')
   }else if(key==='heat'){
    poly([-4,-34,12,-13,14,4,24,-8,26,17,11,30,-13,30,-25,16,-22,-7,-15,4,-4,-12],col);
    poly([-9,29,-3,0,14,23,8,30],'#fffd91')
   }else if(key==='shift'){
    for(let j=0;j<2;j++){c.rotate(Math.PI);line(-24,12,24,12,7,col);line(24,12,12,23,7,'white')}
   }else if(key==='cog'){
    ring(19,11,col);for(let j=0;j<8;j++){c.rotate(Math.PI/4);line(0,19,0,30,10,col)}
   }else if(key==='frostStar'){
    for(let j=0;j<6;j++){c.rotate(Math.PI/3);line(0,0,0,31,6,'white');line(-9,23,0,16,6,col);line(9,23,0,16,6,col)}
   }else{
    ring(25,7,'#fff');ring(6,10,col);for(let j=0;j<4;j++){c.rotate(Math.PI/2);line(0,20,0,35,7,col)}
   }
  })
 }
 for(const tag of ['LOCK','HOT','×2','BREAK','SAVED','BONUS','SWAP']){
  a.make('tag'+tag,154,58,c=>{
   rect(c,2,3,150,52,12,['LOCK','HOT','SWAP'].includes(tag)?'#a0213a':'#093561');
   text(c,tag,77,29,36,'#fff','#102040',140)
  })
 }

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
 const a=s.a,z=a.zone,b=s.b,B=s.B,h=s.h,X=s.w/2,u=Math.min(B*.05,h*.029);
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
  b.draw('beacon',X+side*B*(fortWidth(y,z)/2+.028)-d*.5,y*h-d*.81,d,d)
 }
 const v=Math.max(0,Math.min(1,(s.frontage-2.2)/12.8));
 const line=.407-.238*v;
 const rows=Math.min(57,Math.ceil(a.left/58),Math.ceil(line*h/(B*.009)));
 const combat=a.reserve>0;
 // Narrow roads use fewer columns so lead ranks retain 3D silhouettes.
 const leadColumns=z===5?18:z===0||z===2?20:24;
 const unitSize=(w,n)=>Math.min(Math.max(u,.036*B),Math.max(n===leadColumns?.035*B:0,w/n*1.38));
 const edge=m=>line+(1-v)*.007-.035*m*m+Math.sin(10*m+wave*2)*.004;
 for(let row=rows-1;row>=0;row--){
  const q=row/Math.max(1,rows-1);
  const y0=line-(line+.01)*(q*.77+.23*Math.sqrt(q))*Math.min(1,a.left/2300);
  const cols=row<3?leadColumns:row<10?36:55;
  for(let k=0;k<cols;k++){
   let id=row*60+k,m=(k+.5)/cols-.5;
   if(row*55+k>=a.left)break;
   const y=y0+edge(m)-line+noise[id]*.005;
   if(y<-.012)continue;
   const gap=divide(y,z),w=(fortWidth(y,z)-gap)*B*.94;
   const size=unitSize(w,cols);
   troop(false,id,X+m*w+Math.sign(m||1)*gap*B*.5+noise[4100-id]*size*.28,y,size)
  }
 }
 const back=.408;
 const depth=Math.min(back-line,Math.max(0,a.reserve/11500)*.24);
 const blueRows=Math.min(32,Math.ceil(depth*h/(B*.014)));
 for(let r=0;r<blueRows;r++){
  const y0=line+.008+r/blueRows*depth,cols=r<3?leadColumns:36;
  for(let k=0;k<cols;k++){
   const id=r*38+k,m=(k+.5)/cols-.5;
   const y=y0+(edge(m)-line)*(1-r/blueRows)+noise[id]*.005;
   const gap=divide(y,z),span=B*(fortWidth(y,z)-gap)*.94;
   troop(true,3600+id,X+m*span+Math.sign(m||1)*gap*B*.5+noise[2000-id]*u*.17,y,unitSize(span,cols))
  }
 }
 if(a.trail>0&&line+depth<back-.016){
  const span=back-line-depth,rows=Math.max(2,Math.min(18,Math.ceil(span*h/u*1.9)));
  for(let j=0;j<rows;j++){
   let f=(j+((wave*5)%1))/rows,y=back-f*span;
   for(let k=0;k<11;k++){
    let id=j*11+k;
    troop(true,8200+id,X+B*roadX(((k-5)*.081+noise[id]*.05)*(.65+.29*f),y,z),y,u*.82,Math.min(1,a.trail*9))
   }
  }
 }
 if(combat)for(let j=0;j<25;j++){
  const m=(j+.5)/25-.5,y=edge(m),size=B*(.025+.045*((wave*3+j*.47)%1));
  b.draw(j%4?'spark':'blast',X+roadX(m,y,z)*B-size*.5,y*h-size*.5,size,size,.81)
 }
 if(a.wave===7&&a.left){
  const d=Math.min(.24*B,h*.11),y=Math.max(h*.226,line*h-.4*d);
  if(a.shieldHits)b.draw('pulse',X-d,y-d,d*2,d*2,.82);
  b.draw(36,X-d/2,y-d*.57,d,d*1.05);
  if(a.shieldHits){
   b.draw('ring',X-d*.66,y-d*.69,d*1.32,d*1.32,.95);
   s.bar(X,y+d*.52,d,a.shieldHits/6,'gold')
  }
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
 if(!s.reduced&&(a.wave===4||a.rotate)&&a.nextRush-a.time<2){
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
  const mark=a.rescue&&a.crews[i]?['ringBuoy',a.crews[i],4]:
    a.marked===i&&a.shieldHits?['target',a.shieldHits,6]:
    a.marked===i&&a.wave===3?['jewel',4-a.gemHits,4]:null;
  const d=Math.min(.091*B,h*.045),cy=.459*h;
  if(mark){
   const [key,n,max]=mark;
   b.draw('blast',x-d,cy-d,2*d,2*d,.86);
   b.draw(key,x-d*.5,cy-d*.56,d,d);
   for(let j=0;j<max;j++)b.draw(j<n?'gold':'shadow',x+(j-max/2)*d*.265,cy+d*.42,d*.21,d*.12)
   if(key==='jewel')s.bar(x,cy-d*.68,d,a.gemTime/(a.expert?3:4),'aqua')
  }
  const label=(a.shutter&&i===1)?'LOCK':(a.shutter&&i===2||a.rotate&&a.surge&&i===1)?'×2':
   a.jammed[i]?'HOT':((a.wave===4&&i!==1||a.rotate)&&a.nextRush-a.time<2)?'SWAP':null;
  if(label)b.draw('tag'+label,x-Math.min(w*.31,h*.058),cy-Math.min(w*.105,h*.020),Math.min(w*.62,h*.116),Math.min(w*.22,h*.041));
  if(a.wave===5&&i<2){
   s.bar(x,cy+d*.36,w*.77,a.heats[i],a.heats[i]>.73?'red':'gold');
   if(!label)b.draw('heat',x-d*.34,cy-d*.46,d*.68,d*.68)
  }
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
