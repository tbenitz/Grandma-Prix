import * as T from 'three'
import {base,route} from './courseKit.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const WHITE=0xf9f6eb,NAVY=0x192c40,SILVER=0xb6c8c8,RED=0xd82635,ICE=0xd6f7ff
const TEAL=0x078a7f,WOOD=0xba7344,COAL=0x293746,GOLD=0xffbb2e
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos
const racers=[0xe04f37,0x316ea9,0x56a861,0xe19237,0x934a87,0xea5b81]
const flowers=[0xff6c45,0xffdf45,0xf05ca6,0xf8364d,0xcc95ff,0xebfff4]

export function venue(e,f){
  const fn=[,,village,fairway,airport,ship,bingo,alpine,nursery,vegas,carnival,museum,beach,warehouse,village][e.id]
  if(!fn)throw new Error('Unknown venue '+e.id)
  fn(e,f)
}

// Place props using the fully widened racing envelope around each shortcut.
function around(e,step,offset,cb,options={}){
  for(const d of options.sides||[-1,1]){
    let i=0
    for(let s=options.start??step*.51;s<(options.end??e.track.length);){
      const width=e.gap(s,d,step*.56)+offset
      const factor=T.MathUtils.clamp(1-e.track.curve(s)*d*width,.49,1.55)
      if(!options.clear||e.clear(e.track.at(s,d*width),options.clear)){
        e.along(s,d*width,options.y||0,-d*PI/2)
        cb(i,s,d,s/e.track.length)
      }
      s+=step/factor;i++
    }
  }
}

function sky(e,night=false){
  const {frame,oval,rng,nug,glow}=e
  frame()
  const geo=new T.SphereGeometry(104,32,16)
  const c=document.createElement('canvas');c.width=2048;c.height=512
  const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,281)
  for(const [h,day,n] of [[0,'#1266ca','#0e0b26'],[.61,'#3691e6','#211542'],[.82,'#8acce9','#4a2968'],[.93,'#fff1d5','#945481']])grad.addColorStop(h,night?n:day)
  g.fillStyle=grad;g.fillRect(0,0,c.width,c.height)
  if(!night){
    let n=914
    const rand=()=>{n=(n*16807)%2147483647;return n/2147483647}
    for(let i=0;i<59;i++){
      const x=rand()*2048,y=111+rand()*129,r=11+(242-y)*.24
      const q=g.createRadialGradient(0,0,.1,0,0,1)
      q.addColorStop(0,'rgba(255,255,252,.71)');q.addColorStop(.62,'rgba(255,255,255,.34)');q.addColorStop(1,'rgba(255,255,255,0)')
      g.fillStyle=q
      for(let j=0;j<10;j++){
        const u=x+(rand()-.5)*r*3,v=y+rand()*r*.25,w=(rand()+.5)*r,h=r*(rand()*.4+.25)
        for(const shift of [-2048,0,2048]){
          if(u+shift+w<0||u+shift-w>2048)continue
          g.setTransform(w,0,0,h,u+shift,v)
          g.fillRect(-1,-1,2,2)
        }
      }
      g.resetTransform()
    }
  }
  const map=new T.CanvasTexture(c)
  map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
  e.anim.push(t=>map.offset.x=t*.00042)
  const dome=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}))
  dome.frustumCulled=false;dome.renderOrder=-5
  dome.onBeforeRender=(r,s,c)=>{dome.matrixWorld.setPosition(c.position)}
  e.group.add(dome)
  if(night){
    for(let k=0;k<95;k++)nug(rng()*190-95,27+rng()*40,rng()*190-95,.21,.21,.21,0xffefba,0,0,0,glow)
  }else{
    // Use a fixed seed offset for daylight scenery.
    for(let k=0;k<190;k++)rng()
  }
}

// Normal-mapped water with crossed waves. Scroll only the texture between frames.
function water(e,x,y,z,w,d,color=0x249bb3,yaw=0){
  const size=128,data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const a=(i%size)*TAU/size,b=(i>>7)*TAU/size
    data[i*4]=128+38*sin(4*a+6*b)+37*cos(5*b+3*a)
    data[i*4+1]=128+45*sin(3*a-6*b+1.4*sin(5*a))+22*cos(17*b+sin(8*a))
    data[i*4+2]=235;data[i*4+3]=255
  }
  const normalMap=new T.DataTexture(data,size,size,T.RGBAFormat)
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping
  normalMap.magFilter=normalMap.minFilter=T.LinearFilter
  normalMap.repeat.set(w/8,d/8);normalMap.needsUpdate=true
  const m=new T.MeshStandardMaterial({normalMap,normalScale:new T.Vector2(.55,.64),color,roughness:.18,metalness:.14})
  const plane=new T.Mesh(new T.PlaneGeometry(w,d),m)
  plane.rotation.set(-PI/2,yaw,0,'YXZ');plane.position.set(x,y,z);e.group.add(plane)
  e.anim.push(t=>normalMap.offset.set(t*.023,t*.039))
}

// A continuous bank connecting an undulating path to the lower terrain.
// Taper out on inside bends so elevations never fold over the driving line.
function banks(e,kind,ground=-.3){
  const {track,mesh}=e
  const color=kind==='cliff'?[0x74954d,0x6d9645,0x787c62,0x686354]:kind==='hull'?
    [0xf7f3e7,0xe1ded1,0x376487,0xbb342d]:kind==='roof'?[0xbdb6c7,0x787692,0x302a50,0x1b2147]:
    [0x6fa235,0x99bf51,0x6ca13e,0x507b2c]
  const p=[],c=[],indices=[],N=Math.ceil(track.length/1.35)
  for(const side of [-1,1])for(let j=0;j<3;j++){
    for(let i=0;i<=N;i++){
      const s=track.length*i/N,t=track.at(s),b=side*track.curve(s),limit=track.limit(s,side)
      const margin=Math.max(.4,Math.min(12,b>.001?.94/b-limit:12))
      const w=kind==='hull'||kind==='roof'?[0,margin*.42,margin*.42,margin*.45]:[0,margin*.4,margin*.7,margin]
      const y=kind==='hull'||kind==='roof'?[-.04,-.08,-1,ground-t.y]:[-.03,-.15,-.68,ground-t.y]
      const start=p.length/3
      for(const j2 of side>0?[j,j+1]:[j+1,j]){
        track.at(s,side*(limit+w[j2]),y[j2]).toArray(p,p.length)
        new T.Color(color[j2]).multiplyScalar(1+sin(s*.47)*.06).toArray(c,c.length)
      }
      if(i)indices.push(start-2,start-1,start,start,start-1,start+1)
    }
  }
  mesh(p,null,indices,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),c)
}

