(function(){
"use strict";
const together=document.getElementById('together');
if(!together)return;
const canvas=document.getElementById('togetherCanvas'),ctx=canvas.getContext('2d');
if(!ctx)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette=['#C9DFC0','#6FBE5E','#A9D39A','#8CC67F'];
const shapes=['circle','square','triangle','ring','capsule','hex','plus','diamond'];
let width=0,height=0,dpr=1,items=[],mouse={x:-999,y:-999,vx:0,vy:0},frame=null,visible=false;
let heldPointer=null,burstTimer=null,heldX=0,heldY=0;
const chooseShape=()=>shapes[Math.floor(Math.random()*shapes.length)];
function polygonPath(sides,r,inner,cornerScale=.18){
  const count=inner?sides*2:sides,points=[];
  for(let i=0;i<count;i++){
    const angle=-Math.PI/2+i*Math.PI*2/count,rad=inner&&i%2?inner:r;
    points.push({x:Math.cos(angle)*rad,y:Math.sin(angle)*rad});
  }
  const corners=points.map((point,i)=>{
    const previous=points[(i+count-1)%count],next=points[(i+1)%count];
    const prevLength=Math.hypot(previous.x-point.x,previous.y-point.y);
    const nextLength=Math.hypot(next.x-point.x,next.y-point.y);
    const cut=Math.min(r*cornerScale,prevLength*.36,nextLength*.36);
    return {
      from:{x:point.x+(previous.x-point.x)*cut/prevLength,y:point.y+(previous.y-point.y)*cut/prevLength},
      to:{x:point.x+(next.x-point.x)*cut/nextLength,y:point.y+(next.y-point.y)*cut/nextLength}
    };
  });
  ctx.moveTo(corners[0].from.x,corners[0].from.y);
  for(let i=0;i<count;i++){
    ctx.quadraticCurveTo(points[i].x,points[i].y,corners[i].to.x,corners[i].to.y);
    const next=corners[(i+1)%count].from;
    ctx.lineTo(next.x,next.y);
  }
  ctx.closePath();
}
function shapePath(item,r){
  ctx.save();ctx.translate(item.x,item.y);ctx.rotate(item.a);ctx.beginPath();
  switch(item.sh){
    case 'square':ctx.roundRect(-r*.78,-r*.78,r*1.56,r*1.56,r*.22);break;
    case 'triangle':polygonPath(3,r*1.05,0,.16);break;
    case 'ring':ctx.arc(0,0,r,0,Math.PI*2);ctx.moveTo(r*.45,0);ctx.arc(0,0,r*.45,0,Math.PI*2,true);break;
    case 'capsule':ctx.roundRect(-r,-r*.5,r*2,r,r*.5);break;
    case 'hex':polygonPath(6,r,0,.2);break;
    case 'diamond':polygonPath(4,r*1.1,0,.2);break;
    case 'plus':ctx.roundRect(-r*.3,-r*.9,r*.6,r*1.8,r*.12);ctx.roundRect(-r*.9,-r*.3,r*1.8,r*.6,r*.12);break;
    default:ctx.arc(0,0,r,0,Math.PI*2);
  }
  ctx.restore();
}
function addShape(x,y,vx,vy,r,color,burst=false){
  items.push({x,y,vx,vy,r,a:Math.random()*Math.PI*2,w:(Math.random()-.5)*(burst?.1:.05),
    sh:chooseShape(),c:color||palette[Math.floor(Math.random()*palette.length)],s:burst?0:1});
  if(items.length>140)items.splice(0,items.length-140);
}
function init(){
  const count=width<600?22:38;items=[];
  for(let i=0;i<count;i++){
    const r=width<600?36:56;
    const y=reduced?Math.random()*height:-Math.random()*height*1.2-r;
    addShape(Math.random()*width,y,(Math.random()-.5)*2,0,r,palette[i%palette.length]);
  }
}
function resize(){
  dpr=Math.min(devicePixelRatio||1,2);width=together.offsetWidth;height=together.offsetHeight;
  canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  init();
  if(reduced)draw();
}
function step(){
  const gravity=.45,radius=150;
  for(const item of items)if(item.s<1)item.s=Math.min(1,item.s+.1);
  for(const item of items){
    item.vy+=gravity;
    const dx=item.x-mouse.x,dy=item.y-mouse.y,d=Math.hypot(dx,dy);
    const mouseSpeed=Math.min(Math.hypot(mouse.vx,mouse.vy),120);
    const influenceRadius=radius*(1+mouseSpeed/50),boost=1+mouseSpeed/8;
    if(d<influenceRadius+item.r&&d>.01){
      const force=(1-d/(influenceRadius+item.r))*2.2*boost;
      item.vx+=dx/d*force+mouse.vx*.16*(1-d/(influenceRadius+item.r));
      item.vy+=dy/d*force+mouse.vy*.16*(1-d/(influenceRadius+item.r));
    }
    item.vx*=.995;item.vy*=.995;
    const velocity=Math.hypot(item.vx,item.vy);
    if(velocity>50){item.vx*=50/velocity;item.vy*=50/velocity;}
    item.x+=item.vx;item.y+=item.vy;
    const movement=Math.hypot(item.vx,item.vy);
    if(movement>1.2)item.a+=item.w;
    if(item.x<item.r){item.x=item.r;item.vx*= -.7;}
    if(item.x>width-item.r){item.x=width-item.r;item.vx*= -.7;}
    if(item.y>height-item.r){
      item.y=height-item.r;
      if(Math.abs(item.vy)<1.1){item.vy=0;item.vx*=.85;}
      else{item.vy*= -.62;item.vx*=.98;}
    }
  }
  for(let pass=0;pass<2;pass++)for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    const a=items[i],b=items[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),minimum=a.r+b.r;
    if(d>=minimum||d<.001)continue;
    const nx=dx/d,ny=dy/d,overlap=(minimum-d)/2,wa=b.r/(a.r+b.r),wb=a.r/(a.r+b.r);
    a.x-=nx*overlap*2*wa;a.y-=ny*overlap*2*wa;b.x+=nx*overlap*2*wb;b.y+=ny*overlap*2*wb;
    const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(relative<0){
      const impulse=-1.55*relative/2;
      a.vx-=impulse*nx*wa*2;a.vy-=impulse*ny*wa*2;
      b.vx+=impulse*nx*wb*2;b.vy+=impulse*ny*wb*2;
    }
  }
  mouse.vx*=.88;mouse.vy*=.88;
}
function draw(){
  ctx.clearRect(0,0,width,height);
  for(const item of items){
    const scale=item.s===undefined?1:item.s,r=item.r*scale;
    if(r<.5)continue;
    shapePath(item,r);ctx.fillStyle=item.c;ctx.fill();
  }
}
function loop(){
  if(!visible||reduced){frame=null;return;}
  step();draw();frame=requestAnimationFrame(loop);
}
function start(){if(!reduced&&visible&&!frame)frame=requestAnimationFrame(loop);else if(reduced)draw();}
function observeReveals(){
  const revealables=[...together.querySelectorAll('[data-reveal]')];
  if(!('IntersectionObserver' in window)){revealables.forEach(el=>el.classList.add('is-in'));return;}
  document.documentElement.classList.add('js-ready');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('is-in');observer.unobserve(entry.target);}
  }),{threshold:.15});
  revealables.forEach(el=>observer.observe(el));
}
function updateMouse(event){
  const rect=together.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
  if(mouse.x>-500){mouse.vx=x-mouse.x;mouse.vy=y-mouse.y;}else{mouse.vx=0;mouse.vy=0;}
  mouse.x=x;mouse.y=y;
  if(event.pointerId===heldPointer){heldX=x;heldY=y;}
}
function spawnBurst(x,y){
  const count=2+Math.floor(Math.random()*3);
  for(let i=0;i<count;i++){
    const vx=(Math.random()-.5)*14,vy=18+Math.random()*10;
    const radius=width<600?36:56;
    addShape(Math.max(radius,Math.min(width-radius,x)),Math.max(radius,Math.min(height-radius,y)),vx,vy,radius,
      palette[Math.floor(Math.random()*palette.length)],true);
  }
}
function stopBurst(event){
  if(event.pointerId!==undefined&&event.pointerId!==heldPointer)return;
  heldPointer=null;
  if(burstTimer){clearInterval(burstTimer);burstTimer=null;}
}
resize();addEventListener('resize',resize);
together.addEventListener('pointermove',updateMouse,{passive:true});
together.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-999;mouse.vx=mouse.vy=0;},{passive:true});
together.addEventListener('pointerdown',event=>{
  if(reduced||(event.pointerType==='mouse'&&event.button!==0))return;
  if(burstTimer)clearInterval(burstTimer);
  const rect=together.getBoundingClientRect();
  heldPointer=event.pointerId;heldX=event.clientX-rect.left;heldY=event.clientY-rect.top;
  spawnBurst(heldX,heldY);
  burstTimer=setInterval(()=>{if(heldPointer!==null)spawnBurst(heldX,heldY);},180);
},{passive:true});
window.addEventListener('pointerup',stopBurst);
window.addEventListener('pointercancel',stopBurst);
window.addEventListener('blur',()=>stopBurst({}));
const form=document.getElementById('togetherForm');
form.addEventListener('submit',event=>{
  event.preventDefault();
  const name=document.getElementById('togetherName').value.trim();
  const email=document.getElementById('togetherEmail').value.trim();
  const company=document.getElementById('togetherCompany').value.trim();
  const project=document.getElementById('togetherType').value;
  const message=document.getElementById('togetherMessage').value.trim();
  const subject=encodeURIComponent('Website inquiry from '+name);
  const body=encodeURIComponent(['Name: '+name,'Email: '+email,'Company: '+(company||'Not provided'),'Project type: '+project,'','Message:',message].join('\n'));
  document.getElementById('togetherFormStatus').classList.add('show');
  window.location.href='mailto:kmjerashaj@gmail.com?subject='+subject+'&body='+body;
});
observeReveals();
if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)start();
    else if(frame){cancelAnimationFrame(frame);frame=null;}
  },{threshold:.02}).observe(together);
}else{visible=true;start();}
let charIndex=0;
together.querySelectorAll('.tw-line').forEach(line=>{
  const fragment=document.createDocumentFragment();
  for(const char of line.textContent){
    const span=document.createElement('span');span.className='tw-char';span.textContent=char===' '?'\u00a0':char;
    span.style.transitionDelay=`${.12+charIndex*.035}s`;charIndex++;fragment.appendChild(span);
  }
  line.replaceChildren(fragment);
});
})();
