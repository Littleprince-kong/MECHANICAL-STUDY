import { expect,type Page } from '@playwright/test'
import { sessionPrompt } from '../src/learning/session'

export async function getDraft(page:Page) {
  return page.evaluate(()=>new Promise<{items:string[];index:number;categories:string[]}|undefined>((resolve,reject)=>{
    const open=indexedDB.open('mechanical-study')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const connection=open.result
      if(!connection.objectStoreNames.contains('drafts')){connection.close();resolve(undefined);return}
      const request=connection.transaction('drafts').objectStore('drafts').get('mechanical-lesson-checkpoint-v1')
      request.onsuccess=()=>{connection.close();resolve(request.result?.value)}
      request.onerror=()=>{connection.close();reject(request.error)}
    }
  }))
}
export async function openSession(page:Page,count='5') {
  await page.getByLabel('학습량').selectOption(count)
  await page.getByRole('button',{name:'건너뛰고 문제 풀기'}).click()
  await expect.poll(async()=> (await getDraft(page))?.index).toBe(0)
}
export async function answerSession(page:Page,index:number,correct=true) {
  await expect.poll(async()=> (await getDraft(page))?.index).toBe(index)
  const draft=(await getDraft(page))!
  const item=sessionPrompt(draft.items[index])!
  if(item.skill==='recall'&&await page.getByRole('radio').count()){
    const option=correct?page.getByRole('radio',{name:item.answer,exact:true}):page.getByRole('radio',{name:'-('+item.answer+')',exact:true})
    await option.check()
  } else if(item.choices){
    const answer=correct?item.answer:item.choices.find(([choice])=>choice!==item.answer)![0]
    await page.getByRole('button',{name:answer,exact:true}).click()
  } else {
    await page.getByLabel('답 입력').fill(correct?item.answer:'9999')
  }
  await page.getByRole('button',{name:'제출',exact:true}).click()
  await expect(page.getByRole('heading',{name:correct?'정답입니다':'풀이를 확인하세요',exact:true})).toBeVisible()
}
export async function finishSession(page:Page,from=0) {
  let index=from
  for(;;index++){
    await answerSession(page,index)
    const done=page.getByRole('button',{name:'레슨 완료',exact:true})
    if(await done.isVisible()){await done.click();break}
    await page.getByRole('button',{name:'다음 문항',exact:true}).click()
  }
  await expect(page.getByRole('heading',{name:'레슨 완료'})).toBeVisible()
}
