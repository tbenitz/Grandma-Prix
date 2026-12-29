// Fixed-step simulation. Road coordinates are signed arc-length and right-normal
// distance in metres. AI and human inputs both feed the same force integrator.
import {stats} from './raceData.js'
import {driveAI} from './raceAI.js'
import {activate,updateGadgets,updateShots,pickup,award} from './raceGadgets.js'

export const points=rank=>[0,15,12,10,8,7,6,5,4,3,2,1,0][rank]??0
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const sign=Math.sign, abs=Math.abs
const hazardTypes=[
  ['cart','fruit','box'],['water','cone','cart'],['ball','water','cone'],
  ['water','ball','cone'],['case','cart','box'],['ball','water','case'],
  ['ball','cart','cone'],['box','cone','water'],['water','cart','box'],
  ['water','case','ball'],['ball','box','cart'],['cone','cart','case'],
  ['ball','water','cart'],['sofa','box','cart'],['ball','cart','cone']
]
const weights={cart:1.05,fruit:1.2,water:1.6,box:.77,cone:.52,ball:.8,case:.82,sofa:1.4}

function initRacer(id,driver,scooter,grid,parts,human,skill,rand){
  const stat=stats(driver,scooter,parts)
  const pace=[.708,.841,.919,.982,1][skill]
  const style={
    risk:[2,8,10,13,15].includes(driver),drift:[0,2,4,13,15].includes(driver),
    defensive:[3,6,9,14].includes(driver),aggressive:[1,5,7,12].includes(driver),
    pace:pace*(.957+.078*rand()),reaction:(.44-skill*.067)*(.7+rand()*.55),
    line:rand()*7-3.5,phase:rand()*Math.PI*2
  }
  return {
    id,driver,scooter,stat,style,human,team:id%2,rank:grid+1,lap:1,lapTimes:[],lastLap:0,score:0,hp:3,
    s:-2.2-3.6*Math.floor(grid/3), x:[0,-3.8,3.8][grid%3], y:0, vy:0, vx:0,speed:0,topSpeed:0,
    top:14.8+.82*stat.speed,steer:0,heading:0,yaw:0,drift:0,driftTime:0,tier:0,driftDistance:0,
    energy:.36,boost:0,turbo:0,hit:0,iframes:0,air:0,use:0,item:-1,brake:0,rear:0,win:0,
    finish:0,out:false,threat:false,items:[],fx:{},scale:1,hits:0,collected:0,used:0,cuts:[],
    launch:0,grab:0,scatter:0,slip:0,wobble:0,cut:-1,lastInput:{},acceleration:0,
    aiTime:0,aiLane:0,aiFire:0,aiBoost:0,aiInit:rand(),nextCut:null,shield:0,skid:0
  }
}
export class Race {
  constructor(track,config={}){
    const c=this.config={driver:0,scooter:0,parts:{},count:8,difficulty:1,mode:'race',
      frequency:1,assist:true,autoDrift:false,players:1,driver2:1,scooter2:1,...config}
    this.track=track
    this.mode=c.mode
    this.skill=clamp(c.difficulty|0,0,4)
    this.battle=['bingo','cart','golden','last'].includes(c.mode)
    this.limit=this.battle?(c.mode==='last'?90:60):0
    this.carrier=-1
    this.coupon={s:track.length*.34,x:0}
    this.teamScores=[0,0]
    this.laps=['sprint','point'].includes(c.mode)?1:3
    this.finishS=c.mode==='point'?track.length*.85:0
    this.distance=this.finishS||track.length*this.laps
    this.frequency=['time','clean'].includes(c.mode)?0:c.mode==='chaos'?2.5:this.battle?Math.max(1.5,c.frequency):c.frequency
    this.time=-3
    this.endedAt=0
    this.over=false
    this.events=[]
    this.shots=[]
    this.pickups=[]
    this.obstacles=[]
    this.ramps=[]
    this.racers=[]
    this.nPlayers=c.mode==='time'?1:clamp(c.players|0,1,2)
    const count=c.mode==='time'?1:clamp(c.count|0,2,12)
    this.elimInterval=this.distance/(count*24)
    this.nextElim=c.mode==='elimination'?this.elimInterval:0
    this.seed=(c.seed??Math.floor(Math.random()*0x7fffffff))||1
    const chosen=[c.driver]
    if(this.nPlayers===2)chosen.push(c.driver2)
    const remaining=Array.from({length:16},(_,i)=>i).filter(i=>!chosen.includes(i))
    // A cup can supply a stable roster by competitor ID between circuits.
    const gridStart=this.battle||count<=3?0:Math.floor((count-1)/6)*3
    for(let i=0;i<count;i++){
      const human=i<this.nPlayers
      const driver=human?chosen[i]:c.grid?.[i]?.driver??remaining.splice(Math.floor(this.rand()*remaining.length),1)[0]
      const scooter=human?(i?c.scooter2:c.scooter):c.grid?.[i]?.scooter??Math.floor(this.rand()*15)
      const r=initRacer(i,driver,scooter,(gridStart+i)%count,i?c.parts2&&human?c.parts2:{}:c.parts,human,this.skill,()=>this.rand())
      if(this.battle)r.items.push(award(this,r))
      if(this.mode==='last')r.score=r.hp
      this.racers.push(r)
    }
    this.ranking=this.racers.slice().sort((a,b)=>a.rank-b.rank)
    this.placeObjects()
  }
  rand(){
    let n=this.seed
    n^=n<<13;n^=n>>>17;n^=n<<5
    this.seed=n
    return (n>>>0)/4294967296
  }
  delta(a,b){
    const d=a-b
    return d-this.track.length*Math.round(d/this.track.length)
  }
  enemy(a,b){return a!==b&&!b.out&&!b.finish&&(this.mode!=='team'||a.team!==b.team)}
  event(type,r,item,target){
    this.events.push({type,id:r.id,s:r.s,x:r.x,y:r.y,item,target})
  }
  placeObjects(){
    const {length:L,id}=this.track
    if(this.frequency>0){
      const n=this.battle?5:Math.max(2,Math.round(L*this.frequency/71))
      for(let i=0;i<n;i++){
        const s=(i+.55)*L/n
        for(const x of [-4,0,4])this.pickups.push({s,x,y:.8,cool:0})
      }
    }
    if(this.battle)return
    for(let i=0;i<6;i++){
      const kind=hazardTypes[id][i%3],s=L*[.119,.276,.386,.576,.701,.91][i]
      this.obstacles.push({kind,s,x:0,y:0,cool:0,phase:id*1.23+i*2.41,base:[-1.9,1.7,0,-1.5,2.5,1][i],radius:weights[kind]})
    }
    for(const [f,x] of [[.316,2.3],[.65,-2.3]])this.ramps.push({s:L*f,x,len:4,width:3.3})
    this.moveObjects(0)
  }
  moveObjects(dt){
    for(const p of this.pickups)p.cool=Math.max(0,p.cool-dt)
    for(const o of this.obstacles){
      const prevX=o.x,t=Math.max(0,this.time)*(this.skill===4?1.3:1)+o.phase
      o.cool=Math.max(0,o.cool-dt)
      if(o.kind==='cart'||o.kind==='case'||o.kind==='sofa')o.x=4.55*Math.sin(t*(o.kind==='sofa'?.64:.9))
      else if(o.kind==='ball'){o.x=4.7*Math.sin(1.24*t);o.y=1.45*abs(Math.sin(t*2.7))}
      else if(o.kind==='water')o.x=o.base+2.8*Math.cos(t)
      else if(o.kind==='box'){o.x=o.base;o.y=2.1*Math.max(0,Math.sin(t*1.45))}
      else o.x=o.base
      o.vx=dt?(o.x-prevX)/dt:0
    }
  }
  boost(r,duration,extend=false){
    const burst=duration*(r.driver===4?1.19:1)*(this.skill===4?1.22:1)
    r.turbo=extend?r.turbo+burst:Math.max(r.turbo,burst)
    r.boost=1
    this.event('boost',r)
  }
  reset(r){
    r.x=0;r.vx=r.heading=r.y=r.vy=r.hit=r.wobble=r.slip=r.skid=r.turbo=r.driftTime=0
    r.speed=clamp(r.speed,0,4)
    r.iframes=.65
    r.resetAt=this.time+2.5
  }
  step(dt,inputs=[]){
    if(this.over)return
    this.tick(dt,inputs)
    if(this.endedAt&&!this.over&&this.time-this.endedAt>1.5&&this.config.fastFinish!==false)
      for(let i=0;i<19&&!this.over;i++)this.tick(dt,inputs)
  }
  tick(dt,inputs){
    const old=this.time
    this.time+=dt
    if(Math.abs(this.time)<1e-8)this.time=0
    if(old<0&&this.time>=0)this.event('go',this.racers[0])
    this.moveObjects(dt)
    for(const r of this.racers){
      if(r.out)continue
      if(r.finish){this.coast(r,dt);continue}
      // Explicit null is the spectator/test driver. Missing local inputs coast.
      const input=r.human&&inputs[r.id]!==null?inputs[r.id]||{}:driveAI(this,r,dt)
      if(this.time<0){
        if(input.gas>.5&&!r.lastInput.gas)r.launch=this.time
        if(!input.gas)r.launch=0
        r.lastInput={...input}
        continue
      }
      if(old<0&&r.launch<0&&r.launch>=-1.05&&input.gas>.5)this.boost(r,1.05)
      this.move(r,input,dt)
      r.lastInput={...input}
    }
    if(this.time<0)return
    this.contacts()
    updateShots(this,dt)
    this.standings(dt)
  }
  // Leave the timing beam free. Finish order is locked to crossing times,
  // while the scooters brake into separate stopping spots past the gantry.
  coast(r,dt){
    const depth=16+4*Math.floor((r.rank-1)/3),lane=[0,-3.5,3.5][(r.rank-1)%3]
    const remaining=this.distance+depth-r.s
    r.vx=clamp((lane-r.x)*3,-5.5,5.5)
    r.x+=r.vx*dt
    r.speed=clamp(Math.min(Math.max(6,r.speed),remaining*1.7),0,33)
    r.s+=r.speed*dt
    r.brake=+(remaining>1)
    r.vy-=dt*17.5
    r.y=Math.max(0,r.y+r.vy*dt)
    r.air=clamp(r.y*1.5)
    if(!r.y)r.vy=0
    r.steer=r.vx*.1
    r.yaw=r.vx*.046
    r.scale+=(1-r.scale)*dt*8
  }
  move(r,u,dt){
    const {track:t,config:c}=this,st=r.stat
    const assist=r.human&&c.assist, casual=this.skill===0
    const gas=clamp(+u.gas||0),brake=clamp(+u.brake||0)
    const pressed=k=>u[k]&&!r.lastInput[k]
    const oldSpeed=r.speed
    r.rear=+!!u.rear
    r.brake=brake
    r.threat=false
    r.hit=Math.max(0,r.hit-dt*(.82+st.recovery*.1)*(casual?1.4:1))
    r.use=Math.max(0,r.use-dt*1.8)
    r.iframes=Math.max(0,r.iframes-dt)
    r.grab=Math.max(0,r.grab-dt)
    r.skid=Math.max(0,r.skid-dt)
    r.slip=Math.max(0,r.slip-dt)
    r.wobble*=1-3.9*dt
    r.turbo=Math.max(0,r.turbo-dt)
    if(pressed('reset')&&this.time>=(r.resetAt||0))this.reset(r)
    if(pressed('horn'))this.event('horn',r)
    if(pressed('switch')&&r.items.length>1)r.items.push(r.items.shift())
    if(pressed('item')&&r.items.length&&r.use<.6)activate(this,r,r.items.shift())
    updateGadgets(this,r,dt)
    if(pressed('boost')&&r.energy>=.25){
      const cost=Math.min(r.energy,.5)
      r.energy-=cost
      this.boost(r,cost*(2.3+.14*st.boost)+(r.driver===15?this.rand()*.65:0),true)
    }
    const curve=t.curve(r.s),turn=clamp(curve*r.speed,-1,1)
    const outer=abs(r.x)>t.width-1.7&&abs(r.x)<t.width+.2
    const offroad=!this.battle&&[2,3,7,8,12,14].includes(t.id)&&outer
    const traction=(offroad?.56+.044*st.traction:1)*(r.slip>0||r.fx[11]>0?.39:1)
    const grip=traction*(r.fx[0]>0?.46:1)*(r.skid>0?.53:1)
    const slide=r.speed>8&&r.y<.2&&!r.hit&&(u.drift||(c.autoDrift&&r.human&&abs(turn)>.52))&&(abs(turn)>.23||abs(r.steer)>.48)
    if(slide){
      // Building charge requires actual sustained cornering, not a held key on a straight.
      const controlled=abs(turn)>.22&&r.steer*turn>-.11&&abs(r.x)<t.width-.78
      const precision=r.steer*turn>.045?1:.65
      r.driftTime+=controlled?dt*precision*(.63+.07*st.drift)*(r.driver===13?1.23:1):0
      const tier=r.driftTime>1.55?3:r.driftTime>.87?2:r.driftTime>.36?1:0
      if(tier!==r.tier)this.event('drift',r,tier)
      r.tier=tier
      r.driftDistance+=r.speed*dt
      if(controlled)r.energy+=precision*dt*.15
    }else{
      if(r.tier&&!r.hit)this.boost(r,[0,.45,.9,1.45][r.tier])
      r.tier=0;r.driftTime=0
    }
    r.drift+=(+slide-r.drift)*dt*10
    r.boost=clamp(r.turbo*5)
    r.energy=clamp(r.energy+dt*(r.fx[19]>0?.235:.016))
    const slope=(t.height(r.s+1)-t.height(r.s-1))*.5
    const top=(r.top+(r.turbo>0?8.5:0))*(r.fx[3]>0?.48:r.fx[0]>0?.63:1)*(offroad?.74+.026*st.traction:1)
    const accel=(6.6+.78*st.accel)*(1-r.hit*.73)*(r.fx[19]>0?1.48:1)*(r.driver===12&&this.time<3?1.48:1)
    let drive=gas*accel*(r.speed<0?1.7:1)*(r.y>.7?.45:1)
    if(r.turbo>0&&!brake)drive+=18
    if(brake)drive-=brake*(r.speed>0?11+st.brake*1.1:5.4)
    drive-=9.81*slope+sign(r.speed)*(1.2+.0049*r.speed*r.speed+.5*r.drift)
    if(!gas&&!brake&&r.speed>.1)drive-=1.6
    r.speed=clamp(r.speed+drive*dt,-5,top+10)
    if(r.speed>top)r.speed=Math.max(top,r.speed-dt*(11+(r.speed-top)*1.7))
    if(!gas&&!brake&&abs(r.speed)<.12&&abs(slope)<.11)r.speed=0
    r.acceleration=(r.speed-oldSpeed)/dt
    // Tyre forces steer into the bend while centripetal demand pushes wide.
    const side=sign(r.x)||1,limit=t.limit(r.s,side)-.57*r.scale
    let steer=clamp(+u.steer||0,-1,1)*(r.fx[20]>0?-1:1)
    if(r.fx[28]>0&&r.nextCut){
      const cut=r.nextCut,d=this.delta(cut.s,r.s)
      if(d<32)steer=clamp((cut.side*(d>0?5.7:d<9-cut.len?4:8.7)-r.x)*.58-r.vx*.077,-1,1)
      if(d < -cut.len)r.fx[28]=0
    }
    if(assist&&abs(steer)<.05){
      const margin=limit-abs(r.x)
      steer=clamp(turn*.165-side*Math.max(0,1.8-margin)*.38,-.85,.85)
    }
    r.steer+=(steer-r.steer)*dt*(9+st.handling*.65)
    const rolling=clamp(abs(r.speed)/5)
    const response=(6.5+.48*st.handling+1.35*r.drift)*(1+.11*brake-.045*r.boost)
    const lean=(r.y>.55&&!(r.fx[16]>0))?.25:1
    const tangent=(r.steer*response*sign(r.speed)+r.wobble)*rolling
    const lateralGrip=(6.2+st.stability*.45-3.4*r.drift)*grip*lean
    const outward=curve*r.speed**2*(assist?.82:1.05)*(casual?.72:1)*lean
    r.vx=clamp(r.vx+dt*((tangent-r.vx)*lateralGrip-outward),-15,15)
    r.x+=r.vx*dt
    const slipYaw=Math.atan2(r.vx,abs(r.speed)+3)
    r.heading+=(slipYaw-r.heading)*dt*8
    r.yaw=clamp(r.heading+turn*(.075+r.drift*.36)+r.wobble*.062,-.83,.83)
    // Offset path length changes through turns: the inside line is shorter.
    const delta=dt*r.speed*Math.cos(r.heading)/clamp(1-r.x*curve,.84,1.18)
    const before=r.s
    r.s=this.battle?r.s+delta:Math.max(-22,r.s+delta)
    r.topSpeed=Math.max(r.topSpeed,r.speed)
    this.terrain(r,dt,before)
    if(!this.battle&&r.s>=r.lap*t.length&&r.lap<this.laps){
      r.lapTimes.push(this.time-r.lastLap)
      r.lastLap=this.time
      r.lap++
      this.event('lap',r)
    }
    if(!this.battle&&r.s>=this.distance){
      r.finish=this.time-dt*(r.s-this.distance)/Math.max(.001,delta)
      r.lapTimes.push(r.finish-r.lastLap)
      r.win=1
      r.boost=r.drift=r.rear=r.use=r.hit=r.tier=0
      r.fx={};r.threat=false;r.cutHint=null
      this.event('finish',r)
    }
  }
  terrain(r,dt,before){
    const t=this.track, side=sign(r.x)||1
    const edge=t.limit(r.s,side)-.57*r.scale
    if(abs(r.x)>edge){
      const impact=Math.max(0,r.vx*side)
      // A prolonged brush with the rail scrubs speed until the rider steers
      // back onto the racing line. Coasting against it cannot charge a drift.
      if(!(r.fx[21]>0)&&r.speed>7)r.speed-=dt*(5+2.5*impact)
      r.x=side*edge
      r.vx=-side*Math.max(1.4,impact*.48)
      if(impact>3&&!r.iframes&&!(r.fx[21]>0)){
        this.bump(r,impact*.022,side*-1)
      }
    }
    if(r.human){
      r.cutHint=null
      for(const c of t.cuts){
        const d=this.delta(c.s,r.s)
        if(d>(r.driver===10?55:26)||d<0)continue
        r.cutHint={side:c.side,distance:d}
      }
    }
    const cut=t.cuts.findIndex(c=>c.side===side&&abs(r.x)>t.width+.46&&abs(this.delta(c.s+c.len*.5,r.s))<c.len*.5)
    if(cut>=0&&r.cut!==cut&&r.lastCut!==3*r.lap+cut){
      r.lastCut=3*r.lap+cut
      if(!r.cuts.includes(cut))r.cuts.push(cut)
      this.event('cut',r,cut)
      this.boost(r,1.3)
    }
    if(cut<0&&r.cut>=0&&abs(r.x)>t.width-.5)r.vx=-side*3
    r.cut=cut
    let ground=0
    for(const ramp of this.ramps){
      const d=this.delta(ramp.s,r.s)
      if(abs(r.x-ramp.x)<ramp.width*.5&&d<ramp.len&&d>=0)ground=.65*(1-d/ramp.len)
      if(abs(r.x-ramp.x)<ramp.width*.5&&d<0&&d+r.s-before>=0&&r.y<.8){
        r.vy=3.5+r.speed*.12
        r.y=.65
        this.event('jump',r)
      }
    }
    if(r.y>ground||r.vy>0){
      r.vy-=dt*(r.fx[16]>0?10.6:17.5)
      r.y+=dt*r.vy
      if(r.y<=ground){
        if(r.vy<-3){this.event('land',r);r.energy=clamp(r.energy+.1)}
        r.y=ground;r.vy=0
      }
    }else r.y=ground
    r.air=clamp((r.y-ground)*1.5)
    // Cart Showdown rewards moving between shelves, not waiting in one
    // respawn volume and firing into the wall.
    if(r.lastParcel===undefined||abs(r.s-r.lastParcel)>4)for(const p of this.pickups){
      if(!p.cool&&!r.grab&&r.items.length<r.stat.capacity&&abs(this.delta(p.s,r.s))<1.1&&abs(p.x-r.x)<1.23*r.scale&&r.y<1.65){
        pickup(this,r,p)
        break
      }
    }
    for(const o of this.obstacles){
      if(o.cool||r.iframes||r.fx[21]>0||abs(this.delta(o.s,r.s))>1.25||abs(o.x-r.x)>.5*r.scale+o.radius||o.y>1.7+r.y||r.y>o.y+.65)continue
      const wet=o.kind==='water'||o.kind==='fruit'
      if(wet){r.slip=1.15;r.wobble=sign(r.x-o.x)*6}
      else o.cool=3.5
      this.bump(r,wet?.105:r.scale>1?.08:.295,sign(r.x-o.x)||1)
    }
  }
  bump(r,amount,side){
    const damage=amount*(r.driver===9?.65:1)*(1.16-r.stat.stability*.034)
    r.speed*=1-damage
    r.vx+=side*damage*13
    r.hit=clamp(damage*2)
    r.iframes=.55
    this.event('crash',r)
  }
  contacts(){
    for(const a of this.racers){
      if(a.out||a.finish)continue
      for(let i=a.id+1;i<this.racers.length;i++){
        const b=this.racers[i]
        if(b.out||b.finish||abs(a.y-b.y)>1.1)continue
        const dz=this.delta(a.s,b.s),dx=a.x-b.x,w=.59*(a.scale+b.scale)
        if(abs(dz)>w*1.44||abs(dx)>w)continue
        const protectA=a.fx[21]>0, protectB=b.fx[21]>0
        if(this.mode==='golden'&&this.time>this.safeUntil&&(this.carrier===a.id||this.carrier===b.id)){
          const from=this.carrier===a.id?a:b,to=from===a?b:a
          if(!(from.fx[21]>0))this.transfer(to)
        }
        const side=sign(dx)||1,depth=w-abs(dx)
        const massA=(.65+a.stat.stability*.055)*a.scale**2,massB=(.65+b.stat.stability*.055)*b.scale**2
        const impulse=Math.min(6,Math.max(0,(b.vx-a.vx)*side)*.65+depth*1.7)
        if(!protectA){a.vx+=side*impulse/massA;a.x+=side*depth*.3}
        if(!protectB){b.vx-=side*impulse/massB;b.x-=side*depth*.3}
        if((a.speed-b.speed)*dz<0){
          const push=(a.speed-b.speed)*.5
          if(!protectA)a.speed-=push/Math.max(.6,massA)
          if(!protectB)b.speed+=push/Math.max(.6,massB)
        }
      }
    }
  }
  transfer(r){
    this.carrier=r.id;this.safeUntil=this.time+1.65;this.event('coupon',r)
  }
  eliminate(r){
    r.out=true;r.outTime=this.time;r.speed=0;this.event('out',r)
  }
  standings(dt){
    const mode=this.mode
    if(mode==='golden'){
      if(this.carrier<0){
        for(const r of this.racers)if(abs(this.delta(this.coupon.s,r.s))<1.6&&abs(this.coupon.x-r.x)<1.7){this.transfer(r);break}
      }else this.racers[this.carrier].score+=dt
    }
    if(mode==='last')for(const r of this.racers)r.score=r.hp
    this.ranking.sort((a,b)=>{
      if(a.out||b.out)return (b.outTime||Infinity)-(a.outTime||Infinity)
      if(a.finish||b.finish)return (a.finish||Infinity)-(b.finish||Infinity)
      if(this.battle)return b.score-a.score||b.hits-a.hits||b.s-a.s
      return b.s-a.s
    })
    let active=this.ranking.filter(r=>!r.out)
    if(mode==='elimination'&&active.length>1&&(this.nextElim-=dt)<=0){
      if(!active.at(-1).finish)this.eliminate(active.pop())
      this.nextElim=this.elimInterval
    }
    if(mode==='team')this.teamScores.fill(0)
    this.ranking.forEach((r,i)=>{
      if(r.human&&i+1<r.rank&&this.time>1&&!r.out&&!this.battle)this.event('pass',r)
      r.rank=i+1
      if(mode==='team')this.teamScores[r.team]+=points(r.rank)
    })
    if(this.battle){
      this.over=this.time>=this.limit||active.length<=1
      if(mode==='last'&&!this.endedAt&&this.racers.every(r=>!r.human||r.out))this.endedAt=this.time
    }
    else {
      this.over=active.every(r=>r.finish)||(mode==='elimination'&&active.length===1)
      if(!this.endedAt&&this.racers.every(r=>!r.human||r.out||r.finish))this.endedAt=this.time
    }
    if(this.over)this.ranking[0].win=1
  }
}
