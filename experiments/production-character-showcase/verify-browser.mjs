/* global process, document, Event, console, window */
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const url=process.argv[2]??'http://127.0.0.1:4193/'
const output=resolve(process.argv[3]??'test-results/character-production')
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:false,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const records={}
const errors=[]
const mark=page=>page.locator('canvas').evaluate(c=>({...c.dataset}))
const ready=page=>page.waitForFunction(()=>document.querySelector('canvas').dataset.ready==='true')
const view=(page,name)=>page.locator('button[data-view="'+name+'"]').click()
const pick=(page,id,value)=>page.locator('#'+id).selectOption(value)
const pose=async(page,u)=>{
  await page.locator('#seek').evaluate((input,value)=>{
    input.value=String(value)
    input.dispatchEvent(new Event('input',{bubbles:true}))
  },u)
}
const shot=(page,name,full=false)=>(full?page:page.locator('.stage')).screenshot({path:output+'/'+name+'.png'})
const sample=async(page,name)=>{
  await page.waitForTimeout(930)
  await page.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.metrics??'{}').joints>0)
  const m=JSON.parse((await mark(page)).metrics)
  records[name]=m
  return m
}
try {
  const desktop=await browser.newPage({viewport:{width:1320,height:830}})
  desktop.on('pageerror',e=>errors.push(e.message))
  await desktop.goto(url)
  await ready(desktop)
  await shot(desktop,'desktop',true)
  const initial=await sample(desktop,'pigeon-batting-lod0-standard')
  assert.equal(initial.joints,27)
  assert.equal(initial.actorSubMeshes,4)
  for(const name of ['front','side','rear','three']) {
    await view(desktop,name)
    assert.equal((await mark(desktop)).view,name)
    await shot(desktop,'pigeon-'+name)
  }
  await view(desktop,'face')
  await pick(desktop,'face','Surprise')
  await shot(desktop,'pigeon-face')
  await pick(desktop,'face','Neutral')
  await pick(desktop,'clip','Cover drive')
  await pose(desktop,443)
  await view(desktop,'marker')
  await shot(desktop,'pigeon-grip')
  await desktop.waitForFunction(()=>Number(document.querySelector('canvas').dataset.secondaryGripGap)<=.003)
  console.log('Secondary grip gap at authored contact', (await mark(desktop)).secondaryGripGap)
  assert.ok(Number((await mark(desktop)).secondaryGripGap)<=.003)
  await view(desktop,'three')
  await shot(desktop,'pigeon-contact-pose')
  await desktop.locator('#play').click()
  await desktop.waitForFunction(()=>Number(document.querySelector('#seek').value)>480)
  await desktop.locator('#play').click()
  assert.equal((await mark(desktop)).playing,'false')
  await desktop.locator('#restart').click()
  assert.equal(await desktop.locator('#seek').inputValue(),'0')
  for(const [i,name] of ['0','1','2'].entries()) {
    await pick(desktop,'lod',name)
    await ready(desktop)
    const info=await sample(desktop,'pigeon-lod'+name)
    if(i)assert.ok(info.triangles<records['pigeon-lod'+(i-1)].triangles)
    if(i===2)assert.equal(info.joints,19)
    await shot(desktop,'pigeon-lod'+name)
  }
  for(const quality of ['Low','High','Standard']) {
    await pick(desktop,'quality',quality)
    assert.equal((await mark(desktop)).quality,quality)
  }
  await pick(desktop,'lod','0')
  await ready(desktop)
  await pick(desktop,'equipment','uniform')
  await pick(desktop,'kit','away')
  await shot(desktop,'pigeon-away')
  await pick(desktop,'kit','home')
  await pick(desktop,'equipment','keeping')
  await desktop.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.metrics??'{}').actorSubMeshes===3)
  assert.equal((await sample(desktop,'pigeon-keeper')).actorSubMeshes,3)
  await shot(desktop,'pigeon-keeper')
  await pick(desktop,'equipment','role')
  await desktop.locator('#wire').check()
  await shot(desktop,'wireframe')
  await desktop.locator('#wire').uncheck()
  await desktop.locator('#bones').check()
  await desktop.waitForFunction(()=>Number(document.querySelector("canvas").dataset.rigLines)>0)
  await desktop.waitForTimeout(270)
  await shot(desktop,'skeleton')
  await desktop.locator('#bones').uncheck()
  await pick(desktop,'version','compare')
  await ready(desktop)
  await shot(desktop,'pigeon-comparison')
  await pick(desktop,'version','new')
  await ready(desktop)
  assert.equal((await sample(desktop,'pigeon-reload')).meshes,initial.meshes)
  await pick(desktop,'pilot','rooster')
  await ready(desktop)
  await sample(desktop,'rooster-uniform-lod0')
  for(const name of ['front','side','rear','three']) {
    await view(desktop,name)
    await shot(desktop,'rooster-'+name)
  }
  await pick(desktop,'face','Determination')
  await view(desktop,'face')
  await shot(desktop,'rooster-face')
  await pick(desktop,'face','Neutral')
  await pick(desktop,'kit','away')
  await shot(desktop,'rooster-away')
  await pick(desktop,'kit','home')
  await pick(desktop,'clip','Fast delivery')
  await pose(desktop,724)
  await view(desktop,'three')
  await shot(desktop,'rooster-athletic')
  for(const name of ['0','1','2']){
    await pick(desktop,'lod',name)
    await ready(desktop)
    await sample(desktop,'rooster-lod'+name)
    await shot(desktop,'rooster-lod'+name)
  }
  await pick(desktop,'lod','0')
  await ready(desktop)
  await pick(desktop,'version','compare')
  await ready(desktop)
  await shot(desktop,'rooster-comparison')
  await pick(desktop,'version','new')
  await ready(desktop)
  await desktop.locator('#study').click()
  await ready(desktop)
  await view(desktop,'bowl')
  await pose(desktop,360)
  assert.ok(Number((await mark(desktop)).releaseError)<.0001)
  await shot(desktop,'bowling-release')
  await view(desktop,'crease')
  await pose(desktop,580)
  assert.ok(Number((await mark(desktop)).contactError)<.0001)
  await shot(desktop,'batting-contact')
  await sample(desktop,'pitch-both-lod0')
  await view(desktop,'crease')
  await pose(desktop,920)
  await shot(desktop,'celebration')
  await desktop.locator('#study').click()
  await ready(desktop)
  assert.equal((await sample(desktop,'post-pitch-reload')).meshes,initial.meshes)
  // Cycle practical state changes and ensure the two-container study never accumulates.
  const lifecycleBaseline=await sample(desktop,'lifecycle-start')
  let transitions=0
  for(let round=0;round<2;round++) {
    for(const detail of ['1','2','0']) {await pick(desktop,'lod',detail);await ready(desktop);transitions++}
    for(const species of ['pigeon','rooster']) {await pick(desktop,'pilot',species);await ready(desktop);transitions++}
    for(const setting of ['compare','new']) {await pick(desktop,'version',setting);await ready(desktop);transitions++}
    for(const gear of ['keeping','role']) {await pick(desktop,'equipment',gear);transitions++}
    for(const expression of ['Concentration','Neutral']) {await pick(desktop,'face',expression);transitions++}
    for(const graphics of ['Low','Standard']) {await pick(desktop,'quality',graphics);transitions++}
    await pick(desktop,'clip','Appeal')
    await desktop.waitForFunction(()=>document.querySelector('canvas').dataset.blending==='false')
    await pick(desktop,'clip','Idle')
    await desktop.waitForFunction(()=>document.querySelector('canvas').dataset.blending==='false')
    transitions+=2
    await desktop.locator('#study').click(); await ready(desktop); transitions++
    await pick(desktop,'speed','0.5')
    assert.equal(await desktop.locator('#speed').inputValue(),'0.5')
    await desktop.locator('#study').click(); await ready(desktop); transitions++
  }
  const end=await sample(desktop,'lifecycle-end')
  for(const key of ['meshes','materials','textures','skeletons','groups']) assert.equal(end[key],lifecycleBaseline[key],key)
  assert.ok(transitions>=20)
  console.log('Lifecycle transitions:',transitions)
  await desktop.close()

  const touch=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  touch.on('pageerror',e=>errors.push(e.message))
  await touch.goto(url)
  await ready(touch)
  await sample(touch,'mobile-pigeon')
  const initialAlpha=Number((await mark(touch)).alpha)
  const cdp=await touch.context().newCDPSession(touch)
  const bbox=await touch.locator('canvas').boundingBox()
  const x=bbox.x+bbox.width*.35,y=bbox.y+bbox.height*.44
  for(const [type,touchPoints] of [['touchStart',[{x,y}]],['touchMove',[{x:x+35,y:y+10}]],['touchMove',[{x:x+70,y:y+10}]],['touchEnd',[]]]) {
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch.waitForTimeout(75)
  }
  await sample(touch,'touch-after-orbit')
  assert.ok(Math.abs(initialAlpha-Number((await mark(touch)).alpha))>.02)
  const initialRadius=Number((await mark(touch)).radius)
  await touch.locator('#zoom-in').tap()
  await sample(touch,'touch-after-zoom')
  assert.ok(initialRadius>Number((await mark(touch)).radius))
  await touch.locator('button[data-view="three"]').tap()
  await touch.evaluate(()=>window.scrollTo(0,0))
  await shot(touch,'mobile',true)
  assert.deepEqual(errors,[])
  await writeFile(output+'/browser-metrics.json',JSON.stringify(records,null,2)+'\n')
  console.log('Headed Chromium desktop and touch passed', records)
} finally { await browser.close() }
