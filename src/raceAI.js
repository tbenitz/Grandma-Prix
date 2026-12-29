// Drivers plan a lateral line through the next second of road. Their inputs go
// through the same tyres, steering lag, equipment and impact response as P1.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const abs=Math.abs
const defensive=new Set([7,9,12,21,29])
const support=new Set([8,13,16,19,22,23,24,25,26,28])
const aimed=new Set([0,1,5,6,10,11,14,15,20])
const guided=new Set([1,6,11,20])

// On a short loop the closest target can be behind the steering column. Turn
// around to fire, and line up a shot instead of spending it on an empty lane.
function battleTarget(race,r){
  if(!race.battle||race.mode==='cart')return null
  let best=null, merit=Infinity
  for(const b of race.racers){
    if(!race.enemy(r,b))continue
    const ds=race.delta(b.s,r.s),dx=b.x-r.x
    const score=Math.abs(ds)+Math.abs(dx)*1.1-(b.id===race.carrier?18:0)
    if(score<merit){best={b,ds,dx};merit=score}
  }
  return best
}

function planLine(race,r){
  const t=race.track,skill=race.skill,style=r.style,v=Math.max(r.speed,9)
  const delta=(s)=>race.delta(s,r.s)
  const bend=t.curve(r.s+v*.59),ahead=t.curve(r.s+v*1.2)
  const apex=clamp(bend*62-ahead*14,-3.55,3.55)
  const weave=Math.sin(race.time*1.66+style.phase)*(4-skill)*.49
  let lane=(style.line*.36+apex+weave)
  let target=0,reachable=0
  // Optional line through a bonus aisle. Commit once for the whole approach.
  for(const [i,cut] of t.cuts.entries()){
    const d=delta(cut.s)
    if(d>v*1.6||d< -cut.len)continue
    const key=i+3*r.lap
    if(r.plan!==key){
      r.plan=key
      r.goCut=race.rand()<.07+skill*.135+(style.risk?.29:0)+(r.driver===10?.31:0)
    }
    if(r.goCut){
      const exit=d<8-cut.len
      lane=cut.side*(exit?3.55:d>3?5.35:8.65)
      return lane
    }
  }
  if(race.mode==='golden'&&race.carrier!==r.id){
    const goal=race.carrier===-1?race.coupon:race.racers[race.carrier]
    if(delta(goal.s)>-2&&delta(goal.s)<32)return goal.x
  }
  const lock=battleTarget(race,r)
  if(lock&&aimed.has(r.items[0])&&abs(lock.ds)<30&&race.carrier!==r.id)
    return clamp(lock.b.x+lock.b.vx*.14,-5.35,5.35)
  if(r.items.length<r.stat.capacity){
    for(const p of race.pickups){
      const d=delta(p.s)
      if(p.cool||d<.2||d>v*.9+3||abs(p.x-r.x)>d*.62+1.3)continue
      const merit=19-d-abs(p.x-r.x)-abs(p.x-lane)*.7
      if(merit>reachable){target=p.x;reachable=merit}
    }
  }
  if(reachable>0)lane=target
  // Evaluate a handful of feasible paths, predicting moving obstacles.
  const costs=[]
  for(const o of race.obstacles){
    const d=delta(o.s)
    if(o.cool||d<-.3||d>v*(.48+skill*.12))continue
    costs.push([o.x+clamp(o.vx||0,-4,4)*d/v,d,o.radius+1,8+skill*2])
  }
  for(const p of race.shots){
    const d=delta(p.s)
    if(p.owner!==r.id&&d>0&&d<v*.77)costs.push([p.x,d,1.95,6+skill*1.45])
  }
  for(const b of race.racers){
    if(b===r||b.out||b.finish)continue
    const d=delta(b.s)
    if(d<0||d>3+Math.max(0,r.speed-b.speed)*1.25)continue
    costs.push([b.x+clamp(b.vx*.18,-1.4,1.4),d,1.8,style.risk?5:8])
  }
  lane=clamp(lane,-5.35,5.35)
  if(!costs.length)return lane
  let best=Infinity,result=lane
  for(let candidate=-5.15;candidate<5.2;candidate+=.86){
    let cost=abs(lane-candidate)*.69+abs(r.x-candidate)*.35
    for(const [x,d,w,severity] of costs){
      const pred=r.x+(candidate-r.x)*clamp((d+1)/v*3,.24,1)
      cost+=Math.max(0,w-abs(x-pred))*severity
    }
    if(cost<best){best=cost;result=candidate}
  }
  return result
}

