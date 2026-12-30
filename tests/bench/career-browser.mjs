/* global console, document, performance, requestAnimationFrame, indexedDB, navigator, Blob */
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const cdp = await page.context().newCDPSession(page)
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    return (await cdp.send('Runtime.getHeapUsage')).usedSize
  }
  await page.goto('http://127.0.0.1:4175')
  await page.waitForSelector('#name:not(:empty)')
  const entryHeap = await heap()
  await page.click('#career')
  await page.locator('#careerCreator input[name=name]').fill('Ari Quill')
  await page.selectOption('#careerCreator select[name=species]', 'Owl')
  const saveMs = await page.evaluate(async () => {
    const start = performance.now()
    document.querySelector('#careerCreator button[type=submit]').click()
    while (!document.getElementById('storageStatus')?.textContent.includes('saved on this device')) {
      if (performance.now() - start > 5000) throw Error('Save timed out')
      await new Promise(requestAnimationFrame)
    }
    return performance.now() - start
  })
  const estimate = await page.evaluate(async () => {
    const origin = await navigator.storage.estimate()
    const records = await new Promise((resolve, reject) => {
      const open = indexedDB.open('feather-cricket', 1)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const read = db.transaction('progress').objectStore('progress').get('current')
        read.onerror = () => reject(read.error)
        read.onsuccess = () => {
          resolve(new Blob([JSON.stringify(read.result)]).size)
          db.close()
        }
      }
    })
    return { records, origin }
  })
  await page.reload()
  await page.waitForSelector('#name:not(:empty)')
  const restore = await page.evaluate(async () => {
    const start = performance.now()
    document.getElementById('career').click()
    while (!document.getElementById('storageStatus')?.textContent.includes('restored')) {
      if (performance.now() - start > 5000) throw Error('Restore timed out')
      await new Promise(requestAnimationFrame)
    }
    const after = performance.now()
    document.querySelector('[data-career-tab=Skills]').click()
    await new Promise(requestAnimationFrame)
    return { restoreMs: after - start, renderMs: performance.now() - after }
  })
  const restoredHeap = await heap()
  await page.click('[data-career-action=exit]')
  await page.click('#stats')
  await page.waitForFunction(() => /meshes\s+5/.test(document.querySelector('#metrics pre').textContent))
  const resources = await page.locator('#metrics pre').innerText()
  console.log(JSON.stringify({ saveMs, estimate, entryHeap, restoredHeap, ...restore, resources }))
} finally {
  await browser.close()
}
