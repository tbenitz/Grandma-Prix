// Batch profiles and swept splines by moving joint. Each assembly has its own
// buffers so a retired pit display can be disposed without touching the race.
import * as T from 'three';
export const {sin,cos,PI} = Math, tau = 2*PI;
export const vec = (...p) => new T.Vector3(...p);
export function joint(parent, x=0,y=0,z=0) {
  const n = new T.Group();
  n.position.set(x,y,z);
  if(parent)parent.add(n);
  return n;
}
export function mix(a,b,t) {return new T.Color(a).lerp(new T.Color(b),t);}
export const arc = (n,fn,a=0,b=tau) => Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n,i/n));

export function modeller(lod){
  const portrait=lod===0, rival=lod===2;
  const res = (a,b,c) => portrait?a:rival?c:b;
  const batches = new Map(), colours=new Map();
  const q=new T.Quaternion(), p=vec();
  const rotate = (r) => Array.isArray(r)?q.setFromEuler(new T.Euler(...r)):q.identity();
  function brush(group,c){
    let b=batches.get(group);
    if(!b)batches.set(group,b={v:[],i:[],c:[]});
    if(!colours.has(c)) colours.set(c,new T.Color(c));
    return [b,colours.get(c)];
  }
  function point(b,color,x,y,z,ao=1) {
    b.v.push(x,y,z); b.c.push(color.r*ao,color.g*ao,color.b*ao);
  }
  function strip(b,n,reverse=false){
    const start=b.v.length/3 - n*2;
    for(let i=0;i<n;i++){
      const a=start+i,d=start+(i+1)%n;
      if(reverse) b.i.push(a,d,a+n,d,d+n,a+n);
      else b.i.push(a,a+n,d,d,a+n,d+n);
    }
  }
  // Rows are [height, half-width, half-depth, z-offset, x-offset, occlusion].
  // Exponents >1 broaden the rounded shoulders of a section.
  function lathe(g,c,at,rows,n=res(18,12,8),power=1,rotation,sculpt){
    const [b,col]=brush(g,c); rotate(rotation);
    const P=1/power,spow=v=>Math.sign(v)*Math.pow(Math.abs(v),P);
    const rings=Array.from({length:n},(_,i)=>[spow(sin(i*tau/n)),spow(-cos(i*tau/n))]);
    rows.forEach(([y,w,d=w,z=0,x=0,ao=1],j)=>{
      for(const [sx,sz] of rings){
        p.set(x+sx*w,y,z+sz*d).applyQuaternion(q);
        const pigment=sculpt?sculpt(p,col):col;
        point(b,pigment,p.x+at[0],p.y+at[1],p.z+at[2],ao);
      }
      if(j)strip(b,n);
    });
  }
  function oval(g,c,at,w,h=w,d=w,r,n=res(14,10,7),m=Math.ceil(n*.61)){
    const rows=arc(m,a=>[h*sin(a),w*cos(a),d*cos(a),0,0,.89+.11*sin(a)],-PI/2,PI/2);
    lathe(g,c,at,rows,n,1,r);
  }
  function pad(g,c,at,w,h,d,r,power=3,n=res(16,12,8)){
    lathe(g,c,at,[[-h,0,0],[-h,w*.84,d*.86],[-h*.8,w,d],[h*.75,w,d],[h,w*.86,d*.86],[h,0,0]],n,power,r);
  }
  function rope(g,c,path,r,n=res(7,5,4),cap=true){
    if(path.length<2)return;
    const [b,col]=brush(g,c);
    const pts=path.map(a=>vec(...a));
    const d=vec(),u=vec(),v=vec();
    pts.forEach((p,j)=>{
      const radius=Array.isArray(r)?r[j]:r;
      d.subVectors(pts[Math.min(j+1,pts.length-1)],pts[Math.max(0,j-1)]).normalize();
      if(!j)u.set(Math.abs(d.x)>.88?0:1,Math.abs(d.x)>.88?1:0,0);
      v.crossVectors(d,u).normalize(); u.crossVectors(v,d);
      for(let i=0;i<n;i++){
        const x=radius*cos(tau*i/n), y=radius*sin(tau*i/n);
        point(b,col,p.x+x*u.x+y*v.x,p.y+x*u.y+y*v.y,p.z+x*u.z+y*v.z);
      }
      if(j)strip(b,n,true);
      if(cap&&(j===0||j===pts.length-1)){
        const a=b.v.length/3-n;
        for(let i=1;i<n-1;i++)if(j)b.i.push(a,a+i,a+i+1);else b.i.push(a,a+i+1,a+i);
      }
    });
  }
  function line(g,c,a,b,r,n){rope(g,c,[a,b],r,n);}
  // Rival assemblies use one mesh and rigid bone indices on each vertex. The
  // source coordinates are already local to each joint, so bind matrices are
  // identities. This keeps an eleven-opponent pack at eleven material draws.
  function skinPack(parent,material){
    const bones=[...batches.keys()];
    let vertices=0,elements=0;
    for(const b of batches.values()){vertices+=b.v.length/3;elements+=b.i.length;}
    const position=new Float32Array(vertices*3),colour=new Float32Array(vertices*3);
    const joints=new Uint16Array(vertices*4),weights=new Float32Array(vertices*4);
    const index=new (vertices<65536?Uint16Array:Uint32Array)(elements);
    let base=0,k=0;
    bones.forEach((bone,id)=>{
      const {v,c,i}=batches.get(bone);
      position.set(v,base*3);colour.set(c,base*3);
      for(let j=0;j<v.length/3;j++){joints[(base+j)*4]=id;weights[(base+j)*4]=1;}
      for(const j of i)index[k++]=base+j;
      base+=v.length/3;
    });
    const geo=new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(index,1));
    for(const [key,data,size] of [['position',position,3],['color',colour,3],['skinIndex',joints,4],['skinWeight',weights,4]])
      geo.setAttribute(key,new T.BufferAttribute(data,size));
    geo.computeVertexNormals();
    const mesh=new T.SkinnedMesh(geo,material);
    const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));
    mesh.bind(skeleton,new T.Matrix4());
    mesh.boundingSphere=new T.Sphere(vec(0,1,0),1.95);
    mesh.castShadow=true;
    geo.addEventListener('dispose',()=>skeleton.dispose());
    parent.add(mesh);
  }
  function finish(parent){
    const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.08});
    if(rival){skinPack(parent,paint);batches.clear();return;}
    const chrome=new T.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.47});
    for(const [g,{i,v,c}] of batches){
      const geo=new T.BufferGeometry();
      geo.setIndex(i);
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
      geo.computeVertexNormals();
      const material=g.userData.lamp
        ?new T.MeshStandardMaterial({vertexColors:true,emissive:0xff1707,emissiveIntensity:2.8})
        :g.userData.lacquer?chrome:paint;
      const part=new T.Mesh(geo,material);
      part.castShadow=true;
      part.receiveShadow=!rival;
      g.add(part);
    }
    batches.clear();
  }
  return {lathe,oval,pad,line,rope,finish,res,rival,portrait};
}
