import { describe, expect, it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { studyContent, units } from '../content'
import { project, type StudyEvent } from '../store'
import { baselinePrompts } from './bank'
import { learningState, stateKey, type Answer } from './engine'
import { bank, buildSession, diversePractice, retryCandidate, variedOrder } from './session'

const now=Date.parse('2026-12-08T00:00:00Z')
const progress=project([])
const event=(item: typeof bank[number],options:Partial<Answer>={}):Answer=>({
  id:crypto.randomUUID(),at:now,kind:'lesson-answer',session:crypto.randomUUID(),key:item.id,
  concept:item.concept,skill:item.skill,correct:true,hinted:false,diagnosis:false,...options,
})
describe('diverse study sessions',()=>{
  it('fills each budget on the published bank without interleaving repetition or subject starvation',()=>{
    for(const count of [5,15,30,38,50]){
      const plan=buildSession(learningState([],now),progress,'',count,new Set(),now,count===30)
      expect(plan.items).toHaveLength(count)
      expect(new Set(plan.items.map(item=>item.id)).size).toBe(count)
      expect(plan.items.every((item,index)=>index===0||item.problemFamilyId!==plan.items[index-1].problemFamilyId)).toBe(true)
      expect(new Set(plan.items.map(item=>item.reasoningType)).size).toBeGreaterThanOrEqual(Math.min(3,count))
      if(count>=15)expect(new Set(plan.items.map(item=>item.subject)).size).toBe(4)
      if(count!==30)expect(plan.items.every(item=>plan.items.filter(other=>item.problemFamilyId===other.problemFamilyId).length<=2)).toBe(true)
    }
  })
  it('reports a narrow-bank shortage and avoids recent correct prompts in four consecutive sessions',()=>{
    const restricted=buildSession(learningState([],now),progress,'normal-stress',50,new Set(),now)
    expect(restricted.items.length).toBeLessThan(restricted.requestedCount)
    expect(restricted.items.every(item=>item.unit==='axial')).toBe(true)
    const events:StudyEvent[]=[]
    const repeats:number[]=[]
    for(let round=0;round<4;round++){
      const learning=learningState(events,now+round*100)
      const plan=buildSession(learning,progress,'',15,new Set(),now+round*100)
      const session=crypto.randomUUID()
      repeats.push(plan.items.filter(item=>learning.recent.flat().includes(item.id)).length)
      events.push(...plan.items.map((item,index)=>event(item,{session,at:now+round*100+index})),
        {id:crypto.randomUUID(),at:now+round*100+80,kind:'lesson-complete',key:plan.id,session,mode:plan.mode,
          questionIds:plan.items.map(item=>item.id)})
    }
    expect(repeats).toEqual([0,0,0,0])
    expect(learningState(events,now+400).recent).toHaveLength(3)
  })
  it('selects a different family for retries and gives assisted evidence less weight',()=>{
    const missed=bank.find(item=>item.id==='axial-stress-v1')!
    const retry=retryCandidate(missed,[missed.id],new Set())
    expect(retry?.id).not.toBe(missed.id)
    expect(retry?.concept).toBe(missed.concept)
    expect(retry?.problemFamilyId).not.toBe(missed.problemFamilyId)
    expect(retryCandidate(missed,bank.map(item=>item.id),new Set())).toBeUndefined()
    expect(learningState([event(missed,{hinted:true})]).states.get(stateKey(missed.concept,missed.skill))?.weight).toBe(.25)
    expect(learningState([event(missed)]).states.get(stateKey(missed.concept,missed.skill))?.weight).toBe(1)
    expect(variedOrder([0,1,2,3],'session-1')).toEqual(variedOrder([0,1,2,3],'session-1'))
    expect(new Set(['session-1','session-2','session-3','session-4'].map(id=>variedOrder([0,1,2,3],id).join(''))).size).toBeGreaterThan(1)
    expect(diversePractice(studyContent.questions,15,learningState([]),progress)).toHaveLength(15)
  })
})

it('computes a reproducible bank audit by subject, unit and concept',()=>{
  const baselineIds=new Set(baselinePrompts.map(item=>item.id))
  const baseline=bank.filter(item=>baselineIds.has(item.id))
  function findings(items:typeof bank) {
    const families=new Set(items.map(item=>item.problemFamilyId))
    const templates=new Map<string,number>()
    const reasoning:Record<string,number>={}
    const difficulty:Record<number,number>={}
    for(const item of items){
      if(item.templateId)templates.set(item.templateId,(templates.get(item.templateId)??0)+1)
      reasoning[item.reasoningType]=(reasoning[item.reasoningType]??0)+1
      difficulty[item.difficulty]=(difficulty[item.difficulty]??0)+1
    }
    return {questions:items.length,families:families.size,redundant:items.length-families.size,
      numericVariants:[...templates.values()].reduce((n,count)=>n+count-1,0),reasoning,difficulty}
  }
  expect(bank.length-baseline.length).toBe(23)
  expect(findings(bank).families-findings(baseline).families).toBeGreaterThan(20)
  if(process.env.MECH_BANK_REPORT) writeFileSync(process.env.MECH_BANK_REPORT,JSON.stringify({
    before:findings(baseline),after:findings(bank),
    subjects:Object.fromEntries(studyContent.subjects.map(item=>[item.title,findings(bank.filter(row=>row.subject===item.id))])),
    units:Object.fromEntries(units.map(item=>[item.title,findings(bank.filter(row=>row.unit===item.id))])),
    concepts:Object.fromEntries(studyContent.concepts.map(item=>[item.title,findings(bank.filter(row=>row.concept===item.id))])),
  },null,2))
})

it('independently verifies the new inverse and compound calculation answers',()=>{
  const values:Record<string,[number,string]> = {
    'stress-area-reverse':[6000/100,'mm²'],
    'strain-compression-length':[250*(1-800e-6),'mm'],
    'steam-quality-inverse':[(1700-500)/(2500-500),''],
    'refrigerator-heat-pump':[3+1,''],
    'hydro-depth-inverse':[30000/(1000*10),'m'],
    'pipe-total-loss':[1.2+2*3**2/(2*10),'m'],
    'pump-efficiency-reverse':[1.8/2.4*100,'%'],
  }
  for(const [id,[expected,unit]] of Object.entries(values)){
    const actual=bank.find(item=>item.id===id)!.answer
    expect(Number.parseFloat(actual)).toBeCloseTo(expected)
    expect(actual.replace(/^[\d.]+\s*/,'')).toBe(unit)
  }
})
