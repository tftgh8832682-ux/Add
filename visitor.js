// Animated falling Matrix-style characters
const canvas=document.getElementById('rain'),ctx=canvas.getContext('2d');
let w,h,cols,drops;const chars='アイウエオカキクケコサシスセソタチツテトナニヌネノ012345789ABCDEFGHIJKLMNOPQRSTUVWXYZ<>/{}[]';
function resize(){w=canvas.width=innerWidth;h=canvas.height=innerHeight;cols=Math.floor(w/17);drops=Array(cols).fill(1)}
addEventListener('resize',resize);resize();
setInterval(()=>{ctx.fillStyle='rgba(0,4,2,.075)';ctx.fillRect(0,0,w,h);ctx.fillStyle='#20e85e';ctx.font='14px monospace';for(let i=0;i<drops.length;i++){const t=chars[Math.floor(Math.random()*chars.length)];ctx.fillText(t,i*17,drops[i]*17);if(drops[i]*17>h&&Math.random()>.975)drops[i]=0;drops[i]++}},42);

const content=document.getElementById('content'),status=document.getElementById('status');
function denied(){status.textContent='CONNECTION TERMINATED';content.innerHTML=`<div class="denied"><h2>ACCESS DENIED</h2><div class="bar"></div><p>THIS SITE HAS BEEN TERMINATED</p><p>CONNECTION LOST...</p></div>`}
(async()=>{
 try{
  const r=await fetch('/api/enter',{cache:'no-store'});const data=await r.json();
  if(data.locked){denied();return}
  status.textContent=`VISIT ${data.visits} / 3`;
  if(!data.photos.length){content.innerHTML='<p class="matrix-word">NO FILES UPLOADED // WAITING FOR DATA</p>';return}
  const gallery=document.createElement('div');gallery.className='gallery';
  data.photos.forEach((p,i)=>{
    if(i>0){const word=document.createElement('div');word.className='matrix-word';word.textContent='01001000 01000001 01000011 01001011 // ACCESSING FILE';content.appendChild(word)}
    const card=document.createElement('div');card.className='photo';
    const img=document.createElement('img');img.src=p.url;img.alt='Private image';img.loading='lazy';
    const name=document.createElement('div');name.className='photo-name';name.textContent='FILE_'+String(i+1).padStart(3,'0');
    card.append(img,name);gallery.append(card);
  });
  content.append(gallery);
  const tail=document.createElement('div');tail.className='matrix-word';tail.textContent='END OF TRANSMISSION // KEEP THIS LINK PRIVATE';content.append(tail);
 }catch(e){status.textContent='OFFLINE';content.textContent='CONNECTION ERROR';}
})();