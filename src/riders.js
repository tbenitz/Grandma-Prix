import {modeller,vec,mix,joint,sin,cos,arc,PI} from './riderMesh.js';
import {makeHead,cast} from './riderHeads.js';
import {scooterRig} from './riderScooters.js';

const black=0x232030, gold=0xfac24a, cream=0xfff2db, sides=[-1,1];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
const axis=vec(0,1,0), swing=vec();
function aim(node,start,end){
  swing.subVectors(end,start);
  node.scale.y=swing.length()/.31;
  node.quaternion.setFromUnitVectors(axis,swing.normalize());
  node.position.copy(start);
}

// Two-link arm per side. The tiller defines both wrist targets. The elbow pole
// changes with each driver's pose and allows a free-hand throw during a drift.
function makeArm(M,driver,s,skin,suit,trim,costume){
  const {lathe,oval,line,rope,res,rival}=M;
  const upper=joint(driver), lower=joint(driver), hand=joint(driver);
  const racing=[1,4,6,8].includes(costume);
  lathe(upper,suit,[0,0,0],[[-.073,.01],[-.052,.068],[.022,.092],[.128,.079],[.258,.068],[.315,.069],[.341,.042],[.348,0]],res(16,10,7));
  lathe(upper,trim,[0,0,0],[[.075,.089],[.114,.084]],res(16,10,7));
  if(!rival&&racing)lathe(upper,cream,[0,0,0],[[.12,.083],[.139,.081]]);
  const sleeve=costume===0||costume===7?trim:suit;
  lathe(lower,sleeve,[0,0,0],[[-.053,0],[-.037,.055],[.027,.074],[.122,.071],[.236,.057],[.267,.051],[.267,0]],res(14,10,7));
  lathe(lower,racing?trim:cream,[0,0,0],[[.214,.063],[.254,.059]],res(14,10,7));
  line(lower,skin,[0,.247,0],[0,.305,0],.044);
  if(!rival&&s<0){
    line(lower,gold,[0,.258,0],[0,.279,0],.051);
    oval(lower,cream,[-.048,.267,0],.009,.019,.019);
  }
  const glove=costume===4?black:costume===6?cream:skin;
  oval(hand,glove,[0,.021,.002],.072,.044,.059);
  if(rival)oval(hand,glove,[0,0,-.031],.066,.042,.026);
  else{
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.029;
      rope(hand,glove,[[x,.042,-.012],[x,.021,-.047],[x,-.006,-.049],[x,-.026,-.029]],[.017,.018,.015,.013]);
      if(M.portrait&&glove===skin)oval(hand,0xea6256,[x,-.017,-.051],.009,.009,.004);
    }
    oval(hand,glove,[-s*.057,.013,-.021],.026,.023,.048,[.24,-s*.095,0]);
    if(s>0)line(hand,gold,[.014,.038,-.03],[.014,.024,-.046],.019);
  }
  return {upper,lower,hand,s,shoulder:vec(),elbow:vec(),target:vec()};
}

