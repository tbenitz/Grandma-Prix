import {drivers,gadgets} from './raceData.js';
import {points} from './race.js';
import {courses,cups,modes} from './track.js';
import {label} from './controls.js';
import {icon,ordinal,button,round,clock,esc} from './ui.js';
const color=['#ffdd2d','#55ffff','#ff678d','#a4ff59','#fab86f','#d99fff','#f67d4d','#93aaff'];
const set=(o,s)=>{if(o.textContent!==String(s))o.textContent=s};
function map(track){
 const path=Array.from({length:150},(_,i)=>track.at(i*track.length/150));
 const xs=path.map(p=>p.x),zs=path.map(p=>p.z),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
 const scale=Math.min(189/(Math.max(...xs)-cx+track.width+2),140/(Math.max(...zs)-cz+track.width+2));
 const pos=p=>[214+(p.x-cx)*scale,160+(p.z-cz)*scale];
 const line=new Path2D();for(const p of path)line.lineTo(...pos(p));line.closePath();
 return (canvas,rs,id,race)=>{
   const ctx=canvas.getContext('2d');ctx.clearRect(0,0,428,320);ctx.lineJoin='round';
   ctx.lineWidth=21;ctx.strokeStyle='#191633d9';ctx.stroke(line);ctx.lineWidth=7;ctx.strokeStyle='#fff9e7';ctx.stroke(line);
   function dot(p,c,r){ctx.fillStyle=c;ctx.strokeStyle='#17152c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(...pos(p),r,0,7);ctx.fill();ctx.stroke()}
   dot(track.at(race.finishS),'#fff',10);
   for(const r of rs)if(!r.out&&r.id!==id)dot(track.at(r.s,r.x),race.mode==='team'?r.team?'#fa3154':'#29cbff':color[(r.id+1)%8],10);
   if(race.mode==='golden'){const p=race.carrier<0?race.coupon:rs[race.carrier];dot(track.at(p.s,p.x),'#ffb430',19)}
   const me=rs[id];dot(track.at(me.s,me.x),'#ffdc2d',17);
 };
}
function hudHTML(i,n){
 return '<article style="height:'+100/n+'%;top:'+i*100/n+'%">'+
 '<div class="streaks"></div><div class="confuse"><i>50% OFF</i><i>2 FOR 1</i><i>FREE TEA</i></div><div class="position"><b></b><span></span></div>'+
 '<div class="timing"><strong></strong><small></small></div><div class="call"></div><div class="cut"></div><div class="danger">▲ Incoming gadget</div><div class="closeBy"></div>'+
 '<div class="slot"><b></b><span></span></div><div class="boost"><b></b> km/h <span></span><div><i></i></div><em></em></div><canvas class="map" width="428" height="320"></canvas>'+
 '<div class="count"></div><div class="launch"></div></article>'
}
function call(e,race,r){
 const n=gadgets[e.item]?.name;
 return ({pass:'Up to '+ordinal(r.rank)+'!',lap:r.lap===race.laps?'Final lap!':'Lap '+r.lap,hit:n?'Hit by '+n:'Bumper to bumper!',block:'Blocked!',cut:'Shortcut!',drift:'Drift '+e.item,boost:'Boost!',horn:!r.id&&race.config.catchphrase||drivers[r.driver].line,coupon:'Coupon secured!',casserole:n+' coming up!',clear:'Clean sweep!',use:n})[e.type]
}
export function makeHUD(ui,race,ctl,demo){
 ui.innerHTML='<section id="hud" class="'+(race.nPlayers===2?'split':'')+'">'+Array.from({length:race.nPlayers},(_,i)=>hudHTML(i,race.nPlayers)).join('')+
 '<div class="raceButtons">'+(demo?button('home','back','Exit demo','mini'):round('pause','pause','Pause'))+'</div>'+
 (race.nPlayers===1&&!demo?'<div class="touch">'+Object.entries({left:'◀',right:'▶',drift:'Drift',item:'Fire',boost:'Boost',brake:'Brake',gas:'Go'}).map(([k,x])=>'<button data-touch="'+k+'">'+x+'</button>').join('')+'</div>':'')+'</section>';
 const drawMap=map(race.track);
 const panels=Array.from(ui.querySelectorAll('article')).map((root,i)=>{
   const q=k=>root.querySelector('.'+k);
   return {root,pos:q('position'),time:q('timing'),slot:q('slot'),boost:q('boost'),map:q('map'),count:q('count'),launch:q('launch'),cut:q('cut'),call:q('call'),danger:q('danger'),streaks:q('streaks'),confuse:q('confuse'),near:q('closeBy'),until:-5,binding:ctl.map(i)}
 });
 let lastMap=-4;
 return (events)=>{
   const t=race.time;
   panels.forEach((p,i)=>{
     const r=race.racers[i],a=r.items;
     for(const e of events)if(e.id===i){
       const note=call(e,race,r);
       if(note&&t>0&&(t>p.until||!['pass','drift','boost'].includes(e.type))){
        p.until=t+(e.type==='horn'?2.5:1.14);set(p.call,note)
       }
     }
     set(p.pos.firstChild,race.battle?race.mode==='golden'?Math.floor(r.score)+'s':r.score:ordinal(r.rank));
     set(p.pos.lastChild,race.battle?({golden:'Held',bingo:'Tags',last:'Hearts',cart:'Parcels'}[race.mode]):' / '+race.racers.length);
     const title=race.battle?modes[race.mode]:race.mode==='point'?Math.max(0,Math.ceil(race.distance-r.s))+' m':race.mode==='team'?'Lap '+r.lap+' · '+(r.team?'Pink':'Blue')+' '+race.teamScores[r.team]+'–'+race.teamScores[1-r.team]:race.mode==='elimination'?'Cut in '+Math.ceil(race.nextElim)+'s':'Lap '+r.lap+' / '+race.laps;
     set(p.time.firstChild,(race.nPlayers>1?'P'+(i+1)+'  ·  ':'')+title);
     set(p.time.lastChild,clock(race.battle?race.limit-Math.max(0,t):r.finish||t));
     p.slot.hidden=!race.frequency;
     const rolling=r.grab>.14&&a.length;
     set(p.slot.firstChild,rolling?'?':a.length?label(p.binding.item):'—');
     set(p.slot.lastChild,rolling?'Unwrapping…':a.length?gadgets[a[0]].name+(a.length>1?'  +'+(a.length-1):''):'Empty');
     p.slot.classList.toggle('ready',!!a.length);
     set(p.boost.firstChild,Math.round(Math.abs(r.speed)*3.6));set(p.boost.querySelector('span'),r.tier?'Drift '+r.tier:label(p.binding.boost)+' ϟ');
     p.boost.querySelector('i').style.width=r.energy*100+'%';
     p.boost.classList.toggle('charged',r.energy>=.25);
     const fx=Object.keys(r.fx).find(k=>r.fx[k]>0);
     set(p.boost.querySelector('em'),fx?gadgets[fx].name:'');
     const countdown=t<0?Math.ceil(-t):t<.69?'Go!':'';
     set(p.count,r.out?'Out!':r.finish?'Finish!':countdown);
     set(p.launch,t<0?(t< -1?(demo?'Exhibition · ':'')+(race.battle?modes[race.mode]:courses[race.track.id])+'  /  '+(!i&&race.config.parts?.name||drivers[r.driver].name):demo?'Flying start!':'Press '+label(p.binding.gas)+' now for boost'):t<4&&!r.speed&&!demo?label(p.binding.gas)+' to accelerate':'');
     p.call.hidden=t>p.until||!!countdown||r.out||!!r.finish;
     const cut=r.cutHint;
     set(p.cut,cut?(cut.side<0?'◀ ':'')+'Shortcut · '+Math.ceil(cut.distance)+' m'+(cut.side>0?' ▶':''):'');
     p.danger.hidden=!r.threat;
     p.confuse.hidden=!(r.fx[6]>0);p.streaks.hidden=!r.boost||!race.config.blur;
     const near=race.racers.filter(o=>o!==r&&!o.out&&Math.abs(race.delta(o.s,r.s))<2.2);
     set(p.near,t<.5?'':(near.some(o=>o.x<r.x)?'◀':'')+(near.some(o=>o.x>r.x)?' ▶':''));
     if(t-lastMap>.06)drawMap(p.map,race.racers,i,race)
   });
   if(t-lastMap>.06)lastMap=t;
 }
}
export function standings(race,d,result,series,demo,tab){
 const cup=race.mode==='cup',isSeries=tab===1&&cup;
 const r=race.racers[0];
 const rs=isSeries?[...race.ranking].sort((a,b)=>series.scores[b.id]-series.scores[a.id]):race.ranking;
 const place=rs.findIndex(o=>o.id===0)+1;
 const heading=isSeries?(result.champion?'Cup champion!':ordinal(place)+' in cup'):demo?'Exhibition':result.champion?'Cup champions!':result.win?'Victory!':race.mode==='time'?'Time trial':r.out?'Eliminated':ordinal(r.rank)+' place';
 const line=cup?cups[series.cup][0]+' · '+series.next+' / '+series.tracks.length:race.mode==='team'?'Blue '+race.teamScores[0]+' · Pink '+race.teamScores[1]:race.battle?modes[race.mode]:courses[d.track];
 return '<section class="results"><small>'+line+'</small><h2>'+heading+'</h2>'+
 (cup?'<div class="tabs">'+button('result-0','','Race',!tab?'selected':'')+button('result-1','','Cup points',tab?'selected':'')+'</div>':'')+
 '<div class="scroll">'+rs.map((o,i)=>'<div class="resultRow '+(o.human?'human':'')+'"><strong>'+(i+1)+'</strong><span>'+esc(!o.id&&!demo&&d.parts.name||drivers[o.driver].name)+'</span><b>'+(isSeries?series.scores[o.id]+' pts':o.out?'Out':race.battle?o.score.toFixed(race.mode==='golden'?1:0):o.finish?clock(o.finish):'Survived')+'</b>'+(cup&&!isSeries?'<i>+'+points(o.rank)+'</i>':'')+'</div>').join('')+'</div>'+
 (demo?'':('<div class="earned">+'+result.reward+' pts · '+(result.added.join(' / ')||result.group)+'</div>'))+
 '<div class="row">'+button('home','','Home')+button('replay','replay','Replay')+'</div>'+
 button(cup&&!result.final?'continue':demo?'setup':'again','flag',cup&&!result.final?'Next round':demo?'Race now':'Race again','wide primary')+'</section>'
}
