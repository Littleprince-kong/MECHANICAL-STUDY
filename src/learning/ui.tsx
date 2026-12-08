import { StudyDiagram } from '../components/study-diagram'
import { FormulaInput, FormulaPreview } from '../components/formula-entry'
import { compareExpression, formulaBlank } from '../math/expression'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../components/button'
import { studyContent } from '../content'
import { skills, type add, type Progress } from '../store'
import { concepts, formulaFor, lessonGroup, lessonGroups, prompts, skillLabels } from './bank'
import { checkAnswer, dueCount, exerciseLevel, mastery, planLesson, rules, stateKey, type Learning, type Plan } from './engine'

type Save = (...items: Parameters<typeof add> extends [string, ...infer Items] ? Items : never) => Promise<void>
const MathBlock = lazy(() => import('../components/math-block'))
function Equation({ value }: { value: string }) {
  return <Suspense fallback={<p>수식 불러오는 중…</p>}><MathBlock value={value} /></Suspense>
}
const percent = (yes: number,total: number) => total ? Math.round(yes * 100 / total) + '% (' + yes + '/' + total + ')' : '측정 전'
const title = (id: string) => concepts.find(item => item.id === id)?.title ?? '응력과 변형률'

export function ChooseLesson() {
  return <section className="card">
    <h2>레슨 직접 선택</h2>
    {Object.entries(lessonGroups).map(([group,label]) => <details className="study-details" key={group} open={group === 'thermo' || group === 'fluids'}>
      <summary>{label}</summary>
      {concepts.filter(item => lessonGroup(item.id) === group).map(item =>
        <a key={item.id} className="item" href={'#lesson/' + item.id}>{item.title}</a>)}
      <a className="item" href={'#lesson/diagnosis-'+group}>선택 진단 · {label}</a>
    </details>)}
    <a className="item" href="#concept">다른 과목과 단원 둘러보기</a>
  </section>
}

type Feedback = {correct:boolean;errorType?:string;review?:boolean}
type Draft = { requested:string; id:string; mode:Plan['mode']; items:string[]; reason:string; phase:Plan['phase'];
  session:string; index:number; input:string; hinted:boolean; feedback?:Feedback; scores:boolean[]; levels:Record<string,number> }
