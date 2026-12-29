// Run with node --test tests/race.test.js. No DOM, GPU or artificial race results.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Race,points} from '../src/race.js'
import {drivers,scooters,gadgets,stats} from '../src/raceData.js'
import {activate,updateShots,updateGadgets} from '../src/raceGadgets.js'
import {arenas,makeTrack,modes} from '../src/track.js'
import {paths} from '../src/coursePaths.js'

const dt=1/60
const market=makeTrack(0)
function run(race,inputs=[null,null],seconds=150){
  for(let i=0;i<seconds*60&&!race.over;i++)race.step(dt,inputs)
  return race
}
function lab(dist=8){
  const race=new Race(market,{players:2,count:2,seed:12})
  race.time=0
  const [a,b]=race.racers
  a.s=0;b.s=dist;a.x=b.x=0
  return {race,a,b}
}
function cast(id,d){
  const {race,a,b}=lab(d)
  activate(race,a,id)
  return {race,a,b}
}
test('roster, loadouts and per-vehicle handling are varied',()=>{
  assert.equal(drivers.length,16)
  assert.equal(scooters.length,15)
  assert.equal(gadgets.length,30)
  assert.equal(new Set(scooters.map(s=>s.ratings.join())).size,15)
  assert.ok(stats(0,0).speed>stats(1,0).speed)
  assert.ok(stats(0,0,{motor:2}).accel>stats(0,0).accel)
  assert.ok(stats(0,0,{tires:2}).traction>stats(0,0).traction)
  assert.equal(stats(0,0,{basket:1}).capacity,3)
})
test('all competitors physically complete a clean three-lap supermarket race',()=>{
  const race=new Race(market,{seed:65,fastFinish:false})
  let prior=race.racers.map(r=>r.s)
  for(let i=0;i<60*135&&!race.over;i++){
    race.step(dt,[null])
    for(const r of race.racers){
      assert.ok(Math.abs(prior[r.id]-r.s)<.89,'position advanced more than possible in one frame')
      prior[r.id]=r.s
      assert.ok(Number.isFinite(r.x+r.y+r.yaw+r.speed))
    }
  }
  assert.equal(race.over,true)
  assert.equal(race.events.filter(e=>e.type==='go').length,1)
  assert.equal(race.events.filter(e=>e.type==='finish').length,8)
  for(const [i,r] of race.ranking.entries()){
    assert.equal(r.rank,i+1)
    assert.equal(r.lapTimes.length,3)
    assert.ok(Math.abs(r.lapTimes.reduce((x,y)=>x+y)-r.finish)<1e-6)
    assert.ok(r.finish>0 && (i===0 || r.finish>=race.ranking[i-1].finish))
  }
  for(const type of ['pickup','use','boost','jump','land','hit','lap','cut','drift'])assert.ok(race.events.some(e=>e.type===type),type)
})
test('all race formats terminate with valid rankings and appropriate scoring',()=>{
  for(const mode of Object.keys(modes)){
    const battle=arenas.includes(mode)
    const race=run(new Race(makeTrack(1,battle),{seed:4,mode,players:2,count:mode==='chaos'?12:5}))
    assert.equal(race.over,true,mode)
    assert.deepEqual(race.ranking.map(r=>r.rank),race.racers.map((_,i)=>i+1))
    if(['time','clean'].includes(mode))assert.equal(race.pickups.length,0)
    if(mode==='time')assert.equal(race.racers.length,1)
    if(mode==='point')assert.ok(race.ranking[0].s<race.track.length)
    if(mode==='elimination')assert.ok(race.racers.some(r=>r.out))
    if(mode==='team')for(let t=0;t<2;t++)assert.equal(race.teamScores[t],race.racers.filter(r=>r.team===t).reduce((v,r)=>v+points(r.rank),0))
    if(mode==='bingo')for(const r of race.racers)assert.equal(r.hits,r.score)
    if(mode==='cart')for(const r of race.racers)assert.equal(r.collected,r.score)
    if(mode==='golden')assert.ok(race.ranking[0].score>0)
    if(mode==='last')assert.ok(race.ranking.some(r=>r.out))
  }
})
test('all tracks support ordinary keyboard acceleration from start to finish',()=>{
  for(const id of paths.keys()){
    const race=run(new Race(makeTrack(id),{mode:'time',seed:1}),[{gas:1,steer:0}])
    assert.equal(race.over,true,'course '+id)
    assert.equal(race.racers[0].lapTimes.length,3)
  }
})
test('boost timing, item switching, reverse, braking and recovery are input-driven',()=>{
  const race=new Race(market,{players:2,count:2,seed:3})
  run(race,[{},{}],2.4)
  run(race,[{gas:1},{}],1.1)
  const [a,b]=race.racers
  assert.ok(a.turbo>0&&a.speed>b.speed)
  a.items=[8,4]
  run(race,[{switch:true},{brake:1}],.25)
  assert.deepEqual(a.items,[4,8])
  assert.ok(b.speed<0)
  run(race,[{item:true,steer:1},{}],.5)
  assert.deepEqual(a.items,[8])
  assert.ok(a.x>0)
  race.step(dt,[{reset:true},{}])
  assert.ok(Math.abs(a.x)<.1)
})
test('rolling, homing, dropped and area gadgets hit through collision geometry',()=>{
  for(const [id,dist] of [[0,8],[1,9],[2,-2.2],[3,5],[4,4],[5,9],[6,9],[10,9],[11,9],[15,15],[17,-2.2],[20,9],[27,-2.2]]){
    const {race,a,b}=cast(id,dist)
    for(let i=0;i<60;i++)updateShots(race,dt)
    assert.equal(a.hits,1,gadgets[id].name)
    assert.ok(race.events.some(e=>e.type==='hit'&&e.item===id&&e.id===b.id))
  }
  const miss=cast(0,8)
  miss.b.x=4
  for(let i=0;i<60;i++)updateShots(miss.race,dt)
  assert.equal(miss.a.hits,0)
  const chicken=cast(14,29)
  for(let i=0;i<34;i++)updateShots(chicken.race,dt)
  assert.ok(chicken.race.shots[0].vy>0,'chicken bounces')
})
test('shields, decoys and fields counter incoming effects',()=>{
  for(const defense of [7,9,12,29]){
    const {race,a,b}=lab(13)
    activate(race,b,defense)
    activate(race,a,1)
    for(let i=0;i<60;i++)updateShots(race,dt)
    assert.equal(a.hits,0)
    assert.ok(race.events.some(e=>e.type==='block'),gadgets[defense].name)
  }
  const {race,a}=cast(21)
  a.s=race.obstacles[0].s;a.x=race.obstacles[0].x
  race.terrain(a,dt,a.s)
  assert.equal(a.hit,0)
})
test('support items affect inventory, handling, energy, hazards and airborne travel',()=>{
  assert.ok(cast(8).a.turbo>2)
  const vacuum=cast(13)
  vacuum.race.pickups[0].s=7
  run(vacuum.race,[{},{}],.6)
  assert.ok(vacuum.a.collected>=1)
  const glider=cast(16),spring=cast(25)
  activate(glider.race,glider.a,25)
  for(const item of [glider,spring])run(item.race,[{},{}],.45)
  assert.ok(glider.a.y>spring.a.y&&spring.a.y>.65)
  const casserole=cast(18)
  for(let i=0;i<64;i++)updateGadgets(casserole.race,casserole.a,dt)
  assert.ok(casserole.race.events.some(e=>e.type==='use'&&[4,7,8].includes(e.item)))
  const battery=cast(19)
  run(battery.race,[{gas:1},{}],.4)
  assert.ok(battery.a.energy>.43)
  assert.equal(cast(22).a.items.length,3)
  for(const id of [23,24]){
    const {a,race}=cast(id)
    run(race,[{},{}],.5)
    assert.ok(id===23?a.scale<.7:a.scale>1.3)
  }
  const duster=lab()
  duster.a.s=duster.race.obstacles[0].s-5
  activate(duster.race,duster.a,26)
  assert.ok(duster.race.obstacles[0].cool>0)
  const grapple=cast(28)
  assert.ok(grapple.a.nextCut)
  grapple.a.s=grapple.a.nextCut.s-27
  run(grapple.race,[{gas:1},{}],3.5)
  assert.ok(grapple.a.cuts.length>0)
})

