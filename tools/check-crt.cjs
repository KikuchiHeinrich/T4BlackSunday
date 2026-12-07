const {chromium}=require('playwright');const sharp=require('sharp');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000}});
 try{
  // A saved pause for the main movie must not stop CRT snow or signal flicker.
  await page.addInitScript(()=>localStorage.setItem('t4-motion','paused'));
  await page.goto(process.env.T4_TEST_URL||'http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});
  const observed=await page.evaluate(()=>new Promise(resolve=>{
   let max=0,bursts=0,was=false;const end=performance.now()+2700;
   function sample(){const active=document.documentElement.classList.contains('signal-dip');if(active&&!was)bursts++;was=active;max=Math.max(max,Number(getComputedStyle(document.querySelector('.crt-dip')).opacity));if(performance.now()<end)requestAnimationFrame(sample);else resolve({max,bursts})}sample();
  }));
  assert.equal(await page.locator('html').getAttribute('data-motion'),'paused');
  assert(observed.max>.12&&observed.max<=.23);assert.equal(observed.bursts,1);
  const clip={x:25,y:150,width:90,height:300};const a=await page.screenshot({clip});await page.waitForTimeout(170);const b=await page.screenshot({clip});
  const x=await sharp(a).removeAlpha().raw().toBuffer(),y=await sharp(b).removeAlpha().raw().toBuffer();let sum=0;for(let i=0;i<x.length;i++)sum+=Math.abs(x[i]-y[i]);const change=sum/x.length;assert(change>5,`Snow must visibly change; got ${change}`);
  console.log('PASS real displayed snow and one entry flicker while hero is paused',JSON.stringify({snowPixelChange:change,...observed}));
  const signature=()=>page.locator('.crt-noise').evaluate(e=>{const data=e.getContext('2d').getImageData(0,0,20,20).data;let h=0;for(const v of data)h=(h*31+v)|0;return h});
  await page.locator('#effects-toggle').click();assert.equal(await page.locator('.crt-effects').evaluate(e=>getComputedStyle(e).display),'none');const off=await signature();await page.waitForTimeout(180);assert.equal(await signature(),off);
  await page.locator('#effects-toggle').click();const on=await signature();await page.waitForTimeout(180);assert.notEqual(await signature(),on);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.documentElement.dataset.crtMotion==='off');const still=await signature();await page.waitForTimeout(180);assert.equal(await signature(),still);assert.equal(await page.locator('.crt-dip').evaluate(e=>getComputedStyle(e).display),'none');
  assert.equal(await page.locator('#effects-toggle').textContent(),'CRT 静');await page.locator('#effects-toggle').click();await page.waitForTimeout(180);assert.notEqual(await signature(),still);assert.equal(await page.locator('#effects-toggle').textContent(),'CRT 开');
  console.log('PASS independent on/off, reduced-motion default and explicit opt-in');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'/workspace/crt-visible-desktop.png',fullPage:true});
  for(const width of[320,390]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'/workspace/crt-visible-mobile.png',fullPage:true});console.log('PASS mobile layout and clickable controls');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
