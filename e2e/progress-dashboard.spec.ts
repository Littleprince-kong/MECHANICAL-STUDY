import { expect, test, type Page } from '@playwright/test'
import { localDay,project,type StudyEvent } from '../src/store'
import { finishSession,openSession } from './session-helpers'

async function records(page:Page) {
  return page.evaluate(()=>new Promise<StudyEvent[]>((resolve,reject)=>{
    const open=indexedDB.open('mechanical-study')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      const query=db.transaction('records').objectStore('records').getAll()
      query.onsuccess=()=>{db.close();resolve(query.result.map(row=>row.event))}
      query.onerror=()=>{db.close();reject(query.error)}
    }
  }))
}

test('home projects actual concept, card, CBT and lesson records immediately and offline',async({browser})=>{
  const context=await browser.newContext({viewport:{width:402,height:852},isMobile:true,hasTouch:true,timezoneId:'Pacific/Honolulu'})
  try{
    let page=await context.newPage()
    await page.clock.install({time:new Date('2026-12-09T02:00:00+09:00')})
    await page.goto('/#home')
    await expect(page.getByTestId('daily-concept')).toContainText('0 /')
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
    for(const id of ['normal-stress','axial-strain','extension']){
      await page.goto('/#concept/'+id)
      await page.getByRole('button',{name:'학습 완료',exact:true}).click()
      await expect(page.getByRole('button',{name:'학습 완료 취소',exact:true})).toBeVisible()
    }
    for(const id of ['normal-stress','axial-strain','extension']){
      await page.goto('/#formula/f-'+id)
      await page.getByRole('button',{name:'정답 확인',exact:true}).click()
      await page.getByRole('button',{name:'알고 있음',exact:true}).click()
      await expect(page.getByText('알고 있음 평가를 저장했습니다.',{exact:true})).toBeVisible()
    }
    const ids=['n-normal-stress','n-extension','c-normal-stress','c-extension','n-gas','n-heat','n-conduction','n-continuity','n-bernoulli','calc-hydrostatic-pressure']
    for(const id of ids){
      await page.goto('/#problem/'+id)
      await page.locator('.choices button').first().click()
      await page.getByRole('button',{name:'정답 제출',exact:true}).click()
      await expect(page.getByLabel('풀이 결과')).toBeVisible()
    }
    await page.getByRole('navigation').getByRole('link',{name:'홈',exact:true}).click()
    for(const [type,count] of [['concept',3],['formula',3],['problem',10]] as const)
      await expect(page.getByTestId('daily-'+type)).toContainText(count+' /')
    const first=await records(page)
    expect(first.filter(item=>item.kind==='answer')).toHaveLength(10)
    expect(first.filter(item=>item.kind==='answer'&&!item.correct).length).toBeGreaterThan(0)
    expect(first.filter(item=>item.kind==='formula')).toHaveLength(3)
    expect(first.filter(item=>item.kind==='concept'&&item.done)).toHaveLength(3)
    await page.goto('/#lesson/normal-stress')
    await openSession(page)
    await finishSession(page)
    await page.getByRole('navigation').getByRole('link',{name:'홈',exact:true}).click()
    await expect(page.getByTestId('daily-problem')).toContainText('15 /')
    await expect(page.getByTestId('subject-structure')).toContainText('1 / 7')
    await expect(page.getByTestId('subject-design')).toContainText('0 / 6')
    await expect(page.getByTestId('subject-materials')).toContainText('0 / 7')
    const saved=await records(page)
    const projected=project(saved,Date.parse('2026-12-09T02:00:00+09:00'))
    expect(saved.filter(item=>item.kind==='lesson-answer')).toHaveLength(5)
    expect(saved.filter(item=>item.kind==='lesson-complete')).toHaveLength(1)
    expect(projected.activity.get(localDay(Date.parse('2026-12-09T02:00:00+09:00')))?.problem).toBe(15)
    await expect(page.locator('.week strong').last()).toHaveText(String(projected.activity.get('2026-12-09')!.total))
    await page.goto('/#review/problem')
    await expect(page.getByText(/오답 [1-9]회/).first()).toBeVisible()
    await page.close()
    page=await context.newPage()
    await page.clock.install({time:new Date('2026-12-10T02:00:00+09:00')})
    await context.setOffline(true)
    await page.goto('/#home')
    await expect(page.getByTestId('subject-structure')).toContainText('1 / 7')
    await expect(page.getByRole('link',{name:/복습 예정 오답 [1-9]/})).toBeVisible()
    await expect(page.getByRole('link',{name:/복습 예정 공식 [1-9]/})).toBeVisible()
    await expect(page.getByRole('link',{name:/레슨 복습 예정 [1-9]/})).toBeVisible()
    await page.goto('/#concept/gas')
    await page.getByRole('button',{name:'학습 완료',exact:true}).click()
    await page.getByRole('navigation').getByRole('link',{name:'홈',exact:true}).click()
    await expect(page.getByTestId('daily-concept')).toContainText('1 /')
    await expect(page.getByText('2일',{exact:true})).toBeVisible()
    expect((await records(page)).filter(item=>item.kind==='concept'&&item.done)).toHaveLength(4)
  }finally{await context.close()}
})