function tree(e,x,y,z,h,pine=false){
  const {cyl,cone,nug,rng,pick}=e
  cyl(x,y+h*.29,z,.055*h,h*.58,.055*h,0x735334)
  if(pine){
    for(let i=0;i<3;i++)e.fir(x,y+h*(.5+i*.196),z,h*(.56-.11*i),h*.53,h*(.56-.11*i),[0x195941,0x2b7052,0x3e875c][i])
  }else{
    const c=pick([0x4e913c,0x75aa48,0x42834e,0x829f29,0x6fa33d])
    for(let j=0;j<4;j++)e.canopy(x+h*.16*cos(j*2.1),y+h*(.58+j*.07),z+h*.16*sin(j*2.1),h*.54,h*.55,h*.56,c,rng()*2,rng()*2)
  }
}
function garden(e,w,c=0x467d36){
  const {nug,pick,rng,box,quality}=e
  box(0,.27,0,w,.56,1.13,c)
  for(let j=0;j<w*2;j++){
    const x=rng()*w-w*.5,z=rng()-.5,y=.62+rng()*.25
    nug(x,y,z,.75,.57,.61,0x61982e)
    if(quality||j%2===0)nug(x,y+.22,z+.11,.34,.29,.31,pick(flowers))
  }
}

function home(e,i,cabin=false,garage=false){
  const {box,pick,cyl,glow}=e
  const wall=cabin?0x97653f:pick([0xf5d19c,0xb3d3c7,0x8ebaca,0xd4b5a3,0xffeac2,0xd49b8b])
  const roof=cabin?0x473d3b:pick([0x924030,0x536073,0x734835,0x37394f])
  const h=i%4===1?6.3:3.55
  box(0,h*.5-1.5,0,9.1,h+3,6.74,wall)
  for(const side of [-1,1]){
    box(0,h+.89,side*1.9,9.91,.35,4.36,roof,0,side*.53)
    box(0,h-.13,side*3.75,10,.23,.24,WHITE)
    for(let n=0;n<7;n++)box(0,h+n*.29,0,9.12,.3,6.77-.99*n,wall)
    box(side*4.42,h*.51,3.43,.21,h,.18,WHITE)
    for(let j=0;j<(h>5?2:1);j++){
      const y=1.91+j*2.77
      box(side*2.68,y,3.432,2.15,1.83,.16,WHITE)
      box(side*2.68,y,3.53,1.96,1.67,.09,cabin?0xf6b85e:0x456583)
      box(side*2.68,y,3.59,.077,1.68,.05,WHITE)
      box(side*2.68,y,3.59,2,.08,.05,WHITE)
      box(side*2.68,y-.89,3.62,2.3,.13,.27,WHITE)
      for(const k of [-1,1])box(side*2.68+k*1.28,y,3.49,.32,1.7,.13,roof)
    }
    cyl(side*.98,1.49,4.7,.16,3,.16,WHITE)
  }
  box(2.91,h+2.08,-.8,.95,2.7,.94,0x8a5743)
  box(2.91,h+3.42,-.8,1.16,.18,1.1,COAL)
  box(0,1.21,3.47,1.29,2.42,.18,cabin?0x513523:TEAL)
  box(0,1.8,3.58,.71,.68,.025,0xf9dd9c,0,0,0,glow)
  box(0,.14,4.33,2.84,.28,1.95,0xb1aa9d)
  box(0,2.89,4.16,2.85,.15,2.27,roof,0,.21)
  if(garage){
    box(2.85,1.42,3.7,3.85,2.84,.5,WHITE)
    for(let k=0;k<8;k++)box(2.85,.23+k*.32,3.97,3.61,.3,.19,0xa3b4bd)
    box(2.85,-.12,5.62,3.67,.15,3.5,0xaaa9a1)
  }
  if(cabin)for(let j=0;j<13;j++)box(0,.16+j*.26,3.389,9.11,.046,.055,0x6b4935)
}
function pool(e,x,z,w,d){
  e.frame(V(x,0,z))
  const {box,beam}=e
  box(0,.15,0,w+.91,.46,d+.91,0xece6ca)
  water(e,x,.398,z,w,d,0x20bed1)
  for(const side of [-1,1]){
    e.cyl(side*w*.46,.8,d*.48,.09,1.41,.09,SILVER)
    beam(side*w*.46,1.48,d*.48,side*w*.46,1.48,d*.33,.1,SILVER)
    for(let j=-1;j<=1;j++){
      box(j*3,.47,side*(d/2+1.9),1,.24,2.33,j===0?GOLD:TEAL)
      box(j*3,.84,side*(d/2+2.68),1,.2,.97,WHITE,0,-side*.66)
    }
  }
}

function village(e,f){
  const {box,track,frame,cyl,rng,decal,atlas,glow}=e,v=e.id===2
  sky(e);base(e,'turf',-.11)
  route(e,v?'stone':'road',v?[0x117762,0xfdee96]:[0xef6632,WHITE],.21)
  around(e,13.8,9.6,(i,s,d,t)=>{
    if(d<0||!v&&t>.53&&t<.66)home(e,i,false,!v&&i%2===1)
    else if(i%2===0)tree(e,0,0,0,rng()*3+5)
  },{clear:7})
  around(e,6.4,3.16,(i,s,d)=>{
    if(i%4===1){
      cyl(0,2.18,0,.16,4.36,.16,COAL)
      cyl(0,.38,0,.3,.76,.3,COAL)
      e.oval(0,4.41,0,.55,.84,.55,0xfff4b9,0,0,0,glow)
      e.cone(0,4.95,0,.96,.48,.96,COAL)
    }else if(i%3===1)tree(e,0,-.12,0,4+rng()*3)
    else if(i%2===1||d===1)garden(e,4.4)
    else {
      box(0,.48,0,4.89,.15,.07,WHITE)
      box(0,.94,0,4.89,.15,.07,WHITE)
      for(let k=-5;k<=5;k++)box(k*.45,.6,.06,.28,1.25,.096,WHITE)
    }
  })
  frame()
  for(let i=0;i<90;i++){
    const a=rng()*TAU,r=89+rng()*28
    tree(e,r*cos(a),-.17,r*sin(a),5+rng()*9)
  }
  if(v){
    pool(e,-31,-27,19,9)
    frame(V(-13,0,-4))
    box(0,.09,0,15,.18,28,0x448674)
    box(0,.19,0,10,.05,23,0x3079ac)
    for(const d of [-1,1]){
      box(d*5,.24,0,.13,.06,23,WHITE)
      box(0,.24,d*11.5,10,.06,.13,WHITE)
      box(0,.24,d*6,10,.06,.13,WHITE)
    }
    for(let k=0;k<8;k++)box(0,.43+k*.11,0,11,.025,.04,k===7?WHITE:NAVY)
    frame(V(41,0,23),-.61);home(e,1)
    decal(atlas.panel('BINGO HALL','#ac2143','#fff9d1','TODAY    •    4 PM'),0,4.93,3.81,7.78,1.99)
    frame(V(2,0,25));f.fountain(e,4)
  }else{
    frame(V(-31,0,-17))
    for(const s of [-1,1]){
      for(const t of [-1,1])e.beam(s*5,0,t*2,s*5,5.2,0,.26,RED)
      for(let j=-1;j<=1;j++)e.beam(s*2.9+j*.55,1,.08,s*2.9+j*.55,5.2,0,.055,NAVY)
      box(s*2.9,1,0,1.41,.18,.73,GOLD)
    }
    box(0,5.22,0,10.8,.26,.26,RED)
    box(7,1.52,0,4,3,4,TEAL)
    e.cone(7,4.2,0,6,3,6,RED)
    box(11,1.61,0,6.9,.21,1.65,GOLD,0,0,-.45)
    for(let s=10;s<track.length;s+=4){e.along(s);box(0,.013,0,.122,.012,1.98,0xffdb76)}
  }
}

