import * as T from 'three';
import {sin,cos,PI,tau,joint,arc,mix} from './riderMesh.js';

// Front and rear axle locations, track, tire radius, paint, pinstripe.
const chassis=[
 [.715,.56,.38,.202,0xd90c20,0xffce65],
 [.67,.61,.373,.192,0x17718b,0xb9f6df],
 [.784,.655,.398,.215,0x633487,0xefbc68],
 [.579,.497,.329,.167,0xff8647,0xffedcc],
 [.763,.633,.443,.255,0x46785e,0xffb818],
 [.695,.558,.378,.208,0x28bac2,0xfff5cc],
 [.73,.665,.441,.255,0x282d3e,0xff8f24],
 [.8,.682,.386,.206,0x2340cf,0xc1ed43],
 [.755,.608,.395,.178,0xe11a52,0xffd06a],
 [.75,.691,.438,.217,0x984436,0xffd264],
 [.747,.65,.41,.224,0x273243,0x44faff],
 [1.01,.611,.406,.235,0x832124,0xfac587],
 [.706,.58,.434,.246,0xffb225,0x952b1a],
 [.98,.708,.455,.25,0x6731ae,0xff80bc],
 [.787,.656,.413,.223,0xe4f1f8,0x22eece]
];
const black=0x171825,matte=0x292a38,rubber=0x121522,steel=0x8794a1,silver=0xdae2df,cream=0xfff5d9;
const sides=[-1,1], across=[0,0,PI/2];
export function scooterRig(M,parent,id,o,number){
  const {line,lathe,rope,pad,oval,res,rival}=M;
  const [front,back,track,size,stock,trim]=chassis[id];
  const paint=o.paint||stock,shadow=mix(paint,black,.62);
  const hot=id===12||id===13, retro=id===5, chopper=id===11, three=id===0||chopper;
  const rocket=id===10||id===14, sport=[7,8,10,13,14].includes(id), rough=id===4||id===9||id===6;
  const tour=id===2, small=id===3;
  const wheels=o.wheels||0, tire=o.tires??(rough?2:0), radiator=o.motor||0;
  const accent=o.panels===1?cream:o.panels===2?black:trim;
  const saddle=[tour||retro?0x8c4c36:matte,0xead0a5,0x3c2034][o.seat||0];
  const sidewall=tire===1||retro||chopper?cream:matte;
  const rim=[rocket?trim:steel,accent,0x35394e][wheels];
  const frame=joint(parent), body=joint(frame), scooter=joint(body);
  scooter.userData.lacquer=true;
  const mount=joint(scooter,0,.399,back+.281);
  const tiller=joint(scooter,0,0,-.487);
  const wing=o.spoiler??(id===13?2:sport?1:0), exhaust=o.exhaust??(chopper||hot?2:sport?1:0);
  const h=sport?.732:.773, grip=1.076+(chopper?.124:o.bars===1?.048:o.bars===2?-.034:0);
  const span=o.bars===1?.365:o.bars===2?.26:.314;
  const gripZ=chopper?-.298:-.378;
  const round=res(28,18,10), ball=res(12,8,6);
  const wheelsMoving=[];
  const brakeLight=rival?null:joint(scooter);
  if(brakeLight)brakeLight.userData.lamp=true;
  const shell=rough?3.6:retro?1.5:2.6;
  // Split metal hubs, tyre shoulders, valve stems and independent steering.
  function axle(z,r,x){
    const frontWheel=z<0;
    const root=joint(frame,0,r,z);
    const spins=joint(root);
    root.userData.axleZ=z;
    wheelsMoving.push({root,spins,frontWheel,r});
    const thick=hot&&!frontWheel?.123:three&&frontWheel?.081:rough?.092:.073;
    for(const offset of x?[-x,x]:[0]){
      const at=[offset,0,0], offsetSides=x?[Math.sign(offset)]:sides;
      const t=thick;
      lathe(spins,rubber,at,[[-t,r*.59],[-t,r*.82],[-t*.8,r*.97],[-t*.56,r],[t*.56,r],[t*.8,r*.97],[t,r*.82],[t,r*.59]],round,1,across);
      lathe(spins,rim,at,[[-t-.004,0],[-t-.004,r*.663],[t+.004,r*.663],[t+.004,0]],round,1,across);
      for(const s of offsetSides){
        const a=offset+s*t;
        line(spins,sidewall,[a-s*.004,0,0],[a+s*.002,0,0],r*.814,round);
        line(spins,black,[a+s*.005,0,0],[a+s*.009,0,0],r*.522,round);
        line(spins,accent,[a+s*.009,0,0],[a+s*.024,0,0],r*.218,ball);
        if(rival){
          line(spins,rim,[a+s*.011,0,0],[a+s*.011,r*.55,0],r*.075,4);
        }else{
          const spokes=wheels===1?6:retro?10:5;
          for(let i=0;i<spokes;i++){
            const u=i*tau/spokes;
            line(spins,rim,[a+s*.012,0,0],[a+s*.011,r*.556*cos(u),r*.556*sin(u)],r*.071,5);
          }
          line(spins,silver,[a+s*.024,0,0],[a+s*.033,0,0],r*.117,8);
        }
      }
      if(!rival&&tire===2)for(let i=0;i<16;i++){
        const a=i*tau/16;
        line(spins,matte,[offset-.069,r*cos(a),r*sin(a)],[offset+.069,r*cos(a+.08),r*sin(a+.08)],.019,5);
      }
      // Crown the wheel with a proper curved mudguard. A chopper leaves its front exposed.
      if(!chopper||!frontWheel){
        const g=frontWheel?root:scooter;
        const ya=frontWheel?0:r, za=frontWheel?0:z;
        const outer=r+(tire===2?.057:.036);
        const sweep=(shift,R)=>arc(res(16,10,6),a=>[offset+shift,ya+R*cos(a),za+R*sin(a)],-1.18,1.17);
        for(const s of sides){
          const col=rocket?shadow:paint;
          rope(g,col,sweep(s*t*.6,outer),t*.59,ball);
          if(!rival)rope(g,accent,sweep(s*t*1.16,outer),.009);
        }
      }
    }
    if(x)line(scooter,steel,[-x,r,z],[x,r,z],.048,ball);
    if(!rival&&!frontWheel)for(const s of sides){
      const X=s*(x-.123);
      line(scooter,steel,[X,r,z],[X,.486,z-.145],.027);
      rope(scooter,o.suspension===1?0xff6230:o.suspension===2?0x4594ff:accent,arc(res(48,21,12),(a,t)=>[X+.048*sin(a),r+t*(.471-r),z-.145*t+.048*cos(a)],0,tau*5),.013);
    }
  }
  axle(-front,hot?size*.689:size,three?0:track);
  axle(back,size,track);
  if(id===9)axle(.14,size,track);
  const deck=rough?.26:sport?.203:.232, dw=track+.01;
  pad(scooter,black,[0,deck-.049,0],dw,.063,.625,null,3);
  pad(scooter,paint,[0,deck,-.011],dw+.013,.04,.614,null,3);
  pad(scooter,matte,[0,deck+.04,-.133],dw-.034,.012,.371);
  for(const s of sides){
    if(!rival)for(let i=0;i<6;i++)line(scooter,black,[.101*s,deck+.053,-.312+i*.078],[.279*s,deck+.053,-.312+i*.078],.008);
    line(scooter,accent,[s*(dw+.002),deck+.015,-.387],[s*(dw+.002),deck+.015,.307],.012);
    if(o.underglow||rocket) line(scooter,o.underglow===2?0xff45c4:0x3affee,
      [s*dw,deck-.047,-.484],[s*dw,deck-.047,.406],.021);
  }
  const fz=chopper?-.63:-front+.047;
  // One-piece moulded fairings, battery cowl, central drive and running boards.
  const fw=three?.226:track-.041;
  lathe(scooter,paint,[0,0,fz],[
    [.178,fw*.73,.185],[.245,fw,.239],[.362,fw,.223],[.421,fw*.91,.18,.022],
    [sport?.519:.462,fw*.61,.091,.05],[.473,0,0,.054]],round,shell);
  if(!chopper)pad(scooter,accent,[0,.329,fz-.211],fw*.77,.018,.027);
  if(!small){
    const rad=o.bumper===1?.036:o.bumper===2?.054:.023;
    const zz=fz-.262;
    rope(scooter,o.bumper===2?black:silver,[[-fw,.24,zz+.109],[-fw*.75,.254,zz],[fw*.75,.254,zz],[fw,.24,zz+.109]],rad);
  }
  const motorW=track-.033;
  lathe(scooter,paint,[0,0,back-.155],[
    [.217,motorW*.73,.322],[.291,motorW,.405],[.413,motorW,.421],[.499,motorW*.914,.384],
    [.549,motorW*.715,.297],[.549,0,0]],round,shell);
  pad(scooter,shadow,[0,.465,.242],.298,.094,.219);
  pad(scooter,o.battery===2?accent:black,[0,.543,.324],.252,.051,.176);
  if(!rival)for(const s of sides)for(let i=0;i<4;i++)
    pad(scooter,black,[s*(track-.031),.354,.205+i*.045],.011,.061,.011,[.22,0,0],2,6);
  line(scooter,steel,[0,.518,.264],[0,h-.017,.264],.092);
  line(scooter,black,[0,.567,.264],[0,h-.071,.264],.129);
  pad(scooter,o.battery===1?0x83c7f5:matte,[0,.399,back+.258],.174,.069,.022);
  for(const s of sides){
    pad(scooter,black,[s*.214,.414,back+.19],.082,.059,.064);
    pad(scooter,0xec1b31,[s*.217,.421,back+.221],.069,.046,.048);
    if(brakeLight)pad(brakeLight,0xff3731,[s*.217,.421,back+.237],.071,.047,.044);
    if(!rival)pad(scooter,0xff7854,[s*.217,.429,back+.231],.056,.014,.044);
    if(radiator||hot||rough)for(let i=0;i<3;i++)
      line(scooter,silver,[s*.203,.563,.394+i*.052],[s*.28,.597+i*.008,.394+i*.052],.022);
  }
  // Upholstery has separate bolsters, contrasting piping and saddle rails.
  const seatWidth=small?.274:.309;
  pad(body,saddle,[0,h-.074,.238],seatWidth,.072,.267);
  pad(body,accent,[0,h-.116,.239],seatWidth+.002,.011,.26);
  const high=small||sport?.136:tour||chopper?.263:.197;
  pad(body,saddle,[0,h+high-.035,.501],seatWidth,.016+high,.077,[.117,0,0]);
  pad(body,accent,[0,h+high*2-.032,.517],seatWidth*.91,.018,.084,[.117,0,0]);
  for(const s of sides){
    rope(scooter,steel,[[s*.324,h-.09,.239],[s*.337,h+.109,.279],[s*.337,h+.109,.046]],.021);
    pad(body,saddle,[s*.335,h+.136,.166],.048,.037,.185);
    if(!rival)pad(body,accent,[s*.335,h+.119,.168],.049,.009,.176);
  }
  if(tour||chopper)pad(body,saddle,[0,h+.49,.571],.22,.092,.067);
  if(rough||tour){
    pad(scooter,shadow,[0,.702,back+.022],.315,.131,.171);
    pad(scooter,paint,[0,.814,back+.022],.322,.042,.174);
    pad(scooter,silver,[0,.771,back+.189],.055,.024,.012);
  }
  // Number medallion fitted to the backrest.
  const badgeY=h+high-.019;
  line(body,accent,[0,badgeY,.573],[0,badgeY,.605],.123,round);
  line(body,cream,[0,badgeY,.605],[0,badgeY,.612],.107,round);
  const digits=String(number);
  [...digits].forEach((d,i)=>{
    const x=(i-(digits.length-1)/2)*.079;
    const mask=[119,36,93,109,46,107,123,37,127,111][+d];
    [[-1,1,1,1],[-1,1,-1,0],[1,1,1,0],[-1,0,1,0],[-1,0,-1,-1],[1,0,1,-1],[-1,-1,1,-1]].forEach(([a,b,c,d],k)=>{
      if(mask&1<<k)line(body,black,[x+a*.025,badgeY+b*.056,.617],[x+c*.025,badgeY+d*.056,.617],.011,5);
    });
  });
  // Fork, dash, brake levers, mirror stalks, front light and actual grips.
  if(chopper)for(const s of sides)line(scooter,silver,[s*.107,.212,-front],[s*.107,grip-.147,-.475],.029);
  line(scooter,matte,[0,.312,fz],[0,grip-.1,-.487],.079,round);
  if(!chopper)lathe(scooter,paint,[0,0,-.487],[
    [.381,.147,.105,fz+.521],[.596,.119,.103,(fz+.487)*.76],[.823,.094,.077,(fz+.487)*.36],
    [grip-.093,.074,.064]],ball,shell);
  const barColor=chopper||retro?silver:matte;
  for(const s of sides){
    rope(tiller,barColor,[[0,grip-.072,0],[s*.12,grip-.059,0],[s*(span-.089),grip,gripZ+.467],[s*(span+.083),grip,gripZ+.487]],.024);
    line(tiller,rubber,[s*(span-.079),grip,gripZ+.487],[s*(span+.076),grip,gripZ+.487],.034);
    if(!rival){
      line(tiller,accent,[s*(span+.073),grip,gripZ+.487],[s*(span+.089),grip,gripZ+.487],.032);
      line(tiller,steel,[s*(span-.091),grip,gripZ+.479],[s*(span+.055),grip-.016,gripZ+.424],.01);
    }
    if(chopper||tour||retro||o.bars===1){
      line(tiller,steel,[s*.172,grip-.026,.02],[s*.347,grip+.136,-.065],.01);
      oval(tiller,matte,[s*.36,grip+.146,-.065],.068,.049,.021);
      oval(tiller,silver,[s*.36,grip+.146,-.057],.057,.04,.021);
    }
  }
  pad(tiller,paint,[0,grip-.025,0],.172,.069,.104,[-.16,0,0],shell);
  pad(tiller,matte,[0,grip+.032,.021],.124,.025,.083,[-.18,0,0],shell);
  pad(tiller,0x6ef5ec,[0,grip+.056,.039],.081,.006,.032,[-.18,0,0]);
  const lamp=o.lights===2?0x77edff:o.lights===1?0xffcc5b:cream;
  if(sport||rocket){
    pad(tiller,black,[0,grip-.013,-.102],.124,.034,.024);
    pad(tiller,lamp,[0,grip-.013,-.122],.112,.019,.015);
  }else{
    line(tiller,silver,[0,grip-.012,-.082],[0,grip-.012,-.13],.077,round);
    oval(tiller,lamp,[0,grip-.012,-.133],.064,.064,.019);
  }
  // Split-weave steel or wicker basket, leather touring trunk or aero nosecone.
  const basket=o.basket??(sport||chopper?2:retro?1:0);
  const z=fz-.121, y=rough?.625:.586, bw=small?.194:.254;
  if(basket===2){
    lathe(scooter,paint,[0,y+.076,z+.044],[[-.12,.118,.112],[-.053,bw,.189],[.086,bw,.164,.022],[.142,bw*.7,.106,.065],[.147,0,0,.08]],round,2);
    pad(scooter,accent,[0,y+.093,z-.129],bw*.67,.027,.032);
    if(!rival)for(const s of sides)line(scooter,matte,[.115*s,y+.07,z-.134],[.076*s,y+.135,z-.105],.015);
  }else{
    const wicker=basket===1, wire=wicker?0xb7763f:matte;
    const tt=wicker?.014:.007;
    pad(scooter,wire,[0,y,z],bw*.86,.018,.119);
    const ring=(t,r,color)=>rope(scooter,color,arc(res(24,16,10),a=>[Math.sign(cos(a))*Math.abs(cos(a))**.37*bw*(.86+.14*t),y+t*.239,z+Math.sign(sin(a))*Math.abs(sin(a))**.37*(.116+t*.033)]),r,5);
    if(!rival)for(let k=1;k<6;k++)ring(k/6,tt,wire);
    else ring(.51,.014,wire);
    ring(1,.016,wicker?0xe6ae62:matte);
    for(let i=0,n=res(18,12,7);i<n;i++){
      const a=i*tau/n;
      const xx=Math.sign(cos(a))*Math.abs(cos(a))**.37*bw, zz=Math.sign(sin(a))*Math.abs(sin(a))**.37;
      line(scooter,wire,[xx*.86,y,z+zz*.116],[xx,y+.239,z+zz*.149],tt,5);
    }
    if(wicker||tour){
      oval(scooter,0x68af52,[-.063,y+.172,z],.095,.09,.099);
      oval(scooter,0xe2443d,[.114,y+.196,z],.086,.086,.08);
      line(scooter,0x397934,[.114,y+.276,z],[.156,y+.317,z],.012);
    }
  }
  if(wing){
    const yy=wing===2?1.195:.916;
    for(const s of sides){
      line(scooter,matte,[s*.219,.511,back+.094],[s*.262,yy,back+.224],.025);
      pad(scooter,accent,[s*.476,yy,back+.222],.014,.073,.135,[.21,0,0]);
    }
    pad(scooter,paint,[0,yy,back+.224],.474,.034,.123,[-.249,0,0]);
    if(!rival){
      for(let i=0;i<14;i++)for(let j=0;j<2;j++)
        pad(scooter,(i+j)%2?cream:matte,[(i-6.5)*.059,yy+.031+j*.015,back+.196+j*.057],.03,.006,.03,[-.249,0,0],5,6);
    }
  }
  if(exhaust||o.boost){
    for(const s of sides){
      const x=s*(track+.008),tail=back+.275,high=exhaust===2?.689:.579;
      line(scooter,steel,[x,.357,.222],[x,high,tail],.064);
      line(scooter,o.boost?accent:silver,[x,high-.059,tail-.134],[x,high,tail+.026],.092);
      line(scooter,black,[x,high,tail+.024],[x,high+.009,tail+.038],.069);
      if(o.boost)line(scooter,o.boost===1?0x67e5ff:0xff9a45,[x,high+.009,tail+.038],[x,high+.012,tail+.045],.046);
    }
  }
  // Model-specific tooling. A shared folding footwell and tiller establish the
  // mobility-scooter silhouette, while each shell has its own signature hardware.
  if(rough){
    const guardY=id===6?.544:.464;
    const guardZ=fz-.31;
    rope(scooter,matte,[[-fw,.24,guardZ+.113],[-fw,.25,guardZ],[-fw*.79,guardY,guardZ],
      [fw*.79,guardY,guardZ],[fw,.25,guardZ],[fw,.24,guardZ+.113]],.033);
    for(const s of sides){
      line(scooter,black,[s*.137,.26,guardZ],[s*.137,guardY,guardZ],.019);
      line(scooter,matte,[s*.164,guardY+.053,guardZ+.048],[s*.164,guardY+.053,guardZ-.011],.063,ball);
      line(scooter,lamp,[s*.164,guardY+.053,guardZ-.011],[s*.164,guardY+.053,guardZ-.026],.048,ball);
      if(id===9){
        pad(scooter,shadow,[s*.354,.67,back+.027],.09,.147,.16);
        pad(scooter,matte,[s*.354,.736,back+.027],.094,.029,.171);
        pad(scooter,accent,[s*.446,.736,back+.027],.011,.051,.032);
      }
    }
  }
  if(retro||chopper){
    const n=chopper?.155:.218;
    lathe(scooter,paint,[0,0,fz],[[.347,.155,.113],[.5,n,.164,.017],
      [.613,n*.88,.139,.036],[.739,n*.47,.081,.067],[.771,.04,.04,.061]],round,1.12);
    for(const s of sides){
      line(scooter,accent,[s*.179,.372,fz-.191],[s*.089,.402,fz-.212],.016);
      line(scooter,silver,[s*.193,.346,fz-.199],[s*.064,.375,fz-.227],.009);
      if(chopper){
        rope(scooter,silver,[[s*.265,.309,.153],[s*.381,.176,.077],[s*.392,.187,.395],[s*.393,.421,back+.179]],.037);
        line(scooter,matte,[s*.393,.421,back+.179],[s*.393,.432,back+.186],.026);
      }else{
        oval(scooter,accent,[s*.309,.41,.309],.031,.066,.172);
        line(scooter,silver,[s*.337,.416,.229],[s*.337,.416,.43],.009);
      }
    }
  }
  if(tour||id===9){
    const z=-.629;
    for(const s of sides){
      line(scooter,silver,[s*.136,.714,z-.074],[s*.239,1.271,z+.043],.012);
      oval(scooter,accent,[s*.237,1.274,z+.043],.019);
    }
    if(!rival){
      const shield=new T.Mesh(
        new T.CylinderGeometry(.47,.393,.348,26,1,true,PI-.53,1.06),
        new T.MeshStandardMaterial({color:0xc5faff,roughness:.18,metalness:.31,transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false}));
      shield.position.set(0,1.108,z+.37);
      shield.rotation.x=.298;
      scooter.add(shield);
    }
  }
  if(sport){
    // Ram-air ducts, colour-split fairings and rear anti-roll blades.
    for(const s of sides){
      pad(scooter,shadow,[s*.289,.278,-.162],.108,.081,.344,[.028,0,s*-.15],2);
      rope(scooter,accent,[[s*.377,.247,-.424],[s*.399,.253,-.204],[s*.392,.283,.079]],.014);
      if(id===7||id===8||id===13) {
        pad(scooter,matte,[s*.243,.196,fz-.183],.223,.021,.113,[-.103,s*.049,0]);
        pad(scooter,accent,[s*.441,.212,fz-.194],.016,.042,.112);
      }
      if(rocket){
        const x=s*.249;
        line(scooter,matte,[x,.516,back+.038],[x,.522,back+.284],.103,ball);
        line(scooter,trim,[x,.522,back+.283],[x,.522,back+.312],.093,ball);
        line(scooter,black,[x,.522,back+.312],[x,.522,back+.318],.072,ball);
        line(scooter,trim,[x,.522,back+.319],[x,.522,back+.324],.039,ball);
        pad(scooter,trim,[s*.176,.345,fz-.206],.107,.013,.041,[0,s*.073,s*.18]);
        if(id===14){
          pad(scooter,paint,[s*.362,.381,fz+.033],.082,.076,.246,[.192,0,s*.112]);
          pad(scooter,trim,[s*.44,.376,fz+.045],.012,.021,.19,[.207,0,s*.112]);
        }
      }
    }
  }
  if(hot){
    // Polished finned motor and intake stacks, routed around the saddle.
    pad(scooter,matte,[0,.566,back+.087],.223,.103,.113);
    for(const s of sides){
      for(let i=0;i<3;i++){
        const x=s*(.176+.023*i);
        line(scooter,silver,[x,.636,back+.024+i*.058],[x+s*.087,.759,back+.024+i*.058],.033,ball);
        line(scooter,black,[x+s*.087,.759,back+.024+i*.058],[x+s*.09,.764,back+.024+i*.058],.022,ball);
      }
    }
    pad(scooter,black,[0,.369,fz-.216],.167,.074,.035);
    for(let i=-4;i<=4;i++)line(scooter,silver,[i*.032,.317,fz-.253],[i*.032,.421,fz-.253],.007,5);
  }
  if(radiator){
    pad(scooter,matte,[0,.552,back+.087],.131,.071,.079);
    const vents=radiator===2?5:3;
    for(let i=0;i<vents;i++)
      line(scooter,radiator===1?0xe94235:0x90eff5,[-.105,.51+i*.102/vents,back+.167],[.105,.51+i*.102/vents,back+.167],.008);
  }
  if(o.underglow&&!rival){
    // A small additive radial texture projects onto the ground without a light.
    const data=new Uint8Array(32*32*4);
    for(let i=0;i<1024;i++){
      const d=((i%32-15.5)/16)**2+((Math.floor(i/32)-15.5)/16)**2;
      data.set([255,255,255,Math.round(Math.max(0,1-d)**1.2*184)],i*4);
    }
    const map=new T.DataTexture(data,32,32);
    map.magFilter=T.LinearFilter;map.needsUpdate=true;
    const light=new T.Mesh(new T.PlaneGeometry(1.86,2.729),new T.MeshBasicMaterial({
      color:o.underglow===2?0xff2eaf:0x29ffe4,map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    light.rotation.x=-PI/2;light.position.y=.047;light.renderOrder=2;frame.add(light);
  }
  const flag=joint(scooter,-track,1.655,back+.119);
  if(o.flag){
    line(scooter,steel,[-track,.446,back+.119],[-track,1.7,back+.119],.008);
    oval(scooter,accent,[-track,1.704,back+.119],.018);
    if(o.flag===1)pad(flag,paint,[0,-.058,.154],.009,.092,.158);
    else for(let i=0;i<5;i++)for(let j=0;j<3;j++)
      pad(flag,(i+j)%2?cream:black,[0,-.118+j*.061,.031+i*.061],.009,.031,.031,null,6,6);
  }
  const hand=(s,yaw)=>[s*span*cos(yaw)+(gripZ+.487)*sin(yaw),grip,-.487-s*span*sin(yaw)+(gripZ+.487)*cos(yaw)];
  return {frame,body,mount,tiller,wheelsMoving,h,hand,flag,deck,brakeLight};
}
