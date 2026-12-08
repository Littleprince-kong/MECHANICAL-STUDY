import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import katex from 'katex'
import { content, difficultyLabel, studyContent, units } from './content'
import { diversityPrompts } from './learning/diversity-bank'
import { expansion } from './units/heat-fluids'
import { topics } from './topics'
import { add, backup, db, guest, legacyScopes, recoverScope, project, receive, studyRecords, type StudyEvent } from './store'

beforeEach(async () => db.records.clear())

describe('curriculum', () => {
  it('meets seed counts with unique IDs, valid links and renderable formulas', () => {
    const tables = [content.subjects, units, content.concepts, content.formulas, content.questions, content.diagrams, content.sources]
    expect([content.concepts.length,content.formulas.length,content.questions.length,content.diagrams.length]).toEqual([23+expansion.length,23+expansion.length,46+3*expansion.length+diversityPrompts.length,19])
    for (const table of tables) expect(new Set(table.map(item => item.id)).size).toBe(table.length)
    for (const concept of content.concepts) {
      expect(units.some(unit => unit.id === concept.unit)).toBe(true)
      expect(content.sources.some(source => source.id === concept.source)).toBe(true)
      if (concept.diagram) expect(content.diagrams.some(item => item.id === concept.diagram)).toBe(true)
      for (const id of concept.formulaIds) {
        const formula = content.formulas.find(item => item.id === id)!
        expect(formula.conceptIds).toContain(concept.id)
        expect(() => katex.renderToString(formula.latex,{ throwOnError:true })).not.toThrow()
      }
      for (const id of concept.questionIds) {
        const question = content.questions.find(item => item.id === id)!
        expect(question.conceptIds).toContain(concept.id)
        expect(new Set(question.choices).size).toBe(4)
        for (const formulaId of concept.formulaIds) expect(question.formulaIds).toContain(formulaId)
      }
    }
  })
  it('preserves all seed IDs and exposes linked, verified material', () => {
    for (const item of topics) {
      expect(content.concepts.some(card => card.id === item.id)).toBe(true)
      expect(content.formulas.some(card => card.id === 'f-' + item.id)).toBe(true)
      expect(content.questions.filter(card => ['c-' + item.id,'n-' + item.id].includes(card.id))).toHaveLength(2)
    }
    expect([studyContent.concepts.length,studyContent.formulas.length,studyContent.questions.length]).toEqual([19+expansion.length,19+expansion.length,38+3*expansion.length+diversityPrompts.length])
    for (const question of studyContent.questions) {
      expect(question.status).toBe('verified')
      for (const key of question.formulaIds) expect(studyContent.formulas.some(item => item.id === key)).toBe(true)
      for (const key of question.conceptIds)
        expect(studyContent.concepts.some(item => item.id === key && item.questionIds.includes(question.id))).toBe(true)
    }
    expect(studyContent.questions.filter(item => item.unit === 'axial' && !item.conceptIds.includes('thermal-stress') && !diversityPrompts.some(prompt=>prompt.id===item.id)).map(item => difficultyLabel(item.difficulty)).sort()).toEqual(
      ['기초','기초','기초','심화','심화','심화','일반','일반','일반','일반'])
  })
  it('matches calculated answers and units across the initial question bank', () => {
    const expected: Record<string,number> = {
      clearance:20.03 - 20.01, gear:60/20, torque:40*.25, 'shaft-power':10*20, ballscrew:5*120,
      density:8/.001, modulus:200/.001/1000, elongation:100*(60-50)/50, 'cut-speed':Math.round(Math.PI*100*1000/1000),
      rolling:100*(10-8)/10, equilibrium:80*1/4, 'normal-stress':1000/20, extension:1000*1000/(100*200000),
      bending:2000*5/1000, torsion:3000*10/3000, gas:287*300, heat:2*4.2*10, conduction:2*1*10/.2,
      continuity:.02*3, bernoulli:5+2+3,
    }
    for (const topic of topics) {
      const question = content.questions.find(item => item.id === 'n-' + topic.id)!
      const [result,...unit] = question.choices[question.correct].split(' ')
      expect(Number(result)).toBeCloseTo(expected[topic.id],8)
      expect(unit.join(' ')).toBe(topic.unitLabel)
    }
  })
})

describe('local-first records', () => {
  it('recovers old on-device account records and restores backups idempotently', async () => {
    await add('account-a',{ kind:'answer',key:'n-torque',choice:1,correct:false })
    const original = await studyRecords('account-a')
    expect(await studyRecords(guest)).toEqual([])
    expect(await legacyScopes()).toEqual([['account-a',1]])
    await Promise.all([recoverScope('account-a'),recoverScope('account-a')])
    const restored = backup.parse(JSON.parse(JSON.stringify({ version:1,events:original })))
    await receive(guest,restored.events)
    expect(await studyRecords(guest)).toEqual(original)
    expect(await studyRecords('account-a')).toEqual(original)
    expect(await legacyScopes()).toEqual([])
  })

  it('keeps review intervals deterministic and bounded after repeated recall and lapses', () => {
    const hour = 3600000
    const day = hour * 24
    const at = new Date('2026-11-29T13:00:00Z').getTime()
    const sequence = [2,2,2,2,2,3,1,0]
    const expected = [1,3,7,14,30,30,14,1]
    const all: StudyEvent[] = []
    sequence.forEach((rating,index) => {
      const instant = at + index * day
      all.push({ id: crypto.randomUUID(),kind:'formula',key:'f-axial-strain',at:instant,rating })
      expect(project(all).formulas.get('f-axial-strain')).toMatchObject({
        rating, due:instant + expected[index] * day,
      })
    })
    const untouched = project([{ id:crypto.randomUUID(),kind:'formula',key:'f-normal-stress',at,rating:3 }])
    expect(untouched.formulas.get('f-normal-stress')?.due).toBe(at + 3 * day)
  })
  it('combines offline answer events and resolves state consistently across arrival orders', async () => {
    const at = new Date(2026,10,27,12).getTime()
    const events: StudyEvent[] = [
      { id:crypto.randomUUID(),at,kind:'answer',key:'n-torque',choice:1,correct:false },
      { id:crypto.randomUUID(),at:at+1,kind:'answer',key:'n-torque',choice:0,correct:true },
      { id:crypto.randomUUID(),at,kind:'favorite',key:'torque',value:true },
      { id:crypto.randomUUID(),at:at+1,kind:'favorite',key:'torque',value:false },
      { id:crypto.randomUUID(),at,kind:'formula',key:'f-torque',rating:0 },
      { id:crypto.randomUUID(),at:at+1,kind:'formula',key:'f-torque',rating:3 },
    ]
    const a = project(events), b = project([...events].reverse())
    expect(a).toEqual(b)
    expect(a.answers.get('n-torque')).toMatchObject({ attempts:2,correct:1,misses:1,unresolved:false })
    expect(a.favorites.has('torque')).toBe(false)
    expect(a.formulas.get('f-torque')).toMatchObject({ rating:3,due:at + 1 + 7 * 86400000 })
  })
})
