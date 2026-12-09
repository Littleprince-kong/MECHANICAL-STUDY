import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { expect, test } from '@playwright/test'
import { answerSession,getDraft,openSession } from './session-helpers'

async function serve(root:string) {
  const state={root,revision:0,blocked:'',failures:0}

  const types: Record<string,string> = {
    '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
    '.json':'application/json', '.png':'image/png', '.woff2':'font/woff2', '.webmanifest':'application/manifest+json',
  }
  const server = createServer(async (request,response) => {
    const pathname = new URL(request.url!,'http://127.0.0.1').pathname
    const path = resolve(state.root,pathname === '/' ? 'index.html' : '.' + pathname)
    try {
      if(pathname===state.blocked){state.failures++;response.writeHead(503).end();return}
      const data = await readFile(path)
      response.setHeader('Content-Type',types[extname(path)] ?? 'application/octet-stream')
      response.setHeader('Cache-Control','no-store')
      response.end(pathname === '/sw.js' && state.revision ? Buffer.concat([data,Buffer.from('\n/* revision ' + state.revision + ' */')]) : data)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>(done => server.listen(0,'127.0.0.1',done))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Missing test server address')
  const origin = 'http://127.0.0.1:' + address.port
  return {origin,state,close:()=>{server.close();server.closeAllConnections()}}
}

test('a waiting production worker appears in the active lesson and supports deferral',async({page})=>{
  const {origin,state,close}=await serve('dist')
  try {
    await page.setViewportSize({width:402,height:852})
    await page.goto(origin+'/#settings')
    const release=await (await page.request.get(origin+'/version.json')).json()
    await expect(page.getByTestId('running-release')).toHaveText(release.commit.slice(0,12))
    await expect(page.getByTestId('latest-release')).toHaveText(release.commit.slice(0,12))
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
    await page.goto(origin+'/#lesson/normal-stress')
    await openSession(page)
    const draft=await getDraft(page)
    state.revision=2
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')))
    const notice=page.getByText('새로운 학습 콘텐츠 및 앱 업데이트가 준비되었습니다.',{exact:true})
    await expect(notice).toBeVisible()
    await page.getByRole('button',{name:'나중에',exact:true}).click()
    await expect(notice).toHaveCount(0)
    expect(await getDraft(page)).toEqual(draft)
    await page.goto(origin+'/#settings')
    await page.getByRole('button',{name:'업데이트 확인',exact:true}).click()
    await expect(notice).toBeVisible()
    await page.goto(origin+'/#lesson/normal-stress')
    const loaded=page.waitForEvent('load')
    await page.getByRole('button',{name:'업데이트하기',exact:true}).click()
    await loaded
    await expect.poll(()=>getDraft(page)).toEqual(draft)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(402)
  } finally { close() }
})

test('a failed download preserves the previous release and a successful retry retains its records',async({page,context})=>{
  const previous=process.env.MECH_PREVIOUS_DIST
  test.skip(!previous,'Set MECH_PREVIOUS_DIST to the previous production build')
  const {origin,state,close}=await serve(previous!)
  const update=()=>page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
  try {
    await page.setViewportSize({width:402,height:852})
    const previousVersion=await page.request.get(origin+'/version.json')
    const oldRelease=previousVersion.ok()?await previousVersion.json():undefined
    const now=Date.now()-10000
    const records=[
      {kind:'formula',key:'f-gas',rating:2},
      {kind:'answer',key:'n-gas',choice:0,correct:false},
      {kind:'favorite',key:'gas',value:true},
      {kind:'lesson-answer',key:'calc-hydrostatic-pressure',concept:'hydrostatic-pressure',skill:'calculation',
        session:crypto.randomUUID(),correct:true,hinted:false,diagnosis:false},
      {kind:'lesson-complete',key:'gas',session:crypto.randomUUID(),mode:'new'},
      {kind:'settings',key:'preferences',value:{date:'',theme:'dark',concept:3,formula:4,problem:5}},
    ].map(record=>({...record,id:crypto.randomUUID(),at:now}))
    await page.goto(origin+'/#settings')
    await page.getByLabel('JSON 가져오기').setInputFiles({
      name:'before-update.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,events:records})),
    })
    await expect(page.getByText('백업을 병합했습니다.')).toBeVisible()
    await page.goto(origin+'/#concept/normal-stress')
    await page.getByRole('button',{name:'학습 완료',exact:true}).click()
    await expect(page.getByRole('button',{name:'학습 완료 취소'})).toBeVisible()
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
    await page.goto(origin+'/#lesson/normal-stress')
    await openSession(page)
    await answerSession(page,0)
    await page.getByRole('button',{name:'다음 문항',exact:true}).click()
    await expect.poll(async()=>(await getDraft(page))?.index).toBe(1)
    const draft=await getDraft(page)
    const old=(await readFile(resolve(previous!,'index.html'),'utf8')).match(/\/assets\/[^"]+\.js/)![0]
    const next=(await readFile(resolve('dist','index.html'),'utf8')).match(/\/assets\/[^"]+\.js/)![0]
    expect(old).not.toBe(next)
    state.root='dist'
    state.blocked=next
    await update()
    await expect.poll(()=>state.failures).toBeGreaterThan(0)
    await expect.poll(()=>page.evaluate(async()=>{
      const worker=await navigator.serviceWorker.ready
      return Boolean(worker.installing||worker.waiting)
    })).toBe(false)
    await page.goto(origin+'/#settings')
    if(oldRelease)await expect(page.getByTestId('running-release')).toHaveText(oldRelease.commit.slice(0,12))
    else await expect(page.getByTestId('running-release')).toHaveCount(0)
    expect(await getDraft(page)).toEqual(draft)
    state.blocked=''
    await update()
    await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.ready).waiting))).toBe(true)
    await page.getByRole('button',{name:oldRelease?'업데이트하기':'업데이트',exact:true}).click()
    const release=await (await page.request.get(origin+'/version.json')).json()
    await expect(page.getByTestId('running-release')).toHaveText(release.commit.slice(0,12))
    await expect(page.getByLabel('화면 테마')).toHaveValue('dark')
    const download=page.waitForEvent('download')
    await page.getByRole('button',{name:'JSON 내보내기'}).click()
    const exported=JSON.parse(await readFile(await (await download).path(),'utf8'))
    for(const record of records)expect(exported.events).toContainEqual(record)
    await context.setOffline(true)
    await page.goto(origin+'/#concept/normal-stress')
    await page.reload()
    await expect(page.getByRole('button',{name:'학습 완료 취소'})).toBeVisible()
    await page.goto(origin+'/#lesson/normal-stress')
    await expect.poll(()=>getDraft(page)).toEqual(draft)
    expect(await page.evaluate(async path=>Boolean(await caches.match(path)),old)).toBe(false)
  } finally { close() }
})
