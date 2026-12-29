import * as T from 'three'
import {kit,base,route} from './courseKit.js'
import {venue} from './courseVenues.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const WHITE=0xf9f6eb,NAVY=0x192c40,SILVER=0xb6c8c8,RED=0xd82635,ICE=0xd6f7ff
const TEAL=0x078a7f,WOOD=0xba7344,COAL=0x293746,GOLD=0xffbb2e
const PI=Math.PI

export function buildCourse(id,track,quality=1){
  const e=kit(id,track,quality)
  if(id===0)market(e)
  else if(id===1)mall(e)
  else venue(e,{hall,aisle,palm,fountain,escalator,storefront,lunch,cart,pallets,doors})
  return e.finish()
}

function hall(e,h,wall,accent,style='market'){
  const {frame,box,glow,cyl,quality}=e
  frame()
  box(0,h+.24,0,200,.45,172,wall)
  for(const side of [-1,1]){
    box(0,h/2,side*84,200,h,.4,wall)
    box(side*98,h/2,0,.4,h,170,wall)
    for(const [y,t,c] of [[1.2,2.4,0x7e97a7],[h*.6,1.9,accent],[h*.6-1.1,.12,GOLD]]){
      box(0,y,side*83.7,200,t,.3,c)
      box(side*97.7,y,0,.3,t,170,c)
    }
  }
  for(let x=-92;x<=92;x+=8){
    box(x,h-.35,0,.24,.7,167,style==='market'?0xb1b8bc:0xfdf8f1)
    box(x,h-.7,0,.54,.09,167,WHITE)
    if(style==='market'&&quality&&x%16===4){
      cyl(x+1.3,h-1.1,0,.58,165,.58,SILVER,0,PI/2,0,e.steel)
      for(let z=-79;z<82;z+=7)cyl(x+1.3,h-1.1,z,.65,.075,.65,COAL,0,PI/2)
    }
    for(let z=-78;z<80;z+=12){
      if(x===4)box(0,h-.2,z,196,.36,.14,0x8b9aa5)
      const w=style==='market'?.65:3.7
      box(x+3,h-.84,z,w+.22,.28,9.43,style==='market'?0x8b9aa5:0xdadcdd)
      box(x+3,h-1,z,w,.095,9.15,style==='market'?0xfffefa:0xe5fcff,0,0,0,glow)
      if(style!=='market')for(const d of [-3,0,3])box(x+3,h-1.07,z+d,w,.14,.145,WHITE)
    }
  }
}

function aisle(e,s,h,title,sub,bg,side=0,w=6.3,top=8.4){
  const {along,box,decal,atlas,glow}=e
  along(s,side)
  for(const sign of [-1,1])box(sign*w*.39,(h+top)/2,0,.038,top-h,.038,0x53626b)
  box(0,h,0,w,1.49,.19,NAVY)
  box(0,h-.76,0,w,.086,.2,0xffd249,0,0,0,glow)
  decal(atlas.panel(title,bg,'#fffffd',sub),0,h,.099,w-.08,1.43)
  decal(atlas.panel(title,bg,'#fffffd',sub),0,h,-.099,w-.08,1.43,PI)
}

