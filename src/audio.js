// Small Web Audio pit orchestra. All queues use the audio clock, so low render
// rates cannot distort a horn, a chattering projectile or a finishing cadence.
import {drivers} from './raceData.js'

const groups=['engine','environment','character','effects','music']
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
const pick=a=>a[Math.floor(Math.random()*a.length)]
const passLines=[
  'An express lane pass! No receipt needed.',
  'There goes the neighborhood!',
  'She found a gap smaller than the print on a coupon.',
  'That was a full cart overtake!'
]
const hitLines=[
  'Clean up in the fast lane!',
  'Absolutely no refunds on that one.',
  'Someone call the floor manager.',
  'That took the starch out of her trousers!'
]
const lapLines=[
  'One lap left. The tea is getting cold!',
  'Final lap. Time to cash in those points!',
  'Last lap. The cake stand closes in one minute!'
]

export class AudioDesk {
  constructor(settings={}){
    this.settings=settings
    this.voices=0
    this.sayAt=0
    this.last={}
    this.paused=false
  }
  unlock(){
    const C=window.AudioContext||window.webkitAudioContext
    if(!C)return
    if(!this.ctx){
      const ctx=this.ctx=new C({latencyHint:'interactive'})
      this.master=ctx.createGain()
      const limit=ctx.createDynamicsCompressor()
      limit.threshold.value=-13;limit.knee.value=10;limit.ratio.value=5
      this.master.connect(limit).connect(ctx.destination)
      this.bus={}
      for(const key of groups){
        this.bus[key]=ctx.createGain()
        this.bus[key].connect(this.master)
      }
      this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      const wave=this.noise.getChannelData(0)
      for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1
      this.motor=this.loop('engine','triangle',82)
      this.rotor=this.loop('engine','sine',285)
      this.tread=this.loop('engine','noise',380)
      this.skid=this.loop('effects','noise',1700,4)
      this.wind=this.loop('environment','noise',540)
      this.update(null,false)
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  // Each continuous source is allocated once, including filtered wheel noise.
  loop(bus,type,hz,q=.7){
    const c=this.ctx, volume=c.createGain()
    volume.gain.value=0
    volume.connect(this.bus[bus])
    let source,osc
    if(type==='noise'){
      source=c.createBufferSource()
      source.buffer=this.noise
      source.loop=true
      osc=c.createBiquadFilter()
      osc.type='bandpass';osc.Q.value=q
      source.connect(osc)
    }else{
      source=osc=c.createOscillator()
      source.type=type
    }
    osc.frequency.value=hz
    osc.connect(volume)
    source.start()
    return (frequency,gain)=>{
      osc.frequency.setTargetAtTime(frequency,c.currentTime,.052)
      volume.gain.setTargetAtTime(gain,c.currentTime,.043)
    }
  }
  sound(from,to,dur,volume=.13,type='sine',delay=0,bus='effects',attack=.007){
    if(!this.ctx||this.voices>=42||this.settings.mute||this.settings[bus]===0)return
    const c=this.ctx,t=c.currentTime+delay
    let src,tone
    if(type==='noise'){
      src=c.createBufferSource()
      src.buffer=this.noise
      tone=c.createBiquadFilter()
      tone.type='bandpass';tone.Q.value=1.1
      src.connect(tone)
    }else{
      tone=src=c.createOscillator()
      src.type=type
    }
    const env=c.createGain()
    tone.frequency.setValueAtTime(from,t)
    tone.frequency.exponentialRampToValueAtTime(to,t+dur)
    env.gain.setValueAtTime(.0001,t)
    env.gain.linearRampToValueAtTime(volume,t+Math.min(attack,dur*.4))
    env.gain.exponentialRampToValueAtTime(.0001,t+dur)
    tone.connect(env).connect(this.bus[bus])
    this.voices++
    src.onended=()=>{this.voices--;src.disconnect();tone.disconnect();env.disconnect()}
    src.start(t)
    src.stop(t+dur+.02)
  }
  chord(notes,spacing,dur,volume=.14,type='triangle',bus='effects',start=0){
    notes.forEach((f,i)=>this.sound(f,f*.996,dur,volume,type,start+i*spacing,bus,.016))
  }
  crowd(){
    this.sound(360,1700,1.7,.42,'noise',0,'environment',.31)
    this.sound(1160,560,1.58,.34,'noise',.45,'environment',.24)
    for(let i=0;i<7;i++)this.sound(1500,650,.13,.25,'noise',.31+.095*i,'environment')
    this.sound(1140,1730,.54,.056,'sine',.56,'environment',.12)
  }
  laugh(){
    for(const [i,f] of [382,448,375,308].entries()){
      this.sound(f,f*.67,.123,.105,'triangle',i*.115,'character',.022)
      this.sound(f*2.2,f*1.6,.08,.041,'sine',i*.115,'character')
    }
  }
  say(line,driver=-1,force=false){
    const c=this.ctx,s=this.settings, speech=window.speechSynthesis
    if(!c||!speech||!window.SpeechSynthesisUtterance||!s.voice||s.mute||!s.character)return
    if(!force&&(speech.speaking||c.currentTime<this.sayAt))return
    if(force&&this.speaking)speech.cancel()
    const u=new SpeechSynthesisUtterance(line)
    const voices=speech.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang))
    if(!voices.length)return
    u.voice=voices[(driver+1)%voices.length]
    u.lang=u.voice.lang
    u.volume=clamp(s.character)
    u.rate=driver<0?1.11:1+.045*(driver%5)
    u.pitch=driver<0?.92:1.05+.035*(driver%6)
    this.sayAt=c.currentTime+7
    this.speaking=u
    u.onend=u.onerror=()=>{if(this.speaking===u)this.speaking=null}
    speech.speak(u)
  }
  horn(){
    const h=this.settings.horn|0
    const beep=(a,b,d,v,t,delay=0)=>this.sound(a,b,d,v,t,delay,'character',.018)
    if(h===1){
      for(let f of [363,430,538])beep(f*.6,f,.76,.14,'triangle')
      beep(430,2400,.67,.3,'noise')
    }else if(h===2){
      for(const delay of [0,.21]){beep(623,341,.21,.092,'sawtooth',delay);beep(926,513,.17,.125,'triangle',delay)}
    }else if(h===3){
      this.chord([294,370,440,587],.105,.44,.074,'square','character')
      this.chord([220,294,370,440],.105,.44,.12,'triangle','character')
    }else if(h===4){
      this.chord([988,784],.235,1,.26,'sine','character')
      this.chord([1976,1568],.235,.47,.08,'sine','character')
    }else for(const delay of [0,.154])for(const f of [333,420])beep(f,f*.975,.175,.115,'square',delay)
  }
  cue(which){
    if(!this.ctx)return
    switch(which){
      case 'click':this.sound(663,962,.082,.085);break
      case 'install':
        this.sound(1630,184,.25,.32,'noise')
        this.sound(277,169,.24,.27,'triangle')
        this.chord([659,988],.07,.32,.12,'sine','effects',.11);break
      case 'start':this.chord([392,523,659],.081,.34);break
      case 'tick':this.sound(416,410,.185,.13,'square');break
      case 'win':
        this.chord([392,523,659,784,1047,988,1047],.137,.62,.205)
        this.chord([196,261,330,392,523,494,523],.137,.66,.119,'sine')
        this.crowd();break
    }
  }
  // Each item combines a physical attack with its own pitch and articulation.
  gadget(id,g){
    const tone=(a,b,d,v=.15,t='sine',delay=0)=>this.sound(a,b,d,v*g,t,delay)
    const roll=(n,spacing,a,b,d,v,t)=>{for(let i=0;i<n;i++)tone(a+i*9,b,d,v,t,i*spacing)}
    switch(id){
      case 0:tone(580,102,.41,.24,'triangle');roll(6,.046,277,141,.07,.13,'noise');break
      case 1:roll(7,.062,1680,334,.083,.18,'square');break
      case 2:roll(3,.072,610,178,.139,.19,'sine');break
      case 3:tone(320,86,.42,.32);tone(480,146,.34,.4,'noise');break
      case 4:tone(255,48,.71,.37);tone(1700,5230,.45,.45,'noise');roll(5,.042,995,2600,.116,.074,'triangle');break
      case 5:roll(5,.062,190,86,.16,.21,'triangle');break
      case 6:roll(5,.085,690,4140,.225,.37,'noise');break
      case 7:tone(329,988,.5,.2);tone(493,1319,.53,.185);break
      case 8:tone(730,2230,.49,.13);tone(1760,2637,.49,.16,'noise');break
      case 9:roll(5,.054,125,799,.146,.084,'sawtooth');break
      case 10:roll(6,.051,2180,698,.066,.29,'noise');tone(209,306,.37,.19,'triangle');break
      case 11:tone(212,781,.233,.19);tone(444,72,.29,.22,'triangle',.14);break
      case 12:roll(4,.071,799,1510,.12,.11,'triangle');break
      case 13:tone(86,420,.95,.155,'sawtooth');tone(325,1661,.86,.5,'noise');break
      case 14:roll(3,.117,556,1326,.107,.111,'square');tone(1003,230,.37,.17,'triangle',.22);break
      case 15:tone(1754,113,.3,.49,'noise');tone(168,62,.29,.23,'sine',.13);break
      case 16:tone(316,1639,.69,.315,'noise');tone(490,980,.65,.13);break
      case 17:roll(2,.136,1980,727,.265,.13,'triangle');break
      case 18:roll(4,.123,334,705,.239,.125,'sine');break
      case 19:roll(7,.058,298,422,.132,.12,'triangle');tone(176,1408,.66,.117);break
      case 20:tone(938,114,.73,.132,'square');tone(114,938,.73,.13,'triangle');break
      case 21:roll(9,.034,1410,435,.068,.153,'sine');break
      case 22:this.chord([523,659,784,1047,1318],.088,.48,.17*g);break
      case 23:tone(430,2774,.48,.19,'triangle');break
      case 24:tone(349,59,.64,.27,'triangle');tone(523,83,.67,.13);break
      case 25:tone(144,870,.37,.21,'triangle');tone(780,255,.28,.16,'sine',.145);break
      case 26:roll(3,.106,3100,631,.213,.399,'noise');break
      case 27:this.chord([2217,1760,1479],.047,.63,.129*g,'sine');break
      case 28:tone(1465,321,.18,.12,'sawtooth');roll(6,.051,710,315,.08,.111,'noise');break
      case 29:this.chord([784,988,1175,1568],.072,.63,.161*g,'sine');break
    }
  }
  event(e,race){
    if(!this.ctx||this.settings.mute)return
    const p=race.racers[0],r=race.racers[e.id]||p
    const d=Math.abs(race.delta(p.s,e.s))
    const local=r.human,volume=local?1:Math.max(0,1-d/19)*.32
    if(!volume||!local&&!['use','crash','hit','block','clear'].includes(e.type))return
    const t=this.ctx.currentTime
    if(!local&&t-(this.last.other??-1)<.21)return
    if(!local)this.last.other=t
    const v=volume
    switch(e.type){
      case 'go':this.sound(854,862,.56,.19,'triangle');this.crowd();break
      case 'pickup':this.chord([740,1109,1480],.049,.246,.144);break
      case 'use':this.gadget(e.item,v);break
      case 'jump':this.sound(185,576,.36,.144,'triangle');break
      case 'land':this.sound(130,60,.23,.25);this.sound(722,149,.22,.2,'noise');break
      case 'boost':this.sound(177,1350,.66,.42,'noise');this.sound(104,477,.48,.155,'triangle');break
      case 'drift':this.sound(440*2**(e.item/3),620*2**(e.item/3),.17,.13);break
      case 'block':this.sound(1568,294,.39,.165*v);this.sound(489,986,.22,.187*v);break
      case 'hit':case 'crash':
        this.sound(221,42,.41,.37*v)
        this.sound(2310,217,.27,.32*v,'noise')
        this.sound(389,112,.51,.171*v,'triangle')
        if(local&&e.type==='hit')this.say(pick(hitLines))
        else if(e.target===0)this.laugh()
        break
      case 'clear':
        for(let i=0;i<4;i++)this.sound(520-i*68,95,.2,.18*v,'triangle',i*.062)
        break
      case 'pass':
        if(t-(this.last.pass??-2)>1.3){
          this.chord([523,784],.073,.17,.097);this.last.pass=t
          this.say(pick(passLines))
        }
        break
      case 'cut':this.chord([660,831,988,1319],.046,.26);this.say('A shortcut! She has friends in stock control.');break
      case 'lap':this.chord([523,659,784,1047],.08,.45);if(r.lap===race.laps)this.say(pick(lapLines),-1,true);break
      case 'finish':this.crowd();this.say(r.rank===1?'First place! Save room for the trophy.':'Over the line, and home in time for tea.',-1,true);break
      case 'coupon':this.gadget(29,1);break
      case 'out':this.chord([440,370,277,220],.13,.54);break
      case 'horn':
        this.horn()
        this.say((e.id===0&&this.settings.catchphrase)||drivers[r.driver].line,r.driver,true)
        break
    }
  }
  async selectMusic(file){
    this.unlock()
    if(this.music){
      this.music.pause()
      this.musicNode?.disconnect()
      URL.revokeObjectURL(this.music.src)
      this.music=null
    }
    if(!file||!this.ctx)return false
    const track=this.music=new Audio()
    track.loop=true
    track.src=URL.createObjectURL(file)
    this.musicNode=this.ctx.createMediaElementSource(track)
    this.musicNode.connect(this.bus.music)
    try{await track.play();return true}
    catch(error){
      if(this.music===track){URL.revokeObjectURL(track.src);this.musicNode.disconnect();this.music=null}
      throw error
    }
  }
  update(race,paused=false){
    const c=this.ctx
    if(!c)return
    const s=this.settings,now=c.currentTime
    if(paused!==this.paused){
      if(paused)this.music?.pause()
      else this.music?.play().catch(()=>{})
      this.paused=paused
    }
    const running=!!race&&!paused&&!race.over&&!s.mute
    if((s.mute||!s.voice||paused||!s.character)&&this.speaking){
      window.speechSynthesis?.cancel()
      this.speaking=null
    }
    const gain=(g,k,v)=>{
      if(this.last[k]===v)return
      g.gain.setTargetAtTime(v,now,.037);this.last[k]=v
    }
    gain(this.master,'master',s.mute?0:.9)
    for(const key of groups)gain(this.bus[key],key,clamp(s[key]??.5)*(this.speaking&&key==='music'?.42:1))
    if(!running&&!this.running)return
    this.running=running
    const p=running?race.racers[0]:null
    const speed=Math.abs(p?.speed||0),power=clamp(speed/29),road=1-(p?.air||0)
    const rpm=62+power*120+(p?.boost||0)*29+(p?.air||0)*24
    this.motor(rpm,running?.019+.064*power:0)
    this.rotor(rpm*2.9,.031*power)
    this.tread(270+620*power,.137*power*road)
    this.skid(1280+540*power,(p?.drift||0)*.226*road)
    this.wind(287+550*power,p?.out?0:.19*power**2)
    if(running&&now>(this.last.ambience||0)){
      this.last.ambience=now+7+Math.random()*6
      const id=race.track.id
      if([0,1,4,13].includes(id))this.chord([987,740],.16,.45,.063,'sine','environment')
      else if([2,3,7,8,14].includes(id)){
        for(let i=0;i<3;i++)this.sound(2176,3390,.15,.042,'sine',i*.18,'environment')
      }else if([5,12].includes(id))this.sound(283,640,1.94,.32,'noise',0,'environment',.64)
      else this.sound(410,942,1.28,.22,'noise',0,'environment',.36)
    }
  }
}
