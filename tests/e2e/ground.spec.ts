import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button',{name,exact:true})
async function ready(page: Page) {
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await expect(page.locator('dialog')).not.toBeVisible()
}

async function read(page: Page, key: string) {
  const report = await page.locator('pre').innerText()
  return report.split('\n').find(line => line.startsWith(key + ' '))?.slice(13).trim()
}

test('WebGL2 renders the practice pitch and wickets', async ({page},info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await ready(page)
  const colors = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext('webgl2')!
    const w = gl.drawingBufferWidth
    const h = gl.drawingBufferHeight
    const data = new Uint8Array(4*w*h)
    // Invalidate the static camera and capture during the engine draw frame.
    document.querySelector<HTMLButtonElement>('#reset')!.click()
    return new Promise<number[]>(resolve => requestAnimationFrame(() => {
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      let green = 0, clay = 0, blue = 0
      for (let x=0;x<w;x++) for (let y=0;y<h*0.48;y++) {
        const i = (y*w+x)*4
        const r = data[i]!, g = data[i+1]!, b = data[i+2]!
        if (g > r && g > b) green++
        if (r > g && g > b && r > 150) clay++
        if (Math.abs(x-w/2)<w*0.055 && b > r*2 && b > g && b > 80) blue++
      }
      resolve([green/(w*h),clay/(w*h),blue])
    }))
  })
  expect(colors[0]).toBeGreaterThan(0.1)
  expect(colors[1]).toBeGreaterThan(0.04)
  expect(colors[2]).toBeGreaterThan(10)
  await page.screenshot({path:info.outputPath('pitch.png')})
  await button(page,'Engine diagnostics').click()
  await expect(page.locator('pre')).toContainText('WebGL 2')
  console.log(info.project.name,await page.locator('pre').innerText())
  expect(errors).toEqual([])
})

test('retry a missing ground and repeatedly release scene resources', async ({page}) => {
  await page.route('**/arena.json',route => route.fulfill({status:503}),{times:1})
  await page.goto('/')
  await button(page,'Retry').click()
  await ready(page)
  await button(page,'Engine diagnostics').click()
  const resources = async () => (await page.locator('pre').innerText()).split('scenes')[1]
  const initial = await resources()
  expect(initial).toMatch(/\s+1\s+assets\s+1\s+meshes\s+5/)
  const iterations = test.info().project.name === 'desktop' ? 50 : 5
  test.setTimeout(180000)
  for (let i=0;i<iterations;i++) {
    const response = page.waitForResponse('**/arena.json')
    await button(page,'Reload stadium').click()
    await response
    await ready(page)
    await expect.poll(resources).toBe(initial)
  }
})

test('background suspension preserves manual pause and clears held keys',async ({page}) => {
  await page.goto('/')
  await ready(page)
  await button(page,'Engine diagnostics').click()
  const hidden = (value: boolean) => page.evaluate(flag => {
    Object.defineProperty(document,'hidden',{configurable:true,value:flag})
    document.dispatchEvent(new Event('visibilitychange'))
  },value)
  await page.keyboard.down('ArrowLeft')
  await hidden(true)
  await expect.poll(() => read(page,'paused')).toBe('true')
  await hidden(false)
  await expect.poll(() => read(page,'paused')).toBe('false')
  const angle = await read(page,'angle')
  const before = await read(page,'tick')
  await expect.poll(() => read(page,'tick')).not.toBe(before)
  expect(await read(page,'angle')).toBe(angle)
  await page.keyboard.up('ArrowLeft')
  await button(page,'Pause').click()
  await hidden(true)
  await hidden(false)
  await expect(button(page,'Resume')).toBeVisible()
  await button(page,'Resume').click()
  await expect.poll(() => read(page,'paused')).toBe('false')
})

test('rotate, zoom, reset, resize and pause the clock',async ({page},info) => {
  await page.goto('/')
  await ready(page)
  const touch = info.project.name === 'touch'
  const press = async (name: string) => {
    if (touch) await button(page,name).tap()
    else await button(page,name).click()
  }
  await press('Wicket')
  await press('Aerial')
  await press('Pitch')
  await press('Engine diagnostics')
  const value = (key: string) => read(page,key)
  const radius = await value('distance')
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    for (const type of ['touchStart','touchMove','touchEnd'] as const) {
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd' ? [] : [{x:type==='touchStart'?220:300,y:180}]})
    }
  } else {
    await page.mouse.move(320,300)
    await page.mouse.down()
    await page.mouse.move(460,300)
    await page.mouse.up()
  }
  await expect.poll(() => value('angle')).not.toBe('0.000')
  await press('Zoom in')
  await expect.poll(() => value('distance')).not.toBe(radius)
  await press('Reset camera')
  await expect.poll(() => value('angle')).toBe('0.000')
  await expect.poll(() => value('distance')).toBe(radius)
  await press('Engine diagnostics')
  for (const [width,height] of touch ? [[390,844],[667,375]] as const : [[1920,1080],[1024,640]] as const) {
    await page.setViewportSize({width,height})
    await expect.poll(() => page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width / c.height)).toBeCloseTo(width/height,2)
  }
  if (!touch) {
    await page.keyboard.press('3')
    await expect(button(page,'Aerial')).toHaveAttribute('aria-pressed','true')
    await page.keyboard.down('ArrowRight')
    await page.keyboard.press('i')
    await expect.poll(() => value('angle')).not.toBe('0.800')
    await page.keyboard.up('ArrowRight')
    await page.keyboard.press('Escape')
  } else {
    await press('Engine diagnostics')
    await press('Pause')
  }
  await expect(button(page,'Resume')).toBeVisible()
  await expect.poll(() => value('paused')).toBe('true')
  const tick = await value('tick')
  await page.waitForTimeout(450)
  expect(await value('tick')).toBe(tick)
  await press('Resume')
  await expect.poll(() => value('tick')).not.toBe(tick)
})

test('explain unavailable WebGL2 and recover when capability returns',async ({page}) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, ...args: Parameters<typeof get>) {
      if (args[0] === 'webgl2') {
        HTMLCanvasElement.prototype.getContext = get
        return null
      }
      return get.apply(this,args)
    } as typeof get
  })
  await page.goto('/')
  await expect(page.locator('#detail')).toContainText('WebGL2')
  await button(page,'Retry').click()
  await ready(page)
})