const brands=[
  ['Oats!','#d12425','#ffcc16'],['Munch','#db7018','#fff1af'],['Crunch','#236fbd','#f7c530'],
  ['LOOP','#6d3085','#f387ce'],['Flakes','#047d55','#d0e733'],['Puffs','#e72960','#ffdb12'],
  ['Tomato','#ac252a','#fcd441'],['Dill','#236848','#bdd54b'],['BEANS','#1357ac','#f28533'],
  ['Figgy','#582460','#fbc255'],['Soda!','#099e89','#ffdf2d'],['Fizz','#db3223','#f4c6af'],
  ['ICE','#1679b4','#e9f8fb'],['Cream','#a64475','#ffdccc'],['MILK','#3575a2','#fffaf1'],
  ['POPS','#9a4975','#9fe8f1'],['Corn','#df7617','#faff53'],['Frost','#48457e','#afe5fe']
]
function products(atlas,k){
  return atlas.tile('products'+k,g=>{
    const [word,c,b]=brands[k]
    g.fillStyle='#372b35';g.fillRect(0,0,512,128)
    const n=k<6?6:k<12?9:7, w=512/n
    for(let j=0;j<n;j++){
      g.save();g.translate(w*j,0)
      g.fillStyle=c; g.fillRect(2,4,w-3,124)
      g.fillStyle=b;g.fillRect(2,5,w-3,13);g.fillRect(2,114,w-3,10)
      g.beginPath();g.ellipse(w*.5,84,w*.41,23,-.33,0,2*PI);g.fill()
      g.fillStyle='#fff4c4'
      for(let i=0;i<6;i++){
        g.beginPath();g.arc(w*.45+Math.sin(i*2.4)*w*.19,81+Math.cos(i*2.4)*12,6,0,2*PI);g.fill()
      }
      g.textBaseline='middle';g.textAlign='center';g.font='italic 900 24px Arial'
      g.fillStyle='#3b2740';g.fillText(word,w*.51,43,w-9)
      g.fillStyle='#fff';g.fillText(word,w*.5,40,w-9)
      g.fillStyle='rgba(0,0,0,.24)';g.fillRect(w*.81,5,w*.185,122)
      g.fillStyle='rgba(255,255,255,.21)';g.fillRect(w*.1,9,w*.09,103)
      const shadow=g.createLinearGradient(0,6,0,122)
      shadow.addColorStop(0,'rgba(21,11,19,.48)');shadow.addColorStop(.34,'rgba(18,22,31,.03)')
      shadow.addColorStop(.85,'rgba(34,24,29,.08)');shadow.addColorStop(1,'rgba(18,18,31,.26)')
      g.fillStyle=shadow;g.fillRect(2,6,w-3,121);g.restore()
    }
  })
}

function shelves(e,w,index,fridge=false){
  const {box,decal,atlas,glow,glass,rng,quality}=e
  const h=fridge?3.38:3.08,header=fridge?'Frozen':index%2?'Pantry':'Cereal'
  box(0,h/2,-.06,w,h,1.22,fridge?0x29394e:0x967452)
  box(0,.14,0,w,.28,1.49,NAVY)
  for(const x of [-1,1])box((w/2-.062)*x,h/2,.61,.1,h,.24,fridge?SILVER:WHITE)
  const shelf=fridge?0x7ab0bd:WHITE
  for(let row=0;row<6;row++){
    const y=.32+row*.441
    box(0,y,0,w,.065,1.45,shelf)
    if(quality>1)box(0,y,.727,w,.04,.015,fridge?ICE:0xe64c32)
    for(const sign of [-1,1]){
      const k=Math.floor(rng()*6)+(fridge?12:index%2?6:0)
      const x=w*sign*.242
      decal(products(atlas,k),x,y+.219,.622,w*.48,.38)
      if(quality>1||quality&&row%2===0){
        box(x,y,.75,.31,.091,.028,0xffe050)
        box(x,y,.768,.17,.033,.01,0x9d3330)
      }
    }
  }
  if(fridge){
    for(let i=0;i<=4;i++){
      const x=(i/4-.5)*w
      box(x,1.62,.774,.075,2.83,.076,0x172735)
      if(i<4){
        box(x+w*.125,1.62,.765,w*.246,2.75,.02,0x9ae3ff,0,0,0,glass)
        box(x+.12,1.55,.83,.046,.5,.095,SILVER)
        box(x+.044,1.62,.77,.025,2.8,.025,ICE,0,0,0,glow)
      }
    }
  }
  box(0,h-.13,.05,w,.35,1.52,fridge?0x287b9e:0xd02836)
  box(0,h+.06,.05,w,.054,1.54,WHITE)
  box(0,h-.31,.796,w,.05,.05,fridge?ICE:0xfff2c1,0,0,0,glow)
  decal(atlas.panel(header.toUpperCase(),fridge?'#287b9e':'#c12231'),0,h-.13,.821,1.45,.3)
  if(index%3===0) {
    const side=index%2?1:-1
    box(w*.3*side,h+.65,0,.05,1.2,.05,NAVY)
    decal(atlas.panel('2 for $5','#ffce2f','#9d2627'),w*.3*side,h+1,.3,1.43,.63)
  }
}

