// Low-contrast CRT grain, scanlines and a single dim signal dip every 16–26s.
(function(){
 const root=document.documentElement,button=document.getElementById('effects-toggle');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let enabled=true,timer,clearDip;
 try{enabled=localStorage.getItem('t4-crt')!=='off'}catch{}
 function schedule(){
  clearTimeout(timer);
  if(!enabled)return;
  timer=setTimeout(()=>{
   if(!reduced.matches&&!document.hidden&&root.dataset.motion!=='paused'){
    root.classList.add('signal-dip');clearTimeout(clearDip);
    clearDip=setTimeout(()=>root.classList.remove('signal-dip'),260);
   }
   schedule();
  },16000+Math.floor(Math.random()*10000));
 }
 function update(){
  root.dataset.crt=enabled?'on':'off';button.setAttribute('aria-pressed',String(enabled));button.textContent=enabled?'CRT 开':'CRT 关';
  root.classList.remove('signal-dip');schedule();
 }
 button.addEventListener('click',()=>{
  enabled=!enabled;try{localStorage.setItem('t4-crt',enabled?'on':'off')}catch{}update();
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)root.classList.remove('signal-dip')});
 reduced.addEventListener('change',update);update();
})();