function fairway(e,f){
  const {frame,track,cyl,oval,box,rng}=e
  sky(e);base(e,'turf',-.55);route(e,'turf',[0x155c45,WHITE],.12);banks(e,'fairway',-.54)
  frame()
  for(let j=0;j<142;j++){
    const x=rng()*214-107,z=rng()*162-81
    if(!e.clear(V(x,0,z),7,6))continue
    if(z>0&&z<44&&x>-42&&x<20)continue
    tree(e,x,-.56,z,6+rng()*8)
  }
  for(const [x,z] of [[-22,-4],[33,-20],[41,44],[-11,-67],[-51,72],[98,-3]]){
    frame(V(x,0,z));oval(0,-.46,0,23,1.86,19,0x83bf3f)
    oval(-4,.035,5,6,1.1,4,0xf4d491)
    oval(7,.02,-2,4,.9,8,0xefd08e)
    cyl(0,2.22,0,.09,4.46,.09,WHITE)
    box(.87,4.03,0,1.74,.89,.08,RED)
  }
  water(e,-9,-.34,13,48,15)
  water(e,62,-.31,34,42,17)
  around(e,6.6,1.97,(i,s,d,t)=>{
    if((t>.18&&t<.33)||(t>.52&&t<.68)){
      box(0,.59,0,6.76,.18,.18,0x79503b)
      for(let j=-1;j<2;j++)box(2.22*j,-1.6,0,.24,4.88,.24,WOOD)
    }else if(i%5===1){
      cyl(0,.44,0,.16,.92,.16,NAVY)
      for(let j=0;j<9;j++)e.nug(0,.96+sin(j*PI/9)*1.64,j*.44,.13,.15,.22,0x99e6ff)
    }else if(i%4===0)tree(e,0,-.77,-1.5,4+rng()*2)
  })
  frame(V(-50,0,-11),-PI/2);home(e,1)
  e.decal(e.atlas.panel('PALMS   CLUB','#176148','#fff7cb','18    HOLES'),0,5.11,3.74,7.4,1.86)
}
function alpine(e,f){
  const {box,cyl,cone,nug,rng,frame}=e
  sky(e);base(e,'turf',-1);route(e,'road',[0xb22a2f,WHITE],.31);banks(e,'cliff',-1)
  frame()
  for(let j=0;j<31;j++){
    const a=j/31*TAU,x=cos(a)*147,z=sin(a)*137,h=23+rng()*61
    cone(x,h*.39-1,z,65,h*1.26,71,e.pick([0x708689,0x626e75,0x596b72]))
    cone(x,h*.84,z,19.77,h*.38,21.83,0xf3fbff)
  }
  for(let j=0;j<117;j++){
    const x=rng()*205-102,z=rng()*163-81
    if(e.clear(V(x,0,z),5,8))tree(e,x,-1,z,8+rng()*14,true)
  }
  around(e,4.5,3,(i,s,d,t)=>{
    if(i%4===1)nug(0,-.23,0,4.63,3.88,4.61,0x737873,i,.41)
    else if((d<0&&t>.18&&t<.43)||i%5===2)tree(e,0,-2.4,-1.3,9+rng()*6,true)
    else if(i%3===0)tree(e,0,-1.7,0,5+rng()*6,true)
    box(0,.58,1.91,.13,1.16,.13,WHITE)
    box(0,.96,1.91,.16,.19,.16,RED)
  })
  around(e,14.15,8,(j,s,d,t)=>{
    if(j%3===0&&t<.81){
      box(0,-14,0,10.93,27.83,9.62,0x796856)
      home(e,j,true)
    }
  },{clear:6})
  for(let s=12;s<e.track.length;s+=5){e.along(s);box(0,.033,0,.14,.017,1.93,0xffcf47,0,Math.atan2(e.track.height(s+1)-e.track.height(s-1),2))}
}

function jet(e,x,z,a){
  e.frame(V(x,0,z),a)
  const {cyl,oval,box,glow}=e
  oval(0,3.34,0,3.23,3.44,26,WHITE)
  oval(0,3.92,10.7,2.13,.92,2.57,0x1a394c)
  box(0,5.14,-10.45,.5,5.99,3.17,0x2065a1,0,-.48)
  box(0,7.2,-11.25,.56,.6,2.98,0xfda647)
  cyl(0,1,9,.14,1.88,.14,0x637785)
  for(const d of [-1,1]){
    box(d*6.48,3.1,-.97,13.46,.36,3.12,WHITE,d*.32)
    box(d*12.79,3.59,-3,.24,1.33,2.38,RED,d*.32,0,-d*.3)
    box(d*3.44,3.86,-10.3,6.5,.27,2.3,WHITE,d*.21)
    cyl(d*4.14,2.11,1.43,1.76,3.6,1.76,0x25659d,0,PI/2)
    cyl(d*4.14,2.11,3.25,1.48,.05,1.48,COAL,0,PI/2)
    cyl(d*4.14,2.11,3.32,.36,.06,.36,SILVER,0,PI/2)
    cyl(d*.89,.99,-2.47,.21,2.05,.21,SILVER)
    cyl(d*.89,.55,-2.47,1.04,.61,1.04,NAVY,PI/2,PI/2)
    box(d*1.49,3.41,0,.24,.14,14.66,TEAL)
    for(let j=-9;j<=9;j++){
      const z=j*.89
      oval(d*1.56*Math.sqrt(1-z*z/169),3.85,z,.22,.45,.29,NAVY)
    }
  }
}
function airport(e,f){
  const {box,cyl,decal,atlas,glow,glass,frame,along}=e
  base(e,'stone',-.16);route(e,'plaza',[0x115393,0xf9be2c],.28)
  f.hall(e,15.71,0xc7dded,0x164579,'terminal')
  for(const [s,a,b] of [[30,'C  01 – 04','GATES    •    DEPARTURES'],[98,'SKYLINE','AIRCRAFT   GALLERY'],[176,'C  05 – 09','EAST TRANSFER  ↑'],[262,'ARRIVALS','WALKWAY    •    KEEP RIGHT'],[358,'BAGGAGE','CLAIM   BELTS   1 – 4']])
    f.aisle(e,s,5.34,a,b,'#103369',0,6.36,15.23)
  around(e,7.6,3.46,(i,s,d,t)=>{
    if(d<0&&t>.06&&t<.48){
      box(0,5.31,0,7.67,10.62,.09,0x70c9f9,0,0,0,glass)
      box(0,5.31,0,.32,10.62,.36,SILVER)
      for(let y=0;y<11;y+=3.53)box(0,y,.08,7.73,.15,.21,WHITE)
      e.beam(-3.55,0,-.26,3.55,10.76,-.26,.19,SILVER)
    }else if(t>.73&&t<.96){
      box(0,.43,0,7.88,.86,3.2,0x8d9aaa)
      box(0,.91,0,7.95,.17,3.14,NAVY)
      for(let j=-8;j<=8;j++)box(j*.459,1,0,.061,.08,3.14,0x566474)
      for(let j=-1;j<=1;j++){
        box(j*2.42,1.45,j*.48,1.49,.84,.76,e.pick(racers),j*.27)
        box(j*2.42,1.92,j*.48,.52,.16,.16,COAL)
      }
      box(0,2.22,-1.48,.15,4.44,.15,COAL)
      box(0,3.92,-1.48,2.93,1.37,.2,NAVY)
      decal(atlas.panel('BELT '+(1+i%4),'#163267','#ffda5e'),0,3.92,-1.37,2.87,1.25)
    }else if(i%4===0&&t>.48){
      f.lunch(e,i)
    }else{
      for(let j=-2;j<=2;j++){
        box(j*1.32,.63,0,1.12,.19,.97,0x275793)
        box(j*1.32,1.24,-.46,1.12,1.24,.18,0x215a9a,0,-.17)
        box(j*1.32,.29,0,.11,.61,.72,SILVER)
        for(const k of [-1,1])box(j*1.32+k*.57,.94,0,.09,.09,1.2,SILVER)
      }
      if(i%2===0){
        box(0,4.29,-2.19,.63,8.58,.63,WHITE)
        box(0,4.24,-1.75,3.62,1.84,.32,NAVY)
        decal(atlas.panel('C '+String(i+1).padStart(2,'0'),'#142849','#ffdc53','BOARDING'),0,4.24,-1.57,3.51,1.72)
      }
    }
  })
  for(let s=231;s<291;s+=2.2)for(const d of [-1,1]){
    along(s,d*(e.track.limit(s,d)+.28))
    box(0,.72,0,.104,1.28,2.36,0x8bdae4,0,0,0,glass)
    box(0,1.38,0,.16,.11,2.31,COAL)
    box(0,.64,-1,.14,1.38,.14,SILVER)
    box(0,.27,0,.15,.07,2.37,0x49fff6,0,0,0,glow)
  }
  jet(e,-34,-71,-.42);jet(e,16,-71,.36);jet(e,49,20,1.28)
  frame(V(-38,0,-13),-1.22)
  box(0,4.69,0,12,6.67,.48,NAVY)
  decal(atlas.panel('DEPARTURES','#122551','#fece43'),0,7.21,.26,9.8,1.15)
  for(let i=0;i<5;i++){
    const text=['440   Denver    9:30','172   Reno       9:45','920   Boston   10:00','366   Miami     10:15','112   Dallas    10:30'][i]
    decal(atlas.panel(text,'#112451','#edf5fd'),-1.6,6.08-i,.26,7.4,.82)
    decal(atlas.panel('ON TIME','#112451','#57ff9b'),3.96,6.08-i,.26,2.53,.79)
  }
}

