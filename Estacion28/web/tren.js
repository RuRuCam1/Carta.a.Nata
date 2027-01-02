const el=id=>document.getElementById(id);
const sky=el('sky'),ctx=sky.getContext('2d');
let W,H,S,ground,t=0,last=0,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,travel=false,stationary=false,tripStart=0;
const stars=Array.from({length:78},()=>[Math.random(),Math.random()*.47,Math.random()*6,Math.random()*.9+.35]);
const petals=Array.from({length:20},()=>[Math.random(),Math.random(),Math.random()*9+13,Math.random()*2+1]);
function resize(){
 W=innerWidth;H=innerHeight;const r=Math.min(devicePixelRatio,1.7);sky.width=W*r;sky.height=H*r;ctx.setTransform(r,0,0,r,0,0);
 S=Math.min(W/460,H/705,1.65);ground=Math.min(H*.798,H-(H<=580?Math.max(72,H*.2):140));frame();
}
function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function circle(c,x,y,r){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function coach(x,engine){
 ctx.save();ctx.translate(x,0);
 const dark='#191830';
 rect('#1d1b35',-5,-9,116,4);
 for(let i of [12,22,84,94]){circle(dark,i,-5,5);circle('#a47b78',i,-5,2.4)}
 ctx.fillStyle=engine?'#b95353':'#983e50';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(0,-34);ctx.lineTo(95,-34);ctx.quadraticCurveTo(108,-34,110,-18);ctx.lineTo(110,-8);ctx.closePath();ctx.fill();
 rect('#f8bb76',1,-17,108,2);rect('#2e233d',0,-10,110,3);
 rect('#24213e',0,-36,95,4);rect('#e49364',3,-34,92,1.2);
 rect('#35243a',17,-39,23,3);rect('#35243a',60,-39,22,3);
 for(let i=0;i<7;i++){
  let x=6+i*14;
  rect(dark,x-1,-31,12,12);ctx.shadowBlur=7;ctx.shadowColor='#ffb155';
  rect(i===4?'#ffca75':'#ffe5a4',x,-30,10,10);ctx.shadowBlur=0;
  if(i===3||i===4){circle('#3b253b',x+(i===3?7:3),-24,2.7);rect('#3b253b',x+1,-22,8,2)}
  else rect('#996249',x+4.5,-30,1,10);
 }
 if(engine){
  let g=ctx.createLinearGradient(109,0,200,0);g.addColorStop(0,'#ffe8a9a9');g.addColorStop(1,'#fff4c100');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(110,-15);ctx.lineTo(201,-32);ctx.lineTo(201,-1);ctx.closePath();ctx.fill();
  ctx.shadowColor='#ffcc67';ctx.shadowBlur=14;circle('#fff1bb',109,-15,3);
  ctx.shadowBlur=0;ctx.font='bold 6px sans-serif';ctx.fillStyle='#ffe5ac';ctx.fillText('28',95,-10);
 }
 ctx.restore();
}
function frame(){
 const c=ctx; c.clearRect(0,0,W,H);
 for(let [a,b,k,r] of stars)circle('rgba(255,242,206,'+(.54+.38*Math.sin(t*1.4+k))+')',a*W,b*H,r);
 const y=ground;
 c.save();c.translate(0,y);c.scale(S,S);
 let wid=W/S;const d='#14162e';
 rect(d,0,1,wid,10);rect('#a67371',0,0,wid,1.4);
 for(let x=-84;x<wid;x+=130){
   c.beginPath();c.moveTo(x,10);c.lineTo(x+130,10);c.lineTo(x+130,135);c.lineTo(x+122,135);c.lineTo(x+122,74);c.bezierCurveTo(x+122,0,x+8,0,x+8,74);c.lineTo(x+8,135);c.lineTo(x,135);c.closePath();c.fillStyle=d;c.fill();
   rect('#684663',x+122,38,2,62);
   rect('#24203b',x-10,58,20,7);
   for(let j=0;j<130;j+=10)rect('#55384f',x+j,4,4,2);
 }
 const u=Math.min(1,(t-tripStart)/4.9);
 let pos=wid*.5-170+(reduced?0:Math.sin(t*.23)*wid*.08);
 if(travel&&!reduced)pos=u<.5?(wid*.5-170)+(wid*.5+230)*(u*2)**2:-352+(wid*.5+182)*(1-(2-2*u)**2);
 for(let i=0;i<3;i++)coach(pos+114*i,i===2);
 for(let x=-84;x<wid;x+=260){
  rect(d,x-1,-56,2,56);rect(d,x-4,-12,8,12);
  c.shadowBlur=16;c.shadowColor='#ffbb66';rect('#ffe2a1',x-3,-62,6,9);c.shadowBlur=0;rect(d,x-5,-64,10,2);circle(d,x,-65,2);
 }
 c.restore();
 for(let [a,b,s,r] of petals){
  const x=(a*W+t*s*.67+Math.sin(t*.85+a*85)*13)%(W+55)-20,yp=(b*H+t*s)%(H+55)-20;
  c.save();c.translate(x,yp);c.rotate(t*1.8+a*10);c.beginPath();c.ellipse(0,0,r*1.85,r*(.48+.37*Math.sin(t*3+b*33)),0,0,Math.PI*2);c.fillStyle='#ffb7c6ae';c.fill();c.restore()
 }
}
function loop(n){
 if(!reduced&&!stationary&&!document.hidden&&n-last>32){t+=Math.min(100,n-last)/1000;last=n;frame()}
 requestAnimationFrame(loop)
}
window.addEventListener('resize',resize);resize();requestAnimationFrame(loop);