function produce(e,w,i){
  const {box,nug,oval,atlas,decal,rng,quality}=e
  const colors=[[0xf83c2d,0xac1918],[0xff9e16,0xff6a09],[0x8ec933,0x51993d],[0xf3d51b,0xf6aa13],[0x5ba241,0x237e44]]
  box(0,.5,0,w,1,1.85,0x634333)
  for(let n=0;n<5;n++)box(0,.22+n*.165,.936,w,.147,.08,n%2?WOOD:0xa8663c)
  box(0,1.14,0,w,.16,1.98,0x573926,.0,.2)
  for(let j=0;j<3;j++){
    const c=(j+i)%5,x=(j-1)*w/3
    box(x,1.12,0,w/3-.05,.4,1.68,0x234835,0,.19)
    for(let k=0;k<3;k++)box(x,1.01+.08*k,.844,w/3-.11,.045,.06,0x132d2c)
    for(let z=0;z<(quality?5:3);z++)for(let k=0;k<5;k++){
      const xx=x+(k-2)*(w/16)+(rng()-.5)*.065,zz=z*(quality?.31:.5)-.6
      const a=colors[c][rng()>.62?1:0],d=(quality?.33:.42)+rng()*.11
      ;(quality>1?oval:nug)(xx,1.39-zz*.22+rng()*.15,zz,d,d*(c===4?1.43:1),d,a,rng(),rng()*.7)
    }
    box(x,.93,1,.58,.24,.05,0x174a3b)
    decal(atlas.panel(['$1.49','$2.99','$3.50','$1.29','$2.00'][c],'#184c38'),x,.93,1.03,.54,.206)
  }
  for(const x of [-1,1])box(x*(w/2-.1),2,-.77,.11,3.9,.1,0x305439)
  box(0,3.72,0,w+.06,.2,2,0x197855,0,.15)
  for(let j=0;j<14;j++)box((j/14-.464)*w,3.49,.96,w/14,.29,.09,j%2?WHITE:0x18a865)
  decal(atlas.panel('FRESH','#155c46','#ffffe3','LOCAL   MARKET'),0,3.87,1.04,2.48,.88)
}

function till(e,w,i){
  const {box,atlas,decal,glow,cyl}=e
  box(0,.54,0,w,1.08,1.23,RED)
  box(0,.19,0,w,.28,1.26,COAL)
  box(0,1.12,0,w+.05,.11,1.31,SILVER)
  box(.3,1.18,0,w-.85,.035,.93,0x26282f)
  box(-1,1.28,.2,.44,.2,.51,WHITE)
  box(-1,1.48,.2,.09,.6,.08,NAVY)
  box(-1,1.7,.24,.63,.47,.12,NAVY,0,-.22)
  box(-1,1.7,.302,.53,.38,.018,0x89ebd4,0,-.22,0,glow)
  cyl(-1.6,2.1,-.37,.06,2.24,.06,SILVER)
  box(-1.6,3.05,-.37,.84,.92,.25,TEAL)
  decal(atlas.panel(String(i%9+1),'#008370'),-1.6,3.06,-.24,.8,.88)
  box(-1.6,3.54,-.37,.84,.08,.25,0xa2ff80,0,0,0,glow)
  for(let j=0;j<5;j++)box(j*.29,1.38,-.16+.12*(j%2),.255,.37,.21,[0xffb213,0xe74c36,TEAL,RED,WHITE][j],j*.12)
  decal(atlas.panel('CHECKOUT','#cf2835'),0,.78,.626,2,.42)
}

function cart(e,x,z){
  const {box,cyl,beam,steel}=e
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      cyl(x+.43*s,.13,z+.28*t,.24,.08,.24,COAL,0,PI/2)
      box(x+.43*s,.24,z+.28*t,.055,.27,.06,SILVER)
    }
    box(x,.32,z+.28*s,1.12,.05,.056,SILVER)
    beam(x+.44,.32,z+.28*s,x-.63,1.13,z+.28*s,.048,SILVER)
    for(let j=0;j<4;j++)box(x,.61+j*.14,z+.28*s,1.14,.027,.029,SILVER,0,0,0,steel)
    for(let j=-4;j<=4;j++)box(x+j*.139,.822,z+.28*s,.023,.46,.024,SILVER)
    box(x+.56*s,.81,z,.035,.46,.54,0x9db0bd,0,0,0,e.glass)
    box(x+.56*s,1.03,z,.04,.05,.58,SILVER)
    box(x-.56,.73,z+.28*s,.045,.92,.045,SILVER)
  }
  box(x-.62,1.16,z,.074,.076,.69,RED)
  box(x,.58,z,1.1,.035,.59,SILVER)
}

