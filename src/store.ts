import Dexie, { type EntityTable } from 'dexie'
import { z } from 'zod'

const base = z.object({ id: z.uuid(), at: z.number().int().nonnegative() })
const key = z.string().min(1)
export const preferences = z.object({
  date: z.union([z.iso.date(), z.literal('')]), theme: z.enum(['system','light','dark']),
  concept: z.number().int().min(1).max(100), formula: z.number().int().min(1).max(100), problem: z.number().int().min(1).max(100),
})
export const defaults = { date: '', theme: 'system', concept: 10, formula: 10, problem: 10 } as const
export const skills = ['concept','recall','units','selection','calculation','application'] as const
export type Skill = typeof skills[number]
export const eventSchema = z.discriminatedUnion('kind', [
  base.extend({ kind: z.literal('lesson-answer'), key, concept: key, skill: z.enum(skills),
    session: z.uuid(), lessonKey:key.optional(), formulaId:key.optional(), formulaShown:z.boolean().optional(), hintUsed:z.boolean().optional(), correct: z.boolean(), hinted: z.boolean(), diagnosis: z.boolean(), response:z.string().max(512).optional(), format:z.enum(['selection','slots','expression']).optional(), errorType: key.optional() }),
  base.extend({ kind: z.literal('lesson-complete'), key, session: z.uuid(),
    mode: z.enum(['new','review','practice','diagnosis']), questionIds:z.array(key).optional() }),
  base.extend({ kind:z.literal('session-size'),key,count:z.number().int().min(5).max(50),preset:z.enum(['5','15','30','custom']).optional() }),
  base.extend({ kind:z.literal('practice-set'),key,questionIds:z.array(key) }),
  base.extend({ kind: z.literal('concept'), key, done: z.boolean() }),
  base.extend({ kind: z.literal('favorite'), key, value: z.boolean() }),
  base.extend({ kind: z.literal('again'), key, value: z.boolean() }),
  base.extend({ kind: z.literal('formula'), key, rating: z.number().int().min(0).max(3) }),
  base.extend({ kind: z.literal('answer'), key, choice: z.number().int().min(0).max(3), correct: z.boolean() }),
  base.extend({ kind: z.literal('position'), key, page: z.enum(['concept','formula','problem','lesson']) }),
  base.extend({ kind: z.literal('settings'), key, value: preferences }),
  base.extend({ kind: z.literal('time'), key, seconds: z.number().int().positive().max(90) }),
  base.extend({ kind: z.literal('exam'), key, choices: z.record(z.string(), z.number().int().min(0).max(3)), questions: z.array(key) }),
])
export type StudyEvent = z.infer<typeof eventSchema>
type NewEvent<T = StudyEvent> = T extends StudyEvent ? Omit<T, 'id' | 'at'> : never
interface RecordRow { uid: string; scope: string; event: StudyEvent; pending: 0 | 1 }
const db = new Dexie('mechanical-study') as Dexie & { records: EntityTable<RecordRow, 'uid'>; drafts:EntityTable<{key:string;value:unknown},'key'> }
db.version(1).stores({ records: '&uid, scope' })
db.version(2).stores({ records: '&uid, scope, [scope+pending]' }).upgrade(tx =>
  tx.table('records').toCollection().modify({ pending: 1 }))
db.version(3).stores({ drafts:'&key' })
export { db }
export const guest = 'guest'
const uid = (scope: string, id: string) => scope + ':' + id
const row = (scope: string, event: StudyEvent, pending: 0 | 1): RecordRow =>
  ({ uid: uid(scope, event.id), scope, event, pending })

const pendingWrites = new Set<Promise<unknown>>()
export function trackStudyWrite<T>(write:Promise<T>) {
  pendingWrites.add(write)
  const clear=()=>{pendingWrites.delete(write)}
  void write.then(clear,clear)
  return write
}
let updateCheckpoint:(()=>Promise<void>)|undefined
export function registerUpdateCheckpoint(checkpoint:()=>Promise<void>) {
  updateCheckpoint=checkpoint
  return ()=>{if(updateCheckpoint===checkpoint)updateCheckpoint=undefined}
}
export async function prepareStudyUpdate() {
  if(updateCheckpoint)await updateCheckpoint()
  while(pendingWrites.size)await Promise.all([...pendingWrites])
}
export async function add(scope: string, ...items: NewEvent[]) {
  const at = Date.now()
  const events = items.map(item => eventSchema.parse({ ...item, id: crypto.randomUUID(), at }))
  await trackStudyWrite(db.records.bulkAdd(events.map(event => row(scope,event,1))))
}

export const studyRecords = async (scope: string) =>
  (await db.records.where('scope').equals(scope).toArray()).map(row => row.event)
export async function legacyScopes() {
  const rows = await db.records.toArray()
  const local = new Set(rows.filter(item => item.scope === guest).map(item => item.event.id))
  const groups = new Map<string,number>()
  for (const item of rows) {
    if (item.scope !== guest && !local.has(item.event.id))
      groups.set(item.scope,(groups.get(item.scope) ?? 0) + 1)
  }
  return [...groups.entries()]
}
export async function recoverScope(scope: string) {
  await receive(guest,await studyRecords(scope))
}

