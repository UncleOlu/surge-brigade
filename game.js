'use strict';
async function launch(){
const $=id=>document.getElementById(id);
const read=(key,def)=>{try{return localStorage.getItem('sb2-'+key)??def}catch{return def}};
let storageOK=true;
function save(key,val){try{localStorage.setItem('sb2-'+key,String(val))}catch{storageOK=false}}
function number(key,def,max){return clamp(parseInt(read(key,def),10)||def,def,max)}
const unlocked=()=>number('level',1,35);
const requested=new URLSearchParams(location.search).get('mode');
const last=requested==='siege'?'siege':read('mode','campaign');
const fortLimit=()=>number('fort',1,7);
const clearedFort=j=>j<fortLimit()||number('stars'+j,0,3)>0;
const symbols=['frostStar','ringBuoy','jewel','cog','heat','shift','target'];
let expert=false,hardMap=false;
let siege=last==='siege',fort=fortLimit(),classic=last==='classic',level=unlocked(),round=number('round',1,100000);
let weapon=number('gun',0,5);
if(unlocked()<guns[weapon][2])weapon=0;
let mode='home',sheet='',a,down=null,seed=Date.now()>>>0,touchTime=-1,installPrompt;
let muted=read('mute','0')==='1',monitor=read('monitor','0')==='1';
const pacer=new Brigade.Pacer();
const legacyRate=read('high','');
let rate=Number(read('fps',legacyRate==='1'?120:legacyRate==='0'?60:90));
if(![60,90,120].includes(rate))rate=90;
let reduced=read('reduce',matchMedia('(prefers-reduced-motion: reduce)').matches?'1':'0')==='1';
let ctx,mix,noise;
function unlockAudio(){
 if(muted)return;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   mix=ctx.createGain();mix.gain.value=.43;mix.connect(ctx.destination);
   noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.41),ctx.sampleRate);const data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }catch{}
}
function sound(f,to,len,gain,kind='sine'){
 if(!ctx||muted||!mix||ctx.state!=='running')return;
 const t=ctx.currentTime,g=ctx.createGain();let src;
 if(kind==='noise'){
  src=ctx.createBufferSource();src.buffer=noise;const filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(to,t+len);
  src.connect(filter);filter.connect(g)
 }else{
  src=ctx.createOscillator();src.type=kind;src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(to,t+len);src.connect(g)
 }
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(gain,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 g.connect(mix);src.start(t);src.stop(t+len)
}
function soundIcon(){
 $('audioIcon').setAttribute('d',muted?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 4Q27 12 19 20');
 $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
}
function effect(e,i,n){
 scene.effect(e,i,n);
 if(e==='bonus'||e==='crack'){sound(440,1390,.23,.16);sound(700,1900,.31,.1)}
 if(e==='armor'||e==='jam')sound(420,110,.38,.085,'triangle');
 if(e==='unlock'||e==='freeze'){sound(180,1190,.39,.2,'triangle');sound(3800,350,.39,.15,'noise')}
 if(e==='breach'||e==='rush')sound(390,64,.55,.13,'sawtooth');
 if(e==='reinforce'&&n>=990){sound(124,31,.18,.17);sound(3000,320,.2,.13,'noise')}
 if(e==='fire'){sound(209,39,.12,.13,'triangle');sound(2200,420,.056,.056,'noise')}
 if(e==='charge'||e==='brick')sound(350+(n||0)*15,502,.068,.046);
 if(e==='open'||e==='chain'){sound(220,1110,.29,.14);sound(460,1420,.17,.05,'triangle')}
 if(e==='impact'||e==='bomb'||e==='boss'){
  const big=n>90||e!=='impact';sound(big?140:100,34,.2,big?.26:.063);
  sound(big?4600:1750,180,big?.35:.12,big?.29:.093,'noise')
 }
 if(e==='strike'||e==='shield'){sound(125,1024,.39,.19,'triangle');sound(4100,300,.4,.32,'noise')}
 if(e==='skill')sound(290,90,.42,.16,'sawtooth')
}
const atlas=buildArt();
let recovery=false;
function recover(){
 if(recovery)return;recovery=true;
 if(mode==='live'||probe)pause();
 const copy=$('game').cloneNode(false);$('game').replaceWith(copy);
 scene.b=new Batch(copy,atlas,true);register(scene.b.canvas);scene.resize();needsPaint=true;
 setText('version','V3.2 · '+scene.b.engine)
}
let backend;
try{backend=await Brigade.start($('game'),atlas,recover)}catch(e){console.warn('Compatibility mode',e)}
if(!backend)backend=new Batch($('game'),atlas,new URLSearchParams(location.search).get('renderer')==='2d');
let scene=new Scene($('game'),$('background'),atlas,backend);
const run={carry:0,delta:0,phase:0};
setText('version','V3.2 · '+scene.b.engine);
Art.logo();soundIcon();
let previous=0,drawn=-1e4,needsPaint=true,mc=0,mt=0,samples=0,displayDelay=0,stalls=0,peak=0;
const delays=new Float32Array(240);
function setText(id,value){let el=$(id);if(el.textContent!==value)el.textContent=value}
const names=['left','middle','right'];
function hint(){
 if(siege){
  const ten=names[a.lane(0)],three=names[a.lane(2)],royal=names[a.lane(1)];
  if(a.shieldHits)return 'Break armor · Aim '+names[a.armorLane]+' · '+a.shieldHits+' hits';
  if(a.breached)return a.frost===14?'Breach! Tap Freeze now':'Breach! Push them back';
  if(a.distance<(a.expert?5:4)&&a.frost===14)return 'Tap Freeze to gain time';
  if(a.shutter)return 'Middle locked · Aim '+three+' for double charge';
  if(a.rescue){
   const side=a.crews[0]?0:2;
   return 'Rescue '+names[side]+' crew · '+a.crews[side]+' hits'
  }
  if(a.jammed[0]||a.jammed[1])return 'Overheated · Aim right to cool';
  if(a.heats[a.selected]>.72)return 'Getting hot · Switch lanes';
  if(a.wave===3&&a.gemHits<4)return 'Gem · Aim '+names[a.gem]+' · '+(4-a.gemHits)+' hits';
  if(a.nextRush-a.time<2)return (a.rotate?'Rotate right in ':a.wave===4?'Sides swap in ':'Red rush in ')+Math.ceil(a.nextRush-a.time)+'s';
  if(a.surge>0)return a.rotate?'Double charge · Aim '+royal:'Red rush! Defend the arch';
  if(a.gates[1].salvo)return 'Double ×99 · 9,801 per wave!';
  if(a.time<3&&!a.gates[0].wait)return 'Drag left to open ×10';
  if(a.selected===0&&a.gates[0].wait)return '×10 cooling · Aim '+royal+' for ×99';
  if(a.frost<14&&a.distance<6)return 'Aim '+three+' to refill Freeze';
  if(a.distance<7&&!a.gates[0].wait&&a.remaining>15)return 'Open ×10 on the '+ten;
  if(a.selected===2)return a.frost<14?'×3 · Charging Freeze':'Freeze ready · Aim '+royal;
  if(a.selected===0)return '×10 · '+(8-a.gates[0].hits)+' hits left';
  if(a.gates[1].wait)return '×99 cooling · Switch lanes';
  return 'Double ×99 · '+a.remaining+' hits left'
 }
 let risk=classic?a.lanes.indexOf(Math.max(...a.lanes)):a.most(),i=classic?targetLane(a.x):a.selected,g=a.gates[i];
 if(a.lanes[risk]>.65)return 'Defend the '+names[risk]+' lane!';
 if(!classic){
  if(a.shield>0)return 'Shield active · '+Math.ceil(a.shield)+'s';
  if(!a.live(i)&&!(a.zone===5&&a.hazard===i))return 'Lane clear · Aim '+names[risk];
  if(a.boss?.hp&&a.boss.next-a.time<1.5)return bosses[a.zone][0]+' · '+bosses[a.zone][1];
  if(a.wall[i])return 'Break the wall · '+a.wall[i]+' hits left';
  if(a.energy>=100)return 'Power ready · Strike or shield';
  if(a.time<3.5&&level>1)return a.boss?bosses[a.zone].join(' · '):worlds[a.zone][1];
  if(a.types[i]&&a.special[i]>0&&a.time%5<2)return enemies[a.types[i]]+' · '+a.special[i]+' HP'
 }
 if(a.time<3.6)return 'Drag to aim · Auto-fire';
 return g.need?(g.burst?'Burst active!':'Charge ×'+g.mult+'  ·  '+g.hits+' / '+g.need):'Charge a gold gate for a burst'
}
let prevScore=-1,prevPower=-1;
function symbol(canvas,j){
 const [x,y,w,h]=atlas.pack[symbols[j-1]],ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(atlas.sheet,x,y,w,h,0,0,canvas.width,canvas.height)
}
function hud(force=false){
 if(force||a.left!==prevScore){
  prevScore=a.left;setText('count',a.left.toLocaleString('en-US'));
  $('health').style.transform='scaleX('+Math.max(0,a.left/a.total)+')'
 }
 if(force){
  $('brief').hidden=!a.siege||mode!=='home';
  if(!$('brief').hidden){
   symbol($('badge'),fort);setText('mission',(expert?'EXPERT · ':'')+Siege.titles[fort-1]);
   setText('lesson',Siege.lessons[fort-1])
  }
  setText('map',classic?'Classic':worlds[a.zone][0]);setText('wave',(a.siege?(expert?'EX ':'FORT '):classic?'WAVE ':'LV ')+String(a.wave).padStart(2,'0'));
  $('map').setAttribute('aria-label',classic?'Classic mode help':'Levels and map');
  $('campaign').setAttribute('aria-pressed',String(!classic&&!siege));$('classic').setAttribute('aria-pressed',String(classic));
  $('siege').setAttribute('aria-pressed',String(siege));
  $('loadout').disabled=classic;$('powers').hidden=classic||siege;
  $('fortHUD').hidden=!siege;
  $('loadout').setAttribute('aria-label',siege?'Choose fort':'Choose cannon');
  $('loadout').setAttribute('data-fort',String(siege));
  $('game').setAttribute('aria-label',siege?'Drag to charge gates and defend the arch. Tap Freeze to slow the reds.':'Move the cannon left and right. Protect all three gates against the red army.');
  $('start').hidden=mode!=='home';$('live').hidden=mode==='home';$('stats').hidden=!monitor;
  $('loadout').title=siege?'Choose fort':classic?'Classic uses Scout':guns[weapon][0]+' · Change cannon'
 }
 if(a.siege&&(force||Math.floor(a.time*10)!==a.lastHUD)){
  a.lastHUD=Math.floor(a.time*10);
  setText('blueCount',Math.round(a.reserve).toLocaleString('en-US'));
  $('frost').disabled=a.frost<14||a.freeze>0;
  setText('frostLabel',a.freeze>0?Math.ceil(a.freeze)+'s':a.frost===14?'Freeze':a.frost+' / 14');
  $('tip').setAttribute('data-alert',String(a.distance<4||a.surge>0))
 }else if(force&&!a.siege)$('tip').setAttribute('data-alert','false');
 if(!classic&&!siege&&(force||Math.floor(a.energy)!==prevPower)){
  prevPower=Math.floor(a.energy);setText('percent',prevPower+'%');
  $('fill').style.transform='scaleX('+a.energy/100+')';
  $('strike').disabled=$('shield').disabled=a.energy<100
 }
 if(mode==='live')setText('tip',hint())
}
function load(){
 a=siege?new Siege(fort,effect,expert):classic?new Battle(round,effect):new Campaign(level,effect,weapon,seed);
 if(!classic&&!siege)a.terrain(0);
 scene.reduced=reduced;scene.bind(a);hud(true);needsPaint=true;run.carry=0;previous=performance.now();peak=stalls=displayDelay=samples=0;mt=previous;mc=0
}
function closeSheet(){if($('panel').open)$('panel').close();sheet='';$('options').hidden=true}
function home(){
 closeSheet();mode='home';down=null;seed=(seed+0x9e3779b9)>>>0;load()
}
function play(){
 closeSheet();unlockAudio();mode='live';previous=performance.now();drawn=previous-18;mt=previous;mc=samples=0;
 needsPaint=true;hud(true)
}
function retry(){load();play()}
function changeMode(key){
 if(mode!=='home')return;
 expert=false;classic=key==='classic';siege=key==='siege';save('mode',key);home()
}
const timeKey=(j,hard)=> (hard?'eliteTime':'stageTime')+j;
function siegePanel(kind,end,win,choices){
 const record=Number(read(timeKey(fort,expert),0)),best=record?'Best time · '+(record/1000).toFixed(1)+'s':'';
 let title,detail,button;
 if(kind==='map'){
  title='SIEGE';detail=hardMap?'Clear a fort on Standard to unlock Expert. Expect faster attacks. One breach ends the run.':'Win a star for each goal. Clear the fort, prevent a breach and beat the clock.';button='BACK';
  $('difficulty').hidden=false;
  $('normal').setAttribute('aria-pressed',String(!hardMap));$('hard').setAttribute('aria-pressed',String(hardMap));
  for(let j=1;j<=7;j++){
   const el=document.createElement('button'),label=document.createElement('span'),small=document.createElement('small'),image=document.createElement('canvas');
   const stars=number('stars'+j,0,3),ms=Number(read(timeKey(j,hardMap),0));
   el.className='minor fortChoice';el.disabled=hardMap?!clearedFort(j):j>fortLimit();el.setAttribute('aria-pressed',String(j===fort&&expert===hardMap));
   image.width=image.height=128;symbol(image,j);
   label.textContent=j+' · '+Siege.titles[j-1];
   const mark=document.createElement('b');mark.textContent=hardMap?(ms?'◆':''):('★'.repeat(stars));
   small.textContent=el.disabled?'Clear '+(hardMap?'Standard fort '+j:'fort '+(j-1)):worlds[Siege.zones[j-1]][0]+(ms?' · '+(ms/1000).toFixed(1)+'s':hardMap?'':' · '+Siege.goals[j-1]+'s');
   label.append(small);el.append(image,label,mark);el.onclick=()=>{fort=j;expert=hardMap;home()};choices.append(el)
  }
 }else if(end){
  title=win?(expert?'EXPERT CLEAR!':fort===7?'SIEGE WON!':'FORT SECURED!'):expert?'BREACH!':'FORT LOST';
  const progress=expert?'◆ Expert':('★'.repeat(a.stars)+' · '+a.breaches+(a.breaches===1?' breach':' breaches'));
  detail=win?progress+' · '+a.time.toFixed(1)+'s\n'+best+(expert?'':' · Goal '+Siege.goals[fort-1]+'s\nExpert unlocked on the fort map.'):
   a.left.toLocaleString('en-US')+' reds left. '+(expert?'Keep the reds outside the arch. ':'')+(a.frost===14?'Use Freeze before the reds reach the arch. ':Siege.rules[fort-1]);
  button=win?(expert||fort===7?'FORTS':'NEXT FORT'):'TRY AGAIN';
  $('retry').hidden=!win;
 }else{
  title=mode==='paused'?'PAUSED':Siege.titles[fort-1].toUpperCase();
  detail=(expert?'Expert · One breach ends the run.':'Fort '+fort+' · Goal '+Siege.goals[fort-1]+'s')+(best?'\n'+best:'')+'\n'+Siege.rules[fort-1];
  for(const line of [
   'Drag to aim. Shots fire automatically. Keep the reds away from your cannon.',
   'The ×10 gate needs 8 hits. Switch to ×99 while it cools. Each barrier keeps its charge.',
   'The upper arch multiplies troops again. A double ×99 sends 9,801 troops per wave.',
   'Tap Freeze or press 1 to slow the reds. Fire 14 shots through ×3 to refill. Only Standard lets you recover from a breach.'
  ]){const p=document.createElement('p');p.textContent=line;choices.append(p)}
  button=mode==='home'?'PLAY':'RESUME'
 }
 if(!storageOK)detail+=' Saves unavailable.';
 return {title,detail,button}
}
function show(kind){
 if(mode==='live'){mode='paused';down=null}
 $('difficulty').hidden=true;
 if(kind==='map'&&siege&&sheet!=='map')hardMap=expert;
 sheet=kind;const panel=$('panel'),choices=$('choices'),end=mode==='lost'||mode==='won';
 const how=kind==='help',win=mode==='won';
 $('options').hidden=true;$('instructions').hidden=true;choices.replaceChildren();
 $('retry').hidden=!how||mode!=='paused';$('home').hidden=mode==='home'||!how;
 $('gear').hidden=siege||classic||!how||mode==='paused';$('settings').hidden=!how;
 let title='',detail='',button='BACK';
 if(siege){
  ({title,detail,button}=siegePanel(kind,end,win,choices))
 }else if(how){
  title=mode==='home'?'HOW TO PLAY':mode==='paused'?'PAUSED':win?(!classic&&a.wave===35?'VICTORY!':'SECTOR CLEAR!'):'GATE BREACHED';
  detail=end?(win?a.kills.toLocaleString('en-US')+' hits in '+a.time.toFixed(1)+'s.':'The '+names[a.breach]+' lane fell. Try charging the gold gates earlier.'):
   'Drag to aim or use the arrow keys. Stop the reds before they reach any gate.';
  if(!end){
   if(classic&&round>1){
    const first=document.createElement('button');first.className='minor';first.textContent='Play from wave 1';
    first.onclick=()=>{round=1;save('round',1);home()};choices.append(first)
   }
   const p=document.createElement('p');p.textContent='×20 fires instantly. Charge ×99 with 8 shots or ×999 with 22. Gates keep their charge.';choices.append(p);
   if(!classic){
    const guide=document.createElement('p');guide.textContent=worlds[a.zone][1]+' Switch lanes for chain reactions. At 100%, use Strike (1) or Shield (2).';choices.append(guide)
   }
  }
  if(win&&!classic){
   const newCannon=guns.find(g=>g[2]===a.wave+1);
   if(newCannon)detail+=' '+newCannon[0]+' cannon unlocked!';
   if(a.wave===35)detail+=' You defeated all seven bosses.'
  }
  if(mode==='lost'&&!classic)detail+=' '+worlds[a.zone][1];
  if(!storageOK)detail+=' This browser blocked saved progress.';
  button=win?(!classic&&level===35?'LEVELS':'NEXT '+(classic?'WAVE':'LEVEL')):mode==='lost'?'TRY AGAIN':mode==='home'?'PLAY':'RESUME'
 }else if(kind==='guns'){
  title='ARMORY';detail='Choose your cannon. Clear levels to unlock more.';
  for(let j=0;j<guns.length;j++){
   const [name,desc,required]=guns[j],el=document.createElement('button');
   el.className='minor';el.disabled=unlocked()<required;el.setAttribute('aria-pressed',String(j===weapon));
   const image=document.createElement('canvas');image.width=image.height=150;
   const s=scene.atlas.pack[10+j];image.getContext('2d').drawImage(scene.atlas.sheet,s[0],s[1],s[2],s[3],0,0,150,150);
   const span=document.createElement('span'),small=document.createElement('small');span.textContent=name;
   small.textContent=el.disabled?'Unlock at level '+required:desc;span.append(small);el.append(image,span);
   el.onclick=()=>{weapon=j;save('gun',j);if(end)show('help');else home()};choices.append(el)
  }
 }else{
  title='CAMPAIGN';detail='Choose an unlocked level. Every fifth level has a boss.';
  worlds.forEach(([name],i)=>{
   let heading=document.createElement('h2');heading.textContent=name;
   let row=document.createElement('div');row.className='levels';choices.append(heading,row);
   for(let j=1;j<=5;j++){
    let n=i*5+j,el=document.createElement('button');el.textContent=n+(j===5?' ★':'');el.disabled=n>unlocked();
    el.setAttribute('aria-pressed',String(n===level));
    if(n<unlocked()||n===35&&read('cleared',0)==1)el.className='cleared';
    el.onclick=()=>{level=n;home()};row.append(el)
   }
  })
 }
 setText('title',title);setText('result',detail);setText('resume',button);
 if(!panel.open)panel.showModal();
 panel.scrollTop=0
}
function finish(){
 mode=a.status;down=null;
 if(mode==='won'){
  if(siege){
   a.stars=1+Number(!a.breaches)+Number(a.time<Siege.goals[fort-1]);
   if(!expert)save('stars'+fort,Math.max(number('stars'+fort,0,3),a.stars));
   if(!expert)save('fort',Math.max(fortLimit(),Math.min(7,fort+1)));
   const ms=Math.round(a.time*1000);
   save(timeKey(fort,expert),Math.min(ms,Number(read(timeKey(fort,expert),0))||ms))
  }else if(classic){save('round',Math.max(round+1,number('round',1,100000)))}
  else{save('level',Math.max(unlocked(),Math.min(limit,level+1)));if(level===35)save('cleared',1)}
  sound(296,1120,.55,.2);sound(155,530,.6,.1,'triangle')
 }else sound(198,42,.66,.19,'triangle');
 show('help')
}
function resume(){
 if(sheet!=='help'){if(mode==='home')closeSheet();else show('help');return}
 if(mode==='won'){
  if(siege){if(expert||fort===7){home();show('map')}else{fort++;home()}return}
  if(!classic&&level===35){home();show('map');return}
  if(classic)round++;else level++;
  seed=(seed+0x9e3779b9)>>>0;retry()
 }else if(mode==='lost')retry();else play()
}
function pause(){if(probe){stopTest(true);return}if(!$('panel').open)show('help')}
function power(type){if(mode==='live'&&!classic&&(!siege||type==='freeze'||type==='strike')&&a.power(type)){hud(siege);if(a.status==='won')finish()}}
function opts(){
 setText('speed','Target · '+rate+' FPS');
 setText('motion',reduced?'Motion · Reduced':'Motion · Full');
 setText('monitor',monitor?'Performance meter · On':'Performance meter · Off');
 $('stats').hidden=!monitor;scene.reduced=reduced;
 $('benchmark').hidden=$('longTest').hidden=mode!=='home';
 $('install').hidden=standaloneFile||!!navigator.standalone||matchMedia('(display-mode: standalone)').matches
}
$('sound').onclick=()=>{muted=!muted;save('mute',+muted);soundIcon();unlockAudio();sound(400,790,.1,.07)};
$('classic').onclick=()=>changeMode('classic');$('campaign').onclick=()=>changeMode('campaign');
$('siege').onclick=()=>changeMode('siege');$('frost').onclick=()=>power('freeze');
$('hard').onclick=()=>{hardMap=true;show('map')};$('normal').onclick=()=>{hardMap=false;show('map')};
$('brief').onclick=$('map').onclick=()=>mode==='home'&&!classic?show('map'):pause();
$('pause').onclick=$('info').onclick=pause;$('play').onclick=play;$('home').onclick=home;
$('loadout').onclick=$('gear').onclick=()=>show(siege?'map':'guns');
$('resume').onclick=resume;$('retry').onclick=retry;
$('settings').onclick=()=>{opts();$('options').hidden=!$('options').hidden;if(!$('options').hidden)$('panel').scrollTop=$('panel').scrollHeight};
$('speed').onclick=()=>{rate=rate===120?60:rate+30;save('fps',rate);opts()};
$('motion').onclick=()=>{reduced=!reduced;save('reduce',+reduced);opts()};
$('monitor').onclick=()=>{monitor=!monitor;save('monitor',+monitor);opts()};
$('strike').onclick=()=>power('strike');$('shield').onclick=()=>power('shield');
$('panel').oncancel=e=>{e.preventDefault();if(sheet!=='help')resume();else if(mode==='paused')play();else if(mode==='home')closeSheet()};
function move(e){
 a.aim=Brigade.aim(e.clientX,e.clientY,scene.w,scene.h,scene.B);
 if(monitor)touchTime=performance.now()
}
function register(canvas){
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||$('panel').open)return;
  if(mode==='home')play();if(mode!=='live')return;
  down=e.pointerId;canvas.setPointerCapture(down);move(e)
 };
 canvas.onpointermove=e=>{if(down===e.pointerId&&mode==='live')move(e)};
 canvas.onlostpointercapture=()=>{down=null};
 if(scene.b instanceof Brigade.Field)return;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='live')pause()});
 canvas.addEventListener('webglcontextrestored',()=>{
  scene.b.init();scene.resize();needsPaint=true
 })
}
register(scene.b.canvas);
window.onkeydown=e=>{
 if(e.repeat)return;
 if(probe){if(e.code==='Escape')stopTest(true);return}
 if(e.code==='KeyP'&&mode==='paused'&&sheet==='help'){play();return}
 if($('panel').open)return;
 if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
  e.preventDefault();if(mode==='home')play();
  const dir=['ArrowLeft','KeyA'].includes(e.code)?-1:1;a.aim=clamp(Math.round(a.aim)+dir,-1,1)
 }
 if(e.code==='Digit1'||e.code==='Digit2')power(e.code==='Digit1'?'strike':'shield');
 if(e.code==='KeyP'||e.code==='Escape')pause();
 if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();mode==='home'?play():pause()}
};
function hide(){if(probe)stopTest(true);else if(mode==='live')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});window.addEventListener('pagehide',hide);
let resizePending=false;window.addEventListener('resize',()=>{resizePending=true});
let probe=null;
function beginTest(seconds){
 if(mode!=='home'||probe)return;
 closeSheet();down=null;mode='test';
 probe={seconds,start:0,tick:0,frames:0,slow:0,peak:0,times:new Float32Array(seconds*144+8),baseStart:null,callbacks:0,baseline:0,block:0,first:0,last:0};
 a=new Campaign(35,effect,2,426);
 for(let i=0;i<3;i++){a.amount[i]=9*50000;for(let j=0;j<9;j++){a.strength[i*9+j]=50000;a.rows[i*9+j]=.54}}
 a.sync();a.total=a.left;
 scene.bind(a);hud(true);$('live').hidden=true;$('stopTest').hidden=false;$('stats').hidden=false;
 $('map').textContent='Device test';$('wave').textContent='TEST';$('count').textContent=seconds+'s';
 $('stats').textContent='Warming up…';previous=performance.now();drawn=previous-20;needsPaint=true
}
function checkTest(now,gap,dt){
 const p=probe;
 if(!p.start){p.start=now+1200;p.block=p.start}
 let elapsed=now-p.start;
 if(elapsed>=0&&!p.measuring){
  p.measuring=true;p.start=p.block=now
 }else if(elapsed>=0){
  p.times[p.frames++]=gap;if(gap>34)p.slow++;
  p.peak=Math.max(p.peak,scene.troops);
  if(now-p.block>=1000){
   let fps=(p.frames-p.tick)*1000/(now-p.block);p.tick=p.frames;
   if(!p.first)p.first=fps;p.last=fps;p.block=now;
   setText('count',Math.max(0,Math.ceil(p.seconds-elapsed/1000))+'s');
   setText('stats',scene.b.engine+' · '+fps.toFixed(1)+' FPS\n'+scene.troops+' units · '+p.slow+' frames >34 ms');
   $('health').style.transform='scaleX('+Math.max(0,1-elapsed/(p.seconds*1000))+')'
  }
  if(elapsed>=p.seconds*1000){stopTest(false,elapsed);return}
 }
 // Repeated worst-case volleys. This never reads or writes campaign progress.
 a.aim=Math.sin(a.time*1.5);a.time+=dt;a.x=a.aim;
 const pulse=Math.floor(a.time/.93);
 if(pulse!==p.burst){
  p.burst=pulse;const i=pulse%3;
  a.blues.length=0;
  for(let j=0;j<2;j++)a.blues.push({from:i,i,n:999,column:4,target:4,p:-.13*j});
  scene.effect('impact',i,999)
 }
 for(const s of a.blues)s.p+=dt/.92;
 for(let i=0;i<3;i++){let v=.53+Math.sin(a.time*2+i)*.11;a.lanes[i]=v;for(let j=0;j<9;j++)a.rows[i*9+j]=v}
 a.offset=.22*Math.sin(a.time*1.6);
 scene.render(dt,false)
}
function stopTest(cancelled,duration=0){
 const p=probe;if(!p)return;probe=null;
 $('stopTest').hidden=true;home();if(cancelled)return;
 const percentile=p.times.subarray(0,p.frames).sort()[Math.ceil(p.frames*.95)-1].toFixed(1);
 show('help');$('choices').replaceChildren();
 setText('title','DEVICE TEST');
 setText('result',scene.b.engine+' · '+scene.b.canvas.width+' × '+scene.b.canvas.height+'\n'+rate+' FPS target · '+p.seconds+'s · '+(p.frames*1000/duration).toFixed(1)+' FPS average\nStatic scene · '+p.baseline.toFixed(1)+' callbacks/s\n95% of frame intervals within ≈'+percentile+' ms\n'+p.slow+' intervals over 34 ms\nPeak '+p.peak+' units\nFirst / final second · '+p.first.toFixed(1)+' / '+p.last.toFixed(1)+' FPS\nTiming covers draw requests only.')
}
$('benchmark').onclick=()=>beginTest(30);$('longTest').onclick=()=>beginTest(1800);
$('stopTest').onclick=()=>stopTest(true);
function stats(now,gap){
 if(!monitor)return;
 if(touchTime>=0){displayDelay=Math.max(0,performance.now()-touchTime);touchTime=-1}
 if(mode==='live'){
  if(gap>34)stalls++;
  delays[samples++%240]=gap;peak=Math.max(peak,scene.troops);mc++
 }
 if(now-mt<700)return;
 const sorted=delays.slice(0,Math.min(240,samples)).sort();
 const p95=sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]||0;
 const frames=mode==='live'?Math.round(mc*1000/(now-mt))+' FPS':'Idle';
 setText('stats',scene.b.engine+' · '+frames+' / '+rate+' · '+scene.b.canvas.width+'×'+scene.b.canvas.height+
 '\nP95 '+p95.toFixed(1)+' ms · '+stalls+' frames >34 ms\n'+scene.troops+' units · peak '+peak+' · input to draw '+displayDelay.toFixed(0)+' ms');
 mt=now;mc=0
}
function loop(now){
 requestAnimationFrame(loop);
 if(resizePending){scene.resize();resizePending=false;needsPaint=true}
 const playing=mode==='live',idle=mode==='home'&&!reduced&&!$('panel').open;
 if(!playing&&!idle&&!needsPaint&&!probe)return;
 // Sample the uncapped callback stream with a static scene before load.
 if(probe&&!probe.baseline){
  if(probe.baseStart===null){
   probe.baseStart=now;scene.render(0,false);
   setText('stats','Measuring browser refresh…');return
  }
  probe.callbacks++;
  const windowMs=now-probe.baseStart;
  if(windowMs<2000)return;
  probe.baseline=1000*probe.callbacks/windowMs;
  setText('stats','Warming up…');previous=now;drawn=now-16;needsPaint=true
 }
 let gap=now-drawn;
 if(!pacer.due(now,(playing||probe)?rate:30,needsPaint))return;
 let dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=drawn=now;needsPaint=false;
 if(probe){checkTest(now,gap,dt);return}
 if(playing){
  Brigade.tick(a,run,classic,reduced,dt);dt=run.delta;
  hud()
 }
 scene.render(playing||idle?dt:0,mode==='home',playing?run.phase:0);stats(now,gap);
 if(playing&&a.status!=='live')finish()
}
const standaloneFile=location.protocol==='file:'||!document.querySelector('link[rel="manifest"]');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
$('install').onclick=async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt()}else $('instructions').hidden=!$('instructions').hidden};
setText('offline',standaloneFile?'Local edition · No network needed':'Checking offline storage');
if(!standaloneFile&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>setText('offline','Ready offline · Progress saves here')).catch(()=>setText('offline','Offline mode unavailable'))
}else if(!standaloneFile)setText('offline','Offline mode unavailable');
load();$('boot').hidden=true;requestAnimationFrame(loop)

}
launch().catch(e=>{console.error(e);document.getElementById('boot').textContent='Could not load. Reopen online to retry.'})
