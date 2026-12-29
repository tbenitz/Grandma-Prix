import {sin,cos,PI,tau,joint,arc,mix} from './riderMesh.js';

// Cut, frames, hat, complexion, silver, face width/height, nose, shoulder breadth,
// sitting height, outfit, trim, costume. All dimensions are relative to the rig.
export const cast=[
 [0,2,0,0xffbc91,0xfbf5e4,1,.99,1,1,1,0xe23938,0xffd34c,8],
 [1,1,1,0x994b31,0xe6d4ef,1.10,1.03,.91,1.18,.94,0x822eac,0xffc029,3],
 [2,0,0,0xe49772,0xff834c,.93,1.02,1.14,.94,1.03,0x222c4a,0xfc4845,4],
 [3,2,1,0x733b28,0xd4ccbc,.9,1.08,.81,.91,1.09,0x237f88,0xffd48e,7],
 [5,1,3,0xfabe8a,0xe5ddd2,1.01,.97,.8,1.07,.98,0x1670c9,0xff8354,6],
 [1,2,5,0xf5a47c,0xf1a4ae,1.06,1,.9,1.15,1.04,0xdf3978,0xaaffeb,3],
 [3,3,0,0xb26b48,0x524452,.92,.96,1.06,1.06,1.04,0x782c44,0xf2b965,4],
 [4,1,0,0xffd6ab,0xf2d7a8,.97,1.03,.97,1.04,.94,0x238362,0xf3b7ae,0],
 [5,0,2,0xaf5937,0xc2b6a4,.94,1.01,1.02,.94,1.1,0xbc5329,0x4b2a1d,5],
 [0,3,3,0xe5996f,0x635561,1.04,.96,1.1,1.17,.98,0x215993,0xe8db60,1],
 [0,1,1,0xffc796,0xf2e8df,.98,.95,.78,.91,.98,0xb93784,0x84ffe4,7],
 [4,3,0,0x80402b,0xbbb3af,.94,1.06,.97,.95,1.08,0x128982,0xcff142,1],
 [1,3,0,0xc67950,0xfbcf58,1.05,1,.91,1.06,1.02,0x7d3995,0xfad051,2],
 [2,2,1,0xffba99,0xc693f5,.94,1.07,1.1,.93,1.06,0xde385b,0x2c224d,2],
 [3,1,0,0xf5b783,0x978b87,1.04,.96,.9,.98,.94,0x295393,0xe7b26d,0],
 [2,1,4,0xaa5735,0xdafaff,.99,1,1.04,1.1,.99,0x1a3453,0x44eec7,6]
];

