(function(){
"use strict";
const together=document.querySelector('.work-together');
if(!together)return;
const canvas=document.getElementById('togetherCanvas'),ctx=canvas.getContext('2d');
if(!ctx)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette=['#C9DFC0','#6FBE5E','#A9D39A','#8CC67F'];
const shapes=['circle','square','triangle','ring','capsule','hex','plus','diamond'];
let width=0,height=0,dpr=1,maxItems=280,items=[],mouse={x:-999,y:-999,vx:0,vy:0},frame=null,visible=false;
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
function shapeExtent(item){
  let factor=1;
  if(item.sh==='square')factor=1.105;
  else if(item.sh==='diamond')factor=1.1;
  else if(item.sh==='triangle')factor=1.05;
  else if(item.sh==='plus')factor=.95;
  return item.r*factor;
}
function addShape(x,y,vx,vy,r,color,burst=false){
  items.push({x,y,vx,vy,r,ax:0,ay:0,a:Math.random()*Math.PI*2,w:(Math.random()-.5)*(burst?.1:.05),
    sh:chooseShape(),c:color||palette[Math.floor(Math.random()*palette.length)],s:burst?0:1});
  if(items.length>maxItems)items.splice(0,items.length-maxItems);
}
function init(){
  const count=width<600?115:198;items=[];
  for(let i=0;i<count;i++){
    const r=width<600?18:28;
    const extent=r*1.105+.5,y=extent+Math.random()*Math.max(0,height-extent*2);
    addShape(Math.random()*width,y,(Math.random()-.5)*2,0,r,palette[i%palette.length]);
  }
}
function resize(){
  dpr=Math.min(devicePixelRatio||1,2);width=together.offsetWidth;height=together.offsetHeight;
  canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  const radius=width<600?18:28,extent=radius*1.105+1,minCount=width<600?115:198;
  maxItems=Math.max(minCount,Math.min(280,Math.floor(width*height*.7/(Math.PI*extent*extent))));
  init();
  if(reduced)draw();
}
function step(){
  const gravity=.18,mouseRadius=190;
  for(const item of items)if(item.s<1)item.s=Math.min(1,item.s+.1);
  for(const item of items){
    item.ax=0;item.ay=gravity;
    const dx=item.x-mouse.x,dy=item.y-mouse.y,d=Math.hypot(dx,dy);
    const mouseSpeed=Math.min(Math.hypot(mouse.vx,mouse.vy),160);
    const influenceRadius=mouseRadius*(1+mouseSpeed/110)+item.r;
    if(mouseSpeed>1.5&&d<influenceRadius&&d>.01){
      const proximity=1-d/influenceRadius,force=3+mouseSpeed*.07;
      const tangentX=-dy/d,tangentY=dx/d;
      item.ax+=dx/d*force*proximity+tangentX*mouseSpeed*.045*proximity;
      item.ay+=dy/d*force*proximity+tangentY*mouseSpeed*.045*proximity;
      item.ax+=mouse.vx*.06*proximity;item.ay+=mouse.vy*.06*proximity;
    }
  }
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    const a=items[i],b=items[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d<.01)continue;
    const nx=dx/d,ny=dy/d,restDistance=shapeExtent(a)+shapeExtent(b)+1,range=restDistance+80;
    if(d>=range)continue;
    const proximity=1-d/range;
    if(d<restDistance){
      const pressure=(restDistance-d)*.009;
      a.ax-=nx*pressure;a.ay-=ny*pressure;b.ax+=nx*pressure;b.ay+=ny*pressure;
    }else{
      const cohesion=(d-restDistance)*.00035*proximity;
      a.ax+=nx*cohesion;a.ay+=ny*cohesion;b.ax-=nx*cohesion;b.ay-=ny*cohesion;
    }
    const viscosity=.035*proximity,dvx=(b.vx-a.vx)*viscosity,dvy=(b.vy-a.vy)*viscosity;
    a.ax+=dvx;a.ay+=dvy;b.ax-=dvx;b.ay-=dvy;
  }
  for(const item of items){
    item.vx=(item.vx+item.ax)*.992;item.vy=(item.vy+item.ay)*.992;
    const velocity=Math.hypot(item.vx,item.vy);
    if(velocity>30){item.vx*=30/velocity;item.vy*=30/velocity;}
    item.x+=item.vx;item.y+=item.vy;
    const movement=Math.hypot(item.vx,item.vy);
    if(movement>1.2)item.a+=item.w*Math.min(1,movement/8);
  }
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
      const a=items[i],b=items[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),minimum=shapeExtent(a)+shapeExtent(b)+1;
      if(d>=minimum)continue;
      const nx=d>.001?dx/d:((i+j)%2?1:-1),ny=d>.001?dy/d:0;
      const overlap=minimum-d,wa=b.r/(a.r+b.r),wb=a.r/(a.r+b.r);
      a.x-=nx*overlap*wa;a.y-=ny*overlap*wa;b.x+=nx*overlap*wb;b.y+=ny*overlap*wb;
      const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(relative<0){a.vx+=nx*relative*wa;a.vy+=ny*relative*wa;b.vx-=nx*relative*wb;b.vy-=ny*relative*wb;}
    }
    for(const item of items){
      const extent=shapeExtent(item)+.5;
      if(item.x<extent){item.x=extent;if(item.vx<0)item.vx*=-.2;}
      if(item.x>width-extent){item.x=width-extent;if(item.vx>0)item.vx*=-.2;}
      if(item.y<extent){item.y=extent;if(item.vy<0)item.vy*=-.2;}
      if(item.y>height-extent){
        item.y=height-extent;
        if(item.vy>1.3)item.vy*=-.08;else if(item.vy>0)item.vy=0;
        item.vx*=.9;
      }
    }
  }
  mouse.vx*=.88;mouse.vy*=.88;
}
function draw(){
  ctx.clearRect(0,0,width,height);
  for(const item of items){
    const scale=item.s===undefined?1:item.s,r=item.r*scale;
    if(r<.5)continue;
    shapePath(item,r);
    ctx.save();
    ctx.shadowColor='rgba(201,223,192,.28)';ctx.shadowBlur=Math.max(5,r*.16);
    ctx.globalAlpha=.68;ctx.fillStyle=item.c;ctx.fill();
    ctx.shadowBlur=0;ctx.clip();
    const frost=ctx.createLinearGradient(item.x-r,item.y-r,item.x+r,item.y+r);
    frost.addColorStop(0,'rgba(255,255,255,.5)');
    frost.addColorStop(.28,'rgba(255,255,255,.12)');
    frost.addColorStop(.72,'rgba(255,255,255,.02)');
    frost.addColorStop(1,'rgba(0,0,0,.18)');
    ctx.globalAlpha=.58;ctx.fillStyle=frost;ctx.fillRect(item.x-r,item.y-r,r*2,r*2);
    ctx.restore();
    ctx.save();ctx.globalAlpha=.55;ctx.lineWidth=Math.max(1,r*.025);
    ctx.strokeStyle='rgba(239,255,233,.72)';ctx.stroke();ctx.restore();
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
    const radius=width<600?18:28;
    const extent=radius*1.105+1;
    addShape(Math.max(extent,Math.min(width-extent,x)),Math.max(extent,Math.min(height-extent,y)),vx,vy,radius,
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
if(form)form.addEventListener('submit',event=>{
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
