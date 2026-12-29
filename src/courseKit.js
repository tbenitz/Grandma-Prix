import * as T from 'three'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const tempColor=new T.Color()

function texture(canvas) {
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}

// Shared decal atlas. The extra border around each cell avoids distant mip bleeding.
function createAtlas(quality){
  const c=document.createElement('canvas'),n=quality?2048:1024
  c.width=c.height=n
  const g=c.getContext('2d')
  g.scale(n/3072,n/3072)
  const cache=new Map()
  function tile(key,fn){
    if (cache.has(key)) return cache.get(key)
    const i=cache.size
    if(i>=128) return [0,0,.25,1/32]
    const x=i%6*512, y=Math.floor(i/6)*128
    const uv=[(x+3)/3072,1-(y+125)/3072,(x+509)/3072,1-(y+3)/3072]
    g.save()
    g.translate(x,y); g.beginPath(); g.rect(0,0,512,128); g.clip()
    fn(g)
    g.restore()
    cache.set(key,uv)
    return uv
  }
  function panel(msg,bg='#173865',fg='#ffffff',sub='',font='900',custom=null){
    return tile(msg+bg+fg+sub+font,g=>{
      g.fillStyle=bg; g.fillRect(0,0,512,128)
      if(custom){custom(g);return}
      g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle'
      g.font=font+' '+(sub?73:87)+'px Arial, sans-serif'
      g.fillText(msg,256,sub?51:69,465)
      if(sub) {
        g.font='bold 27px Arial, sans-serif'; g.fillText(sub,256,102,465)
      }
    })
  }
  return {map:texture(c),tile,panel}
}

