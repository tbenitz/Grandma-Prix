import { CatmullRomCurve3, Vector3 } from 'three';
import {paths} from './coursePaths.js';

export const courses=['Supermarket Sweep','Mall Madness','Retirement Village Rally','Fairway Fiasco','Airport Gate Crashers','Cruise Ship Grand Prix','Bingo Hall Mayhem','Mountain Retirement Retreat','Garden Center Grand Prix','Las Vegas Lights','County Fair Chaos','Museum After Hours','Beach Boardwalk','Furniture Warehouse',"Grandma’s Neighborhood"];
export const modes={race:'Circuit race',sprint:'One-lap sprint',point:'Point to point',cup:'Grand Prix',elimination:'Elimination',team:'Team race',time:'Time trial',clean:'No gadgets',chaos:'Maximum chaos',bingo:'Bingo Battle',cart:'Shopping Cart Showdown',golden:'Golden Coupon',last:'Last Scooter Rolling'};
export const arenas=['bingo','cart','golden','last'];
export const difficulties=['Sunday Drive','Casual','Competitive','Grandma Champion','Grandma Gone Wild'];
export const cups=[
  ['Grocery Cup',0,8,13],['Leisure Cup',2,3,6],['Vacation Cup',4,5,12],['Nightlife Cup',9,10,11],['Grandma World Championship',14,1,7,9,0],['Custom cup',0,1,2]
];
const wrap=(x,n)=>x-n*Math.floor(x/n);
export function makeTrack(id=0,battle=false){
 const path=battle?Array.from({length:16},(_,i)=>[-20*Math.cos(i*Math.PI/8),0,-16*Math.sin(i*Math.PI/8)]):paths[id];
 const spline=new CatmullRomCurve3(path.map(p=>new Vector3(...p)),true);
 spline.arcLengthDivisions=4096;
 const length=spline.getLength(), n=Math.ceil(length*4), width=6.5;
 const points=spline.getSpacedPoints(n);
 const tangent=points.map((_,i)=>points[(i+1)%n].clone().sub(points[(i+n-1)%n]).normalize());
 function at(s,x=0,h=0,out=new Vector3()){
   let a=wrap(s,length)*n/length, i=Math.min(n-1,Math.floor(a)),f=a-i;
   out.lerpVectors(points[i],points[i+1],f);
   const t=tangent[i],u=tangent[i+1];
   out.x-=x*(t.z+(u.z-t.z)*f);out.z+=x*(t.x+(u.x-t.x)*f);out.y+=h;
   return out;
 }
 function yaw(s){const a=wrap(s,length)*n/length,i=Math.min(n-1,Math.floor(a)),t=tangent[i],u=tangent[i+1];return Math.atan2(-t.x-(u.x-t.x)*(a-i),-t.z-(u.z-t.z)*(a-i))}
 function curve(s){const d=yaw(s-2)-yaw(s+2);return Math.atan2(Math.sin(d),Math.cos(d))/4}
 const cuts=battle?[]:[.145,.465,.745].map((f,i)=>{
   const s=length*f,len=Math.min(40,length*.084);
   return {s,len,side:curve(s+len/2)>0?1:-1}
 });
 function limit(s,side){s=wrap(s,length); for(let c of cuts) if(side===c.side && s>c.s && s<c.s+c.len) return width+4*Math.min(1,(s-c.s)/6,(c.s+c.len-s)/6); return width}
 return {id,battle,length,width,at,yaw,curve,cuts,limit,height:s=>points[Math.floor(wrap(s,length)*n/length)].y};
}
