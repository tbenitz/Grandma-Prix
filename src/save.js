import {points} from './race.js';
import {drivers,scooters} from './raceData.js';
export const defaults={
 career:false,driver:0,scooter:0,parts:{},driver2:1,scooter2:1,parts2:{},assist:true,autoDrift:false,
 count:8,players:1,mode:'race',difficulty:1,frequency:1,track:0,cup:0,custom:[0,1,2],
 quality:1,renderer:'Auto',blur:false,adaptive:true,engine:.52,environment:.36,character:.57,effects:.59,music:.4,voice:false,mute:false,horn:0,
 camera:0,keys:[{},{}],points:0,records:{},series:null,medals:[]
};
const dbName='GrandmaGrandPrix';
let db;
export async function load(){
 try{
  const req=indexedDB.open(dbName,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('garage');
  db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=req.onblocked=reject});
  const get=db.transaction('garage').objectStore('garage').get('player');
  const data=await new Promise((resolve,reject)=>{get.onsuccess=()=>resolve(get.result);get.onerror=reject});
  return {...structuredClone(defaults),...data};
 }catch(e){console.warn('Local records unavailable',e);db=null;return structuredClone(defaults)}
}
export function save(data){
 if(!db)return false;
 try{
  const tx=db.transaction('garage','readwrite');
  tx.objectStore('garage').put(data,'player');
  tx.onabort=()=>window.dispatchEvent(new Event('savefailed'));
  return true;
 }catch(e){return false}
}
export const best=(table,key,val)=>table[key]=Math.min(table[key]??Infinity,val);
function inc(table,key,val=1){table[key]=(table[key]||0)+val}
function favorite(table,items){const k=Object.entries(table).sort((a,b)=>b[1]-a[1])[0];return k?items[+k[0]].name:'—'}
export function blank(){return {runs:0,wins:0,podiums:0,championships:0,topSpeed:0,drift:0,hits:0,parcels:0,streak:0,bestStreak:0,shortcuts:[],drivers:{},machines:{},lap:{},times:{}}}
export function groupFor(cfg){
 return cfg.mode==='chaos'||cfg.difficulty===4||cfg.frequency>1?'Chaos':cfg.assist||cfg.autoDrift||cfg.difficulty===0?'Assisted':'Standard'
}
export function tally(data,race){
 const r=race.racers[0],win=race.mode==='team'?race.teamScores[0]>race.teamScores[1]:r.rank===1&&race.racers.length>1&&!r.out;
 const group=groupFor(race.config),record=data.records[group]??=blank();
 record.runs++;
 if(win)record.wins++;
 if(!r.out&&r.rank<=3&&race.racers.length>1)record.podiums++;
 record.streak=win?record.streak+1:0;record.bestStreak=Math.max(record.bestStreak,record.streak);
 record.topSpeed=Math.max(record.topSpeed,r.topSpeed);record.drift+=r.driftDistance;
 record.hits+=r.hits;record.parcels+=r.collected;
 inc(record.drivers,r.driver);inc(record.machines,r.scooter);
 record.favoriteDriver=favorite(record.drivers,drivers);record.favoriteScooter=favorite(record.machines,scooters);
 const id=race.track.id;
 const newCuts=r.cuts.map(k=>id+'-'+k).filter(k=>!record.shortcuts.includes(k));
 record.shortcuts.push(...newCuts);
 const key=id+'-'+race.mode;
 if(r.finish>0&&!race.battle)best(record.times,key,r.finish);
 if(r.lapTimes.length&&!race.battle&&race.mode!=='point')best(record.lap,id,Math.min(...r.lapTimes));
 let champion=false,final=false;
 if(race.mode==='cup'&&data.series){
   const series=data.series;
   series.grid=race.racers.map(a=>({driver:a.driver,scooter:a.scooter}));
   for(const a of race.racers)inc(series.scores,a.id,points(a.rank));
   series.next++;final=series.next>=series.tracks.length;
   champion=final&&series.scores[0]===Math.max(...Object.values(series.scores));
   if(champion)record.championships++
 }
 const added=[];
 for(const [title,won] of [['First flag',win],['Perfect ten',r.hits>=10],['Sideways star',r.driftDistance>100],['All the deals',r.cuts.length===3],['Speed shopper',r.topSpeed>30],['Cup queen',champion]]){
  if(won&&!data.medals.includes(title)){data.medals.push(title);added.push(title)}
 }
 const reward=35+(win?30:0)+(champion?65:0)+Math.min(25,Math.floor(r.driftDistance/6))+Math.min(20,r.used*2)+newCuts.length*8+added.length*12+(race.mode==='time'?15:0);
 data.points+=reward;
 return {group,win,champion,final,reward,added}
}
export function cost(type,id){
 if(type==='driver')return id<6?0:Math.ceil((id-5)/3)*45;
 if(type==='scooter')return id<4?0:Math.ceil((id-3)/3)*45;
 if(type==='cup')return [0,40,75,100,160,0][id];
 if(type==='horn'||type==='dance')return id<=1?0:65;
 if(type==='costume')return id<=2?0:85;
 return ['motor','battery','tires','panels','underglow'].includes(type)&&id===2?55:0
}