// Reuse a small set of geometries. Local instancing cells allow the renderer to
// reject scenery behind the camera without visiting each jar, bolt or leaf.
export function kit(id,track,quality){
  const group=new T.Group(),grounds=[]
  group.name='Venue '+(id+1)
  const atlas=createAtlas(quality), batches=new Map()
  const solid=new T.MeshStandardMaterial({roughness:.72,metalness:.035})
  const glow=new T.MeshBasicMaterial({toneMapped:false})
  const glass=new T.MeshStandardMaterial({roughness:.18,metalness:.13,transparent:true,opacity:.24,depthWrite:false})
  const steel=new T.MeshStandardMaterial({roughness:.28,metalness:.42})
  const graphics=new T.MeshBasicMaterial({map:atlas.map,toneMapped:false})
  const shapes={
    cube:new T.BoxGeometry(), cone:new T.ConeGeometry(.5,1,8),
    cyl:new T.CylinderGeometry(.5,.5,1,quality?12:8),
    pot:new T.CylinderGeometry(.5,.36,1,9),
    sphere:new T.SphereGeometry(.5,quality>=2?11:8,quality?6:4),
    nug:new T.IcosahedronGeometry(.52,0),
    canopy:new T.IcosahedronGeometry(.52,quality?1:0),
    fir:new T.ConeGeometry(.5,1,quality?18:10),
    hoop:new T.TorusGeometry(.47,.035,5,24)
  }
  // Break up the silhouette of repeated foliage without per-tree meshes.
  for(const [name,geo] of [['canopy',shapes.canopy],['fir',shapes.fir]]){
    const attr=geo.getAttribute('position')
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
      const noise=Math.sin(17*x-13*z+5*y)*Math.cos(11*y+13*x+14*z)
      let r=1+noise*.21
      if(name==='fir'){
        r=1+.19*Math.cos(9*Math.atan2(z,x))
        attr.setXYZ(i,x*r,y<0?y+.12*noise:y,z*r)
      }else attr.setXYZ(i,x*r,y*r,z*r)
    }
    geo.computeVertexNormals()
  }
  const mat=new T.Matrix4(),center=V(0,0,0),scale=V(0,0,0),rot=new T.Quaternion(),ang=new T.Euler()
  const decalPos=[],decalUV=[],decalIndex=[]
  let framePos=V(0,0,0),theta=0,C=1,S=0,seed=id*13+97
  function rng(){ seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296 }
  function pick(a){return a[Math.floor(rng()*a.length)]}
  function frame(p=V(0,0,0),yaw=0) {
    framePos=p;theta=yaw;C=Math.cos(yaw);S=Math.sin(yaw)
  }
  function along(s,d=0,y=0,yaw=0){
    frame(track.at(s,d,y),track.yaw(s)+yaw)
  }
  function at(x,y,z,target=new T.Vector3()){
    return target.set(framePos.x+x*C+z*S,framePos.y+y,framePos.z-x*S+z*C)
  }
  function shape(geo,x,y,z,w,h,d,color,yaw=0,rx=0,rz=0,m=solid) {
    at(x,y,z,center)
    const size=Math.max(w,h,d)
    const detail=size<1.24&&m===solid
    const cell=size<17&&m===solid?Math.floor(center.x/39)+'/'+Math.floor(center.z/39):''
    const key=geo+'-'+m.id+'-'+cell+(detail?'/small':'')
    let b=batches.get(key)
    if(!b) batches.set(key,b={geo:shapes[geo],m,matrices:[],rgb:[],detail})
    rot.setFromEuler(ang.set(rx,theta+yaw,rz,'YXZ'))
    mat.compose(center,rot,scale.set(w,h,d))
    mat.toArray(b.matrices,b.matrices.length)
    tempColor.set(color).toArray(b.rgb,b.rgb.length)
  }
  const make=name=>(...args)=>shape(name,...args)
  const canopy=make('canopy'),fir=make('fir'),box=make('cube'),oval=make('sphere'),cyl=make('cyl'),pot=make('pot'),cone=make('cone'),nug=make('nug'),hoop=make('hoop')
  function beam(x,y,z,X,Y,Z,r,color,m=solid){
    const a=X-x,b=Y-y,c=Z-z,l=Math.hypot(a,b,c)
    if(l>.001) box((x+X)/2,(y+Y)/2,(z+Z)/2,r,l,r,color,Math.atan2(a,c),Math.acos(b/l),0,m)
  }
  function decal(uv,x,y,z,w,h,yaw=0,rx=0){
    const k=decalPos.length/3
    at(x,y,z,center)
    rot.setFromEuler(ang.set(rx,theta+yaw,0,'YXZ'))
    for(let j=0;j<4;j++){
      const l=(j===1||j===2),t=j>1
      scale.set((l?.5:-.5)*w,(t?.5:-.5)*h,0).applyQuaternion(rot).add(center).toArray(decalPos,decalPos.length)
      decalUV.push(uv[l?2:0],uv[t?3:1])
    }
    decalIndex.push(k,k+1,k+2,k,k+2,k+3)
  }
  function mesh(p,u,i,m,c=null){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    if(u)g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
    if(c)g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    g.setIndex(i);g.computeVertexNormals()
    const obj=new T.Mesh(g,m)
    group.add(obj)
    return obj
  }
  const anim=[]
  function finish(){
    const cells=[],inside=[0,1,4,6,8,11,13].includes(id)
    const far=(inside?92:175)*(quality?1:.75)
    for(const b of batches.values()){
      const obj=new T.InstancedMesh(b.geo,b.m,b.rgb.length/3)
      obj.instanceMatrix.array.set(b.matrices)
      obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.rgb),3)
      obj.computeBoundingSphere()
      const {center,radius}=obj.boundingSphere
      if(radius<60){
        const drawRange=b.detail?[24,37,53,74,far][quality]??far:far
        cells.push({obj,center,distance2:(radius+drawRange)**2})
      }
      group.add(obj)
    }
    group.cull=eye=>{
      group.cutawayCamera?.(eye)
      for(const b of cells)b.obj.visible=eye.distanceToSquared(b.center)<b.distance2
    }
    if(quality&&grounds.length)ambientPrint(group,grounds[0],batches,id)
    if(decalIndex.length)mesh(decalPos,decalUV,decalIndex,graphics)
    group.animate=(time,dist)=>{ for(let i=0;i<anim.length;i++)anim[i](time,dist) }
    batches.clear();decalPos.length=decalIndex.length=decalUV.length=0
    return group
  }
  // For preventing deep scenery from crossing back onto a neighboring bend.
  const samples=Array.from({length:Math.ceil(track.length/3)},(_,i)=>track.at(i*3))
  function clear(p,rad,extra=0){
    for(let k=0;k<samples.length;k++){
      const a=samples[k]
      const dx=p.x-a.x,dz=p.z-a.z,rr=track.width+rad+extra
      if(dx*dx+dz*dz<rr*rr)return false
    }
    return true
  }
  function gap(s,side,r=0){
    return Math.max(track.limit(s,side),track.limit(s-r,side),track.limit(s+r,side))
  }
  return {id,track,quality,group,grounds,rng,pick,atlas,solid,steel,glass,glow,box,cyl,oval,beam,cone,pot,nug,canopy,fir,hoop,frame,at,along,decal,mesh,anim,finish,clear,gap}
}

