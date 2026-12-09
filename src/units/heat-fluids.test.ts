import { expect, it } from 'vitest'
import { expansion } from './heat-fluids'
import { carnot, gasPressure, idealCop, pipeLoss, pressureAtDepth, reynolds, speed, speedHead } from './physics'
import { studyContent, units } from '../content'
import { checkAnswer, learningState, planLesson } from '../learning/engine'
import { project } from '../store'

it('recalculates both exercises in every new concept and checks their answer units', () => {
  const expected: Record<string,[string,number,number]> = {
    'boundary-work':['kJ',120*.2,150*(.1-.4)],
    'closed-first-law':['kJ',90-30,-15-(-40)],
    'ideal-internal-energy':['kJ/kg',.72*50,.72*(300-350)],
    'specific-enthalpy':['kJ/kg',250+100*.5,420-200*.6],
    'isothermal-pressure':['kPa',240*.5/1,100*.8/.2],
    'isochoric-gas':['kPa',120*450/300,240*300/400],
    'entropy-transfer':['kJ/K',120/400,-90/300],
    'steam-quality':['kJ/kg',.2*500+.8*2700,.35*600+.65*2600],
    'carnot-efficiency':['무차원',(600-300)/600,(1000-400)/1000],
    'otto-efficiency':['무차원',Number((1-1/2.3).toFixed(3)),1-1/2.5],
    'rankine-efficiency':['무차원',(900-30)/2900,(1020-20)/2500],
    'refrigerator-cop':['무차원',360/120,(500-100)/100],
    'convection-transfer':['W',25*2*20,40*.5*(45-20)],
    'brayton-efficiency':['무차원',1-1/2,1-1/2.5],
    'radiation-net':['W',.8*2*250,.5*3*(-120)],
    'specific-gravity':['무차원',850/1000,1200/1000],
    'dynamic-viscosity':['Pa',.08*50,.02*.6/(2/1000)],
    'hydrostatic-pressure':['Pa',1000*9.8*2,1000*9.8*.5],
    'hydrostatic-force':['N',1000*10*2*3,1000*10*((1+3)/2)*(3-1)*2],
    'buoyancy-force':['N',1000*10*.03,24*10],
    'flow-area-ratio':['m/s',3*.04/.02,2*(100/50)**2],
    'momentum-jet':['N',3*(6-2),2*(-1-5)],
    'reynolds-pipe':['무차원',.2*.01/1e-6,.5*(20/1000)/2e-6],
    'reynolds-similarity':['m/s',2*2,3*4*.5],
    'darcy-loss':['m',.02*100*2**2/(2*10),.04*50*3**2/(2*10)],
    'minor-loss':['m',2*2**2/(2*10),(1+3)*3**2/(2*10)],
    'drag-force':['N',1*1.2*10**2*.5/2,1*1.2*20**2*.5/2],
    'pump-power':['W',1000*10*.02*10/.8,1000*10*(15/1000)*12/.6],
    'pitot-speed':['m/s',Math.sqrt(2*2000/1000),Math.sqrt(2*4500/1000)],
    'lift-force':['N',.5*1.2*20**2*2/2,.75*1.2*20**2*2/2],
    'flow-pressure-coefficient':['무차원',-60/120,80/(1*20**2/2)],
    'drawing-tolerance-span':['mm',25.05-24.98,.03*2],
    'gear-output-speed':['rpm',900*20/60,1800*.5/3],
    'engineering-strain-to-reduction':['%',(80-50)/80*100,(1-.8**2)*100],
    'turning-feed-speed':['mm/min',.2*500,120/.5],
    'undamped-natural-frequency':['Hz',+(20/(2*3.14)).toFixed(2),3.18*Math.sqrt(1/4)],
    'thermal-stress':['MPa',-200000*12e-6*20,-100000*10e-6*(-30)],
  }
  expect(expansion.map(item=>item.concept.id).sort()).toEqual(Object.keys(expected).sort())
  for (const item of expansion) {
    const [unit,...values] = expected[item.concept.id]
    item.questions.slice(1).forEach((question,index) => {
      const [answer,answerUnit] = question.choices[question.correct].split(' ')
      expect(answerUnit).toBe(unit)
      expect(Number(answer)).toBeCloseTo(values[index],8)
      expect(item.formula.units).toBe(unit)
    })
  }
})

it('checks the simulation models against physical invariants and reference values', () => {
  expect(gasPressure(300,.001)).toBeCloseTo(86.1)
  expect(gasPressure(400,.001)/gasPressure(400,.002)).toBeCloseTo(2)
  expect(speed(.02,.001)/speed(.04,.001)).toBeCloseTo(4)
  expect(pressureAtDepth(2)).toBeCloseTo(19.62)
  expect(carnot(600,300)).toBe(.5)
  expect(idealCop(300,270)).toBe(9)
  expect(speedHead(2)).toBeCloseTo(2/9.81)
  expect(reynolds(.2)).toBeCloseTo(4000)
  expect(pipeLoss(.04,.002)/pipeLoss(.04,.001)).toBeCloseTo(4)
  expect(pipeLoss(.02,.001)/pipeLoss(.04,.001)).toBeCloseTo(32)
})

it('links both thermal areas to the lesson engine and supplies four CBT subjects', () => {
  const empty = learningState([])
  const progress = project([])
  for (const key of ['closed-first-law','hydrostatic-pressure']) {
    const plan = planLesson(empty,progress,key)
    expect(plan.items).toHaveLength(3)
    expect(plan.items.some(item => item.skill === 'recall')).toBe(true)
    expect(plan.items.some(item => item.numeric && checkAnswer(item,item.answer))).toBe(true)
  }
  expect(planLesson(empty,progress,'diagnosis-thermo').items).toHaveLength(5)
  expect(planLesson(empty,progress,'diagnosis-fluids').items).toHaveLength(5)
  for (const subject of studyContent.subjects) expect(studyContent.questions.filter(
    item => units.find(unit=>unit.id===item.unit)?.subject===subject.id).length).toBeGreaterThanOrEqual(8)
})