export function createRider(driverId=0,scooterId=0,options={},lod=0){
  const M=modeller(lod), {lathe,oval,rope,line,pad,res,rival,portrait}=M;
  const id=driverId,o=options, row=cast[id], face=cast[o.face??id]||row;
  const skin=face[3], width=face[8], height=face[9], costume=o.costume??row[12];
  const suits=[0x288563,0x1263a4,0x872fa2,0xba2465,0x271e2b,0x85452d,0xd7e3e6,0x275771,0xe73936];
  const suit=o.outfit??(o.costume==null?row[10]:suits[costume]), trim=o.trim??row[11];
  const shadow=mix(suit,black,.52);
  const trousers=costume===6?suit:costume===1?shadow:0x2c2a43;
  const footwear=o.shoes??(costume===5?0x773b1a:costume===4?black:cream);
  const dress=[2,3,7].includes(costume);
  const rider=joint(), machine=scooterRig(M,rider,scooterId,o,id+1);
  const {frame,body,mount,tiller,wheelsMoving,h,hand,flag,deck,brakeLight}=machine;
  const driver=joint(body), torso=joint(driver,0,h+.088,.209);
  const headHeight=.747*height;
  const {head,eyes,brows,mouth,lids}=makeHead(M,torso,id,{...o,outfit:suit},headHeight);
  const arms=sides.map(s=>makeArm(M,driver,s,skin,suit,trim,costume));
  const legs=[];
  for(const s of sides){
    const x=s*.137;
    const leg=joint(driver,x,h+.093,.233);
    const knee=joint(leg,0,-.068,-.406);
    legs.push({leg,knee});
    rope(leg,dress?shadow:trousers,[[0,-.009,.059],[0,0,-.11],[0,-.035,-.353],[0,-.068,-.406]],
      [.106,.111,.089,.079],res(16,10,7));
    if(!rival&&!dress)rope(leg,trim,[[s*.11,0,-.039],[s*.094,-.026,-.339],[s*.082,-.067,-.403]],.012);
    const ankle=deck+.177-h-.093+.068;
    const shin=dress?skin:trousers;
    oval(knee,shin,[0,0,0],.085,.085,.085);
    if(!rival&&!dress)rope(knee,trim,[[s*.082,.002,.006],[s*.083,-.064,-.007],[s*.069,ankle*.54,-.028],[s*.056,ankle+.074,-.038]],.01);
    line(knee,shin,[0,0,0],[0,ankle,-.047],[.083,.053]);
    line(knee,cream,[0,ankle+.072,-.038],[0,ankle-.021,-.059],.061);
    if(!rival)line(knee,trim,[0,ankle+.073,-.038],[0,ankle+.059,-.041],.064);
    // Lasted racing shoes with a rounded toe box, outsole, tongue and lacing.
    const toe=[0,ankle,-.093];
    pad(knee,black,toe.map((v,i)=>i===1?v-.101:v),.089,.022,.159,null,1.76);
    lathe(knee,footwear,toe,[[-.09,.082,.151],[-.061,.09,.158],[-.038,.087,.146,.005],
      [-.022,.084,.106,.028],[.019,.077,.083,.045],[.043,.073,.076,.046],[.048,0,0,.046]],
      res(20,12,8),1.66);
    if(!rival)for(let i=0;i<3;i++)line(knee,trim,[-.035,ankle+.017-i*.019,-.134-i*.015],[.035,ankle+.017-i*.019,-.134-i*.015],.007);
  }
  const skirt=joint(driver,0,h+.093,.233);
  if(dress){
    lathe(skirt,shadow,[0,-.096,-.219],[[-.091,0,0],[-.091,.271,.318,-.015],[-.066,.27,.308,-.014],
      [.034,.27,.302,-.008],[.132,.249,.254,.021],[.217,.211,.198,.061],[.22,0,0,.061]],res(24,16,10),3.2);
    lathe(skirt,trim,[0,-.096,-.219],[[-.086,.273,.32,-.015],[-.062,.271,.309,-.014]],res(24,16,10),3.2);
  }
  const chest=.385*height;
  const base=[[-.049,.199,.18],[.031,.239,.203,-.012],[.154,.234,.221,-.028],[.239,.211,.208,-.046],[.333,.219,.217,-.055],[.427,.205,.153,-.034],[.478,.163,.113,-.033],[.52,.087,.074,-.049]];
  lathe(torso,suit,[0,0,0],base.map(([y,w,d,z])=>[y*height,w*width,d,z]),res(28,18,10),1.08);
  lathe(torso,shadow,[0,0,0],[[.021,.248*width,.213,-.011],[.062,.25*width,.22,-.017]],res(28,18,10),1.08);
  line(torso,skin,[0,.415*height,-.039],[0,.663*height,-.082],.096);
  const collarY=.463*height;
  if(!rival){
    for(const s of sides){
      if(costume===1||costume===8||costume===4||costume===6)
        rope(torso,trim,[[s*.103,.04,-.208],[s*.104,.16,-.234],[s*.108,.238,-.237],[s*.107,.333,-.252],[s*.112,.421,-.183],[s*.128,.474,-.072]],.017);
      else if(!rival){
        oval(torso,cream,[s*.085,collarY-.027,-.164],.092,.057,.02,[-.37,.3*-s,-.5*s]);
        if(hasBag(o,id)&&s>0)rope(torso,0x723d2b,[[.092,.47,-.112],[.17,.224,-.21],[.207,.056,-.119]],.015);
      }
    }
    rope(torso,shadow,[[0,.019,-.214],[0,.166,-.252],[0,.337,-.277],[0,.425,-.196]],.009);
    for(let i=0;i<4;i++)oval(torso,gold,[0,.103+.084*i,-.25-.012*i],.015,.015,.012);
    if(costume===2||costume===3||costume===0){
      for(let k=0;k<16;k++){
        const a=k*2.4,y=.1+.019*k;
        oval(torso,trim,[.226*width*sin(a),y,-.052-.212*cos(a)],.019,.019,.019,null,6);
      }
    }
  }
  if(hasBag(o,id)){
    const bag=o.handbag===2?0xb74553:0x7b462c;
    pad(driver,bag,[.402,h+.026,.223],.064,.122,.148);
    rope(driver,bag,[[.402,h+.12,.134],[.402,h+.217,.174],[.402,h+.217,.278],[.402,h+.12,.311]],.021);
    pad(driver,gold,[.466,h+.07,.222],.009,.026,.032);
  }
  const neckwear=costume===8||costume===5||costume===4||costume===1;
  if(neckwear||costume===6){
    const fabric=costume===6?black:trim;
    oval(torso,fabric,[0,collarY,-.063],.193,.07,.159);
    oval(torso,fabric,[.141,collarY-.036,-.142],.053,.058,.057);
  }else if(o.jewelry!==0){
    const n=res(18,12,7);
    for(let i=0;i<n;i++){
      const a=PI*(i/(n-1)-.5);
      oval(torso,cream,[.153*sin(a),collarY-.104*cos(a),-.089-.188*cos(a)],.019,.019,.019,null,res(9,7,5));
    }
  }
  const scarf=joint(torso,.143,collarY,.032);
  if(neckwear)for(const s of sides){
    const extent=s<0?.564:.436;
    const plane=[PI/2,0,0];
    lathe(scarf,trim,[0,0,0],[[0,.044,.026],[.13,.056,.021,-.027,s*.029],
      [.257,.048,.015,-.008,s*.058],[extent-.061,.042,.014,.065,s*.073],
      [extent,.044,.013,.084,s*.076],[extent,0,0,.084,s*.076]],res(12,9,6),2.4,plane);
    lathe(scarf,suit,[0,0,0],[[extent-.053,.044,.016,.067,s*.073],[extent-.032,.045,.016,.073,s*.075]],res(12,9,6),2.4,plane);
  }
  M.finish(rider);
  Object.assign(rider,{scooter:frame,driver,mount,head});
  rider.name='Competitor '+(id+1);
  let phase=0, lastTime=0;
  const dance=o.dance??id%4, energy=.82+(id*5%8)*.048;
  // Individual corner commitment, head tracking and throw trajectories.
  const courage=[1.25,1.03,1.37,.74,1.13,.88,1.02,.83,1.31,.97,.91,1.14,1.1,1.44,.72,1.21][id];
  const sideways=[.11,.045,.18,.032,.089,.14,.035,.073,.133,.08,.15,.055,.2,.119,.021,.192][id];
  const pitch=[.11,.27,.39,.18,.41,.19,.15,.24,.12,.13,.18,.3,.32,.2,.13,.43][id];
  rider.animate=function(state={}){
    const {time=0,speed=0,steer=0,drift=0,boost=0,air=0,hit=0,use=0,rear=0,win=0,brake=0,install=0,enter=0}=state;
    const t=time*energy,motion=clamp(Math.abs(speed)/16), slide=clamp(Math.abs(drift));
    const celebrate=clamp(win), hurt=clamp(hit), fly=clamp(air), power=clamp(boost), casting=clamp(use);
    const lean=steer*(.069+.095*motion+.113*slide)*courage;
    const wobble=sin(t*21)*hurt+slide*sin(t*16)*.14;
    const breath=.008*sin(t*3.4);
    const jump=celebrate*(.071+.069*sin(t*7));
    const step=clamp(enter), mountUp=sin(PI*step), stand=clamp((step-.35)/.62);
    // The rider first stands alongside the scooter and then swings in,
    // lifting both feet clear of the deck before settling on the saddle.
    const standY=.406+(h+.093-.068-deck-.177)+.123-(h+.093);
    const acceleration=clamp((state.acceleration??0)/16,-1,1);
    const moveY=breath+motion*.009*sin(t*15)+hurt*.05*Math.abs(sin(t*17))+.048*fly;
    body.position.y=moveY;
    body.rotation.set(-.039*power+.037*brake+.037*wobble-.023*acceleration,0,-lean*.22+wobble*.046);
    if(install)body.position.y+=.105*sin(PI*clamp(install));
    tiller.position.y=.271*clamp(install);
    tiller.position.z=-.487-.113*clamp(install);
    driver.position.set(-.946*step,jump+.09*fly+.26*mountUp+standY*stand,.025*power-.138*mountUp);
    driver.rotation.y=.26*step;
    torso.rotation.set(-.057*motion-.132*power+.107*brake+.13*hurt*cos(t*15)+.09*celebrate*sin(t*7),
      -steer*.128-.418*rear+.138*casting+.16*celebrate*sin(t*6),-lean+.149*wobble+.148*celebrate*cos(t*6));
    torso.updateMatrix();
    head.rotation.set(.034*sin(t*2)+power*.089-hurt*.17+sin(t*9)*.102*celebrate,
      -.169*steer-1.44*rear+sideways*sin(t*2.16)+.19*casting,.034*cos(t*2.45)+lean*.34+.119*wobble+.128*sin(t*8)*celebrate);
    if(!rival){
      const blink=clamp((cos(1.84*t+1.5+(id%5)*.72)-.991)*118);
      const aperture=[1,.94,.93,.86,1.04,.99,.91,.97][id%8];
      eyes.visible=blink<.48;
      lids.visible=!eyes.visible;
      eyes.scale.y=aperture*(1-.65*blink-.23*hurt*(1-blink));
      brows.rotation.z=.083*casting-.074*hurt;
      brows.position.y=.018*celebrate+.014*casting-.018*hurt+.004*sin(t*3);
    }
    const laugh=celebrate*(1+sin(t*17))+.32*casting*(1+sin(t*19));
    mouth.position.y=-.147-.009*laugh;
    mouth.scale.y=1+.47*laugh+.21*casting+.58*hurt;
    mouth.scale.x=1-.44*hurt;
    mouth.rotation.z=.108*hurt*sin(t*21)+.037*casting;
    scarf.rotation.set(.32-.43*motion+.138*sin(t*(5+motion*10)),.37*steer+.181*sin(t*9),0);
    const yaw=-steer*.41;
    tiller.rotation.y=yaw;
    if(brakeLight)brakeLight.visible=brake>.1||acceleration<-.69;
    flag.rotation.set(-.28*motion,.114*sin(t*16)+.219*steer,0);
    phase+=(speed+.094*speed*slide+.062*speed*power)*clamp(time-lastTime,0,.12);
    lastTime=time;
    for(const {root,spins,frontWheel,r} of wheelsMoving){
      if(frontWheel)root.rotation.y=yaw;
      root.position.y=r+clamp(install)*-.113;
      root.position.z=root.userData.axleZ+(frontWheel?-.254:.254)*clamp(install);
      spins.rotation.x=-phase/r;
    }
    for(const {upper,lower,hand:palm,s,shoulder,elbow,target} of arms){
      shoulder.set(s*.198*width,chest,-.043).applyMatrix4(torso.matrix);
      target.set(...hand(s,yaw)).sub(driver.position);
      target.y+=tiller.position.y;
      target.z+=tiller.position.z+.487;
      let wave=celebrate, throwPose=s<0?casting:0;
      if(dance===1&&s>0)wave*=.3;
      if(dance===2)wave*=.75+.25*s*cos(t*6);
      const freedom=clamp(wave+throwPose+fly*.21);
      const y=.77+sin(t*11+s)*.062;
      const extension=s*(dance===3?.66+.056*cos(t*7):.382+.12*cos(t*8+s));
      const goal=throwPose?[-.43-.08*sin(PI*throwPose),1.305+pitch*throwPose,-.54+.628*throwPose]:[extension,h+y+(dance===3?-.282:.078),.04+.128*sin(t*8)];
      target.x+=(goal[0]-target.x)*freedom;
      target.y+=(goal[1]-target.y)*freedom;
      target.z+=(goal[2]-target.z)*freedom;
      const dismount=clamp(step*3.2);
      target.x+=(s*(.286+.202*mountUp)-target.x)*dismount;
      target.y+=(h+.015+.352*mountUp-target.y)*dismount;
      target.z+=(.019-target.z)*dismount;
      elbow.lerpVectors(shoulder,target,.492);
      elbow.x+=s*(.098+.036*freedom);
      elbow.y-=(.119+.025*power)*(1-freedom);
      elbow.z+=.083+.053*freedom;
      aim(upper,shoulder,elbow); aim(lower,elbow,target);
      palm.position.copy(target);
      palm.rotation.set(-1.01*freedom,yaw*(1-freedom),s*freedom*.81);
    }
    for(let i=0;i<legs.length;i++){
      const {leg,knee}=legs[i];
      const kick=.18*fly+.14*celebrate*(1+sin(t*8+i*PI));
      leg.rotation.x=kick*.31-stand*PI/2;
      knee.rotation.x=stand*PI/2+kick;
    }
    skirt.rotation.x=-stand*PI/2;
    return rider;
  };
  return rider.animate();
}

function hasBag(o,id){return o.handbag??(id===10||id===3);}
