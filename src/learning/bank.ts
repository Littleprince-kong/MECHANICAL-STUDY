import { diversityPrompts } from './diversity-bank'
import { expansion } from '../units/heat-fluids'
import { studyContent, units } from '../content'
import type { Skill } from '../store'

export type Prompt = {
  id: string; concept: string; skill: Skill; text: string; answer: string
  choices?: [string, string][]; explanation: string; hint: string
  problemFamilyId?:string; reasoningType?:string;
  numeric?: boolean; guided?: boolean; graph?: string
}
export const prerequisites: Record<string,string[]> = {
  ...Object.fromEntries(studyContent.concepts.map(item=>[item.id,[]])),
  'normal-stress': [], 'axial-strain': [], extension: ['normal-stress','axial-strain'],
  'axial-stiffness': ['extension'], 'axial-series': ['extension'],
  ...Object.fromEntries(expansion.map(item => [item.concept.id,[]])),
  gas:[], heat:[], conduction:['heat'], continuity:[], bernoulli:['continuity'],
  'boundary-work':['gas'], 'closed-first-law':['boundary-work'], 'ideal-internal-energy':['gas'],
  'isothermal-pressure':['gas'], 'isochoric-gas':['gas'], 'rankine-efficiency':['steam-quality'],
  'entropy-transfer':['closed-first-law'], 'carnot-efficiency':['entropy-transfer'],
  'otto-efficiency':['isothermal-pressure'], 'refrigerator-cop':['closed-first-law'],
  'flow-area-ratio':['continuity'], 'reynolds-pipe':['dynamic-viscosity'], 'reynolds-similarity':['reynolds-pipe'],
  'darcy-loss':['reynolds-pipe'], 'minor-loss':['bernoulli'], 'pitot-speed':['bernoulli'],
  'hydrostatic-force':['hydrostatic-pressure'], 'buoyancy-force':['hydrostatic-pressure'], 'thermal-stress':['extension'],
}
export const concepts = studyContent.concepts.filter(item => Object.hasOwn(prerequisites,item.id))
export function lessonGroup(id: string) {
  const unit = units.find(item => item.id === concepts.find(concept => concept.id === id)?.unit)
  return unit?.subject !== 'thermal' ? unit?.subject??'structure' : unit.chapter === '유체역학' ? 'fluids' : 'thermo'
}
export const lessonGroups = { structure:'구조 해석', thermo:'열역학', fluids:'유체역학', design:'기계제도 및 설계', materials:'기계재료 및 제작' }
const expansionPrompts: Prompt[] = expansion.flatMap(item => item.questions.slice(1).map((question,index) => {
  const answer = question.choices[question.correct]
  const [value,...unit] = answer.split(' ')
  return {
    id:question.id,concept:item.concept.id,skill:index ? 'application' : 'calculation',
    text:question.prompt+' 정답 단위: '+unit.join(' ')+' (수치만 입력)',
    answer:value,numeric:true,guided:index===0,explanation:question.steps,hint:item.formula.symbols,
  }
}))

export const formulaFor = (id: string) => studyContent.formulas.find(item => item.conceptIds.includes(id))!
const choice = (id: string, concept: string, skill: Skill, text: string, options: [string,string][], explanation: string, hint: string): Prompt =>
  ({ id,concept,skill,text,choices:options,answer:options.find(([,error]) => !error)![0],explanation,hint })
const numeric = (id: string,concept: string,skill: Skill,text: string,answer: number,explanation: string,hint: string): Prompt =>
  ({ id,concept,skill,text,answer:String(answer),explanation,hint,numeric:true })

