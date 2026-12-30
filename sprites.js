'use strict';
const bossColors=['#00ecc8','#a8f8ff','#ffb328','#f4ff32','#ff6810','#f272ff','#e5ebbf'];
function buildArt(){
 const a=new Atlas();
 for(let pose=0;pose<4;pose++){
  a.add(pose,Art.unit(true,pose));a.add(4+pose,Art.unit(false,pose))
 }
 const base=Art.tank();
 for(let i=0;i<6;i++)a.make(10+i,320,320,(c,w,h)=>{
  c.drawImage(base,0,0,w,h);if(!i)return;
  const color=['','#ffcc1b','#54e7ff','#ff7439','#b676ff','#2bffb3'][i];
  const pieces=[0,3,2,1,2,1][i],size=[0,24,47,108,29,64][i];
  const rect=(x,y,b,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,b,h,r);c.fill()};
  for(let j=0;j<pieces;j++){
   const x=160+(j-(pieces-1)*.5)*(size+9)-size/2;
   let g=c.createLinearGradient(x,0,x+size,0);['#041f43',color,'#e2ffff',color,'#06204a'].forEach((k,l)=>g.addColorStop(l/4,k));
   rect(x-5,8,size+10,164,9,'#092243');rect(x,10,size,150,7,g);
   rect(x-4,11,size+8,23,5,'#071c36');rect(x,14,size,9,2,color);
   rect(x-4,82,size+8,23,5,'#071c36');rect(x,84,size,11,2,color)
  }
  rect(129,176,62,18,8,color)
 });
 function badge(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
 function rect(c,x,y,w,h,r,f){c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function text(c,t,x,y,h,f,edge='#081e3b',max=500){
  c.font='900 '+h+'px "Arial Black",system-ui,sans-serif';c.lineWidth=h*.12;c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  c.strokeStyle=edge;c.fillStyle=f;c.strokeText(t,x,y,max);c.fillText(t,x,y,max)
 }
 for(let k=1;k<=6;k++)a.make(20+k,144,164,c=>{
  c.drawImage(Art.unit(true,k%4),0,4,136,160);
  if(k===2){rect(c,12,92,114,67,15,'#112238');rect(c,16,96,106,47,10,'#6893c4');rect(c,23,103,92,35,6,'#354469')}
  if(k===3){rect(c,4,62,26,57,9,'#643d5d');rect(c,109,62,26,57,9,'#643d5d')}
  if(k===6){rect(c,0,68,25,85,10,'#223248');rect(c,113,68,25,85,10,'#223248');rect(c,56,87,24,65,5,'#314866')}
  text(c,['','»','III','!','+','★','X'][k],68,k===2?122:34,42,k===4?'#61ffbc':'#ffeb6d')
 });
 for(let k=0;k<7;k++)a.make(30+k,213,223,c=>{
  const col=bossColors[k];
  if(k===1||k===4)for(let j=0;j<2;j++){
   c.save();if(j){c.translate(213,0);c.scale(-1,1)}
   c.fillStyle=col;c.strokeStyle='#31182e';c.lineWidth=5;c.beginPath();c.moveTo(25,92);c.lineTo(2,5);c.lineTo(82,67);c.closePath();c.fill();c.stroke();c.restore()
  }
  for(let x of [4,155]){
   rect(c,x,71,53,122,16,'#0c1832');rect(c,x+4,79,45,87,11,'#98243b');
   for(let i=0;i<4;i++)rect(c,x+8,89+i*20,36,8,2,col)
  }
  c.drawImage(Art.unit(true,2),18,13,176,207);
  rect(c,38,40,136,73,27,'#29233c');rect(c,44,47,124,49,21,'#621232');
  rect(c,58,63,96,14,7,col);
  for(let j=0;j<3+k%3;j++){
   let x=47+j*105/(2+k%3);
   rect(c,x,13+(j%2)*12,13,31,4,'#462741');rect(c,x+2,12+(j%2)*12,10,23,3,col)
  }
  rect(c,76,123,60,45,12,'#201a37');badge(c,106,144,14,col);badge(c,104,141,7,'white');
  if(k===2)for(let x=16;x<203;x+=37){rect(c,x,154,34,51,5,'#3d2a23');rect(c,x+4,157,26,39,4,col)}
  if(k===3||k===6)for(let x of [14,157]){
   rect(c,x,25,41,174,10,'#10223b');rect(c,x+5,31,31,148,8,k===6?'#637557':'#8a7580');
   for(let j=0;j<3;j++){badge(c,x+20,57+49*j,16,col);badge(c,x+20,57+49*j,11,'#211326')}
  }
  if(k===4)for(let x of [23,174]){badge(c,x,158,22,'#e55314');badge(c,x,158,15,'#ffdc24');badge(c,x,158,8,'white')}
  if(k===5){c.strokeStyle='#ef9dff';c.lineWidth=7;c.beginPath();c.ellipse(106,104,99,36,-.48,0,Math.PI*2);c.stroke()}
 });
 for(let mult of [20,99,999])for(let hot of [0,1]){
  a.make('g'+mult+'-'+hot,424,168,(c,w,h)=>{
   Art.gate(c,212,140,406,133,{mult,burst:hot,need:1,maxBurst:1,hits:0},0)
  })
 }
 a.make('post',60,196,c=>Art.post(c,30,173,2.5));
 for(let [n,col] of Object.entries({white:'#fff',shadow:'#071c3e',gold:'#ffdc37',aqua:'#51efff',red:'#fe3538',green:'#45ffae',brick:'#bd5235',purple:'#b56dff',ice:'#87dfff',fire:'#ff9a19'})){
  a.make(n,32,32,c=>rect(c,0,0,32,32,1,col))
 }
 const tags=['×5','÷2','−50','CLEAR','!','ICE','LAVA','PORTAL','SHELL','RUSH','WALL','CHAIN!','TANK','HEAL','BOOM!','+35','×99','×999','SHIELD','ARMOR','BREACH','STRIKE','BOSS','×100'];
 for(let s of tags)a.make(s,172,62,c=>{
  const neg=['÷2','−50','!','SHELL','LAVA','RUSH','BREACH'].includes(s);
  rect(c,3,4,166,54,15,neg?'#981c3a':'#092348');
  text(c,s,86,31,40,neg?'#fff6ad':'#8bf9ff','#071931',147)
 });
 for(let i=0;i<10;i++)a.make('d'+i,57,78,c=>text(c,''+i,28,39,64,'white'));
 for(let [n,color] of [['blast','#ffca1c'],['spark','#67faff'],['pulse','#d251ff']]){
  a.make(n,154,154,c=>{
   const g=c.createRadialGradient(77,77,0,77,77,76);g.addColorStop(0,'#fff');g.addColorStop(.2,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,154,154)
  })
 }
 a.make('ring',152,152,c=>{c.strokeStyle='#ffffc1';c.lineWidth=6;c.beginPath();c.arc(76,76,71,0,Math.PI*2);c.stroke()});
 a.make('rock',114,108,c=>{
  rect(c,3,27,108,76,14,'#1c3349');rect(c,3,15,108,70,14,'#6a8290');rect(c,11,11,91,37,10,'#b8d0d9');
  rect(c,21,55,72,15,2,'#ffba16');for(let j=0;j<3;j++)rect(c,26+24*j,55,9,15,2,'#193850')
 });
 a.make('jet',180,180,c=>{
  c.fillStyle='#132947';c.beginPath();c.moveTo(90,0);for(let [x,y] of [[107,60],[179,111],[172,125],[107,100],[104,137],[126,165],[54,165],[76,137],[73,100],[8,125],[1,111],[73,60]])c.lineTo(x,y);c.closePath();c.fill();
  rect(c,80,27,20,113,10,'#90daee');rect(c,85,41,10,37,4,'#146db1')
 });
 a.make('grip',152,70,c=>{
  for(let i=0;i<2;i++){
   c.save();if(i){c.translate(152,0);c.scale(-1,1)}
   c.lineCap='round';c.lineJoin='round';c.lineWidth=16;c.beginPath();c.moveTo(56,12);c.lineTo(19,35);c.lineTo(56,58);
   c.strokeStyle='#183858';c.stroke();c.strokeStyle='#fff';c.lineWidth=8;c.stroke();c.restore()
  }
 });
 fortArt(a,rect,text);return a
}

