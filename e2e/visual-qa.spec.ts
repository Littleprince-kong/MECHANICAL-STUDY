import { expect, test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const output=process.env.MECH_QA_DIR
const routes=[
  ['home','학습 대시보드'],['lesson-picker','레슨 직접 선택'],['concept/normal-stress','평균 축응력'],
  ['concept/isothermal-pressure','이상기체 등온 변화'],['concept/entropy-transfer','가역 등온 열전달과 엔트로피'],
  ['concept/darcy-loss','다르시 관마찰 수두손실'],['formula/f-axial-strain','공칭 축변형률'],
  ['problem/condition-closed-first-law','CBT 문제풀이'],['problem/apply-pump-power','CBT 문제풀이'],
  ['search','통합 검색'],['review/problem','복습'],['stats','학습 통계'],['settings','설정'],
] as const
const widths=[320,375,390,402,430,440,768,1024,1280,1440,1920]
async function navigation(page:Page,route:string,heading:string) {
  await page.goto('/#'+route)
  await expect(page.getByRole('heading',{name:heading,exact:true}).first()).toBeVisible()
}
function screenshot(page:Page,name:string) {
  return output?page.screenshot({path:join(output,name+'.png')}):Promise.resolve(undefined)
}

test('visual QA matrix checks narrow and wide layouts in both orientations and themes',async({page})=>{
  test.setTimeout(120000)
  if(output) mkdirSync(output,{recursive:true})
  const failures:string[]=[]
  const consoleErrors:string[]=[]
  page.on('pageerror',error=>consoleErrors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text())})
  for(const width of widths) for(const landscape of [false,true]) for(const dark of [false,true]) {
    const height=landscape?Math.min(480,width-1):Math.max(width+1,900)
    await page.setViewportSize({width,height})
    await page.emulateMedia({colorScheme:dark?'dark':'light'})
    for(const [route,heading] of routes) {
      await navigation(page,route,heading)
      if(route==='formula/f-axial-strain') await page.getByRole('button',{name:'빈칸 채우기'}).click()
      const defects=await page.evaluate(()=>{
        const found:string[]=[]
        if(document.documentElement.scrollWidth>innerWidth) found.push('page width '+document.documentElement.scrollWidth)
        if(document.querySelector('.katex-error')) found.push('KaTeX rendering error')
        for(const el of document.querySelectorAll<HTMLElement>('main h1,main h2,main p,main dd,main .choices button,main .item')) {
          if(el.clientWidth && el.scrollWidth>el.clientWidth+2) found.push('clipped '+el.textContent?.slice(0,45))
        }
        for(const el of document.querySelectorAll<HTMLElement>('.nav a, main .button, main .token-grid button')){
          const r=el.getBoundingClientRect()
          if(r.width && (r.width<43.9||r.height<43.9)) found.push('tap '+el.textContent?.trim()+ ' '+r.width+'×'+r.height)
        }
        for(const svg of document.querySelectorAll<SVGSVGElement>('.diagram > svg,.simulation-plot')) {
          const r=svg.getBoundingClientRect(), box=svg.viewBox.baseVal
          if(r.width && Math.abs(r.width/r.height-box.width/box.height)>.035)found.push('SVG ratio')
          const shapes=svg.getBBox()
          if(r.width && (!shapes.width || !shapes.height || shapes.x<box.x-2 || shapes.y<box.y-2 ||
              shapes.x+shapes.width>box.x+box.width+2 || shapes.y+shapes.height>box.y+box.height+2)) found.push('SVG clipped')
        }
        for(const img of document.images) if(img.complete&&!img.naturalWidth)found.push('image failed')
        const nav=document.querySelector('.nav')
        if(nav&&getComputedStyle(nav).position==='fixed') {
          const tabs=[...nav.querySelectorAll('a')].map(a=>a.getBoundingClientRect())
          if(tabs.some((tab,i)=>i>0&&tabs[i-1].right>tab.left+1))found.push('navigation overlap')
        }
        return found
      })
      if(defects.length)failures.push(width+'×'+height+' '+(dark?'dark':'light')+' '+route+': '+defects.join(', '))
      if(width===402&&!landscape) await screenshot(page,(dark?'dark':'light')+'-'+route.replaceAll('/','-'))
    }
  }
  await page.setViewportSize({width:402,height:852})
  await page.emulateMedia({colorScheme:'light'})
  await navigation(page,'problem/apply-pump-power','CBT 문제풀이')
  await page.locator('.choices button').first().click()
  await page.getByRole('button',{name:'정답 제출'}).click()
  await expect(page.getByLabel('풀이 결과')).toBeVisible()
  await screenshot(page,'light-answer-feedback')
  await page.goto('/#problem')
  await page.getByRole('button',{name:'모의고사',exact:true}).click()
  await page.getByRole('button',{name:'문제 시작'}).click()
  await expect(page.getByRole('heading',{name:'연습 모의고사',exact:true})).toBeVisible()
  await screenshot(page,'light-cbt')
  await page.goto('/#lesson/normal-stress')
  await page.getByRole('button',{name:'인출 시작'}).click()
  await page.getByRole('button',{name:'절반',exact:true}).click()
  await page.getByRole('button',{name:'제출',exact:true}).click()
  await page.getByRole('button',{name:'다음 문항'}).click()
  await page.getByRole('radio',{name:'F/A',exact:true}).check()
  await screenshot(page,'light-recall-selection')
  await page.getByRole('button',{name:'제출',exact:true}).click()
  await page.getByRole('button',{name:'다음 문항'}).click()
  await page.getByLabel('답 입력').fill('60')
  await page.getByRole('button',{name:'제출',exact:true}).click()
  await page.getByRole('button',{name:'레슨 완료'}).click()
  await expect(page.getByRole('heading',{name:'레슨 완료'})).toBeVisible()
  await screenshot(page,'light-lesson-complete')
  expect(consoleErrors).toEqual([])
  expect(failures).toEqual([])
})
