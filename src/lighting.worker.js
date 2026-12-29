// Build a linear HDR panorama with overhead light strips and warm bounce cards.
const w=256,h=128,a=new Float32Array(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const u=x/w,v=y/h,i=(y*w+x)*4,p=.25+.47*v;
 const panel=(v>.74&&v<.82&&u*8%1<.61)?8:(Math.abs(v-.57)<.11&&Math.abs(u-.32)<.06)?4:(Math.abs(v-.64)<.06&&Math.abs(u-.82)<.15)?2:0;
 a[i]=p+panel;a[i+1]=p*.95+panel*.97;a[i+2]=p*1.09+panel*.96;a[i+3]=1;
}
postMessage(a,[a.buffer]);