// Bake contact and directional shadows into one world-space overlay for the
// surrounding ground. The racing surface and rider shadows are separate.
function ambientPrint(group,ground,batches,id){
  const size=1024,w=ground.geometry.parameters.width,k=size/w
  const c=document.createElement('canvas');c.width=c.height=size
  const g=c.getContext('2d'),outdoor=[2,3,7,8,12,14].includes(id)
  g.fillStyle='rgba(18,15,44,.26)'
  for(const b of batches.values()){
    if(b.m.isMeshBasicMaterial||b.m.transparent)continue
    const m=b.matrices
    for(let i=0;i<m.length;i+=16){
      const h=Math.hypot(m[i+4],m[i+5],m[i+6]),u=Math.hypot(m[i],m[i+1],m[i+2]),v=Math.hypot(m[i+8],m[i+9],m[i+10])
      const y=m[i+13]-ground.position.y
      if(y+h*.5<0||y-h*.5>(outdoor?2:.6)||Math.max(u,v)>13||u*v<.22)continue
      const x=(m[i+12]-ground.position.x+w/2)*k,z=(m[i+14]-ground.position.z+w/2)*k
      const a=Math.atan2(m[i+2],m[i]),cs=Math.cos(a),sn=Math.sin(a)
      const len=outdoor?Math.min(4,y*.7):0
      g.setTransform(k*cs,k*sn,-k*sn,k*cs,x,z)
      g.fillRect(-u*.5-.28,-v*.5-.28,u+.56,v+.56)
      if(len>.45){
        g.setTransform(k*cs,k*sn,-k*sn,k*cs,x+len*k,z-len*k*.5)
        g.fillRect(-u*.5,-v*.5,u,v)
      }
    }
  }
  const layer=document.createElement('canvas')
  layer.width=layer.height=size
  const fx=layer.getContext('2d')
  fx.filter='blur(2px)';fx.drawImage(c,0,0)
  const shade=new T.Mesh(ground.geometry,new T.MeshBasicMaterial({map:texture(layer),transparent:true,opacity:.86,depthWrite:false,toneMapped:false}))
  shade.rotation.x=-Math.PI/2;shade.position.copy(ground.position);shade.position.y+=.012
  group.add(shade)
}

// Small deterministic material swatches tiled in world metres.
function surface(kind,rng){
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d')
  const palette={
    grocery:['#dddcd2','#d3d4cc','#cecdc6','#dedbd3','#d2d2cb'],
    plaza:['#f0dfcf','#dfd5c6','#ece4d9','#eee2d0'],
    road:['#5d6571'],stone:['#b8ad9c','#afa494','#cabca6'],
    turf:['#83ac4c','#7fa649'],deck:['#c59265','#d4a576','#c58d62','#e4b782'],
    carpet:['#712866','#682453'],snow:['#e0eff9'],sand:['#e8ca96']
  }
  const a=palette[kind]||palette.road
  const planks=kind==='deck', tile=['grocery','plaza','stone'].includes(kind)
  const rows=planks?32:kind==='grocery'?8:kind==='stone'?12:4,cols=planks?2:rows
  g.fillStyle='#706e68';g.fillRect(0,0,512,512)
  for(let j=0;j<rows;j++)for(let i=planks?-1:0;i<cols;i++){
    g.fillStyle=a[Math.floor(rng()*a.length)]
    const x=(i+(planks?j%2/2:0))*512/cols,y=j*512/rows
    g.fillRect(x,y,512/cols-(planks||tile?1:0),512/rows-(planks||tile?1:0))
    if(tile){
      g.fillStyle='rgba(255,255,255,.65)';g.fillRect(x,y,512/cols,1);g.fillRect(x,y,1,512/rows)
    }
    if(planks)for(let r=0;r<12;r++){
      g.fillStyle='rgba(85,45,27,.09)';g.fillRect(x+rng()*180,y+15*rng(),rng()*57+6,1)
    }
  }
  const img=g.getImageData(0,0,512,512),d=img.data,grain=tile?11:kind==='turf'?66:43
  for(let i=0;i<d.length;i+=4){
    const n=(rng()-.5)*grain-(rng()<.016?25:0)
    d[i]+=n;d[i+1]+=n;d[i+2]+=n
  }
  g.putImageData(img,0,0)
  if(kind==='grocery'||kind==='plaza'){
    g.filter='blur(9px)'
    for(let x=83;x<512;x+=173){
      g.fillStyle='rgba(255,255,255,.33)'
      g.fillRect(x,46,kind==='plaza'?58:29,401)
      g.fillStyle='rgba(255,255,255,.29)'
      g.fillRect(x+5,47,kind==='plaza'?42:16,394)
    }
    g.filter='none'
  }
  return texture(c)
}

