import { expect, it } from 'vitest'
import { backup, project } from '../store'
import { prompts, variants } from './bank'
import { checkAnswer, learningState, mastery, planLesson, stateKey, type Answer } from './engine'

const day = 86400000
const now = Date.parse('2026-12-08T12:00:00+09:00')
const make = (overrides: Partial<Answer> = {}): Answer => ({
  id:crypto.randomUUID(), kind:'lesson-answer', key:'axial-stress-v1', at:now, concept:'normal-stress',
  skill:'calculation', session:crypto.randomUUID(), correct:true,hinted:false,diagnosis:false,...overrides,
})

it('excludes immediate corrections from mastery and advances a delayed unseen variation', () => {
  const wrong = make({ correct:false,errorType:'계산 오류' })
  const fixed = make({ at:now+1000,session:wrong.session })
  const unfamiliar = make({ key:'axial-stress-v2',at:now+2*day })
  const interim = learningState([wrong,fixed])
  expect(mastery(interim,'normal-stress','calculation')).toBe(0)
  expect(interim.errors.size).toBe(1)
  expect(interim.states.get(stateKey('normal-stress','calculation'))?.due).toBe(now+day)
  const final = learningState(backup.parse({ version:1,events:[unfamiliar,fixed,wrong] }).events,now+2*day)
  expect(mastery(final,'normal-stress','calculation')).toBeCloseTo(0.6)
  expect(final.states.get(stateKey('normal-stress','calculation'))?.due).toBe(now+5*day)
  expect(final.charts.transfer).toEqual([1,1])
  expect(final.charts.delayed).toEqual([1,1])
  expect(final.errors.size).toBe(0)
})

it('prioritizes overdue errors, respects prerequisites in recommendations and permits direct study', () => {
  const progress = project([])
  const empty = learningState([],now)
  expect(planLesson(empty,progress,'',now).id).toBe('normal-stress')
  expect(planLesson(empty,progress,'axial-series',now).id).toBe('axial-series')
  expect(planLesson(empty,progress,'diagnosis',now).items).toHaveLength(5)
  const wrong = make({ at:now-3*day,correct:false })
  const review = planLesson(learningState([wrong],now),progress,'',now)
  expect(review.mode).toBe('review')
  expect(review.items[0].id).toBe('axial-stress-v2')
  expect(review.items.every(item => item.concept === 'normal-stress')).toBe(true)
  const foundation = make({ at:now-2*day,concept:'axial-strain',key:'axial-strain-v1' })
  const mixed = planLesson(learningState([wrong,foundation],now),progress,'review',now)
  expect(new Set(mixed.items.map(item => item.concept)).size).toBe(2)
})

it('validates reviewed numeric variations and distractor mappings', () => {
  const answers: Record<string,number> = {
    'axial-stress-v1':1800/30, 'axial-stress-v2':2400/60, 'axial-strain-v1':.24/300*1e6,
    'axial-strain-v2':-.08/400*1e6, 'axial-extension-v1':1000*600/(50*200000),
    'axial-stiffness-v1':100*200000/500/1000, 'axial-series-v1':.17-.05,
  }
  expect(variants.filter(item => item.numeric)).toHaveLength(Object.keys(answers).length)
  for (const item of variants.filter(item => item.numeric)) {
    expect(Number(item.answer)).toBeCloseTo(answers[item.id],8)
    expect(checkAnswer(item,item.answer)).toBe(true)
    expect(checkAnswer(item,'')).toBe(false)
  }
  expect(checkAnswer(prompts.find(item => item.id === 'recall-axial-strain')!,'ΔL/L₀')).toBe(true)
  for (const item of prompts.filter(item => item.choices)) {
    expect(item.choices!.filter(([,error]) => !error)).toEqual([[item.answer,'']])
  }
  expect(new Set(prompts.map(item => item.id)).size).toBe(prompts.length)
})