function ship(e,f){
  const {box,oval,cyl,beam,frame,glow,decal,atlas}=e
  sky(e);water(e,0,-5,0,470,470,0x087894)
  route(e,'deck',[WHITE,0x1267a4],.3);banks(e,'hull',-5)
  frame()
  box(0,-2.87,0,52,5.36,153,WHITE)
  box(0,-2.87,0,29,5.36,173,WHITE)
  for(let i=0;i<3;i++){
    const w=18-i*3,z=-34,d=65-i*9,h=2+i*4
    box(0,h,z,w,4.44,d,WHITE)
    box(0,h+.71,z,w+.22,1.85,d+.23,0x27617e)
    box(0,h+2.04,z,w+2,.3,d+2,WHITE)
    box(0,h+1.86,z,w+1,.23,d+.34,0xf2b543)
    for(const side of [-1,1]){
      for(let j=-d*.47;j<d*.49;j+=2.95)box((w*.5+.16)*side,h+.74,z+j,.16,1.92,.14,WHITE)
      for(let k=-w*.42;k<w*.5;k+=2.09)box(k,h+.74,z+side*(d*.5+.16),.18,1.97,.16,WHITE)
    }
  }
  for(const z of [-38,-53]){
    cyl(0,15,z,6.38,8,6.38,RED)
    cyl(0,18.18,z,6.57,2.13,6.57,NAVY)
    cyl(0,15.92,z,6.48,.67,6.48,WHITE)
  }
  cyl(0,18,-23,.32,12,.32,SILVER)
  box(0,20,-23,9,.28,.38,SILVER)
  for(const d of [-1,1])oval(d*3.28,21.29,-23,2.97,2.97,2.97,WHITE)
  pool(e,0,50,15,31)
  for(let j=0;j<5;j++){
    frame(V(0,0,j*11-65))
    for(const d of [-1,1]){
      oval(d*16,3.14,0,3.66,2.25,9.18,0xf47926)
      oval(d*16,3.94,0,3.24,1.76,7.91,WHITE)
      box(d*16,3.98,0,3.11,.5,6,0x314b62)
      for(const k of [-1,1])beam(d*12,6,4*k,d*16,4.11,3*k,.15,WHITE)
    }
  }
  around(e,3.09,.61,(i,s,d,t)=>{
    box(0,.65,0,.09,1.31,.09,WHITE)
    box(0,1.28,0,3.28,.11,.12,WOOD)
    box(0,.84,0,3.29,.06,.08,SILVER)
    if(d===1&&i%5===0&&t>.48)f.palm(e,0,-.32,-1.17,4.3)
    if(d<0&&i%6===0){
      e.hoop(0,1.08,.08,1.25,1.25,1.3,0xff5427)
      box(0,1.08,.07,1.19,.15,.13,WHITE)
    }
  })
  around(e,8,4.41,(i,s,d,t)=>{
    if(t>.78&&t<.97)f.lunch(e,i)
    else if(t>.61&&t<.77){
      box(0,-.28,0,8.35,.55,8.6,WOOD)
      for(const j of [-1,1]){
        box(j*1.63,.52,1,1.04,.22,2.8,TEAL)
        box(j*1.63,.99,-.27,1.04,.19,1.28,TEAL,0,.82)
      }
      e.cone(0,3,0,3.72,1.12,3.72,i%2===0?RED:WHITE)
      cyl(0,1.5,0,.09,3,.09,SILVER)
    }
  },{sides:[1],clear:3})
  frame(V(0,0,21))
  box(0,3,0,13,6,8,WHITE)
  decal(atlas.panel('SEA   BREEZE','#123768','#fff1ca','LIDO DECK'),0,4.33,4.03,10,2.13)
  for(let j=0;j<18;j++)box(0,.16+j*.28,12-j*.44,8,.32,.45,0xd3bd92)
}

