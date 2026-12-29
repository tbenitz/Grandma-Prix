// Weight tables are based only on occupied positions. A leader can defend,
// a chaser can accelerate, and every launched object can miss or be blocked.
const leading=[2,2,3,4,7,7,9,12,13,16,17,18,19,21,23,25,26,27,27,29]
const chasing=[0,1,4,5,6,8,8,8,10,11,13,14,15,18,19,19,20,22,24,24,25,28,28,29]
const middle=Array.from({length:30},(_,i)=>i)
const attacks=[0,1,2,3,4,5,6,7,8,9,10,11,14,15,17,18,20,22,24,25,26,27]
// Give a duel more shots that can close distance. Bigger fields get space
// to breathe with a larger mix of interceptors and defensive equipment.
const duel=[0,1,1,2,4,5,6,6,7,8,10,11,11,12,14,15,17,20,20,22,27]
const homing=new Set([1,6,11,20])
const lightweight=new Set([2,3,12,17,27])
const abs=Math.abs
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const pick=(race,bag)=>bag[Math.floor(race.rand()*bag.length)]

export function award(race,r,noJackpot=false){
  const rank=(r.rank-1)/Math.max(1,race.racers.length-1)
  const weighted=rank<.25?leading:rank>.62?chasing:middle
  const bag=race.battle?(race.config.count<=4?duel:attacks):race.rand()<.74?weighted:middle
  let id=pick(race,bag)
  if((noJackpot&&id===22)||(id===28&&!race.track.cuts.length))id=pick(race,[0,4,7,8,19,24])
  return id
}
export function pickup(race,r,p){
  const item=award(race,r)
  r.items.push(item)
  if(r.driver===5&&r.items.length<r.stat.capacity&&race.rand()<.3)r.items.push(award(race,r))
  p.cool=race.battle?1.35:1.55
  r.grab=.33
  r.collected++
  if(race.mode==='cart'){r.score++;r.lastParcel=r.s}
  race.event('pickup',r,item)
}

function launch(race,r,item,speed,life,opts={}){
  const dir=r.rear?-1:1
  const p={s:r.s+dir*1.1,x:r.x,y:r.y+.28,item,owner:r.id,age:0,life,
    vx:r.steer*2.8,vs:dir*speed,vy:0,radius:.48,dir,homing:homing.has(item),...opts}
  if(r.driver===7){p.radius+=.24;p.life*=1.23;p.vs*=1.1}
  race.shots.push(p)
  return p
}
function drop(race,r,item,dx=0,ds=0){
  const p=launch(race,r,item,0,5.4,{s:r.s-2.25-ds,x:r.x+dx,vx:0,y:0,radius:item===27?1.55:.63})
  const edge=race.track.limit(p.s,Math.sign(p.x))-.48
  p.x=clamp(p.x,-edge,edge)
}

