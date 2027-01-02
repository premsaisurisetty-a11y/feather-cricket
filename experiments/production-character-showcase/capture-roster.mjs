/* global process, document, Event, requestAnimationFrame, console, Buffer */
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { URL } from 'node:url'

const root = new URL('./public/models/',import.meta.url)
const roster = JSON.parse(await readFile(new URL('appearances.json',root),'utf8'))
const url = process.argv[2] ?? 'http://127.0.0.1:3000/character-roster/'
const output = resolve(process.argv[3] ?? 'test-results/character-roster')
const portraits = process.argv[4] ? resolve(process.argv[4]) : output+'/portraits'
await Promise.all([mkdir(output,{recursive:true}),mkdir(portraits,{recursive:true})])
const browser = await chromium.launch({headless:false,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const frames = page => page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
const ready = page => page.waitForFunction(()=>document.querySelector('canvas').dataset.ready==='true')
const mark = page => page.locator('canvas').evaluate(c=>({...c.dataset}))
const set = async (page,id,value) => {
  await page.locator('#'+id).selectOption(String(value))
  if(['pilot','franchise','version','formation','lod'].includes(id))await ready(page)
}
const view = (page,id) => page.locator('button[data-view="'+id+'"]').click()
const snap = async (page,filename) => {
  await frames(page)
  const jpg=await page.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.88).split(',')[1])
  await writeFile(filename,Buffer.from(jpg,'base64'))
}
const pose = (page,value) => page.locator('#seek').evaluate((input,t)=>{
  input.value=String(t)
  input.dispatchEvent(new Event('input',{bubbles:true}))
},value)
const sample = async page => {
  await page.waitForTimeout(1150)
  return JSON.parse((await mark(page)).metrics)
}
const errors=[]
try {
  const page=await browser.newPage({viewport:{width:1380,height:830},reducedMotion:'reduce'})
  page.on('pageerror',error=>errors.push(error.message))
  const dl=[]
  page.on('response',res=>{if(res.url().endsWith('.glb'))dl.push(res.url())})
  await page.goto(url)
  await ready(page)
  assert.equal(dl.length,1,'Only the selected GLB loads initially')
  assert.equal(await page.locator('.franchise-card').count(),12)
  await set(page,'quality','Low')
  const evidence = process.env.ROSTER_EVIDENCE!=='0'
  const expressions=['Neutral','Concentration','Confidence','Happiness','Disappointment','Surprise','Determination','Celebration']
  const measured={}
  let transitions=0
  for(const [index,club] of roster.entries()) {
    const kind=club.species
    console.log('Inspecting',kind)
    await set(page,'franchise',kind)
    transitions++
    assert.equal(await page.locator('#pilot').inputValue(),kind)
    assert.equal(await page.locator('#player option').count(),15)
    const captain=club.players.find(p=>p.captain)
    await set(page,'player',captain.id)
    assert.match(await page.locator('#player-details').innerText(),/Captain/)
    const keeper=club.players.find(p=>p.keeper)
    await set(page,'player',keeper.id)
    assert.match(await page.locator('#player-details').innerText(),/Wicketkeeper/)
    await set(page,'player',club.players[0].id)
    await set(page,'equipment','uniform')
    await set(page,'clip','Idle')
    await view(page,'three')
    if(evidence) {
      await snap(page,portraits+'/'+kind+'.jpg')
      for(const angle of ['front','side','rear','three']) {
        await view(page,angle)
        await snap(page,output+'/'+kind+'-'+angle+'.jpg')
      }
      await view(page,'face')
      for(const [i,expression] of expressions.entries()) {
        await set(page,'face',expression)
        await frames(page)
        await snap(page,output+'/'+kind+'-face'+i+'.jpg')
      }
      await set(page,'face','Neutral')
    }
    await view(page,'three')
    await set(page,'kit','away')
    if(evidence)await snap(page,output+'/'+kind+'-away.jpg')
    await set(page,'kit','home')
    await set(page,'clip',index===0?'Cover drive':index===1?'Fast delivery':'Cover drive')
    await set(page,'equipment',index===1?'uniform':'batting')
    await pose(page,index===1?724:443)
    if(evidence)await snap(page,output+'/'+kind+'-athletic.jpg')
    await set(page,'equipment','keeping')
    if(index>=2)await set(page,'clip','Wicketkeeping stance')
    if(evidence)await snap(page,output+'/'+kind+'-gear.jpg')
    await set(page,'equipment','batting')
    const lods=[]
    for(const lod of [0,1,2]) {
      await set(page,'lod',lod)
      transitions++
      const m=await sample(page)
      assert.equal(m.joints,lod===2?19:27,kind+' bones at LOD'+lod)
      if(lod)assert.ok(m.triangles<lods[lod-1].triangles,kind+' triangles decrease')
      lods.push(m)
      if(evidence)await snap(page,output+'/'+kind+'-lod'+lod+'.jpg')
    }
    await set(page,'lod',0)
    transitions++
    measured[kind]=lods
  }
  assert.ok(transitions>=48)
  await set(page,'pilot','eagle')
  await set(page,'equipment','uniform')
  const baseline=await sample(page)
  const formations={}
  for(const count of [2,3,5,11,13,12]) {
    await set(page,'formation',count)
    transitions++
    assert.equal(Number((await mark(page)).actors),count)
    await page.locator('#play').click()
    const timing=await page.evaluate(async()=>{
      const values=[]
      await new Promise(resolve=>{
        let start
        const tick=now=>{
          if(start!==undefined)values.push(now-start)
          start=now
          if(values.length<30)requestAnimationFrame(tick)
          else resolve()
        }
        requestAnimationFrame(tick)
      })
      values.sort((a,b)=>a-b)
      return {samples:values.length,p50:values[14],p95:values[28],p99:values[29],fps:30000/values.reduce((a,b)=>a+b,0)}
    })
    formations[count]={...(await sample(page)),frame:timing}
    await page.locator('#play').click()
    if(evidence)await snap(page,output+'/formation-'+count+'.jpg')
  }
  if(evidence) {
    for(const angle of ['front','side']) {
      await view(page,angle)
      await snap(page,output+'/lineup-'+angle+'.jpg')
    }
    await page.locator('#silhouette').check()
    await ready(page)
    await view(page,'front')
    await snap(page,output+'/lineup-silhouette.jpg')
    await page.locator('#silhouette').uncheck()
    await ready(page)
  }
  await set(page,'formation',0)
  assert.ok(transitions>=50)
  const returned=await sample(page)
  for(const field of ['meshes','groups','materials','skeletons','textures'])assert.equal(returned[field],baseline[field],field)
  if(evidence) {
    await page.locator('#bones').check()
    await snap(page,output+'/skeleton.jpg')
    await page.locator('#bones').uncheck()
    await page.locator('#wire').check()
    await snap(page,output+'/wireframe.jpg')
    await page.locator('#wire').uncheck()
  }
  await set(page,'batter','eagle')
  await set(page,'bowler','flamingo')
  await page.locator('#study').click()
  await ready(page)
  for(const [ratio,angle,marker] of [[360,'bowl','release'],[580,'crease','contact']]) {
    await view(page,angle)
    await pose(page,ratio)
    assert.ok(Number((await mark(page))[marker+'Error'])<.0001)
    if(evidence)await snap(page,output+'/'+marker+'.jpg')
  }
  if(evidence) {
    await view(page,'crease')
    for(let i=0;i<60;i++) {
      if(i===19)await view(page,'bowl')
      if(i===24)await view(page,'crease')
      await pose(page,Math.round(i*1000/59))
      await snap(page,output+'/motion-'+String(i).padStart(3,'0')+'.jpg')
    }
  }
  await page.locator('#study').click()
  await ready(page)
  if(evidence)await page.screenshot({path:output+'/desktop.jpg',type:'jpeg'})
  const touch=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
  touch.on('pageerror',error=>errors.push(error.message))
  await touch.goto(url)
  await ready(touch)
  await set(touch,'franchise','ostrich')
  await set(touch,'kit','away')
  await touch.locator('button[data-view="three"]').tap()
  await touch.locator('#zoom-in').tap()
  assert.equal((await mark(touch)).view,'three')
  assert.equal(await touch.locator('#player option').count(),15)
  if(evidence) {
    await touch.locator('canvas').scrollIntoViewIfNeeded()
    await touch.screenshot({path:output+'/touch.jpg',type:'jpeg'})
  }
  const requests=[]
  page.on('request',request=>{
    if(request.url().endsWith('.glb'))requests.push(request.url().split('/').at(-1))
  })
  await page.route('**/eagle-lod0.glb',route=>route.fulfill({status:404,body:'Missing roster test asset'}))
  await page.locator('#pilot').selectOption('eagle')
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('eagle-lod0.glb'))
  assert.equal((await mark(page)).ready,'false')
  assert.deepEqual(requests,['eagle-lod0.glb'])
  await set(page,'lod',1)
  assert.equal(await page.locator('#asset-title').innerText(),'Eagle Titans')
  assert.deepEqual(errors,[])
  await writeFile(output+'/metrics.json',JSON.stringify({transitions,baseline,returned,formations,measured},null,2)+'\n')
  console.log('Showcase passed. Transitions:',transitions)
} finally {
  await browser.close()
}
