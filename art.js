// All coordinates in the renderer use CSS pixels. Cache the scenery and running poses.
const Art=(()=>{
const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=Math.ceil(w);a.height=Math.ceil(h);return a};
let c;
const grad=(x,y,u,v,...cols)=>{const g=c.createLinearGradient(x,y,u,v);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g};
function poly(color,...p){c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
function ball(x,y,w,h,a,b,d){let g=c.createRadialGradient(x-w*.36,y-h*.53,0,x-w*.22,y-h*.36,w*1.18);g.addColorStop(0,a);g.addColorStop(.66,b);g.addColorStop(1,d);oval(x,y,w,h,g)}
function logo(){
 const a=document.getElementById('logo');c=a.getContext('2d');c.save();c.translate(285,135);c.rotate(-.058);c.transform(1,0,-.16,1,0,0);
 c.textAlign='center';c.lineJoin='round';c.font='900 128px "Arial Black",system-ui,sans-serif';
 function word(s,width,y,h,col){c.save();c.translate(0,y);c.scale(width/c.measureText(s).width,h/94);
 for(let [offset,l,k] of [[13,32,'#061c36'],[6,31,'#061c36'],[4,19,'#1d4665'],[0,14,'#061c36']]){c.lineWidth=l;c.strokeStyle=k;c.strokeText(s,0,offset)}
 c.lineWidth=4;c.strokeStyle=col?'#fe9c10':'#64c5ed';c.strokeText(s,0,4);c.fillStyle=c.strokeStyle;c.fillText(s,0,6);
 c.fillStyle=col?grad(0,-94,0,0,'#fff682','#ffda19','#ffa216'):grad(0,-94,0,0,'#ffffff','#ffffff','#c1eeff');c.fillText(s,0,0);c.restore()}
 word('BRIGADE',490,88,82,true);word('SURGE',435,-12,96,false);c.restore()
}
function background(w,h,b,d,zone=0,surface,fort=false){
 let a=surface||canvas(w*d,h*d);a.width=Math.round(w*d);a.height=Math.round(h*d);c=a.getContext('2d');c.scale(d,d);
 let seed=711;function R(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 c.fillStyle=grad(0,0,w,h,...[['#0577ab','#13c6d2','#08a8cd','#006fa8'],['#4677b7','#82e8ff','#459ada'],['#ffad56','#ffdf85','#df7c31'],['#103a56','#4898ac','#11516c'],['#911c28','#ffbc15','#ff4c17','#831124'],['#180950','#7535c1','#110c44'],['#374337','#859750','#465937']][zone]);c.fillRect(0,0,w,h);
 for(let i=0;i<1300;i++){let x=w*R(),y=h*R(),s=h*(.004+.055*R());poly(R()<.5?'#c0fff91e':'#0064a51a',x,y,x+s*.55,y-s*.07,x+s,y,x+s*.22,y+s*.055)}
 function palm(x,y,r,angle){
  c.save();c.translate(x,y);c.scale(r,r);c.rotate(angle);
  poly('#03504b65',0,0,.4,-.51,.62,-.69,.4,-.07);
  poly('#693e25',-.085,0,.16,-.69,.28,-.73,.085,0);
  poly('#f5a048',-.068,0,.16,-.69,.21,-.73,0,0);
  c.translate(.21,-.68);c.rotate(-angle);
  for(let j=0;j<9;j++){c.rotate(.70);let s=.62+.28*R();c.save();c.scale(s,s);let k=j%3;
   poly('#075e42',0,0,.4,-.2,.74,-.1,1,.17,.66,.09,.63,0,.57,.08,.39,.07,.35,-.02,.32,.06);
   poly(['#35a542','#51c636','#86da2f'][k],0,0,.18,-.17,.33,-.19,.39,-.12,.4,-.22,.6,-.2,.78,-.12,1,.17,.54,-.04);
   poly('#b6f35c',0,0,.42,-.09,.73,-.05,.45,-.04);c.restore()}
  c.restore()
 }
 function island(x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);
 let p=Array.from({length:28},(_,j)=>{let t=j*Math.PI/14,z=.92+R()*.19;return [z*Math.cos(t),z*Math.sin(t)*.78]});
 function layer(s,v,color){poly(color,...p.flatMap(([x,y])=>[s*x,s*y+v]))}
 layer(1.5,.06,'#48eed37a');layer(1.27,.04,'#7af6deaf');layer(1.12,.03,'#dcfff5');layer(1.08,.03,'#6ed9c7');layer(1.02,0,'#e3ae66');layer(1,-.045,'#ffe693');layer(.81,-.07,'#eec268');layer(.75,-.09,'#68b532');
 for(let j=0;j<25;j++){let t=R()*6.28,z=.7+R()*.56,x=Math.cos(t)*z,y=Math.sin(t)*.76*z,s=R()*.135+.035;
 oval(x+.03,y+.03,s,s*.68,'#15456455');
 poly('#38536a',x-s,y,x-.54*s,y-s*.7,x+s*.45,y-s*.65,x+s,y,x+.4*s,y+s*.5,x-s*.63,y+.42*s);
 poly('#849b9e',x-s,y,x-.54*s,y-s*.7,x+s*.45,y-s*.65,x+s*.6,y-s*.19,x-.3*s,y+.15*s);
 poly('#b5c9bd',x-s,y,x-.54*s,y-s*.7,x+s*.45,y-s*.65,x-.49*s,y-s*.37)}
 for(let j=0;j<40;j++){let t=R()*6.28,z=R()*.74,s=R()*.15+.12;ball(Math.cos(t)*z,Math.sin(t)*.74*z-.12,s,s*.87,'#a4e635','#45af34','#14733d')}
 palm(-.36,.05,.75,-.72);palm(.17,.34,.93,.53);palm(.32,-.19,.66,.93);palm(-.12,.38,.47,-.55);c.restore()
 }
 function terrain(x,y,r){
  if(!zone)return island(x,y,r);
  c.save();c.translate(x,y);c.scale(r,r);
  const palette=[[],['#d2f9ff','#88b4df','#4662ad'],['#ffdf8b','#cc7a34','#87472d'],['#9fbed3','#426889','#163257'],['#b05139','#5d2d37','#34182c'],['#a77cff','#602693','#230e58'],['#94ae70','#43583e','#263444']][zone];
  const [hi,lo,deep]=palette;
  oval(0,.12,1.04,.76,deep+'88');
  if(zone===1||zone===2||zone===4){
   for(let j=0;j<15;j++){
    let a=j*2.4,x=Math.sin(a)*.78,y=Math.cos(a)*.54;
    oval(x,y,.28,.24,lo);oval(x,y-.08,.28,.21,hi)
   }
   for(let k=0;k<4;k++){
    let x=-.62+k*.36,y=.2+.19*(k%2),u=k===2?1.3:.83;
    poly(deep,x-.54,y,x-.15,y-u*.93,x+.16,y-u,x+.59,y,x+.1,y+.24);
    poly(lo,x-.54,y,x-.15,y-u*.93,x+.16,y-u,x+.1,y+.24);
    poly(hi,x-.54,y,x-.15,y-u*.93,x+.16,y-u,x-.16,y-u*.59);
    if(zone!==2)poly(zone===1?'white':'#ffb730',x-.32,y-u*.55,x-.15,y-u*.93,x+.16,y-u,x+.37,y-u*.48,x+.12,y-u*.69,x,y-u*.44,x-.14,y-u*.68)
   }
  }else{
   for(let k=0;k<12;k++){
    let x=(k%4)*.49-.96,y=Math.floor(k/4)*.5-.63,d=.1+R()*.6;
    box(x,y-d,.48,d+.44,.035,deep);box(x+.014,y-d,.45,.4,.04,lo);box(x+.025,y-d,.42,.05,.012,hi);
    for(let t=0;t<4;t++)box(x+.03+t*.11,y-d+.47,.063,.05,.009,zone===5?'#53fff5':'#ffda63');
    if(k%2){oval(x+.23,y-d+.22,.15,.13,deep);oval(x+.23,y-d+.16,.132,.117,hi);oval(x+.23,y-d+.16,.102,.09,lo)}
   }
  }
  c.restore()
 }
 for(let side of [-1,1]){
 let x=(w+side*w)/2,u=-side;
 terrain(x+u*h*.015,h*(side<0?.34:.72),h*.235);
 terrain(x+u*h*.19,h*(side<0?.78:.29),h*.10);
 terrain(x+u*h*.33,h*(side<0?1.09:-.07),h*.18);
 if(w>1.34*h)terrain(w/2+side*h*.59,h*(side<0?.10:1.05),h*.165)
 }
 c.translate(w/2,0);
 if(fort){fortDeck(c,b,h,zone,R);return a}
 const width=y=>b*(1+(y/h-.47)*.72);
 function strip(x1,x2,y1,y2,color){poly(color,x1*width(y1),y1,x2*width(y1),y1,x2*width(y2),y2,x1*width(y2),y2)}
 strip(-.59,.61,0,h,'#04345155');strip(-.57,.585,0,h,'#04345181');strip(-.55,.56,0,h,'#234057');strip(-.516,.53,0,h,'#455874');
 strip(-.5,.5,0,h,grad(0,0,0,h,...[['#718dac','#b3c5cf','#b7cad5','#88a3bc'],['#598dc5','#dffbff','#78c5ed'],['#b47958','#ebca9b','#bb8e67'],['#405567','#84919d','#4a6579'],['#553549','#a66558','#4a2e41'],['#302566','#513a87','#161d45'],['#445a54','#94a78a','#495e52']][zone]));
 for(let i=0;i<2600;i++){let y=R()*h,x=(R()-.5)*width(y);box(x,y,R()*4+1,.5+R()*1.7,.3,R()>.5?'#ffffff26':'#37597914')}
 for(let y=0;y<h;){
 let t=width(y),v=y+t*.147;strip(-.5,.5,y,v,R()>.5?'#7390ab13':'#ffffff0a');
 strip(-.5,.5,y,y+1.7,'#637e9455');strip(-.5,.5,y+1.7,y+3,'#e8f5fa77');
 for(let j of [-1,1]){
 let x=j*.16667;strip(x-.001,x+.001,y,v,'#617a9344');strip(x-.004,x+.004,y+t*.037,v-t*.037,'#f5f9e6ad');
 for(let k of [-1,1])oval(t*(x+k*.013),y+7,1.6,1.1,'#51637570')
 }y=v}
 for(let side of [-1,1]){
 c.save();c.scale(side,1);
 strip(.43,.505,0,h,grad(.43*b,0,.49*b,0,'#546c8505','#263d5977'));
 strip(.453,.462,0,h,'#ffdd65');strip(.479,.536,0,h,'#465b74');
 for(let y=-20,n=0;y<h+40;n++){
 let u=width(y),v=y+u*.109;
 strip(.48,.536,y+1,v-1,'#8294a8');strip(.49,.535,y+1,v-1,'#dce9ef');strip(.494,.53,y+3,v-3,'#b4cad6');
 if(n%3===1){strip(.49,.535,y+1,v-1,'#2b4155');for(let f=0;f<3;f++){let a=y+u*(.003+f*.032),e=a+u*.017;poly('#ffc329',.491*width(a),a,.534*width(a),a+.011*u,.534*width(e),e+.011*u,.491*width(e),e)}}
 if(n%3===0){let x=.515*u;box(x-u*.033,y-6,.066*u,16,3,'#35485d');box(x-u*.033,y-10,.066*u,14,3,'#819aa9');box(x-u*.026,y-9,.052*u,9,2,'#cbe2e8');box(x-u*.016,y-8,.032*u,6,2,'#fbfbbc')}
 y=v}
 c.restore()}
 for(let i=-1;i<=1;i++){
 let u=width(.6*h),x=u*i/3;for(let f=0;f<2;f++){let y=.58*h+f*u*.036;poly('#f8ffff80',x-.048*u,y+.025*u,x,y,x+.048*u,y+.025*u,x+.048*u,y+.042*u,x,y+.017*u,x-.048*u,y+.042*u)}
 }
 return a
}

function unit(red,pose){
 let a=canvas(80,94);c=a.getContext('2d');c.scale(2,2);
 const edge=red?'#791527':'#062c79',mid=red?'#f42c32':'#0e78ff',dark=red?'#ae1224':'#0447b7',lit=red?'#ff8971':'#65dfff';
 let k=[-1,0,1,0][pose];
 oval(22,39,16,5,'#0c1a4255');
 for(let i of [-1,1]){
 let x=20+i*6,y=34+i*k*3;
 box(x-4,y-8,8,13,3,edge);box(x-4,y,8,6,3,'#142440');box(x-3,y,6,2,1,'#526075');
 }
 ball(20,25,11,11,lit,mid,edge);box(11,29,18,3,1,edge);
 for(let i of [-1,1]){let x=20+12*i,y=24-i*k*4;
 ball(x,y+3,4.2,5,'#76859b','#263b54','#122333');ball(x,y,4.6,5,lit,mid,dark)}
 oval(20,16,14,13,edge);ball(20,14,14,12,lit,mid,dark);
 if(red){box(7.5,13,25,10,5,'#871528');box(8.5,14,23,8,4,'#28182a');
 poly('#ffefab',11,15,18,17,18,19,13,19);poly('#ffefab',29,15,22,17,22,19,27,19)
 }else{box(11,19,18,4,2,edge);box(14,20,12,1.6,1,'#44daff');box(17,3,6,6,2,'#d7f4ff')}
 oval(15,7,5,1.9,'#ffffff65');return a
}
function tank(){
 let a=canvas(448,448);c=a.getContext('2d');c.scale(3.5,3.5);
 const edge='#071b3b',blue='#0867ea',hi='#66deff';
 oval(68,99,56,22,'#182f4650');oval(65,95,51,21,'#1a284b88');
 box(20,55,88,56,14,edge);box(26,58,76,47,12,'#354d67');
 for(let i of [10,91]){
 box(i,51,27,63,10,edge);box(i+2,51,23,59,8,'#213450');
 for(let f=0;f<7;f++){let y=55+f*8;box(i+1,y,25,6,2,'#101e35');box(i+2,y,23,4,1,'#425a70');box(i+3,y,20,1.5,1,'#7996a8')}
 }
 box(27,43,74,63,11,edge);box(29,42,70,58,10,'#073795');box(30,40,68,53,10,blue);box(32,40,64,41,9,hi);
 for(let x of [22,83]){box(x,46,23,45,6,edge);box(x+2,46,19,41,5,'#0a4fb5');box(x+2,45,19,37,5,blue);box(x+3,45,16,5,2,hi);box(x+5,73,13,6,2,'#ffce22');box(x+6,73,11,2,1,'#ffffc0')}
 box(44,88,40,15,3,edge);for(let i=0;i<6;i++)box(47+i*6,90,4,9,1,'#516980');
 oval(64,70,29,25,edge);ball(64,65,28,24,'#46eaff',blue,'#033088');
 box(46,12,36,60,8,edge);box(48,10,32,57,8,grad(48,0,80,0,'#055baf','#10a0fc','#b0f5ff','#2582fc','#053999'));box(46,19,36,7,2,'#00245577');
 box(42,6,44,23,6,edge);box(44,5,40,20,5,grad(44,0,84,0,'#2166cb','#5fd8ff','#dafbff','#4196ff','#0750c8'));
 box(46,6,36,6,2,'#072744');box(49,7,30,2,1,'#1b4c7a');
 box(42,36,44,13,3,edge);box(43,36,42,10,3,grad(43,0,85,0,'#9d6111','#ffcc18','#fffbb0','#ffcf1b','#b55b10'));
 poly('white',52,70,64,74,76,70,76,76,64,81,52,76);return a
}
function gate(ctx,x,y,w,h,g,glow){
 c=ctx;c.save();c.translate(x,y);
 let free=g.mult===20,active=g.burst>0,hot=free||active;
 let edge='#0a233c',color=hot?'#35f3ff':'#fff467',m=hot?'#009bff':'#ffac08';
 let L=-w/2,t=-h;
 box(L+5,-5,w,15,5,'#1229445c');box(L,t,w,h+3,h*.09,edge);
 box(L+3,t+3,w-6,h-4,h*.06,hot?'#0052a2':'#bc5905');
 box(L+5,t+4,w-10,h-9,h*.04,grad(0,t,0,0,color,m,hot?'#0072ff':'#ff8807'));
 poly('#ffffff31',L+6,t+4,-L-6,t+4,-L-6,t*.7,L+6,t*.38);
 box(L+6,t+4,w-12,3,1,'#fffacd');box(L+6,-8,w-12,3,1,color);
 c.save();c.translate(0,t*.54);c.transform(1,0,-.085,1,0,0);c.fillStyle='white';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
 let str='×'+g.mult;c.font='900 '+h*.76+'px "Arial Black",system-ui,sans-serif';let z=Math.min(1.14,w*.78/c.measureText(str).width);c.scale(z,1);
 c.lineWidth=h*.106;c.strokeStyle=hot?'#003273':'#66320c';c.strokeText(str,0,1);c.fillText(str,0,0);c.restore();
 if(!free){
 let v=w*.79,j=Math.max(8,h*.18);box(-v/2-3,-j*.37,v+6,j+6,4,edge);
 let n=active?g.maxBurst:g.need,gap=v/n;
 for(let i=0;i<n;i++)box(-v/2+gap*i,3-j*.37,Math.max(1,gap-1),j,1,i<(active?g.burst:g.hits)?color:'#455368')
 }
 if(glow>0){c.globalAlpha=glow*.52;box(L,t,w,h,5,'white')}
 c.restore()
}
function post(ctx,x,y,s){
 c=ctx;c.save();c.translate(x,y);c.scale(s,s);
 box(-7,-65,14,72,2,'#112f49');box(-5,-60,10,62,1,'#58768a');box(-4,-59,4,56,1,'#8cabb8');
 for(let t of [-66,-10]){box(-9,t,18,17,3,'#163348');box(-8,t,16,12,2,'#59768a');box(-7,t,14,5,1,'#d6edea');box(-6,t+6,12,3,1,'#ffdd3e')}
 c.restore()
}
return {logo,background,tank,unit,gate,post,canvas}
})();
