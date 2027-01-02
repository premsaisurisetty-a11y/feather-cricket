/* global process, document, window, performance, requestAnimationFrame, console */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const output=resolve(process.argv[3] ?? 'test-results/reconstruction')
const url=process.argv[2] ?? 'http://127.0.0.1:4191/'
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:false,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const errors=[]
try {
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const open=async target=>{
   target.on('pageerror',e=>errors.push(e.message))
   await target.goto(url)
   await target.waitForFunction(()=>!document.querySelector('#start').disabled,{},{timeout:20000})
   await target.evaluate(()=>{
     let clock=performance.now()
     Object.defineProperty(performance,'now',{value:()=>clock})
     window.stepStudy=async (wanted)=>{
       const c=document.querySelector('canvas')
       for(let i=0;Number(c.dataset.tick)<wanted && i<450;i++) {
         clock+=Math.min(8,wanted-Number(c.dataset.tick))*(1000/120+.00001)
         await new Promise(requestAnimationFrame)
       }
       return {...c.dataset}
     }
   })
 }
 const advance=(p,tick)=>p.evaluate(t=>window.stepStudy(t),tick)
 const data=p=>p.locator('canvas').evaluate(c=>({...c.dataset}))
 const take=(p,name)=>p.screenshot({path:output+'/'+name+'.png',timeout:20000})
 await open(page)
 await take(page,'crease')
 await page.locator('#start').click()
 let observed=await advance(page,102)
 assert.equal(+observed.tick,102)
 assert.ok(Number(observed.releaseDistance)<.005,JSON.stringify(observed))
 console.log('release',observed.releaseDistance)
 await take(page,'release')
 await advance(page,222)
 await page.locator('#shot').selectOption('loft')
 await page.locator('#swing').click()
 observed=await advance(page,240)
 assert.equal(observed.contact,'yes')
 assert.equal(observed.camera,'crease')
 assert.ok(Number(observed.contactDistance)<.005,JSON.stringify(observed))
 assert.match(await page.locator('#status').textContent(),/Perfect/)
 console.log('contact',observed.contactDistance)
 await take(page,'contact')
 observed=await advance(page,302)
 assert.equal(observed.camera,'following')
 await take(page,'follow')
 observed=await advance(page,425)
 assert.equal(observed.celebration,'yes')
 assert.equal(observed.camera,'celebration')
 await take(page,'celebration')
 await page.locator('#start').click()
 await page.waitForFunction(()=>document.querySelector('canvas').dataset.tick==='0')
 observed=await advance(page,260)
 assert.equal(observed.contact,'no')
 assert.equal(observed.camera,'crease')
 assert.match(await page.locator('#status').textContent(),/Miss/)
 console.log('desktop perfect loft, release/contact, delayed follow, restart/miss')
 await page.close()

 const mobile=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 await open(mobile)
 await mobile.locator('#still').check()
 await mobile.locator('#start').tap()
 await advance(mobile,222)
 const session=await mobile.context().newCDPSession(mobile)
 for(const [type,points] of [['touchStart',[{x:485,y:180}]],['touchMove',[{x:558,y:180}]],['touchEnd',[]]]) {
   await session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 }
 assert.equal(await mobile.locator('#shot').inputValue(),'leg-side')
 await advance(mobile,290)
 assert.equal((await data(mobile)).camera,'crease')
 assert.equal((await data(mobile)).contact,'yes')
 assert.match(await mobile.locator('#status').textContent(),/Perfect/)
 await take(mobile,'mobile')
 console.log('touch swipe, perfect contact, static camera')
 assert.deepEqual(errors,[])
} finally {await browser.close()}
