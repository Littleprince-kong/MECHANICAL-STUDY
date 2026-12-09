import { studyContent,units,type Question } from '../content'
import { isDue, type Progress } from '../store'
import { formulaFor, prerequisites, prompts, type Prompt } from './bank'
import { exerciseLevel, planLesson, stateKey, type Learning } from './engine'

export type Category='fresh'|'application'|'review'|'retry'
export type SessionQuestion=Prompt & {
  questionId:string; conceptIds:string[]; formulaIds:string[]; questionType:string; learningObjective:string;
  reasoningType:string; difficulty:number; problemFamilyId:string; templateId?:string;
  misconceptionTags:string[]; prerequisites:string[]; unit:string; subject:string; category:Category
}
const itemByConcept=new Map(studyContent.concepts.map(item=>[item.id,item]))
const unitById=new Map(units.map(item=>[item.id,item]))
const questions=new Map(studyContent.questions.map(item=>[item.id,item]))
const distinctApplication:Record<string,string> = {
  'apply-boundary-work':'signed-compression','apply-closed-first-law':'work-into-system',
  'apply-ideal-internal-energy':'signed-cooling','apply-specific-enthalpy':'inverse',
  'apply-refrigerator-cop':'energy-balance','apply-hydrostatic-force':'centroid-and-area',
  'apply-buoyancy-force':'floating-balance','apply-flow-area-ratio':'diameter-ratio',
  'apply-momentum-jet':'direction-reversal','apply-minor-loss':'combined',
  'apply-flow-pressure-coefficient':'dynamic-pressure','axial-strain-v2':'signed-compression',
  'axial-series-displacement':'combined-strain','axial-series-stiffness':'series-stiffness',
}
const sameNumeric=(item:Prompt)=> (item.numeric||item.skill==='calculation'||item.skill==='application') && !item.reasoningType && !distinctApplication[item.id]
export const bank:SessionQuestion[]=prompts.map(item=>{
  const source=questions.get(item.id)
  const formula=formulaFor(item.concept)
  const unit=itemByConcept.get(item.concept)!.unit
  const reasoning=item.reasoningType??distinctApplication[item.id]??(item.graph?'graph':item.skill==='calculation'||item.skill==='application'?'substitution':item.skill)
  const family=item.problemFamilyId??item.concept+'/'+reasoning
  return {...item,questionId:item.id,conceptIds:source?.conceptIds??[item.concept],formulaIds:source?.formulaIds??[formula.id],
    questionType:item.graph?'figure':item.numeric?'numeric':item.skill==='recall'?'formula':'choice',
    learningObjective:formula.title+' · '+reasoning,reasoningType:reasoning,
    difficulty:item.skill==='application'?3:item.skill==='calculation'||item.skill==='selection'?2:1,
    problemFamilyId:family,templateId:sameNumeric(item)?family:undefined,
    misconceptionTags:[...new Set(item.choices?.map(([,tag])=>tag).filter(Boolean)??[])],
    prerequisites:prerequisites[item.concept]??[],unit,subject:unitById.get(unit)!.subject,category:'fresh',
  }
})
const byId=new Map(bank.map(item=>[item.id,item]))
export const sessionPrompt=(id:string)=>byId.get(id)