function pallets(e,w,i){
  const {box,atlas,decal,rng}=e
  for(const side of [-1,1]){
    box((w/2-.095)*side,2.9,0,.17,5.8,1.61,0x36638a)
    box((w/2-.095)*side,.42,.45,.22,.84,.86,GOLD)
  }
  for(let j=0;j<3;j++){
    box(0,j*1.89+.25,0,w,.23,1.75,0xef6429)
    for(let x=-1;x<=1;x++){
      const pos=x*(w-.47)/3
      box(pos,j*1.89+.44,0,(w-.6)/3,.135,1.63,WOOD)
      for(let r=0;r<(rng()>.24?2:1);r++){
        const y=j*1.89+.82+.652*r
        box(pos,y,0,(w-.6)/3,.64,1.35,rng()>.5?0xdfa96d:0xc18452)
        box(pos,y,.678,.092,.64,.01,0xf6d399)
        decal(atlas.panel('▲ ▲  FRAGILE','#e8cea6','#563830'),pos+.27,y,.69,.39,.16)
      }
    }
  }
  decal(atlas.panel('B-'+(i+10),'#235078'),0,4.05,.89,1,.32)
}

function doors(e,s,label){
  const {track,box,along,group,glow,atlas,decal}=e
  along(s)
  box(0,6.69,0,33,3.57,.43,0x4d6173)
  box(0,4.87,0,33,.18,.47,0xffd13e,0,0,0,glow)
  decal(atlas.panel(label,'#152838','#ffcf3c','STAFF   ACCESS    •    KEEP   CLEAR'),0,6.23,.231,6.37,1.85)
  for(const side of [-1,1]){
    box(side*14,2.51,0,4,5,.37,0x66747d)
    const panel=new T.Mesh(new T.BoxGeometry(5.5,4.84,.28),new T.MeshStandardMaterial({color:0x819aad,roughness:.4}))
    panel.rotation.y=track.yaw(s)
    group.add(panel)
    const start=track.limit(s,side)
    e.anim.push((t,d=0)=>{
      const dist=Math.abs(((s-d+1.5*track.length)%track.length)-.5*track.length)
      const f=T.MathUtils.smoothstep(dist,12,36)
      panel.position.copy(track.at(s,side*(start+5.88-f*2.85),2.42))
    })
    box(side*(start+.83),2.44,.28,.29,4.9,.28,GOLD)
    for(let k=0;k<8;k++)box(side*(start+.83),.26+k*.61,.43,.29,.21,.02,NAVY,0,0,.25)
  }
}

