/* global process, window, document, performance, navigator, console, Event */
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { URL } from 'node:url'
import os from 'node:os'

const url=process.argv[2]??'http://127.0.0.1:4194/recovery/'
const output=process.argv[3]??'test-results/character-benchmark.json'
const browser=await chromium.launch({headless:false,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const results=[]
const ready=p=>p.waitForFunction(()=>document.querySelector('canvas').dataset.ready==='true'&&JSON.parse(document.querySelector('canvas').dataset.metrics??'{}').joints>0)
try {
  for(const mode of ['desktop','touch'])for(let repetition=1;repetition<=3;repetition++){
    const viewport=mode==='desktop'?{width:1120,height:720}:{width:844,height:390}
    const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mode==='touch',isMobile:mode==='touch'})
    const page=await context.newPage()
    const loading=async reload=>{
      const start=performance.now()
      if(reload)await page.reload()
      else await page.goto(url)
      await ready(page)
      return {ms:Math.round(performance.now()-start),entries:await page.evaluate(()=>performance.getEntriesByType('resource')
        .filter(r=>!r.name.endsWith('favicon.ico')).map(r=>({name:new URL(r.name).pathname.split('/').at(-1),transfer:r.transferSize,encoded:r.encodedBodySize,duration:r.duration})))}
    }
    const cold=await loading(false),warm=await loading(true)
    await page.bringToFront()
    await page.locator('#clip').selectOption('Cover drive')
    await page.evaluate(()=>{
      const input=document.querySelector('#seek')
      const started=performance.now()
      const scene={previous:0,frames:[],gpu:[],submits:[],gpuCount:undefined,started,updates:0,timer:null,raf:null}
      window.measureStage=scene
      const observe=time=>{
        if(scene.previous)scene.frames.push(time-scene.previous)
        scene.previous=time
        const data=document.querySelector('canvas').dataset
        if(data.submitTime!==undefined)scene.submits.push(Number(data.submitTime))
        if(data.gpuCounter!==undefined&&data.gpuCounter!==scene.gpuCount){
          scene.gpuCount=data.gpuCounter
          if(Number(data.gpuTime)>0)scene.gpu.push(Number(data.gpuTime))
        }
        scene.raf=window.requestAnimationFrame(observe)
      }
      scene.raf=window.requestAnimationFrame(observe)
      scene.timer=window.setInterval(()=>{
        // Same repeated animation position at the same wall time on both builds.
        input.value=String(Math.round(((performance.now()-started)%1800)/1.8))
        input.dispatchEvent(new Event('input',{bubbles:true}))
        scene.updates++
      },34)
    })
    await delay(3400)
    const captured=await page.evaluate(()=>{
      const run=window.measureStage
      window.clearInterval(run.timer)
      window.cancelAnimationFrame(run.raf)
      window.measureStage=null
      const c=document.querySelector('canvas'), gl=c.getContext('webgl2')
      const ext=gl?.getExtension('WEBGL_debug_renderer_info')
      return {...run, duration:performance.now()-run.started,
        adapter:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Unavailable',
        userAgent:navigator.userAgent,resolution:[c.width,c.height],metrics:JSON.parse(c.dataset.metrics),
        progress:document.querySelector('#seek').value}
    })
    const summary=list=>{
      const sorted=[...list].sort((a,b)=>a-b)
      return Object.fromEntries([50,95,99].map(p=>['p'+p,Number((sorted[Math.ceil(p*sorted.length/100)-1]??0).toFixed(2))]))
    }
    results.push({mode,repetition,cold,warm,adapter:captured.adapter,agent:captured.userAgent,resolution:captured.resolution,
      sampleMs:captured.duration,updates:captured.updates,progress:captured.progress,frames:captured.frames.length,
      fps:Number((1000*captured.frames.length/captured.frames.reduce((a,b)=>a+b,0)).toFixed(2)),
      frameMs:summary(captured.frames),gpuSamples:captured.gpu.length,gpuMs:summary(captured.gpu),
      submitSamples:captured.submits.length,submitMs:summary(captured.submits),scene:captured.metrics})
    await context.close()
  }
} finally { await browser.close() }
await writeFile(output,JSON.stringify({url,browser:browser.version(),os:os.release(),cpu:os.cpus()[0]?.model,results},null,2)+'\n')
console.log(results.map(r=>({mode:r.mode,fps:r.fps,frameMs:r.frameMs,progress:r.progress})))
