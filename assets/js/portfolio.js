(function(){
"use strict";
const grid=document.getElementById('portfolioGrid');
const projects=window.CMC_PROJECTS||[];
if(!grid)return;
grid.innerHTML=projects.map((project,index)=>{
  const firstDetail=project.details&&project.details[0];
  const photoCount=Math.max(project.photoCount||0,project.photos.length,10);
  const visual=project.placeholder
    ?`<span class="tile-number" aria-hidden="true">${String(index+1).padStart(2,'0')}</span>`
    :`<img src="${project.photos[0]}" alt="${project.name} project photo" loading="lazy">`;
  const fact=firstDetail?`<p class="tile-fact">${firstDetail[0]} · ${firstDetail[1]}</p>`:'';
  const description=project.description?`<p class="tile-description">${project.description}</p>`:'';
  return `<div class="portfolio-cell">
  <a class="portfolio-tile${project.placeholder?' portfolio-tile-numbered':''}" href="project.html?slug=${encodeURIComponent(project.slug)}" aria-label="Open ${project.name} project details">
    ${visual}
    <span class="tile-index">${String(index+1).padStart(2,'0')} / ${String(projects.length).padStart(2,'0')}</span>
    <div class="tile-copy">
      <h2>${project.name}</h2>
      <div class="tile-extra">
        <p class="tile-location">${project.location} · ${photoCount} photos</p>
        ${fact}
        ${description}
        <span class="tile-open">View project
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M14 5l7 7-7 7"></path></svg>
        </span>
      </div>
    </div>
  </a>
  </div>`;
}).join('');
const cells=[...grid.querySelectorAll('.portfolio-cell')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduced&&'IntersectionObserver' in window){
  grid.classList.add('has-motion');
  const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('is-in');revealObserver.unobserve(entry.target);}
  }),{threshold:.12});
  cells.forEach((cell,index)=>{
    cell.style.setProperty('--reveal-delay',`${(index%4)*.07}s`);
    revealObserver.observe(cell);
  });
}
if(!reduced&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  cells.forEach(cell=>{
    const tile=cell.querySelector('.portfolio-tile');
    const image=tile.querySelector('img');
    tile.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch')return;
      const rect=cell.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
      const tiltX=(.5-y)*8,tiltY=(x-.5)*8;
      tile.style.setProperty('--tilt-x',`${tiltX.toFixed(2)}deg`);
      tile.style.setProperty('--tilt-y',`${tiltY.toFixed(2)}deg`);
      tile.style.setProperty('--tilt-scale','1.025');
      tile.style.setProperty('--pointer-x',`${(x*100).toFixed(1)}%`);
      tile.style.setProperty('--pointer-y',`${(y*100).toFixed(1)}%`);
      if(image){
        image.style.setProperty('--image-x',`${((.5-x)*10).toFixed(1)}px`);
        image.style.setProperty('--image-y',`${((.5-y)*10).toFixed(1)}px`);
      }
    },{passive:true});
    tile.addEventListener('pointerleave',()=>{
      tile.style.removeProperty('--tilt-x');tile.style.removeProperty('--tilt-y');tile.style.removeProperty('--tilt-scale');
      tile.style.removeProperty('--pointer-x');tile.style.removeProperty('--pointer-y');
      if(image){image.style.removeProperty('--image-x');image.style.removeProperty('--image-y');}
    });
  });
}
})();