const cream=0xfff8dd,gold=0xffc243,ink=0x291928;
export function makeHead(M,torso,id,o,baseHeight) {
  const {oval,lathe,line,rope,portrait,rival,res}=M;
  const row=cast[id], face=cast[o.face??id]||row;
  const [, , ,skin,,width,height,nose]=face;
  const glasses=o.glasses??row[1], hat=o.hat??row[2];
  const underHat=hat===2||hat===3||hat===4;
  const hair=o.hair??row[0];
  const silver=o.hairColor||row[4], trim=o.trim||row[11], suit=o.outfit||row[10];
  const shade=mix(silver,0x473143,.25), light=mix(silver,0xfffdf0,.52);
  const frame=[0x7c192b,0x46204b,0x212638,0x7a501d][id%4];
  const blush=mix(skin,0xe23549,.49), lip=mix(0xba2b44,skin,.12);
  const darkSkin=mix(skin,0x542235,.28);
  const head=joint(torso,0,baseHeight,-.096);
  head.scale.set(width,height,1);
  const side=[-1,1];
  lathe(head,skin,[0,0,0],[
    [-.265,.01,.025,-.063,0,.82],[-.25,.091,.113,-.072,0,.85],[-.22,.148,.174,-.051,0,.89],[-.195,.177,.18,-.042,0,.91],
    [-.166,.206,.19,-.027,0,.95],[-.127,.231,.208,-.017],[-.095,.249,.216,-.012],
    [-.076,.257,.221,-.007],[-.045,.265,.226,-.004],[-.015,.26,.224,-.001],
    [.035,.256,.219,.004],[.15,.252,.216,.011],[.232,.2,.177,.014],
    [.286,.128,.113,.01],[.305,0,0]],res(54,32,14),1.08,null,(p,col)=>{
      if(p.z>0||p.y>.025)return col;
      const fullness=Math.exp(-(((Math.abs(p.x)-.161)/.071)**2+((p.y+.08)/.056)**2));
      p.z-=.027*fullness;
      return col.clone().lerp(blush,fullness);
    });
  // Asymmetrical nose bridge, bulb, nostrils and layered lip line.
  lathe(head,skin,[0,-.036,-.205],[
    [-.056,.004,.01,-.061],[-.041,.048,.047,-.064],
    [-.02,.057,.061*nose,-.076],[.01,.045,.061*nose,-.062],
    [.043,.029,.034,-.026],[.093,.008,.011,.01]],res(18,12,7));
  const eyes=rival?head:joint(head), brows=rival?head:joint(head), lids=rival?null:joint(head);
  const mouth=joint(head,0,-.147,-.224);
  const smile=[.029,.022,.033,.017][id%4], grin=(id===2||id===12||id===15);
  const smilePath=(width,base,bend,z=0)=>arc(res(18,12,6),(_,t)=>{
    const x=t*2-1;
    return [x*width,base+x*x*bend,z+x*x*.012];
  });
  rope(mouth,lip,smilePath(.098,.003,smile,.002),grin?.02:.014);
  if(!rival)for(const s of side)oval(mouth,lip,[s*.097,.003+smile,.014],grin?.019:.014);
  rope(mouth,0x57132b,smilePath(.093,.004,smile,-.007),grin?.016:.011);
  rope(mouth,cream,smilePath(.085,.009,smile*.70,-.018),grin?.009:.006);
  if(!rival)rope(mouth,0xee5461,smilePath(.072,grin?-.015:-.008,.012,-.012),.009);
  for(const s of side){
    const cx=s*.107;
    // Ears, earrings, smile creases and soft cheek volumes.
    oval(head,skin,[s*.252,-.044,.006],.049,.075,.046,[.14,0,.18*s]);
    if(!rival){
      oval(head,darkSkin,[s*.268,-.043,-.028],.023,.041,.015);
      oval(head,skin,[s*.047,-.063,-.263],.023,.018,.026);
      oval(head,darkSkin,[s*.041,-.075,-.289],.011,.005,.007);
      rope(head,darkSkin,[[s*.116,-.107,-.219],[s*.127,-.124,-.212],[s*.131,-.149,-.196]],[.001,.003,.001]);
      for(let i=0;i<2;i++)
        line(head,darkSkin,[s*.166,-.012-i*.012,-.187],[s*(.209-.009*i),.001-i*.023,-.151],.002);
      if(portrait)for(let k=0;k<3;k++)
        oval(head,mix(blush,darkSkin,.56),[s*(.149+.013*k),-.068-(k%2)*.012,-.216+k*.008],.0035);
    }
    if(o.jewelry!==0&&hair!==3){
      const hoop=(o.jewelry??(id%2+1))===2;
      oval(head,gold,[s*.279,-.095,-.019],.018);
      if(hoop&&!rival)rope(head,gold,arc(14,a=>[s*(.278+.027*cos(a)),-.13+.034*sin(a),-.018+.012*cos(a)]),.005);
      else oval(head,cream,[s*.282,-.125,-.02],.019,.026,.019);
    }
    // Whites, irises, pupils and highlight. Eyes squash on a dedicated pivot.
    const gx=cx-s*.008;
    oval(eyes,0xfffaf1,[cx,.009,-.193],.067,.066,.051,[0,-s*.27,0]);
    oval(eyes,[0x28717a,0x713b18,0x36715a,0x523120][id%4],[gx,.007,-.242],.035,.041,.014,[0,-s*.25,0]);
    oval(eyes,0x1d1521,[gx,.007,-.25],.022,.028,.011);
    oval(eyes,0xffffff,[gx-.011,.023,-.262],.0095);
    if(!rival){
      rope(lids,ink,arc(12,u=>[cx+.065*s*u,-.003+.019*u*u,-.204+.03*u+.007*u*u],-1,1),.005);
      rope(eyes,ink,arc(9,a=>[cx+.069*s*sin(a),.01+.061*cos(a),-.222+.027*sin(a)],-1.18,1.59),.006);
      for(let k=0;k<2;k++)
        line(eyes,ink,[s*(.158+k*.007),.053-k*.012,-.207],[s*(.179+k*.012),.073-k*.014,-.195],[.005,.001]);
    }
    const browY=(id%4===0?.084:.1)+(s>0&&id%3!==0?.009:0);
    rope(brows,mix(silver,ink,.63),[[s*.037,browY,-.216],[s*.082,browY+.018,-.207],[s*.126,.121,-.183],[s*.177,.106,-.152]],[.006,.015,.013,.003]);
    if(glasses){
      const cat=glasses===2, sun=glasses===3, round=glasses===1;
      const lens=(a)=>{
        const u=cos(a),v=sin(a),tip=cat?Math.pow(Math.max(0,(u+v)/1.414),6):0;
        return [s*(.116+u*.103+tip*.033),.006+(round?.091:.078)*v+tip*.027,-.287+.029*u];
      };
      rope(head,sun?ink:frame,arc(res(32,20,12),lens),round?.009:.013);
      if(!sun&&portrait){
        // A pair of small reflected softboxes read as glass at portrait range.
        rope(head,0xf0fff6,arc(7,a=>[s*(.116+.088*cos(a)),.006+.074*sin(a),-.289+.031*cos(a)],.42,.94),.0027,5);
      }
      if(sun){
        oval(head,0x222033,[s*.116,.006,-.281],.105,.08,.013,[0,-s*.27,0]);
        if(!rival){
          line(head,0x727490,[s*.088,.061,-.305],[s*.059,.012,-.312],.007);
          line(head,0xbbcbea,[s*.119,.057,-.298],[s*.088,.005,-.303],.003);
        }
      }
      line(head,frame,[s*.218,.02,-.255],[s*.281,.021,-.008],.01);
      oval(head,gold,[s*(cat?.224:.215),.033,-.267],.011);
    }
  }
  if(glasses)rope(head,glasses===3?ink:frame,[[-.022,.02,-.304],[0,.027,-.307],[.022,.02,-.304]],.01);
  if(portrait)for(let i=0;i<2;i++)rope(head,darkSkin,arc(9,(_,u)=>[(u-.5)*.159,.133+i*.018+.007*cos(u*tau),-.213+.013*(u*2-1)**2+i*.0015]),.0014);

  // Layered coiffures. The rear contour is deliberately varied for chase view.
  const puff=(pt,x,y,z,angle=0,c=silver)=>oval(head,c,pt,x,y,z,[0,0,angle],res(16,10,7));
  puff([0,.139,.052],.29,.217,.255,0,mix(silver,shade,.48));
  puff([0,.038,.145],.267,.22,.181);
  if(hair===1) {
    for(let layer=0;layer<(underHat?1:rival?2:3);layer++){
      const n=res(14,12,8)-layer*2;
      for(let i=0;i<n;i++){
        let a=tau*(i+.5*layer)/n;
        const r=.249-layer*.042;
        puff([sin(a)*r,.086+.097*layer+(underHat?.084:.13)*Math.max(0,cos(a))-.06*layer*Math.max(0,cos(a)),-cos(a)*r+.046],
          .119,.12+.015*sin(i*23),.117,a,i%3?silver:light);
      }
    }
    if(!underHat)puff([0,.29,.012],.19,.14,.201);
  }else if(hair===2){
    const n=res(13,10,8);
    for(let i=0;i<n;i++){
      const t=(i/(n-1)-.5)*2;
      const a=t*1.29;
      const x=.235*sin(a);
      const locks=underHat
        ?[[x,.21-.077*t*t,-.109],[x*1.08,.192-.068*t*t,-.13],[x*1.23,.128-.112*t*t,-.178+.093*t*t]]
        :[[x,.17-.088*t*t,-.076],[x*1.25,.292-.11*t*t,-.073],[x*1.53,.464-.163*t*t+.04*cos(i*23),.061+.06*sin(i)]];
      rope(head,i%3?silver:light,locks,
        [.087,.079,.002],res(14,9,6));
    }
    for(const s of side)for(let i=0;i<3;i++)
      puff([s*(.22-i*.02),.04+i*.059,.1+i*.04],.072,.135,.146,-s*.51);
  }else{
    for(const s of side){
      puff([s*.237,.098,.003],.061,.124,.126,s*.19);
      if(hair===3){
        puff([s*.244,-.008,.062],.077,.25,.194,s*.025);
        puff([s*.234,-.161,.12],.088,.095,.136,s*.82,shade);
      }
    }
    puff([-.1,.209,-.129],.178,.089,.117,.44);
    puff([.146,.18,-.11],.121,.079,.121,-.6);
    puff([-.062,.268,-.094],.181,.082,.132,.18,light);
    if(portrait&&!underHat){
      // Follow each lock's ellipsoid so even high-contrast streaks stay attached.
      for(const [x,y,z,w,h,d,tilt] of [[-.1,.209,-.129,.178,.089,.117,.44],[.146,.18,-.11,.121,.079,.121,-.6]]){
        for(let i=0;i<3;i++){
          const phi=(i-1)*.24;
          rope(head,mix(silver,light,.36),arc(18,t=>{
            const u=w*sin(t)*cos(phi),v=h*sin(phi);
            return [x+u*cos(tilt)-v*sin(tilt),y+u*sin(tilt)+v*cos(tilt),z-d*cos(t)*cos(phi)];
          },-1.19,1.19),.0025,5);
        }
      }
    }
    if(hair===0&&!underHat){
      puff([0,.293,.197],.161,.117,.13,0,trim);
      puff([0,.365,.232],.185,.16,.182);
      if(!rival)for(let i=-2;i<=2;i++)
        puff([i*.038,.379,.234],.063,.16-.008*i*i,.187-.006*i*i,-.12,i%2?light:silver);
    }else if(hair===0&&underHat){
      puff([0,.159,.309],.149,.108,.104,0,trim);
      puff([0,.152,.354],.162,.123,.128);
    }else if(hair===4){
      for(let i=0;i<7;i++){
        const q=1-i*.064;
        puff([i%2?.034:-.034,.097-i*.063,.319+.079*sin(i*.41)],.079*q,.087*q,.069*q,i%2?-.56:.56,i%2?silver:shade);
      }
      puff([0,-.32,.363],.063,.043,.054,0,trim);
    }else if(hair===5){
      puff([0,.229,.289],.116,.103,.091,0,trim);
      puff([0,.12,.389],.111,.214,.104);
      puff([0,-.074,.416],.101,.119,.095);
    }
    if(!rival)for(let i=-4;i<=4;i++){
      const a=i*.309;
      rope(head,i%2?light:silver,arc(10,t=>[.275*sin(a)*cos(t),.073+.236*sin(t),.115+.216*cos(a)*cos(t)],-.84,1.30),.009);
    }
  }
  if(hat===1){
    const x=-.239,y=.192,z=hair===1?-.238:-.176;
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      puff([x+cos(a)*.057,y+sin(a)*.057,z],.043,.043,.035,a,suit);
    }
    puff([x,y,z-.026],.042,.042,.04,0,gold);
  }
  if(hat===2||hat===3||hat===4){
    const cowboy=hat===2;
    lathe(head,cowboy?0x984f2b:suit,[0,.238,.019],[
      [-.03,.323,.296],[.02,.324,.298],[.117,cowboy?.25:.28,.255],
      [.19,cowboy?.23:.194,.194],[.222,cowboy?.188:.051,.171],[.225,0,0]]);
    lathe(head,trim,[0,.234,.019],[[-.012,.326,.30],[.027,.328,.302]]);
    if(cowboy) puff([0,.229,0],.427,.029,.388,-.04,0xbc7137);
    if(hat===3)puff([0,.219,-.267],.275,.028,.178,0,suit);
    if(hat===4)for(const s of side){
      puff([s*.285,.046,.001],.06,.132,.137,0,suit);
      puff([s*.325,.046,.001],.033,.093,.093,0,trim);
    }
    puff([0,.322,-.272],.058,.058,.019,0,gold);
  }
  if(hat===5) {
    const at=[0,.336,.021];
    lathe(head,gold,at,[[0,.181],[.082,.195]]);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      lathe(head,gold,[.19*sin(a),.399,.021-.19*cos(a)],[[0,.081,.034],[.104,0,0]],6,1,[0,-a,0]);
      puff([.19*sin(a),.498,.021-.19*cos(a)],.02,.02,.02,0,trim);
    }
  }
  return {head,eyes,brows,mouth,lids};
}
