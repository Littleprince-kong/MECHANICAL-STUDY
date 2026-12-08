import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { expect, test } from '@playwright/test'

test('a waiting production worker updates on request and preserves study records', async ({ page }) => {
  let revision = 1
  const types: Record<string,string> = {
    '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
    '.png':'image/png', '.woff2':'font/woff2', '.webmanifest':'application/manifest+json',
  }
  const server = createServer(async (request,response) => {
    const pathname = new URL(request.url!,'http://127.0.0.1').pathname
    const path = resolve('dist',pathname === '/' ? 'index.html' : '.' + pathname)
    try {
      const data = await readFile(path)
      response.setHeader('Content-Type',types[extname(path)] ?? 'application/octet-stream')
      response.setHeader('Cache-Control','no-store')
      response.end(pathname === '/sw.js' ? Buffer.concat([data,Buffer.from('\n/* revision ' + revision + ' */')]) : data)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>(done => server.listen(0,'127.0.0.1',done))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Missing test server address')
  const origin = 'http://127.0.0.1:' + address.port
  try {
    await page.goto(origin + '/#concept/normal-stress')
    await page.getByRole('button',{ name:'학습 완료',exact:true }).click()
    await expect(page.getByRole('button',{ name:'학습 완료 취소' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    const manifest = await (await page.request.get(origin + '/manifest.webmanifest')).json()
    expect(manifest).toMatchObject({ display:'standalone', start_url:'/' })
    for (const icon of manifest.icons) expect((await page.request.get(origin + icon.src)).ok()).toBe(true)
    revision = 2
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
    await expect.poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting))).toBe(true)
    await expect(page.getByRole('button',{ name:'업데이트',exact:true })).toHaveCount(0)
    await page.goto(origin + '/#home')
    const loaded = page.waitForEvent('load')
    await page.getByRole('button',{ name:'업데이트',exact:true }).click()
    await loaded
    await expect(page.getByRole('heading',{ name:'학습 대시보드' })).toBeVisible()
    await page.goto(origin + '/#concept/normal-stress')
    await expect(page.getByRole('button',{ name:'학습 완료 취소' })).toBeVisible()
  } finally {
    server.close()
    server.closeAllConnections()
  }
})
