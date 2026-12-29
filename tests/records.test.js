import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,tally,groupFor,cost} from '../src/save.js';
import {makeTrack} from '../src/track.js';
import {Race,points} from '../src/race.js';
function race(mode='race',track=0,grid){
 const r=new Race(makeTrack(track),{mode,grid,seed:42});
 for(let i=0;i<9000&&!r.over;i++)r.step(1/60,[null]);
 assert.ok(r.over);
 return r;
}
test('saving a championship round preserves the driver roster and adds measured points',()=>{
 const d=structuredClone(defaults);
 d.series={scores:{},next:0,tracks:[0,8,13]};
 let expected=0;
 for(const [i,id] of d.series.tracks.entries()){
  const r=race('cup',id,d.series.grid), roster=r.racers.map(({driver,scooter})=>({driver,scooter}));
  if(i)assert.deepEqual(roster,d.series.grid);
  const result=tally(d,r);expected+=points(r.racers[0].rank);
  assert.equal(d.series.scores[0],expected);
  assert.equal(result.final,i===2);
  assert.equal(d.series.next,i+1);
  assert.equal(d.records.Assisted.runs,i+1);
  assert.equal(d.records.Assisted.times[id+'-cup'],r.racers[0].finish);
  d.series=structuredClone(d.series)
 }
 assert.ok(d.points>=105);
 assert.equal(d.records.Assisted.favoriteDriver,'Turbo Betty')
});
test('separate record groups, new slots, no solo wins',()=>{
 const d=structuredClone(defaults);
 assert.equal(groupFor({...d,assist:false}),'Standard');
 assert.equal(groupFor({...d,frequency:2}),'Chaos');
 assert.equal([0,1,2,3,4,5,6].filter(i=>!cost('driver',i)).length,6);
 assert.equal(Array.from({length:15},(_,i)=>cost('scooter',i)).filter(v=>v===0).length,4);
 const r=race('time');tally(d,r);
 assert.equal(d.records.Assisted.wins,0);
 assert.equal(d.records.Assisted.podiums,0);
 assert.equal(d.records.Assisted.lap[0],Math.min(...r.racers[0].lapTimes));
 assert.deepEqual(defaults.records,{})
})