function effect(race,r,item){
  const bonus=r.driver===1?1.25:1
  const hold=duration=>r.fx[item]=duration*bonus
  const speed=Math.max(31,r.speed+14)
  switch(item){
    case 0: launch(race,r,item,speed,2.35,{radius:.62});break
    case 1: case 6: case 11: case 20:
      launch(race,r,item,speed,2.22,{y:1.14});break
    case 2:
      for(const i of [-1,0,1])drop(race,r,item,i*1.29,i===0?1.1:0)
      break
    case 3:launch(race,r,item,Math.max(8,r.speed*.79),5.5,{vx:0,vy:2.25,y:1.1,radius:.48});break
    case 4:
      hold(.52)
      for(const target of race.racers){
        const ds=race.delta(target.s,r.s)
        if(race.enemy(r,target)&&Math.hypot(target.x-r.x,ds)<7.5*bonus)impact(race,r,target,item)
      }
      break
    case 5:launch(race,r,item,speed+3,2.8,{radius:1.08,through:true});break
    case 7:hold(15);break
    case 8:race.boost(r,2.8*bonus);break
    case 9:hold(4.1);break
    case 10:
      for(const i of [-1,0,1])launch(race,r,item,speed-4,2.85,{vx:i*2.47,x:r.x+i*.46,vs:(speed-4-Math.abs(i)*1.2)*(r.rear?-1:1)})
      break
    case 12:drop(race,r,item);break
    case 13:hold(6.5);break
    case 14:launch(race,r,item,speed,3.8,{vy:4.5,vx:(race.rand()<.5?-1:1)*(3+race.rand()*3)});break
    case 15:launch(race,r,item,speed-4,1.65,{radius:1.1,anchor:r.x});break
    case 16:hold(9);break
    case 17:drop(race,r,item);break
    case 18:r.surprise=pick(race,[4,7,8]);hold(1);race.event('casserole',r,r.surprise);break
    case 19:hold(5);break
    case 21:hold(5.5);break
    case 22:r.items.unshift(award(race,r,true),award(race,r,true),award(race,r,true));break
    case 23:r.fx[24]=0;hold(5);break
    case 24:r.fx[23]=0;hold(4.5);break
    case 25:
      r.vy=7.15;r.y=Math.max(r.y,.1);race.event('jump',r);break
    case 26:
      hold(.8)
      for(const o of race.obstacles)if(abs(race.delta(o.s,r.s))<17&&o.kind!=='water'){
        o.cool=4;race.event('clear',r,item)
      }
      for(const p of race.shots)if(lightweight.has(p.item)&&abs(race.delta(p.s,r.s))<17)p.life=0
      break
    case 27:drop(race,r,item);break
    case 28:{
      let best=Infinity
      for(const cut of race.track.cuts){
        let d=race.delta(cut.s,r.s)
        if(d< -cut.len*.55)d+=race.track.length
        if(d<best){best=d;r.nextCut=cut}
      }
      if(r.nextCut){
        hold(2.5+Math.max(0,best)/11)
        if(best<42)race.boost(r,1.1)
      }
      break
    }
    case 29:hold(40);break
  }
}
export function activate(race,r,item){
  r.used++
  r.item=item;r.use=1
  race.event('use',r,item)
  effect(race,r,item)
}

export function updateGadgets(race,r,dt){
  for(const k in r.fx){
    r.fx[k]=Math.max(0,r.fx[k]-dt)
    if(!r.fx[k]&&k==='18'&&r.surprise!==undefined){
      effect(race,r,r.surprise)
      race.event('use',r,r.surprise)
      delete r.surprise
    }
  }
  if(r.fx[13]>0&&r.items.length<r.stat.capacity){
    for(const p of race.pickups){
      if(p.cool)continue
      const ds=race.delta(r.s,p.s),dx=r.x-p.x
      if(abs(ds)>15||abs(dx)>10)continue
      if(p.origS===undefined){p.origS=p.s;p.origX=p.x}
      p.s+=ds*dt*8;p.x+=dx*dt*8
      p.pulled=.16
    }
  }
  const target=r.fx[23]>0?.65:r.fx[24]>0?1.4:1
  const room=(race.track.limit(r.s,Math.sign(r.x)||1)-abs(r.x))/.57
  r.scale=Math.min(Math.max(1,room),r.scale+(target-r.scale)*dt*7)
  r.shield=[7,9,21,29].find(k=>r.fx[k]>0)||0
}

function impact(race,source,target,item){
  if(target.iframes>0)return
  // A final simultaneous hit cannot remove the sole surviving racer.
  if(race.mode==='last'&&race.racers.every(r=>r.out||r===target))return
  const block=[9,7,29].find(k=>target.fx[k]>0)
  if(block){
    if(block!==9)target.fx[block]=0
    target.iframes=.35
    race.event('block',target,item,source.id)
    return
  }
  const duration=(target.driver===6?.65:1)*(target.driver===11?.8:1)*(race.skill===0?.68:1)
  const side=Math.sign(target.x-source.x)||(race.rand()<.5?-1:1)
  target.hit=.56*duration
  target.iframes=1.12
  source.hits++
  if(race.mode==='bingo')source.score++
  if(race.mode==='last'&&--target.hp<=0)race.eliminate(target)
  if(race.mode==='golden'&&race.carrier===target.id&&!source.out&&race.time>race.safeUntil)race.transfer(source)
  const hold=t=>target.fx[item]=t*duration
  switch(item){
    case 0:hold(1.6);target.speed*=.8;break
    case 2:case 27:hold(1.28);target.slip=1.28*duration;target.wobble=side*12;target.vx+=side*4.6;break
    case 3:hold(1.2);target.speed*=.72;break
    case 4:
      target.vx+=side*8.55;target.speed+=Math.sign(race.delta(target.s,source.s))*4.3
      target.vy=3.25;break
    case 6:hold(1.9);target.hit=.19;break
    case 11:hold(1.85);target.vx+=side*4.6;break
    case 15:target.vx+=side*11;target.wobble=side*9;break
    case 20:hold(.91);target.hit=.2;break
    default:
      target.speed*=1-.31*duration
      target.vx+=side*5
      target.vy=item===14?4:2.6
      target.wobble=side*5
  }
  race.event('hit',target,item,source.id)
}

