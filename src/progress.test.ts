import { expect,it } from 'vitest'
import { backup, isDue, localDay, project, type StudyEvent } from './store'
import { dueLessons, learningState, stateKey } from './learning/engine'

const time=Date.parse('2026-12-09T00:00:00+09:00')
let sequence=0
const id=()=>('00000000-0000-4000-8000-'+String(++sequence).padStart(12,'0'))
function entry<T extends Record<string,unknown>>(value:T,at=time):StudyEvent{
  return backup.parse({version:1,events:[{id:id(),at,...value}]}).events[0]
}
it('projects previous-version records from every learning mode without double counting at Seoul midnight',()=>{
  const session=id()
  const first=entry({kind:'lesson-answer',session,key:'recall-gas',concept:'gas',skill:'recall',correct:true,hinted:false,diagnosis:false},time-1)
  const error=entry({kind:'lesson-answer',session,key:'calc-hydrostatic-pressure',concept:'hydrostatic-pressure',skill:'calculation',correct:false,hinted:false,diagnosis:false})
  const duplicate={...error,id:id()}
  const data=[
    first,first,
    entry({kind:'formula',key:'f-gas',rating:3},time-1),
    entry({kind:'concept',key:'normal-stress',done:true}),
    entry({kind:'concept',key:'normal-stress',done:false}),
    entry({kind:'concept',key:'normal-stress',done:true}),
    entry({kind:'time',key:'study',seconds:60}),
    entry({kind:'answer',key:'n-gas',choice:1,correct:true}),
    error,duplicate,
    entry({kind:'lesson-complete',key:'gas',session,mode:'new'}),
  ]
  let progress=project(data,time)
  expect(localDay(time-1)).toBe('2026-12-08')
  expect(localDay(time)).toBe('2026-12-09')
  expect(progress.activity.get('2026-12-08')).toEqual({concept:0,formula:1,problem:1,correct:1,total:1})
  expect(progress.activity.get('2026-12-09')).toEqual({concept:1,formula:0,problem:2,correct:1,total:4})
  expect([...progress.completedLessons]).toEqual(['gas'])
  expect(progress.position).toMatchObject({key:'gas',page:'lesson'})
  expect(progress.streak).toBe(2)
  expect(progress.seconds).toBe(60)
  expect(progress.answers.get('calc-hydrostatic-pressure')).toMatchObject({attempts:1,misses:1,unresolved:true})
  expect(isDue(progress.answers.get('calc-hydrostatic-pressure')!.due,time)).toBe(false)
  expect(isDue(progress.answers.get('calc-hydrostatic-pressure')!.due,time+86400000)).toBe(true)
  expect(dueLessons(learningState(data,time+86400000),time+86400000)).toContainEqual(expect.objectContaining({id:'hydrostatic-pressure'}))
  expect(learningState(data,time).states.get(stateKey('gas','calculation'))?.correct).toBe(1)
  progress=project([...data,entry({kind:'lesson-answer',session:id(),key:error.key,concept:'hydrostatic-pressure',
    skill:'calculation',correct:true,hinted:false,diagnosis:false},time+1000)],time+1000)
  expect(progress.answers.get(error.key)).toMatchObject({attempts:2,misses:1,unresolved:false})
})
it('does not count a view, timer, favorite or aborted setup as effective daily learning',()=>{
  const data=[entry({kind:'position',key:'gas',page:'concept'}),entry({kind:'time',key:'study',seconds:15}),
    entry({kind:'favorite',key:'gas',value:true}),entry({kind:'practice-set',key:'test',questionIds:['n-gas']})]
  expect(project(data,time).activity.size).toBe(0)
  expect(project(data,time).streak).toBe(0)
  expect(project(data,time).seconds).toBe(15)
})
