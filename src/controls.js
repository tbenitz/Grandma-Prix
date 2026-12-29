export const bindings=[
 {gas:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',drift:'Space',boost:'ShiftLeft',item:'KeyE',switch:'KeyQ',reset:'KeyR',horn:'KeyF',rear:'KeyC',camera:'KeyV',pause:'Escape'},
 {gas:'ArrowUp',brake:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',drift:'Slash',boost:'ShiftRight',item:'Period',switch:'Comma',reset:'KeyP',horn:'KeyL',rear:'KeyK',camera:'KeyM',pause:'Backquote'}
];
export const actionNames={gas:'Accelerate',brake:'Brake / reverse',left:'Steer left',right:'Steer right',drift:'Drift',boost:'Boost',item:'Fire gadget',switch:'Next gadget',reset:'Recover',horn:'Honk',rear:'Rear view',camera:'Camera',pause:'Pause'};
export const label=code=>({Slash:'/',Period:'.',Comma:',',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'`'}[code]||code.replace(/^(Key|Digit)/,'').replace('ShiftLeft','L Shift').replace('ShiftRight','R Shift'));
export class Controls{
 constructor(data,command){
   this.data=data;this.command=command;this.down=new Set();this.touch={};this.pin=null;this.enabled=false;this.last=[{},{}];this.tap=new Set();
   addEventListener('keydown',e=>{
    if(this.pin){
     e.preventDefault();const [n,a]=this.pin,current=this.map(n),other=Object.keys(current).find(k=>current[k]===e.code);
     if(other)this.data.keys[n][other]=current[a];
     this.data.keys[n][a]=e.code;this.pin=null;this.command('bound');return;
    }
    if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&e.code!=='Escape')return;
    if(e.repeat)return;
    if(!this.enabled){if(e.code==='Escape')command('back');return}
    e.preventDefault();
    for(let i=0;i<this.players;i++){
     const m=this.map(i);
     if(m.pause===e.code){command('pause');return}
     if(m.camera===e.code){command('camera',i);return}
    }
    this.down.add(e.code);this.tap.add(e.code)
   });
   addEventListener('keyup',e=>this.down.delete(e.code));
   addEventListener('blur',()=>this.clear());
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])addEventListener(ev,e=>delete this.touch[e.pointerId]);
   addEventListener('pointerdown',e=>{if(e.target.dataset?.touch){
    e.preventDefault();this.touch[e.pointerId]=e.target.dataset.touch;e.target.setPointerCapture(e.pointerId)
   }})
 }
 map(i){return {...bindings[i],...this.data.keys[i]}}
 clear(){this.down.clear();this.tap.clear();this.touch={}}
 read(){
  const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);
  const inputs=Array.from({length:this.players},(_,i)=>{
   const m=this.map(i);
   const g=pads[this.players===2&&pads.length===1?1-i:i];
   const key=k=>this.down.has(k)||this.tap.has(k);
   const on=a=>key(m[a])||(!i&&(Object.values(this.touch).includes(a)||(this.players===1&&!this.data.keys[0][a]&&['gas','brake','left','right'].includes(a)&&key(bindings[1][a]))));
   const btn=j=>g?.buttons[j]?.pressed;
   const axis=g?.axes[0]||0;
   const v={gas:on('gas')||btn(0)?1:g?.buttons[7]?.value||0,brake:on('brake')||btn(1)?1:g?.buttons[6]?.value||0,steer:Math.abs(axis)>.15?axis:+!!(on('right')||btn(15))-(on('left')||btn(14)?1:0)};
   for(const [a,j] of Object.entries({drift:4,boost:5,item:2,switch:3,reset:8,horn:10,rear:11,camera:12,pause:9})){
     v[a]=!!(on(a)||btn(j));if((a==='camera'||a==='pause')&&btn(j)&&!this.last[i][a])this.command(a,i)
   }
   this.last[i]=v;return v
  });this.tap.clear();return inputs
 }
}
