import * as T from 'three';
import {finishPass} from './finishPass.js';
import {sceneFor,models,clamp,shadow,ball,box,mesh,texture,decal,dispose,renderer} from './graphics.js';
import {createRider} from './riders.js';
import {buildCourse} from './courses.js';
import {parcel,hazard,timing,gadget,markings} from './props.js';
import {makeTrack} from './track.js';
const pi=Math.PI,sin=Math.sin,cos=Math.cos,v=(...p)=>new T.Vector3(...p);
function attach(p,o){p.add(o);return o}
export function rider(id,machine,parts={},lod=0){
 const o=createRider(id,machine,parts,lod);
 if(lod<2)o.mount?.add(models.badge.clone());
 return o;
}
function place(track,obj,s,x=0,y=0,a=0){
 track.at(s,x,y,obj.position);
 obj.rotation.set(Math.atan2(track.height(s+.8)-track.height(s-.8),1.6),track.yaw(s)-a,0,'YXZ');
}
function particles(scene,count){
 const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({toneMapped:false}),count);
 const shape=new T.Object3D(),temp=new T.Color(),data=[];
 m.frustumCulled=false;scene.add(m);
 return {
   spray(pos,c,n=1,speed=1){
    for(let j=0;j<n;j++){
     if(data.length>=count)data.shift();
     const rnd=()=>Math.random()-.5;
     data.push({p:pos.clone(),color:c||[0xff265b,0xffce2c,0x29e3df,0xfff6dc,0x8143ed][j%5],life:speed*(.31+Math.random()*.4),d:v(rnd()*7*speed,(.8+Math.random()*5)*speed,rnd()*7*speed)})
    }
   },
   draw(dt){
    for(let j=data.length-1;j>=0;j--){
      const a=data[j];a.life-=dt;if(a.life<=0){data.splice(j,1);continue}
      a.p.addScaledVector(a.d,dt);a.d.y-=10*dt;
      shape.position.copy(a.p);shape.rotation.set(a.life*9,j,a.life*12);shape.scale.set(.165,.066,.05).multiplyScalar(Math.min(1,a.life*6));shape.updateMatrix();
      m.setMatrixAt(j,shape.matrix);m.setColorAt(j,temp.set(a.color))
    }
    m.count=data.length;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
   }
 }
}
export function bubble(parent){
 const o=ball(parent,new T.MeshStandardMaterial({color:0x64efff,transparent:true,opacity:.23,depthWrite:false,roughness:.15,metalness:.36}),0,1,0,1.14,1.27,1.27);
 mesh(o,new T.TorusGeometry(.955,.019,6,36),0x6dffff,0,0,0,false).rotation.x=pi/2;
 return o
}
function stadium(scene,track){
 const mat=texture(1024,1024,(g,w,h)=>{
   g.fillStyle='#f2dbac';g.fillRect(0,0,w,h);
   g.strokeStyle='#dbbf89';g.lineWidth=2;for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=32)g.strokeRect(x,y,32,32);
   g.translate(512,512);g.lineWidth=18;
   for(let [i,c] of [[1,'#ff3554'],[-1,'#008e9d']]){
     g.strokeStyle=c;g.beginPath();g.ellipse(0,0,(20+i*6.5)*12.8,(16+i*6.5)*12.8,0,0,2*pi);g.stroke()
   }
 });
 mesh(scene,new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({map:mat})).rotation.x=-pi/2;
 for(const d of [-1,1])for(let j=0;j<56;j++){
   const s=track.length*j/56;
   const g=attach(scene,new T.Group());place(track,g,s,7.7*d);
   box(g,j%2?0xf53250:0x70289a,0,.6,0,1.8,1.2,3.6);
   box(g,0xffdf3f,0,1.23,0,1.86,.1,3.6);
   if(d===1&&j%3===0){
     box(g,0x244966,2,2,0,1,4,8);
     for(let i=0;i<5;i++)box(g,[0xeb3352,0xffb432,0x18a68e][(i+j)%3],1.42,1.44+i*.54,0,.47,.42,7.8)
   }
 }
 const sign=texture(1024,174,(c,w,h)=>{c.fillStyle='#d21f4b';c.fillRect(0,0,w,h);c.fillStyle='white';c.font='italic 900 120px Barlow';c.textAlign='center';c.fillText('BASKET BRAWL',512,128,954)});
 for(let i=0;i<8;i++){const g=attach(scene,new T.Group());place(track,g,track.length*i/8,-10.5);g.rotation.y+=pi/2;decal(g,sign,0,3,0,8,1.4)}
 return new T.Group()
}
export function raceWorld(race,q){
 const {track:t,config:c}=race,scene=sceneFor(t.id,q);
 const lens=race.nPlayers===1?finishPass(renderer,q,c.blur):null;
 const venue=race.battle?stadium(scene,t):buildCourse(t.id,t,q);
 scene.add(venue);
 const lights=race.battle?()=>{}:timing(scene,t,0,race.finishS?'START':'GRANDMA  GRAND  PRIX');
 if(race.finishS)timing(scene,t,race.finishS,'FINISH')(1);
 markings(scene,t,race.ramps);
 const racers=race.racers.map(r=>{
   const root=attach(scene,new T.Group());
   const body=attach(root,rider(r.driver,r.scooter,r.id===0?c.parts:r.id===1&&r.human?c.parts2:{},r.human?1:2));
   const shade=shadow(scene);
   const aura=bubble(root);
   const umbrella=attach(root,gadget(16));umbrella.position.y=2.53;
   const yarn=attach(root,new T.Group());
   for(const x of [-.39,.39])for(let i=0;i<3;i++){const hoop=mesh(yarn,new T.TorusGeometry(.255,.029,5,18),0xff1781,x,.26,.51,false);hoop.rotation.y=pi/2+i*.32-.34;hoop.rotation.x=i*.4}
   const nozzle=attach(root,new T.Group());
   for(let x of [-.33,.33]){
    mesh(nozzle,new T.ConeGeometry(.13,1.8,10),0x68faff,x,.29,1.63,false).rotation.x=pi/2;
    mesh(nozzle,new T.ConeGeometry(.1,1.35,10),0xfffc94,x,.29,1.32,false).rotation.x=pi/2
   }
   if(c.mode==='team')ball(root,r.team?0xff263f:0x158aff,0,2.1,0,.16,.16,.16,false);
   return {root,body,shade,aura,yarn,nozzle,umbrella}
 });
 const stuff=race.obstacles.map(a=>attach(scene,hazard(a.kind)));
 const boxes=race.pickups.map(()=>attach(scene,parcel()));
 const coin=attach(scene,gadget(29));
 const sparks=particles(scene,q?248:110),shots=new Map();
 const cams=[0,1].map(()=>new T.PerspectiveCamera(62,1,.055,q?190:115));
 const around=(s,range,rs)=>rs.slice(0,race.nPlayers).some(r=>Math.abs(race.delta(r.s,s))<range);
 let frame=0;
 function draw(state,dt=1/60,events=[]){
   frame++;const {time:time,racers:rs}=state;
   venue.animate?.(time,rs[0].s);lights(time);
   for(const e of events){
    if(['hit','block','crash','land','pickup','cut','finish','clear'].includes(e.type)||e.type==='use'&&e.item===4)
     sparks.spray(t.at(e.s,e.x,e.y+.67),e.type==='block'?0x5deaff:0,e.type==='pickup'?12:35,1.25)
   }
   rs.forEach((r,i)=>{
     const unit=racers[i],{root,body,shade,aura,yarn,nozzle,umbrella}=unit;
     root.visible=shade.visible=!r.out&&(r.human||around(r.s,q?66:46,rs));if(!root.visible)return;
     place(t,root,r.s,r.x,r.y+.014,r.yaw);place(t,shade,r.s,r.x,.041,r.yaw);shade.rotation.x-=pi/2;
     shade.scale.setScalar(.91*r.scale/(1+r.y*.15));root.scale.setScalar(r.scale);
     if(r.human||around(r.s,26,rs)||frame%3===i%3)body.animate({...r,time,enter:clamp((-time-2.1)*1.14,0,1)});
     const active=id=>r.fx?.[id]>0;
     aura.visible=[7,9,21,29].some(active);if(aura.visible){aura.material.color.set(active(29)?0xffc62e:active(7)?0xff64b7:0x65edff);aura.rotation.z=time*2}
     yarn.visible=active(0);umbrella.visible=active(16)&&r.y>.1;
     nozzle.visible=r.boost>.03;nozzle.scale.z=.65+Math.abs(sin(time*22))*.46;
     if((r.boost||r.drift>.05||r.hit>.1)&&dt>0&&around(r.s,28,rs)){
       const col=r.hit?0xff5544:r.boost?0x17ebff:[0xffddb3,0xffac24,0x47efff,0xe759ff][r.tier];
       sparks.spray(t.at(r.s-.58,r.x+(frame%2?.41:-.41),r.y+.21),col,2,.55)
     }
     if(r.use>.02&&r.item>=0){
       if(unit.held?.item!==r.item){unit.held?.removeFromParent();unit.held=attach(root,gadget(r.item));unit.held.item=r.item;unit.held.scale.setScalar(.52)}
       unit.held.visible=true;unit.held.position.set(-.58,1.45+r.use*.18,-.24);unit.held.rotation.y=time*5
     }else if(unit.held)unit.held.visible=false;
   });
   state.pickups.forEach((a,i)=>{
     const o=boxes[i];o.visible=a.cool<=0&&around(a.s,65,rs);
     if(o.visible){place(t,o,a.s,a.x,a.y+.11*sin(time*3+i));o.rotation.y+=time*1.43+i;o.rotation.z=.09*cos(time*2)}
   });
   state.obstacles.forEach((a,i)=>{
     const o=stuff[i];o.visible=a.cool<=0&&around(a.s,69,rs);
     if(o.visible)place(t,o,a.s,a.x,a.y+.03,a.kind==='cart'?pi/2:a.kind==='ball'?time*3:.17)
   });
   coin.visible=race.mode==='golden';
   if(coin.visible){const p=state.carrier<0?state.coupon:rs[state.carrier];place(t,coin,p.s,p.x,state.carrier<0?1:2.6,time*2);coin.scale.setScalar(1.62)}
   const alive=new Set();
   state.shots.forEach((p,i)=>{
    const key=p.item+'-'+i;alive.add(key);
    if(!shots.has(key))shots.set(key,attach(scene,gadget(p.item)));
    const m=shots.get(key),k=p.item;
    place(t,m,p.s,p.x,Math.max(p.y,.04),[1,12,10,2,17,5].includes(k)?0:p.age*3);
    if(k===14||k===5||k===0)m.rotation.x+=p.age*8;
    if(k===1||k===12)m.children.forEach((n,i)=>n.position.y=(i?1:-1)*(.174+.06*sin(time*34)));
    if(k===6)m.rotation.z=time*5;
   });
   for(const [k,m] of shots)if(!alive.has(k)){m.removeFromParent();shots.delete(k)}
   sparks.draw(dt);
 }
 function render(state,slot,view,orb=null){
   const cam=cams[slot],r=state.racers[slot],s=r.s,x=r.x,first=view===2 && !orb;
   const back=view===4,dir=back?-1:1;
   const [dist,high,range,fov]=[[5.55,2.79,6.3,59],[3.69,2.03,4.5,67],[-.42,1.56,10,76],[6.55,3.35,7.4,71],[5.4,2.5,5,62],[.6,7.5,.7,75],[4,1.73,1,54]][view];
   const w=innerWidth,h=innerHeight/race.nPlayers;
   cam.aspect=w/h;cam.fov=(fov+(r.boost||0)*6+Math.abs(r.speed)*.105)*(race.nPlayers===2?.86:1);cam.updateProjectionMatrix();
   const off=x*(first?1:.96);
   if(orb||view===6){
     const a=orb?.a??Math.sin(state.time*.76)*2.4,b=orb?.b??.29,d=orb?.d??4.3;
     cam.position.copy(t.at(s+cos(a)*cos(b)*d,x+sin(a)*cos(b)*d,r.y+1+sin(b)*d));
     cam.lookAt(t.at(s,x,r.y+.95))
   }else{
    const slope=t.height(s-dist*dir)-t.height(s);
    cam.position.copy(t.at(s-dist*dir,off,high+r.y*(first?1:.54)-slope*.48));
    const aim=t.at(s+dir*range,x*(first?.91:.73)+r.yaw*(first?3:1.05),r.y*(first?1:.43)+(first?1.31:.72));
    cam.lookAt(aim);cam.rotateZ(-r.steer*.021*(1+r.drift));
   }
   const own=racers[slot].body;
   own.driver.visible=!first; // keep the dashboard and front basket
   renderer.setViewport(0,innerHeight-(slot+1)*h,w,h);
   if(race.nPlayers>1){renderer.setScissorTest(true);renderer.setScissor(0,innerHeight-(slot+1)*h,w,h)}
   const hide=racers.filter((o,j)=>j!==slot&&o.root.visible&&!orb&&view!==6&&o.root.position.distanceToSquared(cam.position)<15&&Math.abs(state.racers[j].x-x)<2.36&&race.delta(state.racers[j].s,s)*dir<-.85);
   for(const o of hide)o.root.visible=false;
   venue.cull?.(cam.position);
   if(lens)lens.draw(scene,cam,orb?0:r.speed,orb?0:r.boost);else renderer.render(scene,cam);
   own.driver.visible=true;
   for(const o of hide)o.root.visible=true;
   if(race.nPlayers>1){renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)}
 }
 return {scene,draw,render,racers,dispose:()=>{lens?.dispose();dispose(scene)}}
}