export async function receive(scope: string, events: StudyEvent[], pending: 0 | 1 = 0) {
  await trackStudyWrite(db.transaction('rw', db.records, async () => {
    const rows = events.map(event => row(scope,event,pending))
    const existing = await db.records.bulkGet(rows.map(item => item.uid))
    const seen = new Set(existing.flatMap(item => item ? [item.uid] : []))
    const unique = rows.filter(item => {
      if (seen.has(item.uid)) return false
      seen.add(item.uid)
      return true
    })
    if (unique.length) await db.records.bulkAdd(unique)
  }))
}

export const backup = z.object({ version: z.literal(1), events: z.array(eventSchema) })
const seoulDate = new Intl.DateTimeFormat('en-CA',{
  timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',
})
export function localDay(at = Date.now()) {
  const parts=seoulDate.formatToParts(at)
  return ['year','month','day'].map(type=>parts.find(part=>part.type===type)!.value).join('-')
}
export function dayOffset(at:number,amount:number) {
  return at+amount*86400000
}
export function isDue(at:number,now=Date.now()) {
  return Number.isFinite(at) && localDay(at)<=localDay(now)
}

export function project(events: StudyEvent[],now=Date.now()) {
  const done=new Set<string>(),favorites=new Set<string>(),again=new Set<string>(),completedLessons=new Set<string>()
  const formulas=new Map<string,{level:number;due:number;rating:number;source:'card'|'lesson'}>()
  const answers=new Map<string,{attempts:number;correct:number;misses:number;lastMiss:number;due:number;unresolved:boolean;concept?:string}>()
  const activity=new Map<string,{concept:number;formula:number;problem:number;correct:number;total:number}>()
  const distinctDays=new Map<string,Set<string>>()
  const submitted=new Set<string>(), completedSessions=new Set<string>(),eventIds=new Set<string>()
  const exams:Extract<StudyEvent,{kind:'exam'}>[]=[]
  let settings:z.infer<typeof preferences>={...defaults}
  let position:Extract<StudyEvent,{kind:'position'}>|undefined
  let seconds=0
  const sorted=[...events].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))
  const toggle=(set:Set<string>,key:string,value:boolean)=>value?set.add(key):set.delete(key)

  for(const event of sorted){
    if(eventIds.has(event.id))continue
    eventIds.add(event.id)
    const day=localDay(event.at)
    const count=activity.get(day)??{concept:0,formula:0,problem:0,correct:0,total:0}
    const distinct=distinctDays.get(day)??new Set<string>()
    let active=false
    const credit=(area:'concept'|'formula',key:string)=>{
      const id=area+'/'+key
      if(distinct.has(id))return
      distinct.add(id)
      distinctDays.set(day,distinct)
      count[area]++
      active=true
    }
    const evaluateFormula=(key:string,rating:number,source:'card'|'lesson')=>{
      credit('formula',key)
      const previous=formulas.get(key)?.level??-1
      const level=Math.min(4,[0,Math.max(0,previous-1),previous+1,previous+2][rating])
      formulas.set(key,{level,due:dayOffset(event.at,[1,3,7,14,30][level]),rating,source})
    }
    const answer=(correct:boolean,unassisted=true,concept?:string)=>{
      count.problem++
      count.correct+=Number(correct)
      const state=answers.get(event.key)??{attempts:0,correct:0,misses:0,lastMiss:0,due:0,unresolved:false,concept}
      state.concept??=concept
      state.attempts++
      state.correct+=Number(correct)
      if(!correct){
        state.misses++
        state.lastMiss=event.at
        state.due=dayOffset(event.at,Math.min(state.misses,3))
        state.unresolved=true
      }else if(unassisted){state.unresolved=false}
      answers.set(event.key,state)
      active=true
    }
    switch(event.kind){
      case 'concept':
        if(event.done && !done.has(event.key))credit('concept',event.key)
        toggle(done,event.key,event.done)
        break
      case 'favorite':toggle(favorites,event.key,event.value);break
      case 'again':toggle(again,event.key,event.value);break
      case 'formula':evaluateFormula(event.key,event.rating,'card');break
      case 'answer':answer(event.correct);break
      case 'lesson-answer': {
        const attempt=event.session+'/'+event.key
        if(submitted.has(attempt))break
        submitted.add(attempt)
        answer(event.correct,!event.hinted,event.concept)
        if(event.skill==='recall'&&!event.diagnosis)
          evaluateFormula(event.formulaId??'f-'+event.concept,event.correct?(event.hinted?1:2):0,'lesson')
        position={kind:'position',id:event.id,at:event.at,key:event.lessonKey??event.concept,page:'lesson'}
        break
      }
      case 'lesson-complete':
        if(completedSessions.has(event.session)||event.mode==='diagnosis')break
        completedSessions.add(event.session)
        completedLessons.add(event.key)
        position={kind:'position',id:event.id,at:event.at,key:event.key,page:'lesson'}
        active=true
        break
      case 'position':position=event;break
      case 'settings':settings=event.value;break
      case 'time':seconds+=event.seconds;break
      case 'exam':exams.unshift(event);break
    }
    if(active){
      count.total++
      activity.set(day,count)
    }
  }
  let streak=0
  const start=activity.has(localDay(now))?0:1
  while(activity.has(localDay(dayOffset(now,-streak-start))))streak++
  return {done,favorites,again,completedLessons,formulas,answers,activity,settings,position,seconds,exams,streak}
}
export type Progress = ReturnType<typeof project>
