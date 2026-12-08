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
    session: z.uuid(), correct: z.boolean(), hinted: z.boolean(), diagnosis: z.boolean(), response:z.string().max(512).optional(), format:z.enum(['selection','slots','expression']).optional(), errorType: key.optional() }),
  base.extend({ kind: z.literal('lesson-complete'), key, session: z.uuid(),
    mode: z.enum(['new','review','practice','diagnosis']), questionIds:z.array(key).optional() }),
  base.extend({ kind:z.literal('session-size'),key,count:z.number().int().min(5).max(50),preset:z.enum(['5','15','30','custom']).optional() }),
  base.extend({ kind:z.literal('practice-set'),key,questionIds:z.array(key) }),
  base.extend({ kind: z.literal('concept'), key, done: z.boolean() }),
  base.extend({ kind: z.literal('favorite'), key, value: z.boolean() }),
  base.extend({ kind: z.literal('again'), key, value: z.boolean() }),
  base.extend({ kind: z.literal('formula'), key, rating: z.number().int().min(0).max(3) }),
  base.extend({ kind: z.literal('answer'), key, choice: z.number().int().min(0).max(3), correct: z.boolean() }),
  base.extend({ kind: z.literal('position'), key, page: z.enum(['concept','formula','problem']) }),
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
export const localDay = (at = Date.now()) => {
  const date = new Date(at)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2,'0')).join('-')
}
export function dayOffset(at: number, amount: number) {
  const date = new Date(at)
  date.setDate(date.getDate() + amount)
  return date.getTime()
}

export function project(events: StudyEvent[]) {
  const done = new Set<string>(), favorites = new Set<string>(), again = new Set<string>()
  const formulas = new Map<string, { level: number; due: number; rating: number }>()
  const answers = new Map<string, { attempts: number; correct: number; misses: number; lastMiss: number; due: number; unresolved: boolean }>()
  const activity = new Map<string, { concept: number; formula: number; problem: number; correct: number }>()
  const exams: Extract<StudyEvent, { kind: 'exam' }>[] = []
  let settings: z.infer<typeof preferences> = { ...defaults }
  let position: Extract<StudyEvent, { kind: 'position' }> | undefined
  let seconds = 0
  const interval = 86400000
  const sorted = [...events].sort((a,b) => a.at - b.at || a.id.localeCompare(b.id))
  const toggle = (set: Set<string>, key: string, value: boolean) => value ? set.add(key) : set.delete(key)
  for (const event of sorted) {
    const day = localDay(event.at)
    const count = activity.get(day) ?? { concept: 0, formula: 0, problem: 0, correct: 0 }
    switch (event.kind) {
      case 'concept':
        if (event.done && !done.has(event.key)) count.concept++
        toggle(done,event.key,event.done)
        break
      case 'favorite': toggle(favorites,event.key,event.value); break
      case 'again': toggle(again,event.key,event.value); break
      case 'formula': {
        count.formula++
        const previous = formulas.get(event.key)?.level ?? -1
        const level = [0, Math.max(0,previous - 1), previous + 1, previous + 2][event.rating]
        const bounded = Math.min(4,level)
        formulas.set(event.key,{ level: bounded, due: event.at + interval * [1,3,7,14,30][bounded], rating: event.rating })
        break
      }
      case 'answer': {
        count.problem++
        count.correct += Number(event.correct)
        const a = answers.get(event.key) ?? { attempts: 0, correct: 0, misses: 0, lastMiss: 0, due: 0, unresolved: false }
        a.attempts++
        a.correct += Number(event.correct)
        a.misses += Number(!event.correct)
        if (!event.correct) {
          a.lastMiss = event.at
          a.due = event.at + interval * Math.min(a.misses,3)
        }
        a.unresolved = !event.correct
        answers.set(event.key,a)
        break
      }
      case 'position': position = event; break
      case 'settings': settings = event.value; break
      case 'time': seconds += event.seconds; break
      case 'exam': exams.unshift(event); break
    }
    if (count.concept || count.formula || count.problem) activity.set(day,count)
  }
  return { done, favorites, again, formulas, answers, activity, settings, position, seconds, exams }
}
export type Progress = ReturnType<typeof project>