function bingo(e,f){
  const {box,oval,cyl,hoop,frame,atlas,decal,glow,group,anim,pick,rng}=e
  base(e,'carpet',-.16);route(e,'carpet',[GOLD,0xe63294],.32)
  f.hall(e,13.42,0x412355,0xc13681)
  frame()
  for(let x=-83;x<=86;x+=6.8)for(let z=-72;z<74;z+=6.9){
    if(!e.clear(V(x,0,z),3.36,2)||Math.hypot(x,z)<16)continue
    const tint=pick([0x22785e,0xa92062,0x443e98])
    cyl(x,.57,z,.23,1.33,.23,0xaa835b)
    cyl(x,1.04,z,3.62,.39,3.62,tint)
    cyl(x,1.19,z,3.65,.1,3.65,GOLD)
    for(let j=0;j<6;j++){
      const a=TAU*j/6,X=x+sin(a)*2.28,Z=z+cos(a)*2.28
      box(X,.59,Z,.81,.15,.76,RED,a)
      box(X,.34,Z,.2,.67,.25,0xab7541,a)
      box(X+.31*sin(a),1.07,Z+.31*cos(a),.79,.93,.17,0xb23a60,a)
      box(x+1.25*sin(a),1.261,z+1.25*cos(a),.49,.021,.62,WHITE,a)
    }
  }
  around(e,14.8,5.12,(i,s,d,t)=>{
    if(i%3===1&&d>0)f.lunch(e,i)
    else {
      const n=(i*7)%74+1,k=Math.floor((n-1)/15)
      cyl(0,2.51,0,.23,5.34,.23,0xf4c657)
      oval(0,4.22,0,3.02,3.02,3.02,racers[k],0,0,0,glow)
      decal(atlas.panel('BINGO'[k]+n,'#fbf4cd','#492561'),0,4.22,1.55,1.8,1.4)
      for(const d of [-1,1])box(d*1.94,4,0,.11,8,.11,0xff74c8,0,0,0,glow)
    }
  })
  frame()
  cyl(0,1,0,22,2,22,0x321538)
  for(let j=0;j<3;j++)hoop(0,6.4,0,10,10,10,0xffaf45,j*PI/3)
  const balls=new T.InstancedMesh(new T.SphereGeometry(.66,9,6),new T.MeshBasicMaterial(),29)
  const mat=new T.Matrix4()
  for(let j=0;j<29;j++)balls.setColorAt(j,new T.Color(racers[j%6]))
  group.add(balls)
  anim.push(t=>{
    for(let j=0;j<29;j++){
      const a=j*2.41+t*.9,r=2+sin(j)*1.59
      balls.setMatrixAt(j,mat.makeTranslation(r*sin(a),6.38+cos(t*1.5+j)*2.2,r*cos(a)))
    }
    balls.instanceMatrix.needsUpdate=true
  })
  for(let j=0;j<4;j++){
    const a=j*PI/2
    frame(V(10*sin(a),0,10*cos(a)),a)
    for(let k=-5;k<=5;k++)oval(k*1.14,4.51,0,.29,.29,.29,0xffcb30,0,0,0,glow)
    decal(atlas.panel('B I N G O','#862984','#ffeba2','SHOWTIME    •    TONIGHT'),0,3.09,.08,11.98,2.32)
  }
  f.aisle(e,75,5.84,'SILVER STARS','B I N G O    L O U N G E','#722053',0,7.3,13)
  f.aisle(e,288,5.84,'FULL HOUSE','EYES   DOWN    •    SPEEDS   UP','#a21b5d',0,7.3,13)
}

function nursery(e,f){
  const {box,beam,cyl,nug,pot,frame,rng,pick,oval,decal,atlas,glass,glow,quality}=e
  sky(e);base(e,'turf',-.11);route(e,'stone',[0x498b46,0xf58d50],.21)
  for(const [x,z,yaw,w,d] of [[-39,-18,0,85,116],[29,-14,-.11,90,104]]){
    frame(V(x,0,z),yaw)
    for(const side of [-1,1]){
      const a=side<0?-.199:.199
      box(side*w*.25,12,0,w*.51,.083,d,0x98dee3,0,0,-a,glass)
      for(let i=-d*.5;i<d*.5;i+=5.4){
        beam(side*w*.5,7.7,i,0,16.33,i,.19,0xdcebd7)
        beam(side*w*.5,7.7,i,0,8.1,i,.08,0xaac6b4)
        beam(side*.24*w,8,i,side*.25*w,11.91,i,.11,0xc6d8bc)
      }
      for(let j=0;j<9;j++)box(side*w*j/18,16.33-j*.962,0,.118,.13,d,0xe4ecdd)
    }
  }
  for(let x=-82;x<85;x+=13)for(let z=-72;z<44;z+=14){
    if(!e.clear(V(x,0,z),2.32,4))continue
    frame(V(x,0,z))
    cyl(0,5,0,.38,12,.38,0x456640)
    tree(e,2,-.11,-1,4+rng()*4)
  }
  for(const [s,a] of [[30,'BLOSSOMS'],[140,'FERNS'],[235,'OUTDOOR LIVING'],[345,'POTTING SHED']])
    f.aisle(e,s,5.72,a,'GREEN    •    HOUSE','#225d43',0,6.8,9.14)
  around(e,4.21,1.89,(i,s,d,t)=>{
    if(t>.61&&t<.77){
      if(i%2)f.palm(e,0,0,0,4+rng())
      else{
        box(0,.91,0,2.93,.13,1.51,WOOD)
        for(const j of [-1,1]){
          box(j*1.29,.46,0,.14,.92,1.11,WOOD)
          box(j*1.74,.51,0,.53,.13,1.12,TEAL)
        }
        cyl(0,1.6,0,.07,3.33,.07,SILVER)
        e.cone(0,3.12,0,3.91,.96,3.91,pick(racers))
      }
    }else if(t>.82&&t<.95){
      for(let j=0;j<7;j++)for(const side of [-1,1]){
        box(.92*side,.22+j*.328,0,1.77,.33,1.4,j%2?0xeeb552:0x286435)
        decal(atlas.panel('SOIL',j%2?'#e8973b':'#185c33'),.92*side,.22+j*.328,.711,1.31,.27)
      }
    }else if(i%4===0){
      f.palm(e,0,-.11,0,4+rng()*1.52)
    }else{
      box(0,.48,0,4,.95,1.82,0x885635)
      for(let j=0;j<5;j++)box(0,.23+j*.16,.92,3.97,.12,.09,WOOD)
      for(let j=-2;j<=2;j++){
        const x=j*.79,y=1.48+rng()*.43,c=pick(flowers)
        pot(x,1.21,0,.79,.52,.78,0xd87346)
        oval(x,y,0,.94,1.08,.94,0x3a842e)
        for(let k=0;k<(quality?6:3);k++){
          const a=k*2.36
          nug(x+sin(a)*.34,y+.24+rng()*.29,.22*cos(a)+.19,.34,.32,.35,c)
        }
      }
      if(i%3===0)decal(atlas.panel('3 FOR $12','#c64432'),0,.67,1.01,2,.49)
    }
  })
  frame(V(-34,0,-25));f.fountain(e,5)
  frame(V(7,0,3));f.fountain(e,4)
  for(let j=0;j<93;j++){
    const a=rng()*TAU,r=83+rng()*16
    frame(V(cos(a)*r,0,sin(a)*r));tree(e,0,-.21,0,6+rng()*8)
  }
}

function neon(e,x,y,z,msg,bg,fg,w,h,sub=''){
  const {box,decal,glow,atlas}=e
  box(x,y,z,w+.32,h+.32,.35,NAVY)
  decal(atlas.panel(msg,bg,fg,sub),x,y,z+.182,w,h)
  for(const side of [-1,1]){
    box(x,y+side*(h/2+.061),z+.19,w+.22,.11,.12,fg,0,0,0,glow)
    box(x+side*(w/2+.061),y,z+.19,.11,h+.22,.12,fg,0,0,0,glow)
  }
}

