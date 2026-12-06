// Offline build: Playwright renders the original-art rig; ffmpeg encodes a native video.
// Requires Playwright + a Chromium binary and ffmpeg on PATH. No runtime dependencies.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
(async()=>{
 const root=path.resolve(__dirname,'..');
 const frameDir=process.env.T4_FRAME_DIR||'/tmp/t4-video-frames';fs.mkdirSync(frameDir,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.T4_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();await page.goto(process.env.T4_BUILD_URL||'http://127.0.0.1:3000');
  await page.addScriptTag({path:path.join(__dirname,'typing-rig.js')});
  await page.evaluate(async()=>{
   const image=new Image();image.src='assets/t4-working.webp';await image.decode();
   window.buildCanvas=document.createElement('canvas');
   window.buildAnimation=new TypingAnimation(window.buildCanvas,image,()=>{});
  });
  for(let i=0;i<180;i++){
   const frame=await page.evaluate(index=>{
    window.buildAnimation.draw(TypingAnimation.sample(index*1000/24+.1));
    return window.buildCanvas.toDataURL('image/png').split(',')[1];
   },i);
   fs.writeFileSync(path.join(frameDir,`${String(i).padStart(3,'0')}.png`),Buffer.from(frame,'base64'));
   if(i%48===0)console.log(`Rendered ${i+1}/180`);
  }
 }finally{await browser.close()}
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-i',path.join(frameDir,'%03d.png'),'-vf','pad=1672:942:0:0:color=0xfff2df','-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-an','-movflags','+faststart',path.join(root,'assets/t4-working-loop.mp4')],{stdio:'inherit'});
 console.log('Built assets/t4-working-loop.mp4: 180 frames / 24 fps / 7.5 seconds');
})().catch(error=>{console.error(error);process.exitCode=1});