// Reviewed variations have separate stable IDs; no arbitrary runtime substitution.
export const variants: Prompt[] = [
  choice('axial-series-method','axial-series','selection','단면적이 다른 직렬 봉에서 전체 길이 변화를 구하는 방법은?',
    [['구간별 변위를 부호와 함께 합산한다.',''],['구간별 응력을 그대로 더한다.','응력과 변위 혼동'],
      ['가장 긴 구간의 변위만 사용한다.','구간 누락'],['각 구간의 강성을 더한 뒤 하중으로 나눈다.','직렬·병렬 선택 오류']],
    '각 구간의 상대 변위를 구해 합산하면 양 끝의 상대 변위가 됩니다.','각 구간의 길이 변화가 양 끝 거리 변화에 어떻게 기여하는지 생각하세요.'),
  choice('axial-stress-basics','normal-stress','concept','같은 중심 인장력을 받는 두 봉 중 단면적이 두 배인 봉의 평균 축응력은?',
    [['두 배','공식 선택 오류'],['같다','단면적 영향 누락'],['절반',''],['네 배','계산 오류']],
    '평균 축응력은 F/A입니다. 힘이 일정할 때 단면적에 반비례합니다.','힘은 같고 분모만 바뀝니다.'),
  choice('axial-stress-units','normal-stress','units','1 N/mm²는 얼마인가?',
    [['1 Pa','면적 단위 변환 오류'],['1 MPa',''],['1 kPa','접두사 변환 오류'],['1 GPa','접두사 변환 오류']],
    '1 mm² = 10⁻⁶ m²이므로 1 N/mm² = 10⁶ Pa = 1 MPa입니다.','길이 단위의 변환 계수를 제곱합니다.'),
  choice('axial-strain-units','axial-strain','units','500 με를 무차원 수치로 나타내면?',
    [['0.005','접두사 변환 오류'],['0.0005',''],['0.05','백분율 혼동'],['500','접두사 누락']],
    'με는 10⁻⁶을 뜻하므로 500 × 10⁻⁶ = 0.0005입니다.','마이크로는 10⁻⁶입니다.'),
  choice('axial-method-extension','extension','selection','균일한 선형 탄성 봉의 힘, 길이, 면적, 영률로 늘어난 길이를 구하려면?',
    [['F/A','응력과 변위 혼동'],['AE/L','강성과 변위 혼동'],['FL/(AE)',''],['F/(AL)','공식 선택 오류']],
    'F/A로 구한 응력을 E로 나누고 초기 길이 L을 곱하면 변위가 됩니다.','응력 → 변형률 → 변위 순서로 생각해 보세요.'),
  numeric('axial-stress-v1','normal-stress','calculation','축력 1,800 N, 단면적 30 mm²인 봉의 평균 축응력은? MPa 수치만 입력하세요.',60,'1,800 ÷ 30 = 60 N/mm² = 60 MPa입니다.','축력을 단면적으로 나눕니다.'),
  numeric('axial-stress-v2','normal-stress','calculation','축력 2.4 kN, 단면적 60 mm²라면 평균 축응력은? MPa 수치만 입력하세요.',40,'2.4 kN = 2,400 N입니다. 2,400 ÷ 60 = 40 MPa입니다.','kN을 N으로 바꾼 뒤 면적으로 나누세요.'),
  numeric('axial-strain-v1','axial-strain','calculation','초기 길이 300 mm인 봉이 0.24 mm 늘었다. 공칭 변형률을 με 수치로 입력하세요.',800,'0.24 ÷ 300 = 0.0008이고, 10⁶을 곱하면 800 με입니다.','늘어난 길이를 초기 길이로 나눠 보세요.'),
  numeric('axial-strain-v2','axial-strain','application','초기 길이 400 mm인 봉이 0.08 mm 줄었다. 인장을 양으로 하여 με 수치를 입력하세요.',-200,'길이 변화는 −0.08 mm입니다. −0.08 ÷ 400 × 10⁶ = −200 με입니다.','수축이면 길이 변화는 음수입니다.'),
  numeric('axial-extension-v1','extension','calculation','1 kN, 600 mm, 50 mm², 200 GPa인 균일 탄성 봉의 늘어난 길이를 mm 수치로 입력하세요.',0.06,'1,000 × 600 ÷ (50 × 200,000) = 0.06 mm입니다.','힘을 N, 영률을 N/mm²로 맞추세요.'),
  numeric('axial-stiffness-v1','axial-stiffness','calculation','길이 500 mm, 면적 100 mm², 영률 200 GPa인 탄성 봉의 축강성을 kN/mm 수치로 입력하세요.',40,'100 × 200,000 ÷ 500 = 40,000 N/mm = 40 kN/mm입니다.','AE/L을 N/mm로 구한 뒤 1,000으로 나눕니다.'),
  numeric('axial-series-v1','axial-series','application','두 직렬 구간의 길이 변화가 각각 +0.17 mm, −0.05 mm이다. 전체 길이 변화를 mm 수치로 입력하세요.',0.12,'부호를 유지해 0.17 − 0.05 = +0.12 mm입니다.','늘어난 양과 줄어든 양을 부호와 함께 더하세요.'),
]
const errorByChoice: Record<string,string[]> = {
  'axial-strain-sign': ['', '부호 및 기준 길이 오류','부호 오류','단위 오류'],
  'axial-strain-micro': ['접두사 변환 오류','','공식 대입 오류','접두사 변환 오류'],
  'axial-series-displacement': ['부호 오류','','일부 구간만 반영','구간 합산 오류'],
  'axial-series-stiffness': ['', '일부 구간만 반영','평균 강성 사용','직렬·병렬 선택 오류'],
  'axial-series-stepped': ['첫 구간만 반영','둘째 구간만 반영','','구간 합산 오류'],
}
const authoredIds = new Set([...expansionPrompts,...diversityPrompts].map(item => item.id))
export const original: Prompt[] = studyContent.questions.flatMap(item => {
  const concept = item.conceptIds[0]
  if (authoredIds.has(item.id)) return []
  return [{
    id:item.id, concept, skill:item.type === 'concept' ? 'concept' : item.difficulty === '심화' ? 'application' : 'calculation',
    text:item.prompt, answer:item.choices[item.correct], explanation:[item.explanation,item.steps,item.conversion].join(' '),
    choices:item.choices.map((answer,index) => [answer,index === item.correct ? '' :
      errorByChoice[item.id]?.[index] || (item.type === 'concept' ? '적용 조건 혼동' : '공식 대입 또는 계산 오류')]),
    hint:item.type === 'concept' ? '하중 상태와 식의 적용 조건을 비교해 보세요.' : '주어진 값과 요구하는 단위를 먼저 구분해 보세요.',
  }]
})
const additionalPrompts: Prompt[] = [
  { ...choice('pv-read','isothermal-pressure','selection','등온 P–V 선도에서 곡선을 따라 오른쪽으로 이동할 때 압력은?',
    [['증가한다','압력과 체적의 비례 관계 혼동'],['감소한다',''],['변하지 않는다','정압 과정과 혼동'],['그래프에서 알 수 없다','축 판독 오류']],
    '가로축은 체적이고 세로축은 압력이다. 오른쪽으로 갈수록 곡선이 낮아진다.','두 지점의 세로 좌표를 비교하세요.'), graph:'pv' },
  choice('fluid-unit-head','bernoulli','units','압력수두 p/(ρg)의 SI 단위는?',
    [['Pa','압력과 압력수두 혼동'],['m',''],['m/s','유속과 수두 혼동'],['J/kg','질량당 에너지와 혼동']],
    'Pa를 비중량 N/m³으로 나누면 길이 m입니다.','Pa는 N/m²입니다.'),
  choice('thermal-unit-kpa','boundary-work','units','1 kPa·m³는 얼마인가?',
    [['1 J','접두사 누락'],['1 kJ',''],['1 kW','일과 동력 혼동'],['1 MJ','접두사 변환 오류']],
    '1 kPa=1000 N/m²이고 N·m=J이므로 1 kPa·m³=1000 J입니다.','압력을 N/m²로 풀어 보세요.'),
]
const recall: Prompt[] = concepts.map(item => {
  const formula = formulaFor(item.id)
  return { id:'recall-'+item.id,concept:item.id,skill:'recall',text:'등호 오른쪽을 입력하세요. 기호와 순서는 표준식과 비교합니다.',
    answer:formula.rhs,explanation:formula.condition,hint:formula.symbols }
})
export const baselinePrompts = [...variants,...additionalPrompts,...expansionPrompts,...original,...recall]
export const prompts = [...baselinePrompts,...diversityPrompts]
export const skillLabels: Record<Skill,string> = {
  concept:'개념 이해',recall:'공식 인출',units:'단위·기호',selection:'공식 선택',calculation:'기본 계산',application:'응용 문제',
}