type Candidate = {id:string;concept:string;family:string;reason:string;subject:string;difficulty:number;priority:number;category:Category}
function select<T extends Candidate>(pool:T[],limit:number,target:Partial<Record<Category,number>>={},concentrated=false,ordered=false) {
  const choices=[...new Map(pool.map(item=>[item.id,item])).values()]
  const result:T[]=[]
  const families=new Map<string,number>(), reasons=new Map<string,number>(), concepts=new Map<string,number>(),
    subjects=new Map<string,number>(), categories=new Map<Category,number>()
  const count=<K>(ranks:Map<K,number>,id:K)=>ranks.get(id)??0
  while(result.length<limit){
    const available=choices.filter(item=>item.family!==result.at(-1)?.family && (concentrated||count(families,item.family)<2))
    if(!available.length)break
    const score=(item:T)=>item.priority + (count(categories,item.category)<(target[item.category]??0)?38:0)
      -count(concepts,item.concept)*14-count(reasons,item.reason)*4-count(subjects,item.subject)*3
      -(ordered?item.difficulty*13:0)
    const next=available.reduce((best,item)=>score(item)>score(best)?item:best)
    result.push(next)
    choices.splice(choices.indexOf(next),1)
    for(const [map,id] of [[families,next.family],[reasons,next.reason],[concepts,next.concept],[subjects,next.subject]] as const)
      map.set(id,count(map,id)+1)
    categories.set(next.category,count(categories,next.category)+1)
  }
  return result
}
function weak(item:SessionQuestion,learning:Learning,progress:Progress,now:number) {
  const key=stateKey(item.concept,item.skill)
  return Boolean(progress.answers.get(item.id)?.unresolved || learning.seen.get(item.id)?.correct===false ||
    learning.errors.has(key) || isDue(learning.states.get(key)?.due??Infinity,now))
}
export function buildSession(learning:Learning,progress:Progress,requested:string,count:number,
  excluded:ReadonlySet<string>=new Set(),now=Date.now(),concentrated=false) {
  const base=planLesson(learning,progress,requested,now)
  if(base.mode==='diagnosis')return {...base, requestedCount:base.items.length,items:base.items.map(prompt=>byId.get(prompt.id)!)}
  const anchor=itemByConcept.get(base.id)!
  const scoped=Boolean(requested && requested!=='review')
  const recent=new Set(learning.recent.flat())
  const pool=bank.filter(item=>!excluded.has(item.id) && (!scoped||item.unit===anchor.unit)).map(item=>{
    const previous=learning.seen.get(item.id)
    const mastered=exerciseLevel(learning,item.concept)>=4
    const due=weak(item,learning,progress,now)
    const category:Category=due || previous ? 'review' : learning.dates.has(item.concept) && item.difficulty>1 ? 'application':'fresh'
    const priority=(previous?0:50)+(due?22:0)-(previous?.correct?20:0)-(recent.has(item.id)?32:0)
      -(mastered&&item.difficulty===1?18:0)+(item.unit===anchor.unit?15:0)
      +(item.concept===base.id?8:0)+(item.prerequisites.some(id=>!learning.dates.has(id))?-12:0)
      +(base.mode==='review'&&due?40:0)
    return {...item,concept:item.concept,family:item.problemFamilyId,reason:item.reasoningType,priority,category}
  })
  const review=Math.round(count*(requested==='review'?.55:base.phase==='exam'?.30:2/15))
  const application=Math.round(count*(base.phase==='exam'?.50:5/15))
  const selected=select(pool,count,{fresh:Math.max(0,count-review-application),review,application},concentrated,base.mode==='new')
  return {...base,items:selected,requestedCount:count}
}
export function retryCandidate(missed:SessionQuestion,queue:string[],promptsUsed:Set<string>) {
  return bank.filter(item=>item.concept===missed.concept && !queue.includes(item.id) && !promptsUsed.has(item.id) &&
      item.problemFamilyId!==missed.problemFamilyId)
    .sort((a,b)=>Number(b.skill===missed.skill)-Number(a.skill===missed.skill) ||
      Number(b.templateId===undefined)-Number(a.templateId===undefined))[0]
}
export function diversePractice(questions:Question[],count:number,learning:Learning,progress:Progress,focused=false) {
  const recent=new Set(learning.recent.flat())
  return select(questions.map(question=>{
    const mapped=byId.get(question.id)
    const previous=progress.answers.get(question.id)
    return {id:question.id,concept:question.conceptIds[0],family:mapped?.problemFamilyId??question.id,
      reason:mapped?.reasoningType??question.type,subject:mapped?.subject??'',difficulty:1,category:'fresh' as const,
      priority:(previous?0:40)-(recent.has(question.id)?30:0)+(previous?.unresolved?15:0),question}
  }),count,{},focused).map(item=>item.question)
}
export function variedOrder<T>(items:readonly T[],key:string) {
  const result=[...items]
  let state=2166136261
  for(const char of key)state=Math.imul(state^char.charCodeAt(0),16777619)
  for(let i=result.length-1;i>0;i--){
    state=Math.imul(state,1664525)+1013904223|0
    const j=(state>>>0)%(i+1)
    ;[result[i],result[j]]=[result[j],result[i]]
  }
  return result
}
