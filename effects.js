// CRT has independent playback: live pixel snow plus infrequent signal dips.
(function(){
 const root=document.documentElement,button=document.getElementById('effects-toggle');
 const canvas=document.querySelector('.crt-noise'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ctx=canvas.getContext('2d',{alpha:false});
 let enabled=true,manualMotion=false,lastReduced=reduced.matches,timer,clearDip,raf=null,lastFrame=0,noise,words;
 let seed=(Date.now()^Math.floor(performance.now()*1000))|0;
 if(seed===0)seed=734593;
 try{enabled=localStorage.getItem('t4-crt')!=='off'}catch{}
 const moving=()=>enabled&&(!reduced.matches||manualMotion)&&!document.hidden;
 function paintNoise(){
  if(!ctx||!words)return;
  // Dense black/white pixels sparkle while average screen brightness stays steady.
  for(let i=0;i<words.length;i++){
   seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
   const sample=seed&255,shade=sample>164?255:sample>144?88:0;
   words[i]=0xff000000|(shade<<16)|(shade<<8)|shade;
  }
  ctx.putImageData(noise,0,0);
 }
 function resize(){
  if(!ctx)return;
  const scale=Math.max(2,innerWidth/640,innerHeight/420);
  canvas.width=Math.ceil(innerWidth/scale);canvas.height=Math.ceil(innerHeight/scale);
  noise=ctx.createImageData(canvas.width,canvas.height);words=new Uint32Array(noise.data.buffer);paintNoise();
 }
 function tick(time){
  raf=null;
  if(!moving())return;
  if(time-lastFrame>=1000/12){paintNoise();lastFrame=time;}
  raf=requestAnimationFrame(tick);
 }
 function syncNoise(){
  if(raf!==null)cancelAnimationFrame(raf);raf=null;
  if(moving())raf=requestAnimationFrame(tick);
 }
 function pulse(){
  if(!moving())return;
  root.style.setProperty('--tracking-top',`${30+Math.floor(Math.random()*45)}%`);
  root.classList.remove('signal-dip');void root.offsetWidth;root.classList.add('signal-dip');
  clearTimeout(clearDip);clearDip=setTimeout(()=>root.classList.remove('signal-dip'),320);
 }
 function schedule(first=false){
  clearTimeout(timer);
  if(!enabled)return;
  timer=setTimeout(()=>{pulse();schedule();},first?1800:12000+Math.floor(Math.random()*8000));
 }
 function update(){
  root.dataset.crt=enabled?'on':'off';root.dataset.crtMotion=enabled&&(!reduced.matches||manualMotion)?'on':'off';button.setAttribute('aria-pressed',String(enabled));button.textContent=enabled?(reduced.matches&&!manualMotion?'CRT 静':'CRT 开'):'CRT 关';
  root.classList.remove('signal-dip');syncNoise();schedule(true);
 }
 button.addEventListener('click',()=>{
  if(enabled&&reduced.matches&&!manualMotion)manualMotion=true;else enabled=!enabled;
  try{localStorage.setItem('t4-crt',enabled?'on':'off')}catch{}update();
 });
 addEventListener('resize',resize);
 document.addEventListener('visibilitychange',()=>{
  root.classList.remove('signal-dip');syncNoise();if(!document.hidden)schedule();
 });
 function syncPreference(){
  if(lastReduced!==reduced.matches){lastReduced=reduced.matches;manualMotion=false;update();}
 }
 reduced.addEventListener('change',syncPreference);
 // Also reconcile browsers that delay a media-query change event.
 setInterval(syncPreference,300);resize();update();
})();