function vegas(e,f){
  const {box,frame,cyl,oval,pick,rng,glow,atlas,decal}=e
  sky(e,true);base(e,'road',-.52);route(e,'road',[0x13c8cb,0xf72582],.47)
  banks(e,'roof',-.5)
  const brands=[['NEBULA','#f85ecb'],['VELVET','#ffdf67'],['MIRROR','#81fbff'],['SUNDOWN','#ff8338'],['NOVA','#c1fd54']]
  frame()
  for(let x=-132;x<133;x+=17)for(let z=-106;z<109;z+=18){
    if(!e.clear(V(x,0,z),10.62,5)||Math.abs(x)<43&&Math.abs(z)<22)continue
    const h=21+Math.floor(rng()*31),c=pick(brands)[1]
    box(x,h*.5-.64,z,13,h,14,pick([0x19314e,0x302149,0x2a223d]))
    for(const sign of [-1,1]){
      for(const side of [-1,1])box(x+6.43*sign,h*.5-.64,z+side*7.1,.34,h,.34,c,0,0,0,glow)
      for(let j=3;j<h-1;j+=3.4)box(x+6.56*sign,j,z,.11,.67,11.39,0x665589,0,0,0,glow)
      for(let j=3;j<h-1;j+=2.61){
        box(x,j,z+7.04*sign,10.13,.67,.07,rng()>.42?0xeaca8c:0x37668d,0,0,0,glow)
      }
      for(let j=0;j<5;j++)box(x+2*j-4,h*.5,z+7.11*sign,.39,h,.16,0x302746)
    }
    box(x,h-.38,z,13.71,.62,14.51,c,0,0,0,glow)
  }
  around(e,9.21,5.48,(i,s,d,t)=>{
    if(d<0&&s>330&&s<352)return
    if(t>.26&&t<.59){
      if(i%2)f.palm(e,0,-.15,1.3,6)
      else {
        cyl(0,4,1.12,.21,8,.21,SILVER)
        oval(0,8,1.12,.89,.89,.89,0xffeba6,0,0,0,glow)
      }
      for(const y of [.31,.79,1.35])box(0,y,2.31,9.65,.079,.16,y>.8?0xff4f99:0x8bffff,0,0,0,glow)
    }else if(d===1&&i%3===1){
      f.fountain(e,2.66)
    }else{
      const [name,c]=brands[i%brands.length]
      box(0,1.42,-1,8.92,17.05,4.7,0x331a43)
      neon(e,0,6.13,1.51,name,'#321447',c,7.65,2.45,'LIVE   TONIGHT')
      for(let j=-4;j<=4;j++){
        box(j*.97,2,1.43,.84,4.39,.11,0x282844)
        box(j*.97+.41,2,1.49,.087,4.39,.11,c,0,0,0,glow)
        e.nug(j*.97,4.46,1.62,.24,.24,.24,GOLD,0,0,0,glow)
      }
      if(i%3===0)f.palm(e,0,-.14,2.18,3.62)
    }
  })
  frame(V(-13,0,-14));f.fountain(e,9,2.33)
  frame(V(35,0,15));f.fountain(e,7,2.25)
  for(const s of [32,124,216,337]){
    e.along(s)
    for(const sign of [-1,1]){
      const x=sign*(e.gap(s,sign,1)+.61)
      box(x,3.8,0,.27,7.61,.51,0xee55cc,0,0,0,glow)
      box(x*.5,7.66,0,Math.abs(x),.21,.43,0xffdb5d,0,0,0,glow)
    }
    neon(e,0,7.06,0,s===124?'SKYWAY':'NEON  MILE','#2c1b42','#41fffa',7.4,1.73)
  }
}
function wheel(e,x,y,z,a,r=16){
  const {frame,beam,hoop,box,oval,group,anim,glow}=e
  frame(V(x,y,z),a)
  for(const d of [-1,1]){
    hoop(0,r+2,1.4*d,2*r,2*r,6,0xffd56c,0,0,0,glow)
    for(const b of [-1,1])beam(b*r*.62,0,3*d,0,r+2,d*1.64,.66,0xff486c)
    box(0,.36,3*d,r*1.5,.72,1.41,0x98444e)
  }
  const rotor=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),48)
  const cars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),16)
  const lights=new T.InstancedMesh(new T.SphereGeometry(.29,6,4),new T.MeshBasicMaterial(),32)
  for(const o of [rotor,cars,lights]){
    o.position.set(x,y+r+2,z);o.rotation.y=a;group.add(o)
    for(let j=0;j<o.count;j++)o.setColorAt(j,new T.Color([0xff355e,0xffdc4c,0x47fffb,0x8f4be1][j%4]))
  }
  const model=new T.Object3D()
  for(let j=0;j<16;j++){
    const b=TAU*j/16
    for(let k=-1;k<=1;k++){
      model.position.set(sin(b)*r*.48,cos(b)*r*.48,k*1.34)
      model.rotation.z=-b
      model.scale.set(.081,r,.11);model.updateMatrix();rotor.setMatrixAt(j*3+k+1,model.matrix)
    }
  }
  anim.push(t=>{
    rotor.rotation.z=-t*.17
    model.rotation.z=0;model.scale.set(1.96,1.63,2.49)
    for(let j=0;j<16;j++){
      const b=TAU*j/16+t*.17,X=sin(b)*r*.95,Y=cos(b)*r*.95
      model.position.set(X,Y-.62,0);model.updateMatrix();cars.setMatrixAt(j,model.matrix)
      for(let k=0;k<2;k++)lights.setMatrixAt(2*j+k,new T.Matrix4().makeTranslation(X,Y,k?1.69:-1.69))
    }
    cars.instanceMatrix.needsUpdate=true;lights.instanceMatrix.needsUpdate=true
  })
}
function booth(e,i){
  const {box,cone,cyl,decal,atlas,oval,glow}=e
  const tint=['#cc2c4d','#db6b28','#1c868d','#7646ba'][i%4]
  box(0,.67,0,5.71,1.35,2.28,tint)
  box(0,1.39,0,5.85,.14,2.51,WHITE)
  for(const d of [-1,1]){
    cyl(d*2.71,2.15,.61,.12,2.91,.12,WHITE)
    box(0,3.73,d*.85,6.22,.21,2.07,tint,0,d*.51)
  }
  for(let j=-6;j<=6;j++){
    box(j*.471,.69,1.18,.466,1.28,.096,j%2?WHITE:tint)
    e.nug(j*.467,3.12,1.81,.18,.18,.18,0xffdc8a,0,0,0,glow)
    if(j%2===0)oval(j*.4,1.77,.06,.44,.62,.44,racers[Math.abs(j)%6])
  }
  decal(atlas.panel(['FUNNEL CAKE','POP CORN','LEMONADE','PRIZES'][i%4],tint),0,3.7,1.87,4.91,.97)
}
function carnival(e,f){
  const {frame,box,cone,cyl,oval,glow,track,rng}=e
  sky(e,true);base(e,'turf',-.14);route(e,'stone',[0xffcc39,0xf3327d],.28)
  wheel(e,-29,0,-8,-1.12,17);wheel(e,24,0,17,.47,14)
  for(const [x,z] of [[-5,-29],[7,-9],[26,77],[-89,-23],[72,-38]]){
    frame(V(x,0,z))
    cyl(0,3.2,0,14.88,6.41,14.88,0xb21b46)
    cone(0,10,0,18.28,7.41,18.28,0xe13751)
    cone(0,11.9,0,8.84,3.88,8.84,WHITE)
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      box(7.36*sin(a),3.21,7.36*cos(a),1.86,6.36,.2,WHITE,a)
      oval(8*sin(a),6.22,8*cos(a),.55,.55,.55,GOLD,0,0,0,glow)
    }
    cyl(0,14.5,0,.14,3,.14,SILVER)
    box(1.12,15.21,0,2.24,1.03,.09,GOLD)
  }
  around(e,6.44,3.49,(i,s,d,t)=>{
    if(d<0||i%3===0)booth(e,i)
    else{
      for(let j=0;j<4;j++){
        const x=j-1.5,h=3.2+rng()*2
        box(x,h*.5,0,.037,h,.036,WHITE)
        oval(x,h,0,1.06,1.48,1.06,racers[(i+j)%6])
      }
    }
  })
  for(let s=24;s<track.length-16;s+=29){
    e.along(s)
    for(const d of [-1,1])cyl(d*11.8,4.2,0,.13,8.45,.13,COAL)
    for(let j=-13;j<=13;j++){
      const h=5.81+j*j*.014
      box(j*.89,h,0,.94,.052,.05,COAL,0,0,.028*j)
      e.nug(j*.89,h-.19,0,.28,.43,.28,[0xffd833,0x76f4ff,0xff4266][Math.abs(j)%3],0,0,0,glow)
    }
  }
}