test('finishers clear the timing line without changing recorded results',()=>{
  const {race,a,b}=lab()
  a.s=race.distance-.04;a.speed=19;a.lap=3
  b.s=race.distance-12;b.speed=14;b.lap=3
  a.fx[29]=10;a.turbo=1.6
  race.step(dt,[{gas:1},{gas:1}])
  const time=a.finish
  run(race,[{gas:1},{gas:1}],1.6)
  assert.equal(a.finish,time)
  assert.ok(a.s>race.distance+6)
  assert.ok(!a.boost&&!a.fx[29])
  assert.equal(a.rank,1)
})
test('Cart Showdown requires movement and Last Scooter prevents double knockouts',()=>{
  const ring=makeTrack(0,true)
  const race=new Race(ring,{mode:'cart',count:2,players:2,seed:5})
  const r=race.racers[0],p=race.pickups[0]
  race.time=1;r.s=p.s;r.x=p.x;r.items=[]
  run(race,[{},{}],.2)
  assert.equal(r.score,1)
  r.items=[]
  run(race,[{},{}],2)
  assert.equal(r.score,1)
  const duel=new Race(ring,{mode:'last',count:2,players:2,seed:5})
  const [a,b]=duel.racers
  duel.time=1;a.hp=b.hp=1;a.x=b.x=0;a.s=0;b.s=5
  activate(duel,b,2);activate(duel,a,4)
  a.s=b.s-2.25
  updateShots(duel,dt)
  assert.equal(duel.racers.filter(r=>!r.out).length,1)
})
test('both players retain independent taps, manual boost duration and reverse aim',()=>{
  const {a,b,race}=lab()
  a.items=[0,5];b.items=[1,5];a.turbo=2.5
  const held=[{gas:true,boost:true,item:true,steer:-1},{gas:true,item:true,rear:true,steer:1}]
  race.step(dt,held)
  assert.ok(a.turbo>2.5)
  assert.ok(race.shots[0].vs>0&&race.shots[1].vs<0)
  assert.ok(a.steer<0&&b.steer>0)
  run(race,held,.48)
  assert.equal(a.used,1);assert.equal(b.used,1)
})