const checkpointKey='mechanical-lesson-checkpoint-v1'
export function resumeLessonHref() {
  try {
    const value=JSON.parse(localStorage.getItem(checkpointKey)??'null') as Draft|null
    return value && typeof value.requested==='string' &&
      (concepts.some(item=>item.id===value.requested)||/^(review|diagnosis(?:-structure|-thermo|-fluids)?)?$/.test(value.requested))
      ? '#lesson'+(value.requested?'/'+value.requested:'') : undefined
  } catch { return undefined }
}
function readDraft(requested:string,learning:Learning) {
  try {
    const draft=JSON.parse(localStorage.getItem(checkpointKey)??'null') as Draft|null
    if (!draft || draft.requested!==requested || !concepts.some(item=>item.id===draft.id) ||
        !Array.isArray(draft.items) || !draft.items.length || !draft.items.every(key=>prompts.some(item=>item.id===key)) ||
        !Number.isInteger(draft.index) || draft.index< -1 || draft.index>=draft.items.length ||
        learning.lessons.some(item=>item.session===draft.session)) return undefined
    return draft
  } catch { return undefined }
}
export function Lesson({ requested, learning, progress, save }: {
  requested: string; learning: Learning; progress: Progress; save: Save
}) {
  const [restored]=useState(()=>readDraft(requested,learning))
  const [plan] = useState<Plan>(() => restored
    ? {...restored,items:restored.items.map(id=>prompts.find(item=>item.id===id)!)}
    : planLesson(learning,progress,requested))
  const [levels] = useState(() => restored?.levels ?? Object.fromEntries(plan.items.map(item=>[item.concept,exerciseLevel(learning,item.concept)])))
  const [session] = useState(() => restored?.session ?? crypto.randomUUID())
  const [index,setIndex] = useState(restored?.index ?? (plan.mode === 'new' ? -1 : 0))
  const [input,setInput] = useState(restored?.input ?? '')
  const [hinted,setHinted] = useState(restored?.hinted ?? false)
  // If a browser closes between committing an answer and saving the UI checkpoint,
  // resume the committed feedback without creating a duplicate attempt.
  const [recoveredAnswer]=useState(()=>{
    const key=restored?.items[restored.index]
    const saved=key?learning.seen.get(key):undefined
    return saved?.session===session && !restored?.feedback ? saved : undefined
  })
  const [feedback,setFeedback] = useState<Feedback|undefined>(restored?.feedback ?? recoveredAnswer)
  const [scores,setScores] = useState<boolean[]>(()=>[...(restored?.scores??[]),...(recoveredAnswer?[recoveredAnswer.correct]:[])])
  const [finished,setFinished] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(false)
  const locked = useRef(false)
  const current = plan.items[index]
  const concept = concepts.find(item => item.id === plan.id)!
  const substitution = formulaFor(concept.id)
  const formula = current && formulaFor(current.concept)
  const level=levels[current?.concept]??1
  const shape=current?.skill==='recall'&&level===2 ? formulaBlank(formula.rhs,formula) : undefined
  const recallOptions=useRef(new Map<string,string[]>())
  if (current?.skill==='recall' && level===1 && !recallOptions.current.has(current.id)) {
    const options=[formula.rhs, '-('+formula.rhs+')', '2('+formula.rhs+')', '('+formula.rhs+')/2']
    for(let i=options.length-1;i>0;i--){
      const random=Math.floor(Math.random()*(i+1))
      ;[options[i],options[random]]=[options[random],options[i]]
    }
    recallOptions.current.set(current.id,options)
  }
  const graph = studyContent.diagrams.find(item => item.id === current?.graph)
  const diagram = studyContent.diagrams.find(item => item.id === concept.diagram)

  useEffect(() => {
    try {
      if (finished) localStorage.removeItem(checkpointKey)
      else localStorage.setItem(checkpointKey,JSON.stringify({
        requested,id:plan.id,mode:plan.mode,items:plan.items.map(item=>item.id),reason:plan.reason,phase:plan.phase,
        session,index,input,hinted,feedback,scores,levels,
      } satisfies Draft))
    } catch { /* IndexedDB answer history remains available even if UI storage is unavailable. */ }
  },[requested,plan,session,index,input,hinted,feedback,scores,levels,finished])

  async function record(task: () => Promise<void>) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError(false)
    try { await task() } catch { setError(true) }
    finally { locked.current = false; setBusy(false) }
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!input.trim() || feedback || !current) return
    const verdict = current.skill==='recall' ? shape
      ? compareExpression(input,shape.expected,{symbolAliases:formula.symbolAliases})
      : compareExpression(input,formula.rhs,formula)
      : checkAnswer(current,input)?'correct':'incorrect'
    if(verdict==='review'){
      setFeedback({correct:false,review:true})
      return
    }
    const correct=verdict==='correct'
    const errorType = correct ? undefined : current.choices?.find(([answer]) => answer === input)?.[1] ||
      (current.skill === 'recall' ? '공식 표기 또는 인출 오류' : '입력값·단위 또는 계산 오류')
    void record(async () => {
      await save({ kind:'lesson-answer',key:current.id,concept:current.concept,skill:current.skill,session,
        correct,hinted:hinted || Boolean(current.guided),format:current.skill==='recall' ? level===1?'selection':shape?'slots':'expression' : undefined,diagnosis:plan.mode === 'diagnosis',errorType })
      setFeedback({ correct,errorType })
      setScores(previous => [...previous,correct])
    })
  }
  function next() {
    if (index === plan.items.length - 1) {
      void record(async () => {
        await save({ kind:'lesson-complete',key:plan.id,session,mode:plan.mode })
        setFinished(true)
      })
      return
    }
    setInput('')
    setHinted(false)
    setFeedback(undefined)
    setIndex(index+1)
    window.scrollTo(0,0)
  }

  return <>
    <div className="section-heading"><div><h1>{plan.mode === 'diagnosis' ? '초기 진단' : title(plan.id)}</h1>
      <p>{plan.mode === 'new' ? '신규 학습' : plan.mode === 'review' ? '복습' : plan.mode === 'practice' ? '실전 연습' : '선택 진단'} · 약 3~5분</p>
    </div></div>
    <section className="card">
      <p>{plan.reason}</p>
      <p>{finished ? '완료' : index < 0 ? '예제 읽기' : (index+1) + ' / ' + plan.items.length}</p>
      <progress max={plan.items.length} value={finished ? plan.items.length : Math.max(0,index+Number(Boolean(feedback)))} aria-label="레슨 진행률" />
    </section>
    {error && <p className="notice" role="alert">기록을 저장하지 못했습니다. 다시 눌러 주세요.</p>}
    {finished ? <section className="card">
      <h2>레슨 완료</h2><p>첫 제출에서 {scores.filter(Boolean).length} / {scores.length} 정답</p>
      <a className="button primary" href="#home">홈으로</a> <a className="button outline" href="#lesson-picker">다른 레슨 선택</a>
    </section> : index < 0 ? <section className="card">
      <h2>핵심 개념</h2><p>{concept.definition}</p><p>{concept.simple}</p>
      {diagram && <StudyDiagram diagram={diagram} />}
      <h2>단계별 풀이 예제</h2>
      <p>1. 적용 조건 확인 · {substitution.condition}</p>
      <p>2. 기호와 단위 확인 · {substitution.symbols}</p>
      {substitution.units && <p>{substitution.units}</p>}
      <p>3. 계산 예제 · {substitution.example}</p>
      <p>다음 문항에서 예제와 다른 값을 계산합니다.</p>
      <div className="actions"><Button onClick={next}>인출 시작</Button></div>
    </section> : current && <section className="card">
      <h2>{skillLabels[current.skill]}</h2>{current.skill!=='recall' && <p>{current.text}</p>}
      {current.skill === 'recall' && <>
        <p>공식 단계 {level} · {level===1?'올바른 식 선택':shape?'식의 일부 채우기':level===2?'오른쪽 빈칸 채우기':level===3?'기호로 조립':'수식 키보드로 작성'}</p>
        <Equation value={formula.lhs + '=' + (shape?.render('\\boxed{\\phantom{xxx}}') ?? '\\boxed{\\phantom{xxx}}')} />
      </>}
      {level===5 && current.skill==='application' && !current.guided && <p>공식 단계 5 · 필요한 식을 판단해 계산하세요.</p>}
      {current.guided && <><p>공식 제공 · 적용 계산</p><Equation value={formula.latex} /></>}
      {graph && <StudyDiagram diagram={graph} question />}
      <form onSubmit={submit} key={current.id}>
        {current.skill==='recall' && level===1 ? <div className="choices formula-options" role="group" aria-label="공식 선택">
          {recallOptions.current.get(current.id)?.map(option=><div key={option} className="formula-option" onClick={()=>{if(!busy&&!feedback)setInput(option)}}>
            <label><input type="radio" name="recall" checked={input===option} disabled={busy||Boolean(feedback)} onChange={()=>setInput(option)}/>
              <span className="sr-only">{option}</span></label><FormulaPreview value={option} />
          </div>)}
        </div> : current.skill==='recall' ? <FormulaInput key={current.id} rhs={shape?.expected??formula.rhs} spec={formula}
          value={input} disabled={busy||Boolean(feedback)} free={level>=4} onChange={setInput} /> :
        current.choices ? <div className="choices" role="group" aria-label="답안 선택">{current.choices.map(([label]) =>
          <Button key={label} type="button" variant="outline" disabled={busy || Boolean(feedback)} aria-pressed={input === label}
            onClick={() => setInput(label)}>{label}</Button>)}</div> :
          <label className="field">답 입력<input value={input} inputMode={current.numeric ? 'decimal' : 'text'}
            autoComplete="off" disabled={busy || Boolean(feedback)} onChange={event => setInput(event.target.value)} /></label>}
        {!feedback && <div className="actions">
          <Button type="submit" disabled={!input.trim() || busy}>제출</Button>
          {plan.mode !== 'diagnosis' && <Button type="button" variant="outline" aria-pressed={hinted} disabled={busy} onClick={() => setHinted(true)}>힌트</Button>}
        </div>}
      </form>
      {hinted && <p>{current.hint}</p>}
      {feedback && <div role="status">
        <h2>{feedback.review ? '자동 판정 보류' : feedback.correct ? '정답입니다' : '풀이를 확인하세요'}</h2>
        {current.skill === 'recall' ? <Equation value={formula.latex} /> : <p>정답 · {current.answer}</p>}
        {feedback.review && <p>자동으로 동치를 확인하지 못했습니다. 이 응답은 숙달 기록에 반영하지 않습니다.</p>}
        <p>{current.explanation}</p>
        {feedback.errorType && <p>확인할 오류 유형 · {feedback.errorType}. 다음 유사 문항에서 다시 확인합니다.</p>}
        <div className="actions"><Button disabled={busy} onClick={next}>{index+1 < plan.items.length ? '다음 문항' : '레슨 완료'}</Button></div>
      </div>}
    </section>}
    {plan.mode === 'diagnosis' && !finished && <a className="button outline" href="#home">진단 종료</a>}
  </>
}

