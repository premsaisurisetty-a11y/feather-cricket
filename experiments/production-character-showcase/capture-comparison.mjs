/* global document, process, Event */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const base=process.argv[2]??'http://127.0.0.1:4194/'
const destination=resolve(process.argv[3]??'test-results/recovery-comparison')
await mkdir(destination,{recursive:true})
const browser=await chromium.launch({headless:false,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const configs=[
  ['pigeon-front','pigeon','front','Batting stance',0],
  ['pigeon-side','pigeon','side','Batting stance',0],
  ['batting-grip','pigeon','marker','Batting stance',0],
  ['batting-contact','pigeon','three','Cover drive',443],
  ['follow-through','pigeon','side','Cover drive',660],
  ['helmet-grille','pigeon','face','Batting stance',0],
  ['extreme-bend','pigeon','side','Defensive stroke',482],
  ['pad-fit','pigeon','front','Defensive stroke',482],
  ['keeper-gloves','pigeon','three','Catch',333,'keeping'],
  ['pigeon-wireframe','pigeon','three','Batting stance',0,'role','0',true],
  ['pigeon-lod0','pigeon','three','Batting stance',0,'role','0'],
  ['pigeon-lod1','pigeon','three','Batting stance',0,'role','1'],
  ['pigeon-lod2','pigeon','three','Batting stance',0,'role','2'],
  ['rooster-front','rooster','front','Idle',0],
  ['rooster-side','rooster','side','Idle',0],
  ['run-up','rooster','side','Fast delivery',335],
  ['delivery-stride','rooster','side','Fast delivery',610],
  ['release','rooster','marker','Fast delivery',724],
  ['rooster-lod0','rooster','three','Idle',0,'role','0'],
  ['rooster-lod1','rooster','three','Idle',0,'role','1'],
  ['rooster-lod2','rooster','three','Idle',0,'role','2'],
]
try {
  for(const version of ['baseline','recovery']){
    const page=await browser.newPage({viewport:{width:1000,height:680},reducedMotion:'reduce'})
    await page.goto(base+version+'/')
    const ready=()=>page.waitForFunction(()=>document.querySelector('canvas').dataset.ready==='true')
    await ready()
    for(const [name,pilot,view,clip,position,gear='role',lod='0',wire=false] of configs) {
      for(const [id,value] of [['pilot',pilot],['lod',lod],['clip',clip],['equipment',gear]]) {
        const select=page.locator('#'+id)
        if(await select.inputValue()!==value){
          await select.selectOption(value)
          if(id==='pilot'||id==='lod')await ready()
        }
      }
      await page.locator('#wire').setChecked(wire)
      await page.locator('#seek').evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}))},position)
      await page.locator('button[data-view="'+view+'"]').click()
      await page.waitForTimeout(260)
      await page.locator('.stage').screenshot({path:destination+'/'+name+'-'+version+'.png'})
    }
    await page.close()
  }
} finally { await browser.close() }
