// Offline rendering of the commissioned night scene, hand motion and drifting smoke.
const {chromium}=require('playwright');
const fs=require('node:fs');const path=require('node:path');const{execFileSync}=require('node:child_process');
(async()=>{
 const root=path.resolve(__dirname,'..'),dir='/tmp/t4-night-frames';fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.T4_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();await page.goto(process.env.T4_BUILD_URL||'http://127.0.0.1:3000/');
  await page.addScriptTag({path:path.join(__dirname,'night-rig.js')});
  await page.evaluate(async()=>{
   const image=new Image();image.src='assets/aa-t4-night.webp';await image.decode();
   const rig=document.createElement('canvas');const animation=new TypingAnimation(rig,image,()=>{});
   const canvas=document.createElement('canvas');canvas.width=1672;canvas.height=941;const ctx=canvas.getContext('2d');
   window.renderNight=index=>{
    const t=index/24;animation.draw(TypingAnimation.sample(t*1000));ctx.drawImage(rig,0,0);
    // Small grey wisps drift upward. Mouths and facial expressions remain fixed.
    for(const [originX,originY,offset]of[[505,771,0],[1435,691,.7]])for(let n=0;n<4;n++){
     const age=((t+offset+n)%4)/4;
     const alpha=Math.sin(Math.PI*age)*.24;
     const x=originX+Math.sin(t*Math.PI/4+n+offset)*11;
     const y=originY-age*150;
     const wave=Math.sin(t*Math.PI/4+age*3+n)*24;
     ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+wave,y-18,x-wave,y-34,x+wave*.4,y-56);
     ctx.strokeStyle=`rgba(188,182,202,${alpha})`;ctx.lineWidth=6;ctx.lineCap='round';ctx.stroke();
     ctx.strokeStyle=`rgba(213,204,219,${alpha*.38})`;ctx.lineWidth=11;ctx.stroke();
    }
    return canvas.toDataURL('image/png').split(',')[1];
   };
  });
  for(let i=0;i<192;i++){
   const data=await page.evaluate(i=>window.renderNight(i),i);fs.writeFileSync(path.join(dir,`${String(i).padStart(3,'0')}.png`),Buffer.from(data,'base64'));
   if(i%48===0)console.log(`Night frames ${i+1}/192`);
  }
 }finally{await browser.close()}
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-i',path.join(dir,'%03d.png'),'-vf','pad=1672:942:0:0:color=0x202231','-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-an','-movflags','+faststart',path.join(root,'assets/aa-t4-night-loop.mp4')],{stdio:'inherit'});
 console.log('Built 192-frame, 24fps night loop');
})().catch(error=>{console.error(error);process.exitCode=1});