export function base(e,kind,y=0,color=0xffffff,extent=380){
  const mat=new T.MeshStandardMaterial({color,roughness:.78,map:surface(kind,e.rng)})
  const n=extent/7
  mat.map.repeat.set(n,n)
  const p=new T.Mesh(new T.PlaneGeometry(extent,extent),mat)
  p.rotation.x=-Math.PI/2;p.position.y=y;e.group.add(p);e.grounds.push(p)
  return p
}

// Continuously swept racing surface, including tapered shortcut shoulders,
// cast-edge shading, corner boards, rails, racing tape and hazard stripes.
export function route(e,kind,colors,rail=.39){
  const {mesh,track,rng,atlas,decal,along,glow,box}=e
  const N=Math.ceil(track.length/.95),step=track.length/N
  const floor=['grocery','plaza'].includes(kind)
  const tex=surface(kind,rng)
  const floorMat=new T.MeshStandardMaterial({
    map:tex,vertexColors:true,roughness:floor?.32:.74,metalness:floor?.08:.018,side:T.DoubleSide
  })
  const curbMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,side:T.DoubleSide})
  const buffers=[[],[]].map(()=>({p:[],u:[],i:[],c:[]}))
  const make=(b,a,z,c1,c2,u1,u2,v)=>{
    const start=b.p.length/3
    a.toArray(b.p,b.p.length);z.toArray(b.p,b.p.length)
    b.u.push(u1,v,u2,v)
    b.c.push(...c1,...c2)
    if(v>0)b.i.push(start-2,start-1,start,start,start-1,start+1)
  }
  const rgb=c=>new T.Color(c).toArray()
  const lit=[1,1,1], shade=[.42,.4,.38],dark=[.25,.26,.29]
  const stripes=[...colors.map(rgb),dark,rgb(0xd3bc9e),rgb(0x815636)]
  for(const side of [-1,1]){
    for(let j=0;j<2;j++){
      for(let i=0;i<=N;i++){
        const s=i*step,lim=track.limit(s,side)
        const a=j===0?0:lim-.93,b=j===0?lim-.93:lim+.13
        const pt=x=>track.at(s,side*x,0)
        const x=side<0?b:a,z=side<0?a:b
        make(buffers[0],pt(x),pt(z),j===1&&side<0?shade:lit,j===1&&side>0?shade:lit,side*x/6,side*z/6,s/6)
      }
    }
    const strips=[[-.43,.014,-.29,.014,1],[-.24,.015,-.17,.015,0]]
    if(rail>0)strips.push([0,.006,0,.075,2],[0,.075,0,rail,-1],[0,rail,.13,rail,-1],[.13,rail,.13,-.32,2])
    if(e.id===1)strips.push([.12,-.04,4.26,-.04,3],[4.26,-.04,4.26,-.53,2],
      [.04,1.12,.04,1.02,4],[.04,1.12,.18,1.12,4])
    for(const [x,y,x2,y2,k] of strips){
      for(let i=0;i<=N;i++){
        const s=i*step,l=track.limit(s,side),col=k<0?stripes[(i>>1)%2]:stripes[k]
        let a=track.at(s,side*(l+x),y),b=track.at(s,side*(l+x2),y2)
        if(side<0)[a,b]=[b,a]
        make(buffers[1],a,b,col,col,0,1,s)
      }
    }
  }
  buffers.forEach(({p,u,i,c},j)=>mesh(p,u,i,j?curbMat:floorMat,c))
  shortcutArcades(e)
  for(let s=7;s<track.length-4;s+=7){
    const turn=Math.sin(track.yaw(s+9)-track.yaw(s-6))
    if(Math.abs(turn)<.36)continue
    const side=Math.sign(turn),l=track.limit(s,side)
    const face=atlas.tile('chevron'+side,g=>{
      g.fillStyle='#102338';g.fillRect(0,0,512,128)
      g.fillStyle='#ffee42'
      if(side<0){g.translate(512,0);g.scale(-1,1)}
      for(let i=0;i<4;i++){
        g.beginPath()
        for(const [x,y] of [[115,7],[70,7],[11,64],[70,121],[115,121],[59,64]])g.lineTo(128*i+x,y)
        g.fill()
      }
    })
    along(s,side*(l+.62),e.id===1?.65:0,-side*1.05)
    box(0,.42,0,.14,.84,.13,0x324454)
    box(0,.97,0,2.29,.70,.10,0x202c38)
    decal(face,0,.97,.054,2.26,.68)
    box(0,1.32,0,2.29,.045,.10,0xffc51b,0,0,0,glow)
  }
}

