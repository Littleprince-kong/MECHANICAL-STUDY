import { finishSession, getDraft, openSession, answerSession } from './session-helpers'
import { expect, test } from '@playwright/test'

test('assembles a fraction and subscript on touch, edits tokens and accepts an equivalent answer',async({browser})=>{
  const context=await browser.newContext({ viewport:{width:402,height:852},isMobile:true,hasTouch:true })
  try {
    const page=await context.newPage()
    await page.goto('/#formula/f-axial-strain')
    await page.getByRole('button',{name:'빈칸 채우기'}).tap()
    const input=page.getByLabel('등호 오른쪽 수식')
    await expect(input).toHaveAttribute('inputmode','none')
    await page.getByRole('button',{name:'분수',exact:true}).tap()
    const symbols=page.getByLabel('기호 선택')
    await symbols.getByRole('button',{name:'ΔL',exact:true}).tap()
    await page.getByRole('button',{name:'분모',exact:true}).tap()
    await symbols.getByRole('button',{name:'L',exact:true}).tap()
    await page.getByRole('button',{name:'아래첨자',exact:true}).tap()
    await page.getByLabel('기호 키보드').selectOption('변수·숫자')
    await symbols.getByRole('button',{name:'0',exact:true}).tap()
    await expect(input).toHaveValue('\\frac{ΔL}{L_{0}}')
    await page.getByRole('button',{name:'삭제',exact:true}).tap()
    await page.getByRole('button',{name:'실행 취소',exact:true}).tap()
    await expect(input).toHaveValue('\\frac{ΔL}{L_{0}}')
    await page.getByRole('button',{name:'답 확인',exact:true}).tap()
    await expect(page.getByRole('status').filter({hasText:'정답입니다.'})).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(402)
  } finally { await context.close() }
})

test('reloads an unfinished lesson at the same problem and keeps its prior answer',async({page})=>{
  await page.goto('/#lesson/normal-stress')
  await openSession(page)
  await answerSession(page,0)
  await page.getByRole('button',{name:'다음 문항'}).click()
  await expect.poll(async()=> (await getDraft(page))?.index).toBe(1)
  const saved=await getDraft(page)
  await page.reload()
  await expect.poll(async()=> (await getDraft(page))?.items).toEqual(saved?.items)
  await finishSession(page,1)
  await expect(page.getByText('최초 시도 정답률 100% (5/5)')).toBeVisible()
})