function market(e){
  const {track,quality,along,frame,gap,box,glow,decal,atlas}=e
  base(e,'grocery',-.04)
  route(e,'grocery',[0xe62738,0xfffcf0],.33)
  hall(e,8.8,0xd7dede,TEAL)
  const sections=[
    [22,'01   Breakfast','CEREAL   •   COFFEE   •   GRAINS','#b62638'],
    [54,'02   Produce','FRUIT   •   GREENS   •   JUICE','#057250'],
    [96,'FARM FRESH','TODAY’S   SPECIALS','#057250'],
    [135,'03   Pantry','BEANS   •   SOUP   •   SPICES','#b62638'],
    [171,'04   Frozen','DAIRY   •   ICE CREAM   •   PIZZA','#186090'],
    [212,'CHILL ZONE','PLEASE   MIND   THE   PEAS','#156796'],
    [276,'Dock  07','SHIPPING   &   RECEIVING','#38465d'],
    [335,'05   Snacks','CHIPS   •   DIPS   •   SALSA','#bc3036'],
    [380,'Checkout','12   ITEMS   OR   LESS','#007164'],
    [428,'EXPRESS','NO   LINE   CUTTING','#b52234']
  ]
  for(const [s,a,b,c] of sections)aisle(e,s,5.69,a,b,c,0,6.8)
  doors(e,239,'STOCKROOM');doors(e,301,'TO SALES FLOOR')
  for(const side of [-1,1]){
    let i=0
    for(let s=2;s<track.length-2;){
      const bend=track.curve(s)
      const w=4.18,lim=gap(s,side,w*.6)
      const turnFactor=T.MathUtils.clamp(1-side*bend*(lim+1.67),.53,1.64)
      const spacing=(w+.32)/turnFactor
      along(s,side*(lim+1.74),0,-side*PI/2)
      if(Math.min(Math.abs(s-239),Math.abs(s-301))<4.25){
        s+=4.55;continue
      }
      if(s>42&&s<109)produce(e,w,i)
      else if(s>166&&s<238)shelves(e,w,i,true)
      else if(s>239&&s<301)pallets(e,w,i)
      else if(s>372&&s<444)till(e,w,i)
      else shelves(e,w,i)
      if(i%7===2&&quality){
        along(s+spacing*.62,side*(gap(s+spacing*.62,side,1)+1.28),0,-side*PI/2)
        cart(e,0,0)
      }
      if(i%6===0){
        along(s,side*(lim+3.5),0,-side*PI/2)
        box(0,4.32,0,.66,8.64,.64,0xc9d1cf)
        box(0,4.49,0,.69,.96,.67,TEAL)
        decal(atlas.panel('SAVE','#087c64','#fff9cf'),0,4.5,.349,1.5,.69)
      }
      s+=spacing*(i%7===2?1.53:1);i++
    }
  }
  frame()
  // Deep sight lines between gondolas, suspended perforated banners.
  for(let x=-89;x<93;x+=6.6)for(let z=-78;z<78;z+=8.4){
    if(!e.clear(V(x,0,z),5,2)||Math.abs(x)>82||Math.abs(z)>67)continue
    box(x,1.4,z,2.55,2.8,7.65,0x997046)
    box(x,2.81,z,2.67,.33,7.83,RED)
    for(const dir of [-1,1]){
      for(let k=0;k<5;k++){
        if(quality>0)decal(products(atlas,(k+Math.abs(Math.round(x)))%12),x+dir*1.283,.52+k*.49,z,7.61,.46,dir*PI/2)
        if(quality>1)box(x,.29+k*.49,z,2.71,.05,7.82,WHITE)
      }
    }
  }
  for(let s=11;s<track.length;s+=24){
    for(const d of [-1,1]){
      const x=5.05*d
      along(s,x)
      const c=s>42&&s<111?'#078159':s>161&&s<241?'#246483':'#ba2132'
      box(0,6.92,0,.05,3,.04,NAVY)
      box(0,5.47,0,1.72,2.18,.085,0xfdf5df)
      decal(atlas.panel('SAVE',c),0,6.09,.052,1.62,.78)
      decal(atlas.panel('30%','#ffd324','#9c172c'),0,5.28,.052,1.62,.9)
      decal(atlas.panel('THIS WEEK',c),0,4.65,.052,1.62,.32)
      box(0,4.35,0,1.75,.057,.12,0xffebae,0,0,0,glow)
    }
  }
}