function pursue(race,p,source,dt){
  let min=31,goal=null
  for(const b of race.racers){
    if(!race.enemy(source,b))continue
    const d=race.delta(b.s,p.s)*p.dir,dist=Math.hypot(d,b.x-p.x)
    if(d>=-1&&dist<min){goal=b;min=dist}
  }
  // A novelty decoy distracts any incoming homing gadget, including a signal.
  for(const fake of race.shots){
    if(fake.item!==12||fake.life<=0||fake.owner===p.owner)continue
    const d=race.delta(fake.s,p.s)*p.dir
    if(d<-1||d>18)continue
    goal=fake
    if(Math.hypot(d,p.x-fake.x)<1.28){
      p.life=fake.life=0
      race.event('block',race.racers[fake.owner],p.item,source.id)
      return
    }
  }
  if(goal){
    p.vx=clamp((goal.x-p.x)*6,-10,10)
    if(goal.id!==undefined&&goal.s!==undefined&&p.dir>0&&min<22)goal.threat=true
  }
  p.y=1.12+.17*Math.sin(p.age*13)
}

export function updateShots(race,dt){
  for(const p of race.pickups)if(p.origS!==undefined){
    p.pulled-=dt
    if(p.cool>0||p.pulled<=0){
      p.s=p.origS;p.x=p.origX
      delete p.origS;delete p.origX
    }
  }
  for(const p of race.shots){
    if(p.life<=0)continue
    p.life-=dt;p.age+=dt
    const source=race.racers[p.owner]
    if(p.homing)pursue(race,p,source,dt)
    if(p.life<=0)continue
    p.s+=p.vs*dt
    p.x+=p.vx*dt
    if(p.item===15)p.x=p.anchor+Math.sin(p.age*6)*2.9
    if(p.item===14||p.item===3&&!p.spread){
      p.vy-=dt*19
      p.y+=dt*p.vy
      if(p.y<=.12){
        if(p.item===3){p.vs=p.vx=p.y=0;p.radius=1.5;p.spread=true}
        else {p.y=.12;p.vy=3.2+race.rand()*2.6;p.vx+=race.rand()*4-2}
      }
    }
    const edge=race.track.limit(p.s,Math.sign(p.x)||1)-.32
    if(abs(p.x)>edge){
      p.x=Math.sign(p.x)*edge
      if(p.item===14||p.item===10||p.item===5)p.vx*=-1
      else p.vx=0
    }
    if(p.item===12)continue
    if(p.item===5||p.item===10){
      for(const o of race.obstacles)if(!o.cool&&o.kind!=='water'&&abs(race.delta(o.s,p.s))<1&&abs(o.x-p.x)<o.radius+p.radius){
        o.cool=4
        race.event('clear',source,p.item)
        if(!p.through)p.life=0
      }
    }
    for(const b of race.racers){
      if(p.life<=0||!race.enemy(source,b))continue
      const d=race.delta(b.s,p.s),dx=b.x-p.x
      if(abs(d)>18)continue
      if(b.fx[9]>0&&Math.hypot(d,dx)<3.65){p.life=0;race.event('block',b,p.item,source.id);continue}
      if(d>0&&p.vs>b.speed&&abs(dx)<1.85)b.threat=true
      if(abs(d)>.77*b.scale+p.radius||abs(dx)>.52*b.scale+p.radius||b.y>p.y+.38||b.y+1.7*b.scale<p.y)continue
      if(p.item===3&&!p.spread)continue
      impact(race,source,b,p.item)
      if(!p.through)p.life=0
    }
  }
  race.shots=race.shots.filter(p=>p.life>0)
}
