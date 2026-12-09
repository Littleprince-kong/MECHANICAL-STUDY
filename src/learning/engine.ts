import { compareExpression } from '../math/expression'
import { localDay, dayOffset, isDue, skills, type Progress, type Skill, type StudyEvent } from '../store'
import { concepts, formulaFor, lessonGroup, lessonGroups, prerequisites, prompts, type Prompt } from './bank'
import rules from './rules.json' with { type:'json' }

export { rules }
const day = 86400000
export type Answer = Extract<StudyEvent,{ kind:'lesson-answer' }>
type Mode = 'new' | 'review' | 'practice'
type SkillState = { score: number; weight: number; correct: number; wrong: number; level: number; due: number; scheduled: number }
export const stateKey = (concept: string,skill: Skill) => concept + '/' + skill
export function learningState(events: StudyEvent[], now = Date.now()) {
  const states = new Map<string,SkillState>()
  const seen = new Map<string,Answer>()
  const lastArea = new Map<string,Answer>()
  const errors = new Map<string,Answer>()
  const firstByConcept = new Map<string,number[]>()
  const dates = new Map<string,number>()
  const completed = new Map<string,Extract<StudyEvent,{kind:'lesson-complete'}>>()
  const charts = { first:[0,0], delayed:[0,0], recall:[0,0], transfer:[0,0], repeated:[0,0] }
  const exposures:string[][]=[]
  const attempted=new Map<string,Set<string>>()
  let sessionSize=15
  let sessionPreset:'5'|'15'|'30'|'custom'='15'
  const planned = { new:0, review:0, practice:0 }
  const diagnose = (metric: number[],correct: boolean) => { metric[1]++; metric[0] += Number(correct) }
  const ordered = [...events].sort((a,b) => a.at - b.at || a.id.localeCompare(b.id))
  const questions=new Map(prompts.map(item=>[item.id,item]))
  for (const record of ordered) {
    const prompt=record.kind==='answer'?questions.get(record.key):undefined
    const item:StudyEvent=record.kind==='answer'&&prompt ? {
      ...record,kind:'lesson-answer',session:record.id,concept:prompt.concept,skill:prompt.skill,
      hinted:false,diagnosis:false,
    }:record
    if(item.kind==='session-size'){sessionSize=item.count;sessionPreset=item.preset??'custom'}
    if(item.kind==='practice-set') exposures.push(item.questionIds)
    if (item.kind === 'lesson-complete') {
      exposures.push(item.questionIds??[...(attempted.get(item.session)??[])])
      if(completed.has(item.session))continue
      completed.set(item.session,item)
      if (item.mode !== 'diagnosis' && item.at >= dayOffset(now,-7)) planned[item.mode]++
    }
    if (item.kind !== 'lesson-answer') continue
    const attemptedIds=attempted.get(item.session)??new Set<string>()
    if(attemptedIds.has(item.key))continue
    attemptedIds.add(item.key)
    attempted.set(item.session,attemptedIds)
    const previous = seen.get(item.key)
    const key = stateKey(item.concept,item.skill)
    const earlierArea = lastArea.get(key)
    const delayed = earlierArea && item.at - earlierArea.at >= rules.delayHours * 3600000
    const immediate = previous && (item.session === previous.session || item.at - previous.at < day)
    const freshTransfer = !previous && delayed && ['calculation','application','selection'].includes(item.skill)
    const weight = immediate ? rules.weights.sameDay : item.hinted ? rules.weights.hinted : delayed ? rules.weights.delayed : rules.weights.first
    if (!previous) {
      diagnose(charts.first,item.correct)
      const totals = firstByConcept.get(item.concept) ?? [0,0]
      diagnose(totals,item.correct)
      firstByConcept.set(item.concept,totals)
    }
    if (!item.hinted && !immediate && delayed) diagnose(charts.delayed,item.correct)
    if (!item.hinted && !immediate && item.skill === 'recall' && item.format !== 'selection' && item.format !== 'slots') diagnose(charts.recall,item.correct)
    if (!item.hinted && freshTransfer) diagnose(charts.transfer,item.correct)
    if (!item.hinted && !immediate && previous && !previous.correct) diagnose(charts.repeated,item.correct)
    const state = states.get(key) ?? { score:0,weight:0,correct:0,wrong:0,level:-1,due:Infinity,scheduled:0 }
    state.score += Number(item.correct) * weight
    state.weight += weight
    state.correct += Number(item.correct)
    state.wrong += Number(!item.correct)
    if (!item.correct) errors.set(key,item)
    else if (!item.hinted && !immediate) errors.delete(key)
    if (!item.correct || (!immediate && !item.hinted && (state.level < 0 || item.at >= state.due)) || state.level < 0) {
      state.level = !item.correct ? 0 : Math.min(rules.intervalDays.length-1,state.level + 1)
      state.due = item.at + day * rules.intervalDays[state.level]
      state.scheduled = item.at
    }
    states.set(key,state)
    seen.set(item.key,item)
    if (!immediate) lastArea.set(key,item)
    dates.set(item.concept,item.at)
  }
  const lessons = [...completed.values()]
  const activeDays = new Set(lessons.filter(item=>item.mode!=='diagnosis').map(item => localDay(item.at)))
  const today = lessons.filter(item => item.mode!=='diagnosis' && localDay(item.at) === localDay(now)).length
  const week = Array.from({length:7},(_,i) => localDay(dayOffset(now,-i))).filter(date => activeDays.has(date)).length
  return { sessionSize,sessionPreset,recent:exposures.slice(-3),states,seen,lastArea,errors,firstByConcept,dates,lessons,today,week,charts,planned }
}
export type Learning = ReturnType<typeof learningState>
export function mastery(state: Learning,concept: string,skill: Skill) {
  const item = state.states.get(stateKey(concept,skill))
  return item?.weight ? item.score / item.weight : undefined
}
export function dueCount(state: Learning,now = Date.now()) {
  return [...state.states.values()].filter(item => isDue(item.due,now)).length
}