export function LearningSummary({ learning }: { learning: Learning }) {
  const metrics = [
    ['최초 시도 정답률',learning.charts.first], ['지연 복습 정답률',learning.charts.delayed],
    ['공식 독립 인출 정답률',learning.charts.recall], ['새 유사 문제 정답률',learning.charts.transfer],
    ['이전 오답의 지연 재시도 교정률',learning.charts.repeated],
  ] as const
  const measured = new Set(prompts.map(prompt => stateKey(prompt.concept,prompt.skill)))
  const completed = [...measured].filter(key => {
    const state = learning.states.get(key)
    return state && state.weight >= 1 && state.score / state.weight >= rules.prerequisiteThreshold
  }).length
  return <section className="card">
    <h2>학습 엔진 지표</h2>
    <p>오늘 {learning.today}/{rules.dailyMinimum}레슨 · 연속 {learning.streak}일 · 최근 7일 목표 달성 {learning.week}/7일</p>
    <p>권장 {rules.dailyRecommended.join('~')}레슨 · 복습 예정 기술 {dueCount(learning)}개</p>
    <dl>{metrics.map(([label,[yes,total]]) => <div key={label}><dt>{label}</dt><dd>{percent(yes,total)}</dd></div>)}</dl>
    <h2>단원 숙달도</h2><p>검증 레슨 · 응답 기록 {learning.dates.size}/{concepts.length}개 개념 · Q-Net 공식 범위 대조 대기</p>
    <p>{completed === measured.size ? '공개 레슨 목표 달성' : '공개 레슨 학습 중'} · 측정 가능한 기술 {completed}/{measured.size} 기준 충족</p>
    {concepts.map(item => {
      const states = skills.map(skill => learning.states.get(stateKey(item.id,skill))).filter(state => state !== undefined)
      const next = Math.min(...states.map(state => state.due))
      const mastered = skills.filter(skill => (learning.states.get(stateKey(item.id,skill))?.weight ?? 0) >= 1 && (mastery(learning,item.id,skill) ?? 0) >= rules.prerequisiteThreshold).length
      const last = learning.dates.get(item.id)
      const [yes,total] = learning.firstByConcept.get(item.id) ?? [0,0]
      return <details className="study-details" key={item.id}><summary>{item.title} · {mastered}/{skills.length} 지표 충족</summary>
        {last !== undefined && <p>최근 학습 {new Date(last).toLocaleDateString('ko-KR')} · 다음 복습 {new Date(next).toLocaleDateString('ko-KR')}</p>}
        <p>최초 시도 {percent(yes,total)}</p>
        <p>정답 {states.reduce((n,state) => n+state.correct,0)}회 · 오답 {states.reduce((n,state) => n+state.wrong,0)}회</p>
        {skills.map(skill => {
          const score = mastery(learning,item.id,skill)
          return <p key={skill}>{skillLabels[skill]} · {score === undefined ? '측정 전' : Math.round(score*100)+'%'}</p>
        })}
      </details>
    })}
  </section>
}