// The shortcut apron follows the existing road. Mark the entry before the
// fastest line, carry its colour around the corner and let it fade on exit.
// All ground supports are on the far side of the outside rail.
const cutaways=[
  ['Produce Express','Stockroom Run','Staff Exit',0xcf2739,0xffecac,'awning'],
  ['Service Ramp','Sky Bridge','South Garage',0x126777,0xffda88,'glass'],
  ['Clubhouse','Poolside','Cart Path',0x236e54,0xe9e8ab,'garden'],
  ['Caddie Lane','Fairway Cut','Bunker Bridge',0x19694f,0xbaff86,'garden'],
  ['Priority Lane','Crew Access','Baggage Run',0x174d94,0xffda46,'glass'],
  ['Crew Deck','Captain’s Cut','Lido Link',0x1a568e,0xffddd4,'awning'],
  ['Caller’s Lane','Bonus Row','Prize Booth',0x8c206a,0xffde34,'neon'],
  ['Pine Pass','Cabin Trail','Alpine Drop',0x754831,0xffca72,'garden'],
  ['Potting Shed','Glasshouse','Garden Gate',0x19875a,0xd1f78a,'garden'],
  ['VIP Valet','Rooftop Lane','Fountain Row',0x60248c,0xff55d6,'neon'],
  ['Midway','Ticket Booth','Vendor Alley',0xc21c50,0xffbe33,'awning'],
  ['Fossil Lab','Art Vault','Curator’s Cut',0x493251,0xf7cc70,'glass'],
  ['Pier Lane','Tideway','Beach Bar',0x117982,0xffce71,'awning'],
  ['Stock Aisle','Pick & Pack','Loading Bay',0x1e4481,0xffc931,'glass'],
  ['Side Street','Park Path','Driveway',0x284e5e,0xff9450,'garden']
]
function shortcutArcades(e){
  const {id,track,box,mesh,glow,along,beam,atlas,decal}=e
  const names=cutaways[id]
  if(!names||!track.cuts.length)return
  const [,,,paint,accent,style]=names
  const garden=style==='garden',neon=style==='neon',awning=style==='awning'
  const body=garden?0x69422c:neon?0x2d233f:0x183146
  const light=0x5cffe0
  const lamp=[],trackMarks=[],trim=[],pulse=[]
  // A single buffer for the stationary strips, a separate one for the upper
  // rails so a high spectator camera can see through to the steering line.
  function segment(out,d,a,b,x,y,u,v,col){
    const left=track.at(a,d*x,y),right=track.at(a,d*u,v)
    const nextLeft=track.at(b,d*x,y),nextRight=track.at(b,d*u,v)
    out.push([left,right,nextLeft,nextRight,col])
  }
  const overhead=[]
  function draw(strips,lit,upper=false){
    if(!strips.length)return
    const xyz=[],indices=[],colors=[]
    for(const [a,b,c,d,tint] of strips){
      const i=xyz.length/3
      const color=new T.Color(tint)
      for(const v of [a,b,c,d]){
        v.toArray(xyz,xyz.length);color.toArray(colors,colors.length)
      }
      indices.push(i,i+1,i+2,i+2,i+1,i+3)
    }
    const opts={vertexColors:true,side:T.DoubleSide}
    const mat=lit?new T.MeshBasicMaterial({...opts,toneMapped:false}):new T.MeshStandardMaterial({...opts,roughness:.47})
    const o=mesh(xyz,null,indices,mat,colors)
    if(upper)overhead.push(o)
    return o
  }
  const heights=[]
  for(const [slot,cut] of track.cuts.entries()){
    const {s,len,side:d}=cut
    const start=s+6.5,end=s+len-6.5
    if(end-start<3)continue
    const span=end-start,legs=Math.max(3,Math.ceil(span/(garden?4.3:5.4)))
    const inner=track.width+.22,outer=track.width+4.31,middle=(inner+outer)*.5
    const h=id===0&&slot===0?6.02:5.54
    const title=names[slot]
    const sign=atlas.tile('cut'+slot,g=>{
      g.fillStyle='#102439';g.fillRect(0,0,512,128)
      g.fillStyle='#62ffe0';g.fillRect(0,0,13,128)
      g.fillStyle='#62ffe0';g.font='900 26px Arial';g.textBaseline='middle'
      g.fillText('BOOST    /    0'+(slot+1),34,29)
      g.font='900 61px Arial';g.fillStyle='#fff9da'
      g.fillText(title.toUpperCase(),33,85,443)
      g.fillStyle='#62ffe0'
      if(d<0){g.translate(896,0);g.scale(-1,1)}
      for(let j=0;j<3;j++){
        const x=413+j*23
        g.beginPath();g.moveTo(x,15);g.lineTo(x+14,15);g.lineTo(x+25,28)
        g.lineTo(x+14,41);g.lineTo(x,41);g.lineTo(x+11,28);g.fill()
      }
    })
    along(start,d*middle)
    box(0,h,0,4.16,1.24,.26,body)
    decal(sign,0,h,.136,4.06,1.13)
    box(0,h-.66,0,4.17,.058,.25,light,0,0,0,glow)
    box(0,h+.66,0,4.17,.068,.25,accent,0,0,0,glow)
    for(let k=0;k<=legs;k++){
      const at=start+span*k/legs
      along(at,d*outer)
      box(0,h*.5,0,.22,h,.21,body)
      box(0,.68,0,.35,1.36,.34,paint)
      box(-d*.121,2.88,0,.055,2.83,.115,light,0,0,0,glow)
      beam(0,4.27,0,-d,5.41,0,.143,body)
      box(-d*2.01,h,0,4.18,.19,.21,body)
      box(-d*2.04,h-.121,0,3.76,.062,.11,neon&&k%2?accent:light,0,0,0,glow)
      if(garden){
        box(-d*.38,h+.19,0,.56,.28,.63,0x68923b)
        box(-d*.36,h+.39,0,.34,.17,.32,0xeba342)
      }
    }
    const n=Math.ceil(span/.68)
    for(let j=0;j<n;j++){
      const a=start+j*span/n,b=start+(j+1)*span/n
      heights.push(track.at(a,d*middle,h))
      for(const x of [inner,outer]){
        segment(trim,d,a,b,x,h-.12,x,h+.14,paint)
        segment(lamp,d,a,b,x-.071,h-.13,x+.055,h-.13,neon&&j%5<2?accent:light)
      }
      if(awning){
        const color=j%2?paint:0xfff3de
        segment(trim,d,a,b,inner,h,outer,h+.32,color)
        segment(trim,d,a,b,inner,h,inner,h-.27,color)
      }else if(garden&&j%3===1){
        segment(trim,d,a,b,inner,h+.12,outer,h+.12,0xb48857)
      }else if(style==='glass'){
        segment(trim,d,a,b,inner,h+.14,outer,h+.14,j%6?0x90c9d6:0x628797)
      }
      if(j%4<3){
        for(const x of [inner+.09,outer-.59]){
          segment(trackMarks,d,a,b,x-.043,.032,x+.164,.032,0x0a635b)
          pulse.push([trackMarks.length*4,j])
          segment(trackMarks,d,a,b,x,.044,x+.123,.044,light)
        }
      }
    }
  }
  draw(trim,false,true);draw(lamp,true,true)
  const runway=draw(trackMarks,true)
  if(runway&&e.quality){
    const shades=[0x32d8b2,0x49ead0,0x65ffe0,0xc7ffef,0xffffff,0x97ffe6,0x48f8dd,0x40debb].map(c=>new T.Color(c))
    const colors=runway.geometry.getAttribute('color')
    let phase=-1
    e.anim.push(t=>{
      const step=Math.floor(13*t)&7
      if(step===phase)return
      phase=step
      for(const [offset,j] of pulse){
        const {r,g,b}=shades[(j-step)&7]
        for(let i=0;i<4;i++)colors.setXYZ(offset+i,r,g,b)
      }
      colors.needsUpdate=true
    })
  }
  e.group.cutawayCamera=eye=>{
    let nearest=Infinity,index=-1
    for(let i=0;i<heights.length;i++){
      const p=heights[i],d=(eye.x-p.x)**2+(eye.z-p.z)**2
      if(d<nearest){nearest=d;index=i}
    }
    const seeThrough=index>=0&&nearest<120&&eye.y>heights[index].y-.22
    for(const roof of overhead)roof.visible=!seeThrough
  }
}