// An articulated-looking fossil with individual vertebrae, bent ribs and teeth.
// All bones are static scenery within the museum's display perimeter.
function fossil(e,scale=1){
  const {oval,box,beam,nug}=e,c=0xe5cc9a
  const bone=(x,y,z,X,Y,Z,r=.19)=>beam(x*scale,y*scale,z*scale,X*scale,Y*scale,Z*scale,r*scale,c)
  const end=(x,y,z,r)=>nug(x*scale,y*scale,z*scale,r*scale,r*scale,r*scale,c)
  box(0,.37,0,18.6*scale,.74,5.4*scale,0x524e60)
  box(0,.81,0,18.1*scale,.15,5.12*scale,0xbd9859)
  for(let k=0;k<27;k++){
    const x=k*.59-8.04,t=k/26,y=1.69+4.69*(1-(1-t)**2)+.75*sin(t*7)
    end(x,y,0,.21+.47*sin(t*PI))
    bone(x,y,0,x+.61,y+.26*(1-t)+.17*cos(t*7),0,.18+.2*sin(t*PI))
    bone(x,y,0,x-.16,y+.49*sin(t*PI),0,.14)
    if(k>=11&&k<=19){
      const q=sin((k-10)*PI/10)
      for(const d of [-1,1]){
        bone(x,y,0,x+.05,y-.71,q*d*1.29,.13)
        bone(x+.05,y-.71,q*d*1.29,x+.22,y-1.73*q-.5,.62*q*d,.13)
      }
    }
  }
  for(const side of [-1,1]){
    const a=side*.97,x=side*.58
    bone(0,5.91,0,x+.15,5,a,.49)
    bone(x+.15,5,a,x+1.22,3.58,a,.64)
    end(x+1.22,3.58,a,.79)
    bone(x+1.22,3.58,a,x-.04,2.09,a,.43)
    bone(x-.04,2.09,a,x+.32,.86/scale,a,.29)
    for(let j=-1;j<=1;j++)bone(x+.32,.88/scale,a,x+1.42,.88/scale,a+j*.42,.22)
    bone(3.06,5.48,0,3.55,4.32,a,.26)
    bone(3.55,4.32,a,4.51,4.87,a,.16)
    for(let j=0;j<7;j++)bone(7+j*.27,6.93,.47*side,7+j*.27,6.68,.38*side,.094)
  }
  oval(7.47*scale,7.33*scale,0,3.17*scale,1.22*scale,1.54*scale,c,0,0,.03)
  oval(7.45*scale,6.48*scale,0,2.84*scale,.42*scale,1.13*scale,c,0,0,-.08)
  for(const side of [-1,1])oval(6.98*scale,7.42*scale,.69*side*scale,.62*scale,.64*scale,.32*scale,0x42372f)
}
function museum(e,f){
  const {frame,box,cyl,cone,oval,hoop,pick,glow,decal,atlas}=e
  base(e,'stone',-.17);route(e,'plaza',[0x65406b,0xd6ac62],.19)
  f.hall(e,16.77,0x65535e,0x342749,'gallery')
  const wings=['FOSSIL HALL','THE GALLERY','ANCIENT CIVILIZATIONS','SCULPTURE GARDEN']
  for(let j=0;j<4;j++)f.aisle(e,21+j*105,5.62,wings[j],'N A T U R A L     H I S T O R Y','#37284f',0,7.92,16.37)
  const art=Array.from({length:9},(_,k)=>atlas.tile('canvas'+k,g=>{
    const tint=['#d6804d','#fae8bc','#1a7e8d','#2c3773','#dc4e37','#d6ab4f']
    g.fillStyle=tint[k%tint.length];g.fillRect(0,0,512,128)
    for(let j=0;j<10;j++){
      g.fillStyle=pick(tint)
      g.beginPath();g.ellipse(e.rng()*512,e.rng()*128,25+70*e.rng(),12+29*e.rng(),e.rng(),0,TAU);g.fill()
    }
  }))
  around(e,8.64,3.94,(i,s,d,t)=>{
    if(d<0){
      box(0,6,-1.22,9.17,12,.47,0x43354e)
      box(0,4,-.94,6.85,4.92,.27,0xbb9052)
      box(0,4,-.74,6.57,4.62,.21,WHITE)
      decal(art[i%9],0,4,-.591,6.27,4.31)
      box(0,1.04,-.43,1.47,.39,.13,0x9b7540)
      cyl(4,7.71,0,.93,15.89,.93,0xe2d5c0)
      for(const y of [.32,1,8.41,11.5])cyl(4,y,0,1.36,.39,1.36,0xf3cc7a)
    }else if(i%3===1&&t>.24){
      box(0,.86,0,3.55,1.72,3.55,0x463746)
      if(t<.52){
        for(let j=0;j<3;j++)hoop(0,4.16,0,4.59,4.59,4.59,[GOLD,0x68b6a2,WHITE][j],j*PI/3,.71*j)
      }else if(t<.74){
        cone(0,4.61,0,4.58,5.83,4.58,0xc2934d)
        cyl(0,2.05,0,4.51,.69,4.51,0xb79164)
      }else{
        for(let j=0;j<6;j++)box(0,2.14+j*.71,0,2.39,.61,2.39,[TEAL,RED,GOLD][j%3],j*.52)
      }
    }
    cyl(0,.62,1.31,.09,1.19,.09,0xc19346)
    oval(0,1.26,1.31,.21,.21,.21,0xe5bf5e)
    box(0,1.07,1.31,7.6,.09,.09,0xb5253a)
  })
  frame(V(-47,0,-12),-PI/2);fossil(e,1.34)
  frame(V(41,0,-17),PI/2);fossil(e,1.27)
  frame(V(-4,0,9));f.fountain(e,7)
}

