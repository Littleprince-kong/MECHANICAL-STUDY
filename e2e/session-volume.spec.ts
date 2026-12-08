import { retryCandidate, sessionPrompt } from '../src/learning/session'
import { expect,test } from '@playwright/test'
import { answerSession,finishSession,getDraft,openSession } from './session-helpers'

test('preserves session size and queues a different follow-up in a 402px offline session',async({page,context})=>{
  await page.setViewportSize({width:402,height:852})
  await page.goto('/#lesson')
  await expect(page.getByLabel('학습량')).toHaveValue('15')
  await expect(page.getByRole('heading',{name:'시작 전 공식 상기'})).toBeVisible()
  await expect(page.locator('.recap-formula')).toHaveCount(3)
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
  await context.setOffline(true)
  await openSession(page)
  const first=(await getDraft(page))!.items
  await finishSession(page)
  await page.getByRole('button',{name:'10문항 더 풀기',exact:true}).click()
  await expect.poll(async()=> (await getDraft(page))?.items.length).toBe(10)
  const extension=(await getDraft(page))!.items
  expect(extension.some(id=>first.includes(id))).toBe(false)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(402)
  await page.goto('/#lesson/gas')
  await expect(page.getByLabel('학습량')).toHaveValue('5')
})

test('queues a related new prompt after two other questions without reducing the base count',async({page})=>{
  await page.goto('/#lesson')
  await openSession(page)
  const first=(await getDraft(page))!.items
  const missIndex=first.slice(0,3).findIndex(id=>retryCandidate(sessionPrompt(id)!,first,new Set()))
  expect(missIndex).toBeGreaterThanOrEqual(0)
  for(let i=0;i<missIndex;i++){
    await answerSession(page,i)
    await page.getByRole('button',{name:'다음 문항',exact:true}).click()
  }
  await answerSession(page,missIndex,false)
  await expect(page.getByText('기본 5문항 · 오답 재도전 1문항')).toBeVisible()
  await expect.poll(async()=> (await getDraft(page))?.items.length).toBe(6)
  const queue=(await getDraft(page))!
  expect(queue.categories[missIndex+3]).toBe('retry')
  expect(new Set(queue.items).size).toBe(6)
  expect(sessionPrompt(queue.items[missIndex+3])?.concept).toBe(sessionPrompt(first[missIndex])?.concept)
  await page.reload()
  await expect(page.getByText('기본 5문항 · 오답 재도전 1문항')).toBeVisible()
})