// Indoor concourse set pieces. Storefronts have real window depth and merchandise.
function palm(e,x,y,z,h){
  const {cyl,oval,pot,rng}=e
  pot(x,y+.56,z,1.65,1.12,1.65,0xe4dbcb)
  cyl(x,y+1.12,z,1.51,.075,1.51,0x5c473b)
  cyl(x,y+h*.5+.4,z,.32,h-.53,.32,0x8c6344)
  for(let i=0;i<9;i++){
    const a=i*2.4,m=(i%3+2)*h*.05,r=h*.45
    oval(x+Math.sin(a)*m,y+h+(i%3)*.28,z+Math.cos(a)*m,.58,.26,r,[0x086345,0x4c953e,0x1d7a46][i%3],a,rng()*.6-.24)
  }
}
function fountain(e,r=4,h=1){
  const {cyl,pot,oval,beam,glow,group,anim}=e
  cyl(0,.36,0,r*2,.72,r*2,0xe2d5bf)
  cyl(0,.63,0,r*2.06,.12,r*2.06,0x8f948c)
  cyl(0,.83,0,r*2.1,.25,r*2.1,WHITE)
  cyl(0,.96,0,r*1.95,.09,r*1.95,0x2ec8d9)
  for(let k=0;k<3;k++){
    const y=.99+k*1.43*h,w=(3-k)*.33*r
    cyl(0,y+.5*h,0,.58*h,h,.58*h,0xe2d2b4)
    pot(0,y+1.08*h,0,w,.62*h,w,WHITE)
    cyl(0,y+1.4*h,0,w,.07,w,0x57cad5,0,0,0,glow)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      const x=Math.sin(a)*w*.51,z=Math.cos(a)*w*.51
      beam(x,y+1.42*h,z,x*1.23,y-.1,z*1.23,.07,ICE,glow)
      oval(x*1.23,y,z*1.23,.31,.15,.33,0x9ae5ed,0,0,0,glow)
    }
  }
  const center=e.at(0,1+4.26*h,0)
  const jets=new T.InstancedMesh(new T.SphereGeometry(.075,5,4),new T.MeshBasicMaterial({color:0xbdffff}),80)
  group.add(jets)
  const m=new T.Matrix4()
  anim.push(t=>{
    for(let j=0;j<80;j++){
      let a=j%8*PI/4,f=(t*.8+Math.floor(j/8)*.1)%1
      m.makeTranslation(center.x+Math.cos(a)*f*h,center.y+f*(5.2-f*6.7)*h,center.z+Math.sin(a)*f*h)
      jets.setMatrixAt(j,m)
    }
    jets.instanceMatrix.needsUpdate=true
  })
}
function escalator(e){
  const {box,glass,glow}=e
  for(let i=0;i<35;i++){
    box(0,.2*i,.4*i-6.8,4.3,.23,.42,COAL)
    box(0,.2*i+.118,.4*i-6.994,4.3,.012,.03,GOLD)
  }
  box(0,2.93,0,4.3,.74,15.6,0x71808a,0,-.464)
  for(const x of [-2.16,0,2.16]){
    box(x,3.8,0,.16,1.57,15.65,0x7ab5c5,0,-.464,0,glass)
    box(x,4.62,0,.21,.15,15.65,COAL,0,-.464)
    box(x,3.32,0,.22,.083,15.65,0x63fcff,0,-.464,0,glow)
    for(let i=0;i<=7;i++)box(x,i+.42,i*2-7,.15,1.1,.15,SILVER)
  }
}
const shops=[
  ['BEAUX','#1f3d48','FINE   LEATHER'],['SOLE  MATES','#9e2740','FOOTWEAR'],['BLOOM','#934877','FASHION   HOUSE'],
  ['CASCADA','#0c6468','FRAGRANCES'],['T I M E','#25243d','WATCHES'],['BRIGHTS','#dc5d2a','SPORT   CLUB'],
  ['Ray  &  Jules','#472f2e','OPTICAL'],['L I L A','#5e4a7e','WOMENSWEAR'],['north 44','#284e59','OUTDOORS']
]
function storefront(e,shop,w=8){
  const {box,cyl,oval,decal,atlas,glass,glow,rng}=e
  const [name,tint,sub]=shops[shop%shops.length]
  box(0,2.9,-1.83,w,5.8,.34,0x534949)
  box(0,2.1,-1.54,w-.33,3.92,.33,shop%3?0xf1cf9c:0xbeb2af)
  box(0,4.66,-.16,w,1.33,3.95,tint)
  box(0,5.4,0,w+.19,.18,4.41,WHITE)
  box(0,5.56,0,w+.08,.11,4.27,0xffda9e,0,0,0,glow)
  box(0,4,-.18,w-.41,.09,3.73,0xffe7b0,0,0,0,glow)
  decal(atlas.panel(name,tint,'#fff7ce',sub,'bold'),0,4.66,1.829,w*.84,1.22)
  for(const side of [-1,1]){
    const mid=side*w*.308
    box(side*(w/2-.125),2,0,.25,4,4.09,0xe6d8c6)
    box(mid,2,1.56,w*.34,3.85,.055,0x75bedd,0,0,0,glass)
    box(side*w*.135,2,1.58,.086,4,.16,NAVY)
    box(mid,.19,.13,w*.347,.39,2.88,0xcbbb9e)
    box(mid,.76,.22,w*.287,.77,1.88,0xfdf2dd)
    for(const j of [-1,1]){
      const x=mid+j*.48
      if(shop%3===0){
        box(x,1.43,.3,.73,.55,.48,j===1?0xeba835:0xdf4556)
        e.hoop(x,1.71,.3,.43,.51,.38,0x5f3c2a)
      }else{
        cyl(x,1.7,.3,.063,1.32,.063,NAVY)
        oval(x,2.76,.3,.37,.49,.4,0xf1e2c2)
        box(x,2.11,.3,.55,.73,.36,j===1?tint:0xffecb1)
        e.pot(x,1.68,.3,.53,.4,.36,j===1?0xbe5852:0x465982)
        for(const d of [-1,1])box(x+d*.33,2.2,.3,.17,.44,.3,j===1?tint:WHITE,0,0,d*.39)
      }
      cyl(x,3.87,.41,.36,.12,.36,0xfff2cf,0,0,0,glow)
    }
  }
  box(0,2,-.84,w*.25,4,.06,0x2a2833)
  if(shop%3===1)decal(atlas.panel('SALE','#bb2c3a','#fcf4d8','HALF PRICE'),-w*.295,2,1.6,1.38,1.33)
}
function lunch(e,shop){
  const {cyl,box,oval,atlas,decal,glow}=e
  const [name,c]=[['WRAP CITY','#ac2428'],['MOCHA JO','#563424'],['TACO LOCO','#127865']][shop%3]
  box(0,1.96,-1,6.9,4,.62,c)
  box(0,.67,0,6.9,1.34,1.93,0xeaad6b)
  box(0,1.37,.05,7,.15,2,WHITE)
  box(0,3.81,0,7,.97,2.1,c)
  decal(atlas.panel(name,c),0,3.81,1.062,4.19,.84)
  for(let j=0;j<3;j++){
    decal(atlas.panel(['01   DRINKS','02   SPECIALS','03   SIDES'][j],'#34272f','#ffe8ad','$4.99   •   $6.49'),(j-1)*2.18,2.64,-.657,2.12,1.03)
    box((j-1)*2,1.5,.22,1.69,.11,.75,0xae9e93)
  }
  for(const j of [-1,1]){
    const x=j*1.75
    cyl(x,.54,2.96,.11,1.08,.11,NAVY)
    cyl(x,1.05,2.96,1.37,.124,1.37,WHITE)
    for(const d of [-1,1]){
      cyl(x+d*.93,.39,2.96,.09,.77,.09,SILVER)
      cyl(x+d*.93,.69,2.96,.64,.12,.64,c)
      box(x+d*1.19,.97,2.96,.11,.54,.62,c)
    }
  }
}

