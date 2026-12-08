import { diversityPrompts } from './learning/diversity-bank'
import { z } from 'zod'
import { sources, subjects, topics } from './topics'
import axial from './units/axial.json' with { type:'json' }
import { expansion, expansionSources, illustrations, seedReferences } from './units/heat-fluids'

const axialSource = {
  id: 'openstax-up1-12-3', title: 'OpenStax University Physics Vol. 1 §12.3 · Stress, Strain, and Elastic Modulus',
  url: 'https://github.com/openstax/osbooks-university-physics-bundle/blob/2300d5b8ca2571dacc6ec25ebef56ba8d49000a2/modules/m58342/index.cnxml#L194-L211',
}
const verifiedAxial = new Set(['normal-stress','extension'])
const practiceFoundations = new Set(['clearance','gear','shaft-power','ballscrew','density','modulus','elongation','cut-speed','rolling'])
const seedStatus = (id: string) => verifiedAxial.has(id) || id in seedReferences || practiceFoundations.has(id) ? 'verified' : 'review'
const seedSource = (topic: { id: string; source: string }) => verifiedAxial.has(topic.id) ? axialSource.id : seedReferences[topic.id] ?? topic.source

const id = z.string().min(1)
const strings = z.array(id)
const base = z.object({ id, title: id, unit: id, source: id, status: z.enum(['review','verified']) })
const concept = base.extend({
  definition: id, simple: id, principle: id, condition: id, application: id, caution: id, confusion: id,
  formulaIds: strings, questionIds: strings, diagram: id.optional(),
})
const formula = base.extend({
  latex: id, lhs: id, rhs: id, symbols: id, condition: id, example: id, tip: id,
  canonicalExpression: id.optional(), acceptedExpressions: strings.optional(),
  symbolAliases: z.record(id,id).optional(), requiredTokens: strings.optional(), distractorTokens: strings.optional(),
  inputType: z.enum(['expression','selection','slots']).optional(),
  formulaSlots: z.object({ numerator:id,denominator:id }).optional(), difficulty: z.number().int().min(1).max(5).optional(),
  conceptIds: strings, application: id.optional(), units: id.optional(),
})
const question = base.extend({
  prompt: id, choices: z.tuple([id,id,id,id]), correct: z.number().int().min(0).max(3),
  explanation: id, steps: id, conversion: id, trap: id,
  type: z.enum(['concept','calculation']), mental: z.boolean(), difficulty: z.enum(['기초','보통','일반','심화']),
  conceptIds: strings, formulaIds: strings,
})
const unitSchema = z.object({ id, title: id })
const schema = z.object({
  subjects: z.array(unitSchema.extend({ chapters: z.array(unitSchema.extend({ units: z.array(unitSchema) })) })),
  sources: z.array(unitSchema.extend({ url: z.url().optional() })),
  diagrams: z.array(unitSchema.extend({ shapes: strings })),
  concepts: z.array(concept), formulas: z.array(formula), questions: z.array(question),
})
export type Question = z.infer<typeof question>
export type Formula = z.infer<typeof formula>
export type Concept = z.infer<typeof concept>

