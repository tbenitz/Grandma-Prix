import {drivers,scooters,stats,gadgets} from './raceData.js';
import {courses,modes,difficulties,cups,arenas} from './track.js';
import {actionNames,label} from './controls.js';
import {blank,cost} from './save.js';
import {reel} from './studio.js';
import {backend} from './graphics.js';
const icons={
 flag:'M4 22V3m0 1c6-6 10 5 17 0v11c-7 5-11-6-17 0 M10 4v10 M16 6v10 M4 9c6-6 10 5 17 0',
 trophy:'M6 3h12v4c0 9-12 9-12 0ZM6 5H2q0 8 6 7m10-7h4q0 8-6 7m-4 2v5m-5 2h10',
 garage:'M3 20V8l9-5 9 5v12M7 20V10h10v10M7 14h10M7 18h10',
 arrow:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',back:'M20 12H4m7 7-7-7 7-7',
 settings:'M12 2l2 2 4-.1.6 3.3L22 9l-1.4 3 1.4 3-3.4 1.8L18 20l-4-.1-2 2.1-2-2.1-4 .1-.6-3.2L2 15l1.4-3L2 9l3.4-1.8L6 4l4 .1Zm3.5 10a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
 sound:'M3 9v6h4l6 5V4L7 9ZM16 9q3 3 0 6m3-10q6 7 0 14',mute:'M3 9v6h4l6 5V4L7 9Zm13 0 6 6m-6 0 6-6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 records:'M4 20v-8h4v8ZM10 20V4h4v16ZM16 20V8h4v12Z',
 show:'M3 5h18v14H3Zm7 4v6l5-3Z',
 game:'M4 6Q2 7 2 17q1 4 6-2h8q5 6 6 2 0-10-2-11-8-2-16 0ZM6 10h4m-2-2v4m8-1v.1m2-2v.1',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
 replay:'M3 11a9 9 0 1 1 3 8M3 4v7h7m1-3 5 4-5 4Z',
 pause:'M8 5v14m8-14v14',camera:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 bolt:'M13 2 3 14h8l-1 8 11-13h-9Z',
};
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const digits=n=>String(n).padStart(2,'0');
export const clock=s=>s>0?digits(Math.floor(s/60))+':'+digits(Math.floor(s%60))+'.'+digits(Math.floor(s*100)%100):'00:00.00';
export const ordinal=n=>n+(['th','st','nd','rd'][n]||'th');
export const button=(a,k,txt='',cls='')=>'<button data-act="'+a+'" class="'+cls+'" aria-label="'+esc(txt||a)+'">'+(k?icon(k):'')+(txt?'<span>'+esc(txt)+'</span>':'')+'</button>';
export const round=(a,k,name=a)=>'<button data-act="'+a+'" class="round" title="'+name+'" aria-label="'+name+'">'+icon(k)+'</button>';
const options=(values,selected)=>values.map((v,i)=>{
 const [key,t,locked]=Array.isArray(v)?v:[i,v];return '<option value="'+key+'" '+(String(selected)===String(key)?'selected ':'')+(locked?'disabled':'')+'>'+esc(t)+'</option>'
}).join('');
function select(k,name,values,current,extra=''){
 return '<label class="field"><span>'+name+'</span><select data-key="'+k+'" '+extra+'>'+options(values,current)+'</select></label>'
}
const toggle=(k,name,s)=>'<label class="field"><span>'+name+'</span><input type="checkbox" data-key="'+k+'" '+(s?'checked':'')+'></label>';
const textField=(k,name,s,len=40)=>'<label class="field"><span>'+name+'</span><input data-key="'+k+'" value="'+esc(s)+'" maxlength="'+len+'" placeholder="Default"></label>';
const tabs=(list,tab)=>'<div class="tabs">'+list.map((x,i)=>button('tab-'+i,'',x,tab===i?'selected':'')).join('')+'</div>';
const title=(k,t,aside='')=>'<header>'+round('back','back','Back')+'<h2>'+esc(t)+'</h2>'+aside+'</header>';
const wrap=(heading,inner,footer='',cls='')=>'<section class="panel '+cls+'">'+heading+'<div class="scroll">'+inner+'</div>'+footer+'</section>';
const bars=()=>'<div class="checker"></div>';
const price=(d,type,i)=>d.career&&cost(type,i)>d.points?cost(type,i):0;
const choices=(d,k,list)=>list.map((p,i)=>{
 const lock=price(d,k,i);
 return [i,(p.name||p)+(lock?' · '+lock+' pts':''),!!lock]
});
export const viewNames=['Chase','Close','Scooter','Wide','Rear','Overhead','Broadcast'];
export const horns=['Taxi','Steam whistle','Duck call','Brass section','Doorbell'];
export const parts={
 motor:'Stock|High speed|High torque',battery:'Stock|Long range|Quick charge',wheels:'Stock|Alloy|Heavy',tires:'Stock|Whitewalls|Knobby',suspension:'Stock|Long travel|Sport',seat:'Stock|Cream|Plum',bars:'Stock|Wide|Narrow',panels:'Stock|Ivory|Graphite',bumper:'Stock|Chrome|Heavy',basket:'Stock|Wicker|Aero pod',lights:'Warm|Amber|Ice',boost:'Stock|Plasma|Twin flame',flag:'None|Team|Checker',underglow:'None|Mint|Pink',spoiler:'None|Street|High wing',exhaust:'None|Short|High'
};
export const looks={face:drivers.map(d=>d.name).join('|'),hair:'Bun|Curls|Spikes|Bob|Braid|Ponytail',glasses:'None|Round|Cat-eye|Shades',hat:'None|Flower|Cowboy|Cap|Helmet|Crown',costume:'Sweater|Track suit|Disco|Bingo|Biker|Cowboy|Astronaut|Luxury|Retro race',jewelry:'None|Pearl drops|Gold hoops',handbag:'None|Chestnut|Cherry',dance:'Double pump|One-hand wave|Disco|Airplane'};
function logo(){
 return '<div class="logo" aria-label="Grandma Grand Prix">'+
 '<div class="wings"><i></i><em>★</em><b>★</b><em>★</em><i></i></div><div class="words"><div data-copy="GRANDMA">GRANDMA</div><div data-copy="GRAND PRIX">GRAND PRIX</div></div><div class="ribbons"><i></i><strong>ϟ</strong><i></i></div></div>'
}
export function home(d){
 const driver=drivers[d.driver];
 return '<div class="top">'+button('career','trophy',d.career?'Career · '+d.points+' pts':'Arcade','chip')+
 '<div>'+round('mute',d.mute?'mute':'sound',d.mute?'Enable sound':'Mute sound')+round('settings','settings','Settings')+round('full','full','Fullscreen')+'</div></div>'+
 '<section class="menu">'+logo()+'<nav>'+
 [['setup','flag','Race'],['cups','trophy','Grand Prix'],['garage','garage','Garage']].map(([a,k,x],i)=>'<button data-act="'+a+'" class="lane '+(i===0?'primary':'')+'"><b>'+icon(k)+'</b><span>'+x+'</span>'+icon('arrow')+'</button>').join('')+
 '</nav></section><div class="driverTag">'+round('prev','left','Previous driver')+'<button data-act="garage" class="driverName">'+esc(d.parts.name||driver.name)+'<small>'+esc(scooters[d.scooter].name)+'</small></button>'+round('next','arrow','Next driver')+'</div>'+
 '<div class="bottom">'+button('records','records','Records')+button('showcase','show','Showcase')+button('help','game','How to play')+'</div>'
}
export const modeInfo={
 race:'Three laps. Take the checkered flag first.',sprint:'One lap to settle the score.',point:'A single run from the start arch to a separate finish.',elimination:'The last racer drops out at each countdown.',team:'Pink versus blue. The team with more finishing points wins.',time:'Solo. Three clean laps against the clock.',clean:'A three-lap shootout with gadgets turned off.',chaos:'Three laps with extra parcels and ramped-up action.',bingo:'Tag rivals with gadgets. Most hits in 60 seconds wins.',cart:'Grab the most parcels in 60 seconds. Fire often to free a slot.',golden:'Hold the coupon the longest. Bump or tag its owner to steal it.',last:'Three hearts each. Survive incoming tags for up to 90 seconds.'
};
export function setup(d,cup){
 const battle=arenas.includes(d.mode)&&!cup,solo=d.mode==='time'&&!cup;
 let a=cup?select('cup','Tournament',choices(d,'cup',cups.map(c=>c[0])),d.cup):
 select('mode','Race format',Object.entries(modes).filter(([k])=>k!=='cup'),d.mode);
 if(cup){
   if(d.cup===5)a+=d.custom.map((k,i)=>select('c.'+i,'Round '+(i+1),courses,k)).join('')+'<div class="row">'+button('plus','','Add round')+button('minus','','Remove round')+'</div>';
   else a+='<p class="hint">'+cups[d.cup].slice(1).map(n=>courses[n]).join('  /  ')+'</p>';
 }else{
   a+='<p class="hint">'+modeInfo[d.mode]+'</p>';
   a+=battle?'<h4>Basket Brawl Arena</h4>':select('track','Course',courses,d.track)
 }
 if(!solo){
  a+=select('players','Local players',[[1,'1 player'],[2,'2 · Split screen']],d.players);
  if(d.players===2)a+=select('driver2','Player 2',choices(d,'driver',drivers),d.driver2)+select('scooter2','P2 scooter',choices(d,'scooter',scooters),d.scooter2);
  a+=select('count','Total racers',Array.from({length:11},(_,i)=>[i+2,i+2+' racers']),d.count)+select('difficulty','Opponents',difficulties,d.difficulty);
  if(cup||!['chaos','clean'].includes(d.mode)&&!battle)a+=select('frequency','Gadgets',[[0,'Off'],[.5,'Sparse'],[1,'Normal'],[1.5,'Frequent'],[2,'Double']],d.frequency)
 }
 a+=toggle('assist','Steering assist',d.assist)+toggle('autoDrift','Auto drift',d.autoDrift);
 const resume=cup&&d.series?button('continue','trophy','Resume round '+(d.series.next+1),'secondary'):'';
 return wrap(title('flag',cup?'Grand Prix':'Race setup',round('help','help','How to play')),a,'<footer>'+resume+button(cup?'beginCup':'begin','flag',cup?'Start cup':'Start race','primary')+'</footer>')+
 '<div class="caption"><b>'+esc(d.parts.name||drivers[d.driver].name)+'</b><small>'+esc(scooters[d.scooter].name)+'  /  '+drivers[d.driver].special+'</small></div>'
}
export function garage(d,tab){
 const driver=drivers[d.driver],scooter=scooters[d.scooter],p=d.parts;
 const colors=(k,l,defaultVal)=>'<label class="field"><span>'+l+'</span><input type="color" data-key="p.'+k+'" value="'+(p[k]||defaultVal)+'"></label>';
 const controls=map=>Object.entries(map).map(([k,s])=>{
   const choicesForPart=choices(d,k,s.split('|'));
   if(map===looks||p[k]==null)choicesForPart.unshift([-1,'Original']);
   return select('p.'+k,k[0].toUpperCase()+k.slice(1),choicesForPart,p[k]??-1);
 }).join('');
 let a='';
 if(tab===0){
  a=select('driver','Racer',choices(d,'driver',drivers),d.driver)+'<h3>'+driver.name+'</h3><p>'+driver.style+' · '+driver.special+'</p><blockquote>“'+esc(d.catchphrase||driver.line)+'”</blockquote>'+textField('p.name','Custom name',p.name,19)+textField('catchphrase','Catchphrase',d.catchphrase,68);
 }else if(tab===1){
  a=select('scooter','Scooter',choices(d,'scooter',scooters),d.scooter)+'<p>'+scooter.style+'</p>'+colors('paint','Body paint','#e62b36')+select('horn','Horn',choices(d,'horn',horns),d.horn)
 }else if(tab===2)a=controls(parts);
 else a=controls(looks)+colors('hairColor','Hair color','#f8e8d9')+colors('outfit','Outfit color','#ed253e')+colors('shoes','Shoe color','#fcf1dc');
 if(tab!==3)a+='<div class="ratings">'+Object.entries(stats(d.driver,d.scooter,p)).map(([k,v])=>'<div>'+({capacity:'Slots',accel:'Acceleration',brake:'Braking'}[k]||k)+' <b>'+v+'</b><i style="--s:'+v*(k==='capacity'?33:10)+'%"></i></div>').join('')+'</div>';
 return wrap(title('garage','Garage',button('resetParts','','Stock','mini'))+tabs(['Racer','Scooter','Parts','Style'],tab),a,'<footer>'+button('home','arrow','Done','primary')+'</footer>')+'<div class="caption small">Drag to orbit  ·  Scroll to zoom '+button('zoom','camera','Close-up','mini')+'</div>'
}
export function settings(d,tab,controls){
 let a='';
 if(!tab){
  a=select('quality','Graphics',['Low','Balanced','High','Ultra','Photography'],d.quality)+select('renderer','Renderer',['Auto','WebGPU','WebGL 2'].map(s=>[s,s]),d.renderer)+
  '<p class="hint">Using '+backend+'. Renderer and anti-aliasing changes apply on reload.</p>'+toggle('adaptive','Adaptive resolution',d.adaptive)+toggle('blur',backend==='WebGL 2'?'Motion blur and trails':'Speed trails',d.blur)+select('camera','View',viewNames,d.camera)+toggle('assist','Steering assist',d.assist)+toggle('autoDrift','Auto drift',d.autoDrift)
 }else if(tab===1){
  a=toggle('mute','Mute all',d.mute)+toggle('voice','Spoken reactions',d.voice)+['engine','environment','character','effects','music'].map(k=>'<label class="field"><span>'+k+'</span><input type="range" min="0" max="1" step=".01" value="'+d[k]+'" data-key="'+k+'"></label>').join('')+
    '<label class="field"><span>Your music</span><input type="file" accept="audio/*" id="music"></label>'+button('stopMusic','','Clear music','mini')+'<p class="hint">Tracks play from your device for this session. Speech uses available browser voices.</p>'
 }else{
  const i=tab-2;a='<p class="hint">Choose an action, then press its new key. Shared keys swap within the same player.</p>'+Object.entries(controls.map(i)).map(([key,code])=>'<div class="field"><span>'+actionNames[key]+'</span>'+button('bind-'+i+'-'+key,'',controls.pin?.[1]===key?'Press key…':label(code),'key')+'</div>').join('')+button('defaults','','Reset both layouts','mini')
 }
 return wrap(title('settings','Settings')+tabs(['Video','Sound','Keys 1','Keys 2'],tab),a,'<footer>'+button('back','arrow','Done','primary')+'</footer>')
}
export function records(d,tab){
 const group=['Standard','Assisted','Chaos'],r=d.records[group[tab]]||blank();
 const rows={Races:r.runs,Wins:r.wins,Podiums:r.podiums,Championships:r.championships,'Best streak':r.bestStreak,'Top speed':Math.round(r.topSpeed*3.6)+' km/h','Drift distance':Math.round(r.drift)+' m','Gadget hits':r.hits,Parcels:r.parcels,'Shortcuts found':r.shortcuts.length,'Favorite racer':r.favoriteDriver||'—','Favorite scooter':r.favoriteScooter||'—'};
 const a=Object.entries(rows).map(([k,v])=>'<div class="field">'+k+'<b>'+v+'</b></div>').join('')+'<h4>Best times</h4>'+
 Object.entries(r.lap).map(([k,v])=>'<p>'+courses[k]+' · Lap <b>'+clock(v)+'</b></p>').join('')+
 Object.entries(r.times).map(([k,v])=>{const [i,m]=k.split('-');return '<p>'+courses[i]+' · '+modes[m]+' <b>'+clock(v)+'</b></p>'}).join('')+'<h4>Career · '+d.points+' pts</h4><p>'+d.medals.join(' / ')+'</p>';
 return wrap(title('records','Records')+tabs(group,tab),a)
}
export function help(tab,controls){
 const primary=controls.map(0),second=controls.map(1);
 const a=tab===0?'<p>Accelerate on the last countdown light for a flying start. Steer into a corner and hold drift. Release after the first, second or third spark to boost.</p><p>Take the mint chevrons for a shortcut. Red ramps launch you. Collect purple parcels, then fire a gadget. Hold rear view to aim eligible gadgets behind you.</p><p class="hint">Arcade has the full roster. Switch to Career to earn unlocks. Race records are saved on this device.</p><div class="keys"><b>Action</b><b>P1</b><b>P2</b>'+Object.keys(primary).map(k=>'<span>'+actionNames[k]+'</span><kbd>'+label(primary[k])+'</kbd><kbd>'+label(second[k])+'</kbd>').join('')+'</div><p>Gamepad · left stick to steer, triggers to drive, LB drift, RB boost, X fire, Y switch, Start pause. A single pad controls player two in split screen.</p>':
 tab===1?gadgets.map((g,i)=>'<h4>'+digits(i+1)+' · '+g.name+'</h4><p>'+g.description+'</p>').join(''):'<h4>Career</h4><p>Earn points by finishing, drifting, using gadgets, finding shortcuts and winning. The first six racers and four scooters are ready. Every 45 points unlocks another group. Everything opens by 180.</p><h4>Grand Prix</h4><p>Score 15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1 or 0 for places 1–12. Tied leaders share the title. Your cup saves between rounds.</p><h4>Records</h4><p>Sunday Drive, steering assistance or auto drift counts as assisted. Wild difficulty, extra parcels and Maximum chaos go in Chaos. The other results count as Standard.</p>';
 return wrap(title('game','How to play')+tabs(['Driving','Gadgets','Career'],tab),a)
}
export function show(i){
 const [d,s,venue,move]=reel[i];
 return '<div class="top">'+button('back','back','Showcase','chip')+button('watch','replay','Watch full race','chip')+'</div><div class="reel">'+round('reelPrev','left','Previous build')+'<div><small>'+digits(i+1)+' / 07 · '+courses[venue]+'</small><h2>'+drivers[d].name+'</h2><small>'+scooters[s].name+' · '+move+'</small></div>'+round('reelNext','arrow','Next build')+'</div>'
}
