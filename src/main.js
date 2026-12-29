import {init,renderer,clamp,backend} from './graphics.js';
import {Studio,reel} from './studio.js';
import {raceWorld} from './world.js';
import {Race} from './race.js';
import {AudioDesk} from './audio.js';
import {Controls} from './controls.js';
import {cups,makeTrack,courses,arenas} from './track.js';
import {tally,load,save,cost,groupFor} from './save.js';
import {makeHUD,standings} from './hud.js';
import * as UI from './ui.js';

const canvas=document.getElementById('world'),ui=document.getElementById('ui'),loading=document.getElementById('loading');
const d=await load(),sound=new AudioDesk(d),ctl=new Controls(d,action);
const {button,round}=UI;
const $=s=>document.querySelector(s);
const hints=['Drift in a turn, then release for a mini-boost.','Watch for the mint shortcut arrows.','Accelerate on the last countdown second for a boost.','Hold rear view to throw a gadget behind you.'];
let notice;
function toast(message){clearTimeout(notice);$('#toast').textContent=message;notice=setTimeout(()=>$('#toast').textContent='',3200)}
function persist(){if(!save(d))toast('Storage unavailable. Progress will last this session.')}
addEventListener('savefailed',()=>toast('Could not save. Check browser storage.'));
await Promise.all([init(canvas,d),document.fonts.load('italic 900 32px Barlow'),document.fonts.load('400 40px Lilita'),document.fonts.load('700 16px Barlow')]);
const studio=new Studio(d.quality);
let screen='',tab=0,time=0,last=0,acc=0,res=1,slow=0,history=[],reelIndex=0;
let race,world,hud,config,demo=false,summary,series,resultsTab=0,views=[],snapshots=[],playTime=0,recordTime=0,returnTo='',photo={a:.73,b:.22,d:4.4};
function resize(){
 const scale=[.65,.93,1.12,1.48,2][d.quality];
 const pixelBudget=[750000,1500000,2200000,3300000,5500000][d.quality];
 renderer.setPixelRatio(res*Math.min(scale,Math.sqrt(pixelBudget/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false)
}
resize();addEventListener('resize',resize);
function target(page,again=false){
 if(!again){time=0;tab=page==='records'?['Standard','Assisted','Chaos'].indexOf(d.lastGroup||groupFor(d)):0;ctl.pin=null}
 screen=page;ctl.enabled=false;
 const oldScroll=again?$('.scroll')?.scrollTop||0:0;
 let content='';
 switch(page){
  case 'home':content=UI.home(d);break;
  case 'setup':case 'cups':content=UI.setup(d,page==='cups');break;
  case 'garage':content=UI.garage(d,tab);break;
  case 'help':content=UI.help(tab,ctl);break;
  case 'settings':content=UI.settings(d,tab,ctl);break;
  case 'records':content=UI.records(d,tab);break;
  case 'showcase':content=UI.show(reelIndex);break;
  case 'results':
    content=standings(race,d,summary,series,demo,resultsTab);
    if(studio.kind!=='results'||!studio.scene||studio.index!==resultsTab){
      const winners=resultsTab&&series?[...race.ranking].sort((a,b)=>series.scores[b.id]-series.scores[a.id]):race.ranking;
      studio.clear();studio.set('results',0,0,config.parts,resultsTab,winners)
    }
    break;
 }
 if(page!=='results'){
   studio.q=d.quality;
   studio.set(page,d.driver,d.scooter,d.parts,page==='showcase'?reelIndex:0)
 }
 ui.innerHTML=content;
 if(oldScroll&&$('.scroll'))$('.scroll').scrollTop=oldScroll;
 loading.hidden=true
}
function go(p){history.push(screen);target(p)}
function home(){
 if(world)world.dispose();world=null;race=null;
 snapshots=[];ctl.clear();history=[];time=0;res=1;resize();target('home')
}
function allowed(k,id){return !d.career||cost(k,id)<=d.points}
function applyCareer(){
 for(const k of ['driver','scooter','driver2','scooter2','cup','horn'])if(!allowed(k.replace('2',''),d[k]))d[k]=0;
 for(const k in d.parts)if(!allowed(k,d.parts[k]))delete d.parts[k]
}
function roundConfig(cup=false){
 const s=cup?d.series:null;
 const c=s?structuredClone(s.config):structuredClone({...d,records:null,series:null});
 if(cup){c.mode='cup';c.track=s.tracks[s.next];c.grid=s.grid}
 if(arenas.includes(c.mode))c.track=0;
 if(c.mode==='team'&&c.count%2===1){c.count++;toast('One racer added for even teams.')}
 return c
}
async function start(c,isDemo=false){
 if(screen==='loading')return;
 screen='loading';demo=isDemo;config=c;ctl.clear();ctl.enabled=false;
 sound.unlock();ui.innerHTML='';loading.hidden=false;
 $('#loading span').textContent=arenas.includes(c.mode)?'Basket Brawl':courses[c.track];
 $('#loading small').textContent=hints[Math.floor(Math.random()*hints.length)];
 await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
 try{
  world?.dispose();world=null;studio.clear();
  const track=makeTrack(c.track,arenas.includes(c.mode));
  race=new Race(track,c);
  world=raceWorld(race,d.quality);
  views=[d.camera,0];snapshots=[];recordTime=-4;res=1;resize();
  ctl.players=race.nPlayers;
  hud=makeHUD(ui,race,ctl,demo);hud([]);
  draw(race,0,[]);sound.cue('start');loading.hidden=true;
  screen='race';ctl.enabled=!demo;acc=0;time=0;last=performance.now()
 }catch(e){console.error(e);home();toast('Course could not load. '+e.message)}
}
function pause(){
 if(screen!=='race')return;
 ctl.clear();ctl.enabled=false;screen='pause';
 ui.innerHTML='<div class="veil"><div class="panel"><h2>Paused</h2><p>'+UI.esc(race.battle?'Basket Brawl':courses[race.track.id])+' · '+UI.clock(race.time)+'</p>'+
 button('resume','flag','Resume','primary')+button('photo','camera','Photo mode')+
 button('replay','replay','Instant replay')+button('restart','replay','Restart race')+button('home','back','Exit to menu')+'</div></div>'
}
function resume(){
 ctl.clear();ctl.enabled=!demo;screen='race';last=performance.now();hud=makeHUD(ui,race,ctl,demo);hud([])
}
function freeze(){
 // Replay only render state, 15 snapshots per second with a fixed memory ceiling.
 const copy=o=>({...o});
 snapshots.push({time:race.time,racers:race.racers.map(r=>({...r,fx:{...r.fx}})),shots:race.shots.map(copy),pickups:race.pickups.map(copy),obstacles:race.obstacles.map(copy),carrier:race.carrier,coupon:copy(race.coupon)});
 if(snapshots.length>127)snapshots.shift();recordTime=race.time
}
function playback(){
 if(snapshots.length<3){toast('Drive a little farther to record a replay.');return}
 returnTo=screen;screen='replay';playTime=0;
 if(!world){studio.clear();world=raceWorld(race,d.quality)}
 ui.innerHTML='<div class="playback">Slow motion · ½× '+button('return','back','Back','mini')+'</div>'
}
function finish(){
 screen='results';ctl.enabled=false;ctl.clear();
 world.dispose();world=null;
 series=race.mode==='cup'?d.series:null;
 summary=demo?{}:tally(d,race);
 if(summary.final)d.series=null;
 resultsTab=summary.final?1:0;
 if(!demo){d.lastGroup=summary.group;persist()}
 res=1;resize();sound.cue('win');target('results')
}
function action(a,num=0){
 if(screen==='loading')return;
 if(a==='bound'){persist();target('settings',true);return}
 if(a==='camera'){views[num]=(views[num]+1)%UI.viewNames.length;toast(UI.viewNames[views[num]]);return}
 if(a==='pause'){pause();return}
 if(a==='back'){
   if(screen==='pause')return resume();
   if(screen==='photo'||screen==='replay')return action('return');
   if(['showcase','results','home'].includes(screen))return home();
   if(screen==='race')return pause();
   return target(history.pop()||'home')
 }
 if(a==='home')return home();
 if(a==='mute'){d.mute=!d.mute;target(screen,true)}
 else if(a==='full'){
  (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Fullscreen is unavailable in this window.'));return
 }
 else if(a==='career'){
   d.career=!d.career;
   if(d.career){d.arcade={driver:d.driver,scooter:d.scooter,parts:structuredClone(d.parts)};applyCareer();toast('Career · Earn points for more riders, upgrades and cups.')}
   else if(d.arcade){Object.assign(d,d.arcade);delete d.arcade}
   target('home',true)
 }
 else if(['garage','setup','settings','help','records','cups','showcase'].includes(a)){
   if(a==='showcase')reelIndex=0;
   if(a==='garage')studio.arm={a:-.78,b:.21,d:4.89};
   if(a==='setup'&&screen==='results'){home()}
   go(a);return
 }
 else if(a==='prev'||a==='next'){
   do{d.driver=(d.driver+(a==='next'?1:15))%16}while(!allowed('driver',d.driver));
   clearAppearance();target(screen,true)
 }
 else if(a==='zoom'){studio.arm.d=studio.arm.d<3?4.85:1.91;studio.arm.target=studio.arm.d<3?1.58:.97;studio.arm.a=-.31}
 else if(a==='resetParts'){d.parts={};d.catchphrase='';d.horn=0;target(screen,true)}
 else if(a==='plus'||a==='minus'){
   if(a==='plus'&&d.custom.length<15)d.custom.push((d.custom.at(-1)+1)%15);
   if(a==='minus'&&d.custom.length>2)d.custom.pop();
   target(screen,true)
 }
 else if(a==='begin'){persist();return start(roundConfig())}
 else if(a==='beginCup'){
    if(d.series&&!confirm('Replace your saved championship and start a new one?'))return;
    const c=roundConfig();delete c.grid;
    d.series={cup:d.cup,tracks:[...(d.cup===5?d.custom:cups[d.cup].slice(1))],config:c,scores:{},next:0};
    persist();return start(roundConfig(true))
 }
 else if(a==='continue'&&d.series)return start(roundConfig(true));
 else if(a==='again'){
   if(config.mode==='cup'){d.series={...series,next:0,scores:{}};persist();return start(roundConfig(true))}
   return start(config)
 }
 else if(a==='restart')return start(config,demo);
 else if(a==='watch')return start({...roundConfig(),mode:'race',count:8,players:1,track:0,frequency:1,assist:false,driver:0,scooter:0,parts:{},difficulty:2,seed:2581},true);
 else if(a==='resume')return resume();
 else if(a==='photo'){screen='photo';returnTo='pause';photo={a:.67,b:.29,d:4.5};
   ui.innerHTML='<div class="playback">Drag to orbit · Scroll to zoom '+button('hide','','Hide UI','mini')+button('return','back','Back','mini')+'</div>';return}
 else if(a==='hide'){$('.playback').hidden=true;return}
 else if(a==='replay')return playback();
 else if(a==='return'){
   if(returnTo==='pause'){screen='race';draw(race,0,[]);pause()}
   else {world?.dispose();world=null;target('results')}
   return
 }
 else if(a.startsWith('reel')){
   reelIndex=(reelIndex+(a==='reelNext'?1:6))%7;target('showcase');return
 }
 else if(a.startsWith('result-')){resultsTab=+a.slice(-1);target('results',true);return}
 else if(a.startsWith('tab-')){ctl.pin=null;tab=+a.slice(4);if($('.scroll'))$('.scroll').scrollTop=0;target(screen,true);return}
 else if(a.startsWith('bind-')){const [,i,k]=a.split('-');ctl.pin=[+i,k];target(screen,true);return}
 else if(a==='defaults'){d.keys=[{},{}];ctl.pin=null;target('settings',true)}
 else if(a==='stopMusic'){sound.selectMusic(null);$('#music').value='';toast('Music cleared.')}
 persist();
}
function clearAppearance(){
 for(const k of [...Object.keys(UI.looks),'outfit','hairColor','shoes','name'])delete d.parts[k];d.catchphrase=''
}
ui.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.act;
 if(!a)return;
 sound.unlock();if(a!=='mute')sound.cue('click');action(a)
});
ui.addEventListener('change',async e=>{
 const el=e.target,k=el.dataset.key;let value=el.value;
 if(el.id==='music'){
   try{sound.unlock();if(await sound.selectMusic(el.files[0]))toast('Playing '+el.files[0].name)}
   catch{toast('This track could not be played.')}return
 }
 if(!k)return;
 if(el.type==='checkbox')value=el.checked;
 else if(el.type!=='text'&&el.type!=='color'&&!isNaN(+value))value=+value;
 if(k.startsWith('p.')){
   const id=k.slice(2);
   if(value===-1)delete d.parts[id];else d.parts[id]=value;
   if(id==='costume')delete d.parts.outfit;
   sound.cue('install')
 }else if(k.startsWith('c.'))d.custom[+k.slice(2)]=value;
 else {
   if(k==='driver')clearAppearance();d[k]=value;
   if(k==='quality'){res=1;resize()}
   if(k==='horn')sound.horn()
 }
 persist();if(!['range','text'].includes(el.type))target(screen,true);
});
ui.addEventListener('input',e=>{const k=e.target.dataset.key;if(k&&e.target.type==='range')d[k]=+e.target.value});
let drag=null;
const orbit=()=>screen==='photo'?photo:screen==='garage'?studio.arm:null;
canvas.onpointerdown=e=>{
 if(screen==='photo'&&$('.playback')?.hidden){$('.playback').hidden=false;return}
 if(!orbit())return;drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{
 const o=orbit();if(!drag||!o)return;
 o.a+=(e.clientX-drag[0])*.008;o.b=clamp(o.b+(e.clientY-drag[1])*.008,-.16,1.32);drag=[e.clientX,e.clientY]
};
canvas.onlostpointercapture=()=>drag=null;
canvas.onwheel=e=>{const o=orbit();if(o){e.preventDefault();o.d=clamp(o.d*Math.exp(e.deltaY*.001),1.2,screen==='photo'?10:7.5)}};
addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='race'&&!demo)pause()});
function draw(state,dt,events){
 world.draw(state,dt,events);
 for(let i=0;i<race.nPlayers;i++){
  const r=state.racers[i];
  const angle=screen==='replay'?6:r.rear?4:r.finish?6:views[i];
  world.render(state,i,angle,screen==='photo'?photo:null)
 }
}
function tick(elapsed){
 acc+=Math.min(.25,elapsed);
 const ev=[];let countdown=Math.ceil(-race.time);
 while(acc>=1/60&&!race.over){
   const inputs=demo?[null]:ctl.read();
   if(screen!=='race')return;
   race.step(1/60,inputs);acc-=1/60;
   if(race.time-recordTime>=.0665&&(!race.endedAt||race.time-race.endedAt<.7))freeze()
 }
 if(race.time<0&&Math.ceil(-race.time)!==countdown)sound.cue('tick');
 for(const e of race.events.splice(0)){
   if(race.endedAt&&race.time-race.endedAt>1.5)continue;
   sound.event(e,race);ev.push(e)
 }
 if(race.over){finish();return}
 hud(ev);draw(race,Math.min(.12,elapsed),ev);
 if(d.adaptive&&d.quality!==4&&time>1){
   slow=elapsed>.041?Math.min(36,slow+2):elapsed<.023?Math.max(-135,slow-1):slow*.92;
   if(slow>=36&&res>.63){res=Math.max(.63,res-.095);resize();slow=0}
   else if(slow<=-135&&res<1){res=Math.min(1,res+.05);resize();slow=0}
 }
}
function loop(now){
 let elapsed=Math.max(0,(now-last)/1000);last=now;
 if(document.hidden){requestAnimationFrame(loop);return}
 const dt=Math.min(.1,elapsed);time+=dt;
 if(screen==='race')tick(elapsed);
 else if(screen==='replay'){
   playTime=(playTime+dt*.5)%(snapshots.length/15);
   const frame=snapshots[Math.floor(playTime*15)]||snapshots[0];
   draw(frame,dt*.5,[])
 }else if(screen==='photo')draw(race,0,[]);
 else if(screen!=='pause'&&screen!=='loading'){
   if(screen==='showcase'&&time>5.5)action('reelNext');
   const narrow=innerWidth/innerHeight<.8,focus=screen==='home'?.201:screen==='results'?Math.min(.249,Math.max(.19,(Math.max(360,innerWidth*.35)/innerWidth+.03)/2)):.228;
   const offset=screen==='showcase'?0:narrow?0:focus;
   studio.draw(time,dt,offset,narrow&&screen!=='showcase'?.206:0)
 }
 sound.update(screen==='race'?race:null,['pause','photo','replay'].includes(screen));
 requestAnimationFrame(loop)
}
if(!save(d))toast('Progress will last this session. Check browser storage.');
const link=location.hash.slice(1);
home();
if(link==='showcase')go('showcase');
if(link==='demo')action('watch');
if(link==='garage')action('garage');
last=performance.now();requestAnimationFrame(loop);