export const diagrams = [
  { id: 'fit', title: '구멍과 축의 단면', shapes: ['M92 55a45 45 0 1 0 .1 0z','M92 68a32 32 0 1 0 .1 0z','M125 100h49','M170 96l4 4-4 4'] },
  { id: 'gears', title: '외접 기어의 피치원', shapes: ['M72 58a27 27 0 1 0 .1 0z','M134 50a35 35 0 1 0 .1 0z','M72 80v10m-5-5h10M134 80v10m-5-5h10'] },
  { id: 'torque', title: '레버와 수직 하중', shapes: ['M49 84h108','M49 84l-12 20h24z','M153 45v36m-6-7 6 7 6-7','M55 115h91m-85-4-6 4 6 4m79-8 6 4-6 4'] },
  { id: 'screw', title: '나사의 리드와 이송 방향', shapes: ['M30 72h132m-132 18h132','M40 73l10 17m8-17 10 17m8-17 10 17m8-17 10 17m8-17 10 17m8-17 10 17','M65 49h59m-6-5 6 5-6 5'] },
  { id: 'stress', title: '선형 탄성 응력–변형률', shapes: ['M46 37v76h122','M48 110l70-56q18-14 34 2','M84 81v32m-38-32h38'] },
  { id: 'lathe', title: '원통 선삭의 공구 위치', shapes: ['M46 60h90v46H46z','M46 60q-24 23 0 46m90-46q24 23 0 46','M112 109l11 21h-22z','M58 47q36-22 70-3m-7-7 7 7-9 4'] },
  { id: 'rolling', title: '롤 사이에서 얇아지는 판재', shapes: ['M99 24a23 23 0 1 0 .1 0z','M99 86a23 23 0 1 0 .1 0z','M27 63h49l45 6h48m-142 14h49l45-6h48'] },
  { id: 'beam', title: '집중하중과 단순 지지 보', shapes: ['M34 91h138','M45 92l-10 17h20zM162 92l-10 17h20z','M80 37v48m-5-7 5 7 5-7','M45 125h117'] },
  { id: 'axial', title: '봉에 작용하는 인장하중', shapes: ['M58 66h84v29H58z','M58 80H27m6-6-6 6 6 6m109-6h31m-6-6 6 6-6 6'] },
  { id: 'bending', title: '굽힘 단면과 중립축', shapes: ['M65 40h61v79H65z','M53 79h86','M143 40l36 39-36 40m0-79v79'] },
  { id: 'torsion', title: '원형축과 토크', shapes: ['M55 59h82m-82 44h82','M55 59c-17 0-17 44 0 44s17-44 0-44zM137 59c17 0 17 44 0 44','M143 44q31 6 28 33m-6-8 6 8 6-8'] },
  { id: 'wall', title: '온도차에 의한 평판 열전도', shapes: ['M63 39v82m65-82v82','M63 55l65 45','M43 132h109m-7-5 7 5-7 5'] },
  { id: 'pipe', title: '단면과 평균 유속', shapes: ['M26 51h59l45 17h44M26 108h59l45-17h44','M33 79h129m-7-5 7 5-7 5','M74 51v57m69-40v23'] },
]
const concepts = topics.map(topic => ({
  ...topic, source: seedSource(topic), status: seedStatus(topic.id), formulaIds: ['f-' + topic.id], questionIds: ['c-' + topic.id, 'n-' + topic.id],
}))
const formulas = topics.map(topic => ({
  ...topic, id: 'f-' + topic.id, source: seedSource(topic), status: seedStatus(topic.id), conceptIds: [topic.id],
  example: topic.input + ' → ' + topic.steps + ' ' + topic.unitLabel, tip: topic.caution,
  units: topic.id === 'normal-stress' ? 'N/mm² = MPa' : topic.id === 'extension' ? 'N과 mm를 사용하면 변형량은 mm' : undefined,
}))
function arrange(answer: string, distractors: string[], correct: number) {
  const choices = [...distractors]
  choices.splice(correct, 0, answer)
  return choices
}
const questions = topics.flatMap((topic, index) => {
  const correct = index % 4
  const other = topics.filter(item => item.id !== topic.id)
  const distractors = [other[index % other.length], other[(index + 5) % other.length], other[(index + 11) % other.length]]
  const numericAlternatives = [topic.result * 2, topic.result / 2, topic.result * 10]
  const numberText = (value: number) => String(Number(value.toPrecision(10))) + ' ' + topic.unitLabel
  const common = { ...topic, source: seedSource(topic), status: seedStatus(topic.id), conceptIds: [topic.id], formulaIds: ['f-' + topic.id], trap: topic.caution }
  return [
    { ...common, id: 'c-' + topic.id, title: topic.title + '의 적용 조건', prompt: topic.title + '에 해당하는 적용 조건은?',
      choices: arrange(topic.condition, distractors.map(item => item.condition), correct), correct,
      type: 'concept', difficulty: '기초', mental: true, explanation: topic.principle, steps: '개념의 적용 조건을 먼저 확인한다.', conversion: '단위 변환이 필요하지 않다.' },
    { ...common, id: 'n-' + topic.id, title: topic.title + ' 계산', prompt: topic.input + ' 조건에서 ' + topic.title + '의 식이 주는 값을 구하시오.',
      choices: arrange(numberText(topic.result), numericAlternatives.map(numberText), (correct + 1) % 4), correct: (correct + 1) % 4,
      type: 'calculation', difficulty: '보통', mental: !['cut-speed','gas','extension'].includes(topic.id),
      explanation: topic.condition },
  ]
})
const publishedConcepts = [...concepts,...axial.concepts,...expansion.map(item=>item.concept)]
const variedQuestions = diversityPrompts.map(item=>{
  const owner=publishedConcepts.find(concept=>concept.id===item.concept)!
  const choices=item.choices!.map(([answer])=>answer)
  return {
    id:item.id,title:owner.title,unit:owner.unit,source:owner.source,status:'verified',
    prompt:item.text,choices,correct:choices.indexOf(item.answer),
    explanation:item.explanation,steps:item.explanation,conversion:'지문에 제시된 단위와 기준을 맞춘다.',
    trap:item.hint,type:item.skill==='application'?'calculation':'concept',
    mental:item.skill!=='application',difficulty:item.skill==='application'?'심화':item.skill==='selection'?'일반':'기초',
    conceptIds:[owner.id],formulaIds:owner.formulaIds,
  }
})
export const content = schema.parse({
  subjects, sources: [...sources,axialSource,...expansionSources], diagrams: [...diagrams,...illustrations],
  concepts: publishedConcepts.map(item=>({...item,questionIds:[...item.questionIds,
    ...variedQuestions.filter(question=>question.conceptIds.includes(item.id)).map(question=>question.id)]})),
  formulas: [...formulas,...axial.formulas,...expansion.map(item => item.formula)].map(item => item.id === 'f-axial-strain' ? {
    ...item, canonicalExpression:'ΔL/L_0', symbolAliases:{deltaL:'ΔL',L0:'L_0'},
    requiredTokens:['ΔL','L_0','/'], distractorTokens:['L','A','+','ε'],
    formulaSlots:{numerator:'ΔL',denominator:'L_0'}, inputType:'slots', difficulty:2,
  } : item),
  questions: [...questions,...axial.questions,...expansion.flatMap(item => item.questions),...variedQuestions],
})
// Keep the full catalog for record lookups and coverage. Learning routes use this view.
function verified<T extends { status: string }>(items: T[]) {
  return items.filter(item => item.status === 'verified')
}
const axialSequence = ['normal-stress','axial-strain','extension','axial-stiffness','axial-series']
function learningSequence<T extends { id: string; unit: string }>(items: T[], prefix = '') {
  const order = axialSequence.map(id => prefix + id)
  const axialCards = items.filter(item => item.unit === 'axial')
  const ranked = order.flatMap(id => axialCards.filter(item => item.id === id))
  const remaining = items.filter(item => !order.includes(item.id))
  return [...ranked,...remaining]
}
export const difficultyLabel = (value: Question['difficulty']) => value === '보통' ? '일반' : value
const levels = ['기초','일반','심화']
export const studyContent = {
  ...content,
  concepts: learningSequence(verified(content.concepts)),
  formulas: learningSequence(verified(content.formulas),'f-'),
  questions: verified(content.questions).sort((a,b) =>
    levels.indexOf(difficultyLabel(a.difficulty)) - levels.indexOf(difficultyLabel(b.difficulty))),
}
export const units = content.subjects.flatMap(subject => subject.chapters.flatMap(chapter =>
  chapter.units.map(unit => ({ ...unit, subject: subject.id, chapter: chapter.title }))))
export { default as examRules } from './exam-rules.json' with { type:'json' }
