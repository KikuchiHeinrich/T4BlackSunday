const {chromium}=require('playwright');
const sharp=require('sharp');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']});
 try{
  for(const delayed of [false,true]){
   const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});
   if(delayed)await page.route('**/illustrations.js*',async route=>{await new Promise(r=>setTimeout(r,3000));await route.continue()});
   await page.goto(process.env.T4_TEST_URL||'http://127.0.0.1:3000/#studio',{waitUntil:'networkidle'});
   await page.locator('#typing-video').scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>{const v=document.getElementById('typing-video');return v.readyState>=2&&!v.paused});
   const state=await page.locator('#typing-video').evaluate(v=>({opacity:getComputedStyle(v).opacity,visibility:getComputedStyle(v).visibility,ready:v.readyState,initialized:document.documentElement.classList.contains('frames-ready')}));
   assert.equal(state.opacity,'1');assert.equal(state.visibility,'visible');assert.equal(state.initialized,true);
   if(await page.locator('#effects-toggle').count())await page.locator('#effects-toggle').click();
   await page.locator('#motion-toggle').click();
   // The local static server has no Range support. Use identical media bytes in a
   // blob for deterministic seeking; CSS, DOM and displayed pixels stay real.
   await page.locator('#typing-video').evaluate(async video=>{
    const blob=await fetch(video.currentSrc).then(response=>response.blob());
    video.src=URL.createObjectURL(blob);video.load();
    await new Promise(resolve=>video.addEventListener('loadeddata',resolve,{once:true}));video.pause();
   });
   async function frame(time){
    await page.locator('#typing-video').evaluate((v,t)=>new Promise(resolve=>{v.addEventListener('seeked',()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)),{once:true});v.currentTime=t}),time);
    return page.locator('.art').screenshot();
   }
   const [a,b]=[await frame(8/24),await frame(24/24)];
   const meta=await sharp(a).metadata();
   async function difference(region){
    const rect={left:Math.floor(region.x/1672*meta.width),top:Math.floor(region.y/941*meta.height),width:Math.floor(region.w/1672*meta.width),height:Math.floor(region.h/941*meta.height)};
    const one=await sharp(a).extract(rect).removeAlpha().raw().toBuffer(),two=await sharp(b).extract(rect).removeAlpha().raw().toBuffer();
    let sum=0;for(let i=0;i<one.length;i++)sum+=Math.abs(one[i]-two[i]);return sum/one.length;
   }
   const night=await page.locator('video source').getAttribute('src').then(src=>src.includes('night'));
   const hands=await difference(night?{x:1380,y:500,w:190,h:240}:{x:620,y:650,w:470,h:170}),face=await difference(night?{x:1000,y:360,w:250,h:200}:{x:820,y:360,w:270,h:200});
   assert(hands>(night?.25:2),`Displayed motion must visibly change, got ${hands}`);assert(hands>face*3,`Motion ${hands} must exceed static face variation ${face}`);
   console.log('PASS',JSON.stringify({delayedScript:delayed,...state,displayedMotionDifference:hands,faceDifference:face}));
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