export function driveAI(race,r,dt){
  const now=race.time,style=r.style,skill=race.skill
  const launch=r.aiInit<skill*.17+.045
  if(now<0)return {gas:+(now>-(launch?.66:1.85))}
  if(!launch&&now<style.reaction*.63)return {}
  if((r.aiTime-=dt)<=0){
    r.aiTime=style.reaction*.62
    r.aiLane=planLine(race,r)
  }
  const t=race.track,turn=t.curve(r.s),bend=t.curve(r.s+Math.max(6,r.speed*.54))
  const max=r.top*style.pace
  const feed=turn*r.speed**2/(78+r.stat.handling*2)
  const steer=clamp((r.aiLane-r.x)*(.29+.047*skill)-r.vx*.06+feed*(.56+.111*skill),-1,1)
  const safe=Math.sqrt((16+r.stat.handling*.77+skill*.89)/(abs(bend)+.0001))
  const cruise=Math.min(max,safe+(style.risk?1.5:0))
  const gas=clamp((cruise-r.speed)*.48+.34,0,1)
  const brake=r.speed>safe+2.9&&!r.turbo&&!style.risk?.65:0
  // Newcomers commit to fewer drifts and release earlier. Experts read the
  // bend and save their charge until the exit or a complete third tier.
  const appetite=[.055,.27,.63,.88,.99][skill]*(style.drift?1.44:.84)
  const willingness=(Math.sin(style.phase+Math.floor(now/3.8)*4.75)+1)*.5
  const drift=abs(turn)>.019&&r.speed>10&&r.tier<Math.min(3,1+skill)&&willingness<appetite
  const straight=abs(bend)<.033||race.battle
  let item=false,swap=false,rear=false
  if(r.items.length&&now>=r.aiFire&&r.use<.55){
    const it=r.items[0]
    const threat=r.threat||race.shots.some(p=>p.owner!==r.id&&abs(race.delta(r.s,p.s))<6&&abs(r.x-p.x)<2)
    const close=race.racers.some(b=>{
      const d=race.delta(b.s,r.s)
      return race.enemy(r,b)&&d>-2&&d<25&&abs(r.x-b.x)<2.8
    })
    const lock=battleTarget(race,r)
    if(race.mode==='cart')item=true
    else if(lock&&aimed.has(it)){
      rear=lock.ds<0
      const linedUp=abs(lock.dx)<(guided.has(it)?8:it===10||it===15?3.5:1.6)
      item=(abs(lock.ds)<(rear?36:28)&&linedUp)||race.rand()<.09
    }
    else if(threat&&!defensive.has(it)&&r.items.some(i=>defensive.has(i)))swap=true
    else if(it===28)item=t.cuts.some(c=>abs(race.delta(r.s,c.s))<24)
    else if(defensive.has(it))item=threat||style.defensive||r.items.length===r.stat.capacity||race.rand()<.045
    else if([2,3,17,27].includes(it))item=true
    else if(support.has(it))item=straight||race.rand()<.3
    else item=close||race.rand()<(style.aggressive?.5:.13)
    if(!item&&!swap&&r.items.length>1)swap=true
    const reaction=race.mode==='cart'?.84+race.rand()*.65-.12*skill:
      race.battle?1.15+race.rand()*1.6-.11*skill:
      (style.aggressive?.82:1.37)+race.rand()*(2.15-.31*skill)
    r.aiFire=now+(item?reaction:.24)
  }
  const boost=now>=r.aiBoost&&r.energy>.49&&straight&&!r.turbo&&r.speed>9
  if(boost)r.aiBoost=now+Math.max(2.2,7-skill*2)+race.rand()*2.3
  return {gas,brake,steer,drift,item,switch:swap,boost,rear}
}