export function dueLessons(state:Learning,now=Date.now()) {
  return concepts.filter(item=>skills.some(skill=>isDue(state.states.get(stateKey(item.id,skill))?.due??Infinity,now)))
}
export function planLesson(state: Learning,progress: Progress,requested: string,now = Date.now()) {
  const due = (id: string) => skills.filter(skill => isDue(state.states.get(stateKey(id,skill))?.due??Infinity,now))
  const qualified = (id: string) => skills.some(skill =>
    (state.states.get(stateKey(id,skill))?.weight ?? 0) >= 1 &&
    (mastery(state,id,skill) ?? 0) >= rules.prerequisiteThreshold)
  const ready = (id: string) => prerequisites[id].every(qualified)
  const weak = (id: string) => skills.filter(skill => state.errors.has(stateKey(id,skill))).length
  const legacyWeak = (id: string) => concepts.find(item => item.id === id)!.questionIds.some(key => progress.answers.get(key)?.unresolved)
  const daysLeft = progress.settings.date ? Math.ceil((Date.parse(progress.settings.date + 'T00:00:00+09:00') - now) / day) : Infinity
  const phase = daysLeft >= 0 && daysLeft <= rules.nearExamDays ? 'exam' :
    state.dates.size / concepts.length >= rules.middleProgress ? 'middle' : 'early'
  const fallback = concepts[0].id
  const previous = progress.position?.key
  const last = state.lessons.at(-1)?.key ?? prompts.find(item => item.id === previous)?.concept ?? previous
  const candidates = concepts.flatMap(({id}) => {
    const studied = state.dates.has(id)
    const overdue = due(id)
    const age = Math.max(0,...overdue.map(skill => (now - state.states.get(stateKey(id,skill))!.due) / day))
    const eligible: Mode[] = studied ? ['review','practice'] : ['new']
    return eligible.map(mode => ({
      id, mode, score: rules.mix[phase][mode] - state.planned[mode] / Math.max(1,Object.values(state.planned).reduce((a,b) => a+b,0)) * 35 +
        (mode === 'review' ? overdue.length * 35 + Math.min(20,age) + weak(id) * 18 : 0) +
        (legacyWeak(id) ? 12 : 0) + (progress.done.has(id) && studied ? 4 : 0) + (!studied && !ready(id) ? -95 : 0) +
        (id === last && studied && overdue.length === 0 ? -18 : 0) +
        (!studied && (last === id || last === 'f-' + id) ? 8 : 0) +
        (mode === 'practice' && !qualified(id) ? -45 : 0),
    }))
  }).sort((a,b) => b.score - a.score)
  const automatic = requested === '' || requested === 'review'
  const recommended = (requested === 'review' ? candidates.find(item => item.mode === 'review') : candidates[0]) ?? candidates[0]
  const diagnostic = requested === 'diagnosis' || Object.keys(lessonGroups).some(group => requested === 'diagnosis-'+group)
  const diagnosisGroup = requested === 'diagnosis' ? 'structure' : requested.slice(10)
  const mode: Mode | 'diagnosis' = diagnostic ? 'diagnosis' : automatic ? recommended.mode : state.dates.has(requested) ? 'practice' : 'new'
  const id = automatic ? recommended.id : Object.hasOwn(prerequisites,requested) ? requested : fallback
  const available = (concept: string) => prompts.filter(item => item.concept === concept)
  const byPriority = (a: Prompt,b: Prompt) => {
    const rank = (item: Prompt) => Number(due(item.concept).includes(item.skill)) * 100 +
      Number(state.errors.has(stateKey(item.concept,item.skill))) * 25 + Number(!state.seen.has(item.id)) * 12 + Number(Boolean(item.numeric && !item.guided)) * 2
    return rank(b) - rank(a) || (state.seen.get(a.id)?.at ?? 0) - (state.seen.get(b.id)?.at ?? 0)
  }
  let items: Prompt[]
  if (mode === 'diagnosis') {
    items = concepts.filter(concept => lessonGroup(concept.id) === diagnosisGroup).flatMap(concept => available(concept.id).filter(item => ['concept','selection'].includes(item.skill)).slice(0,1)).slice(0,5)
  } else if (mode === 'new') {
    items = [
      available(id).find(item => item.skill === 'concept' || item.skill === 'selection'),
      available(id).find(item => item.skill === 'recall'),
      available(id).find(item => item.numeric) ?? available(id).find(item => item.skill === 'calculation'),
    ].filter((item): item is Prompt => Boolean(item))
  } else {
    const pool = available(id).sort(byPriority)
    const other = concepts.filter(item => item.id !== id && ready(item.id) && state.dates.has(item.id) &&
      qualified(item.id))
      .flatMap(item => available(item.id)).sort(byPriority)
      .find(item => ['selection','calculation','application'].includes(item.skill))
    const chosen: Prompt[] = []
    for (const item of pool) {
      if (!chosen.some(existing => existing.skill === item.skill)) chosen.push(item)
      if (chosen.length === 3) break
    }
    items = other ? [...chosen.slice(0,2),other] : chosen
    if (mode==='practice' && exerciseLevel(state,id)===5) {
      const independent=pool.find(item=>item.skill==='application'&&!item.guided)
      if(independent && !items.includes(independent)) items=[...items.slice(0,2),independent]
    }
  }
  const reason = mode === 'diagnosis' ? '선택한 영역의 검증된 기초 문항으로 시작점을 확인합니다.' :
    mode === 'review' && due(id).length ? '복습 기한이 지난 기술을 먼저 연습합니다.' :
    weak(id) || legacyWeak(id) ? '최근 오답과 연결된 기술을 다시 확인합니다.' :
    mode === 'new' ? '아직 독립 응답이 적은 개념입니다. 예제를 읽고 인출과 계산을 연습합니다.' :
    phase === 'exam' ? '시험일이 가까워 검증된 계산·적용 문제 비중을 높였습니다.' :
    '이미 접한 개념을 힌트 없이 다시 적용합니다.'
  return { id, mode, items, reason, phase }
}
export type Plan = ReturnType<typeof planLesson>

export function checkAnswer(prompt: Prompt, input: string) {
  if (prompt.numeric) {
    const raw = input.normalize('NFKC').trim().replace('−','-')
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) && Math.abs(Number(raw) - Number(prompt.answer)) < 1e-8
  }
  if (prompt.choices) return input === prompt.answer
  return formulaVerdict(prompt,input) === 'correct'
}
export function formulaVerdict(prompt:Prompt,input:string) {
  const formula=formulaFor(prompt.concept)
  return compareExpression(input,prompt.answer,formula)
}
export function exerciseLevel(state:Learning,concept:string) {
  const recall=state.states.get(stateKey(concept,'recall'))
  if (!recall || recall.weight<1 || recall.score/recall.weight<.5) return 1
  if (recall.level<1) return 2
  if (recall.level<2 || recall.score/recall.weight<.7) return 3
  if (recall.level<3) return 4
  return 5
}