function mall(e){
  const {frame,along,track,box,cyl,glass,glow,atlas,decal,anim,group}=e
  base(e,'plaza',-.24)
  route(e,'plaza',[0x147b90,0xf4b644],.49)
  hall(e,18.35,0xecdcc5,0xb68f66,'mall')
  for(const [s,a,b] of [[26,'FOOD COURT','UPPER LEVEL    ↑'],[82,'THE GALLERY','LEVEL   2     •     LIFTS   →'],[164,'ATRIUM','FASHION  •  FITNESS  •  HOME'],[222,'P   PARKING','SOUTH   ENTRANCE'],[285,'LOWER LEVEL','SERVICE   CORRIDOR'],[353,'PALM PLAZA','FOUNTAIN   COURT']])
    aisle(e,s,5.2,a,b,'#152c42',0,6.55,18.1)
  for(let i=0;i<2;i++){
    const side=i*2-1
    let j=i*3
    for(let s=2;s<track.length-1;){
      const bend=track.curve(s),l=e.gap(s,side,5)
      const next=8/T.MathUtils.clamp(1-side*bend*(l+4),.52,1.6)
      const parking=s>233&&s<319,food=s<44||s>370
      along(s,side*(l+5.46),0,-side*PI/2)
      if(parking){
        box(0,-4,-1.27,9.1,8,8.44,0x777a83)
        box(0,3.5,-.7,12,7,1,0xa8a5a5)
        box(0,2,-.18,12,.94,.08,0xf1b72a)
        box(0,6.9,0,10,.48,14,0x8e919a)
        box(0,6.6,2,5.5,.12,.47,WHITE,0,0,0,glow)
        box(0,3.5,3.32,.8,7,.8,SILVER)
        box(0,1,3.32,.83,2,.83,0xdc9827)
        decal(atlas.panel('P  •  02','#194c81'),0,3.3,3.752,1.67,.74)
        for(const d of [-1,1]){
          box(d*1.96,.51,2.02,1.76,.73,4.25,j%2?TEAL:RED)
          box(d*1.96,1.13,1.93,1.61,.59,2.37,COAL)
          for(const k of [-1,1])box(d*1.96+k*.57,.58,4.18,.45,.15,.05,WHITE)
        }
      }else{
        box(0,-4,-1.31,9.8,8,8.46,0xefe4d4)
        if(side<0||food){
          if(food)lunch(e,j)
          else {
            storefront(e,j)
            if(track.at(s).y<3){
              along(s,side*(l+5.46),6.98,-side*PI/2)
              box(0,-.66,.15,9.63,1.31,9.85,0xf8e4cb)
              storefront(e,j+2)
            }
          }
        }else{
          for(let k=0;k<4;k++)box(k*2-3,.61,-4.9,.085,1.2,.084,SILVER)
          box(0,.56,-4.9,8.1,1.09,.05,0x4ba5bc,0,0,0,glass)
          box(0,1.2,-4.9,8.24,.1,.11,0x735145)
          if(j%3===0)palm(e,0,0,.88,4.88)
          if(j%3===1){
            cyl(0,7,0,.89,17,.89,WHITE)
            for(const h of [.43,4,6.8,9.4])cyl(0,h,0,1.16,.28,1.16,0xc79748)
          }
        }
      }
      j++;s+=next
    }
  }
  for(let s=0;s<track.length;s+=2.4){
    const h=track.at(s).y
    if(h<.18&&s%4.8>1)continue
    for(const side of [-1,1]){
      along(s,side*track.limit(s,side))
      box(side*.23,.79,0,.1,.65,1.37,0x86cce9,0,0,0,glass)
      box(side*.21,.79,0,.11,.7,.1,COAL)
    }
  }
  frame(V(-40,-.23,-15));fountain(e,5.5,1.36)
  frame(V(-25,-.23,10));fountain(e,4.5,1)
  frame(V(28,-.23,-24));fountain(e,5,2.1)
  frame(V(-8,-.23,-28),PI);escalator(e)
  frame(V(-32,-.23,20),PI/2);escalator(e)
  for(const x of [-52,-3,35]){
    frame(V(x,0,x===-52?11:-28))
    cyl(0,8,0,4.38,16,4.38,0x5aacbe,0,0,0,glass)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      cyl(Math.cos(a)*2.2,8,Math.sin(a)*2.2,.14,16,.14,0x907155)
    }
    for(let k=0;k<4;k++)cyl(0,.31+k*5,0,4.45,.36,4.45,0xebc377)
    const lift=new T.Mesh(new T.CylinderGeometry(1.96,1.96,2.5,12),new T.MeshStandardMaterial({color:0x529596,metalness:.4,roughness:.18}))
    lift.position.copy(e.at(0,1,0))
    group.add(lift)
    anim.push(t=>lift.position.y=6.25+Math.sin(t*.54+x)*4.9)
  }
  frame()
  for(let x=-85;x<90;x+=13)for(let z=-78;z<78;z+=15){
    if(!e.clear(V(x,0,z),7,3))continue
    if((x+z)%3===0)palm(e,x,-.22,z,6.6)
    else{
      cyl(x,9,z,1.23,18,1.23,0xe0cbaa)
      cyl(x,7,z,1.57,.35,1.57,0x8d6942)
    }
  }
}