function beach(e,f){
  const {box,frame,cone,cyl,beam,oval,rng,pick,glow}=e
  sky(e);water(e,0,-1.82,0,470,470,0x2babb8)
  const strip=base(e,'sand',-.92,0xffffff,240)
  strip.position.x=-101
  route(e,'deck',[0x0c83a3,WHITE],.32)
  banks(e,'hull',-2.71)
  wheel(e,-24,0,-21,-1.22,13)
  around(e,3,.98,(i,s,d,t)=>{
    if(d<0&&t>.32&&t<.74||d===1&&t>.42&&t<.72){
      box(0,-.62,0,.23,3.94,.23,0x775737)
      box(0,1.32,0,3.1,.13,.16,WOOD)
      box(0,.82,0,3.09,.08,.12,0x765233)
      if(i%5===0){
        cyl(0,2.33,0,.088,2.4,.088,COAL)
        oval(0,3.63,0,.54,.71,.54,0xffedc0,0,0,0,glow)
      }
    }
  })
  around(e,7.6,3.31,(i,s,d,t)=>{
    if(t<.32||t>.78){
      if(d===1&&i%3!==0)booth(e,i)
      else if(i%2===1)f.palm(e,0,-.74,0,4+rng()*3)
      else {
        box(0,.37,0,3.21,.19,.7,WOOD)
        for(const k of [-1,1])box(k*1.28,.13,0,.22,.55,.6,NAVY)
        box(0,.89,-.37,3.21,.72,.11,WHITE)
      }
    }
  })
  frame()
  for(let j=0;j<68;j++){
    const x=-91+rng()*98,z=-103+rng()*211
    if(!e.clear(V(x,0,z),3,6))continue
    const c=pick(racers)
    cyl(x,.43,z,.12,2.88,.12,WHITE)
    cone(x,2.13,z,4,1.07,4,c)
    cone(x,2.46,z,1.63,.52,1.63,WHITE)
    box(x+1,-.88,z+1.61,.92,.06,2.45,c,j)
    box(x-1,-.88,z+1.74,.92,.06,2.45,c,j)
  }
  for(const [x,z] of [[60,-51],[95,-12],[52,87],[96,57],[36,-73]]){
    frame(V(x,-1.78,z),rng()*PI)
    oval(0,.11,0,5.22,2.48,13.75,WHITE)
    cyl(0,6,0,.18,12,.18,SILVER)
    for(let j=0;j<10;j++)box(0,1.88+.96*j,.26*j-2.85,.22,.98,5.31-.52*j,j<4?RED:WHITE)
    box(0,11.72,.93,.11,.92,1.8,RED)
  }
}
function warehouse(e,f){
  const {box,frame,along,glow,atlas,decal,pick,cyl,oval}=e
  f.hall(e,11.29,0xced7dc,0x2d5685)
  base(e,'grocery',-.12);route(e,'grocery',[0x1758a2,0xf7bb26],.3)
  for(const [s,a,b] of [[28,'01    LOUNGE','SOFAS   &   CHAIRS'],[85,'02    BEDROOM','SLEEP   IN   STYLE'],[151,'03    DINING','KITCHENS   &   TABLES'],[205,'04    STORAGE','WARDROBES   &   CHESTS'],[299,'05    PICKUP','FLAT PACK    •    LOADING'],[387,'EXPRESS EXIT','LAST   CHANCE   TO   BUY']])
    f.aisle(e,s,5.62,a,b,'#1f4984',0,6.65,10.97)
  f.doors(e,263,'WAREHOUSE');f.doors(e,357,'LOADING DOCKS')
  around(e,4.49,2.19,(i,s,d,t)=>{
    if(Math.abs(s-263)<4||Math.abs(s-357)<4)return
    if(t>.584&&t<.794){f.pallets(e,4.32,i);return}
    const c=pick([0xad603c,0xded1b3,0x704941,0xbb8d50,0xecce8b]),a=pick(racers)
    box(0,1.82,-1.67,4.52,3.64,.19,i%2?0xe9dbc3:0xb4c4ce)
    box(0,.081,0,4.58,.15,3.52,c)
    if(t<.16||t>.82){
      box(0,.58,0,3.73,.52,1.64,a)
      box(0,1.21,-.63,3.71,1.16,.39,a,0,-.15)
      for(let j=-1;j<=1;j++)box(j*.99,.97,.07,.95,.24,1.08,a)
      for(const j of [-1,1]){
        box(j*1.68,1,0,.41,.72,1.59,a)
        box(j*1.12,1.37,-.18,.67,.63,.29,WHITE,0,-.21,j*.29)
      }
    }else if(t<.289){
      box(0,.61,0,3.07,.54,3.31,c)
      box(0,1,-.02,2.96,.43,3.23,WHITE)
      box(0,1.13,.58,3.12,.29,2.14,a)
      box(0,1,-1.43,3.15,1.65,.29,c)
      for(const j of [-1,1])box(j*.74,1.36,-.84,1.22,.32,.68,WHITE,0,.34)
    }else if(t<.409){
      box(0,1.41,0,2.38,.15,1.65,c)
      for(const j of [-1,1])for(const k of [-1,1]){
        box(j*1.01,.8,k*.65,.118,1.27,.11,c)
        box(j*1.51,.85,k*.57,.68,.11,.76,a)
        box(j*1.51,.52,k*.57,.12,.68,.12,c)
        box(j*1.83,1.23,k*.57,.11,.89,.74,a)
      }
      e.pot(0,1.73,0,.51,.48,.51,TEAL)
      oval(0,2.08,0,.82,.68,.81,0x599246)
    }else{
      box(0,1.68,0,3.83,3.21,1.37,c)
      for(let j=0;j<4;j++){
        box(j*.93-1.4,1.69,.74,.9,3.06,.13,j%2?WHITE:0xe2dfd4)
        box(j*.93-1.4+(j%2?-.29:.29),1.45,.871,.06,.51,.06,COAL)
      }
    }
    if(i%2===1){
      box(1.59,1.68,1.66,.063,3.24,.09,SILVER)
      decal(atlas.panel(['$99','$249','$79','$599'][i%4],'#ffdc37','#203c79'),1.59,2.77,1.76,1.56,.97)
    }
  })
  frame()
  for(let x=-89;x<93;x+=9)for(let z=-76;z<79;z+=7){
    if(!e.clear(V(x,0,z),6.5,3))continue
    box(x,2.61,z,7.64,5.39,2.41,0xd3a56d)
    for(let j=0;j<4;j++)box(x,j*1.61+.39,z,7.91,.22,2.69,0xd35719)
    for(const d of [-1,1])box(x+d*3.95,3,z,.32,6,2.84,0x21588a)
  }
}
