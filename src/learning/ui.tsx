import { useLiveQuery } from 'dexie-react-hooks'
import { buildSession, retryCandidate, sessionPrompt, variedOrder, type Category } from './session'
import { StudyDiagram } from '../components/study-diagram'
import { FormulaInput, FormulaPreview } from '../components/formula-entry'
import { compareExpression, formulaBlank } from '../math/expression'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../components/button'
import { studyContent } from '../content'
import { db, registerUpdateCheckpoint, skills, trackStudyWrite, type add, type Progress } from '../store'
import { concepts, formulaFor, lessonGroup, lessonGroups, prompts, skillLabels } from './bank'
import { checkAnswer, dueCount, exerciseLevel, mastery, planLesson, rules, stateKey, type Learning, type Plan } from './engine'

type Save = (...items: Parameters<typeof add> extends [string, ...infer Items] ? Items : never) => Promise<void>
const MathBlock = lazy(() => import('../components/math-block'))
function Equation({ value }: { value: string }) {
  return <Suspense fallback={<p>수식 불러오는 중…</p>}><MathBlock value={value} /></Suspense>
}
const percent = (yes: number,total: number) => total ? Math.round(yes * 100 / total) + '% (' + yes + '/' + total + ')' : '측정 전'
const title = (id: string) => studyContent.concepts.find(item => item.id === id)?.title ?? '응력과 변형률'

export function ChooseLesson() {
  return <section className="card">
    <h2>레슨 직접 선택</h2><p>공개 단원별 세션을 선택할 수 있습니다.</p>
    {Object.entries(lessonGroups).map(([group,label]) => <details className="study-details" key={group} open={group === 'thermo' || group === 'fluids'}>
      <summary>{label}</summary>
      {concepts.filter(item => lessonGroup(item.id) === group).map(item =>
        <a key={item.id} className="item" href={'#lesson/' + item.id}>{item.title}</a>)}
      <a className="item" href={'#lesson/diagnosis-'+group}>선택 진단 · {label}</a>
    </details>)}
    <a className="item" href="#concept">다른 과목과 단원 둘러보기</a>
  </section>
}

type SessionPlan = ReturnType<typeof buildSession>
type Result={id:string;category:Category;correct:boolean;assisted:boolean;formula:boolean;hint:boolean}
type Feedback = {correct:boolean;errorType?:string;review?:boolean}
type Draft = { requested:string; id:string; mode:Plan['mode']; items:string[]; reason:string; phase:Plan['phase'];
  session:string; index:number; input:string; hinted:boolean; feedback?:Feedback; scores:boolean[]; levels:Record<string,number>;
  requestedCount?:number;categories?:Category[];results?:Result[];retired?:string[];previewed?:string[];formulaShown?:boolean }
const checkpointKey='mechanical-lesson-checkpoint-v1'
export function resumeLessonHref() {
  try {
    const value=JSON.parse(localStorage.getItem(checkpointKey)??'null') as Draft|null
    return value && typeof value.requested==='string' &&
      (concepts.some(item=>item.id===value.requested)||/^(review|diagnosis(?:-structure|-thermo|-fluids|-design|-materials)?)?$/.test(value.requested))
      ? '#lesson'+(value.requested?'/'+value.requested:'') : undefined
  } catch { return undefined }
}
function readDraft(requested:string,learning:Learning,stored?:unknown) {
  try {
    const draft=(stored??JSON.parse(localStorage.getItem(checkpointKey)??'null')) as Draft|null
    if (!draft || draft.requested!==requested || !concepts.some(item=>item.id===draft.id) ||
        !Array.isArray(draft.items) || !draft.items.length || !draft.items.every(id=>sessionPrompt(id)) ||
        !Number.isInteger(draft.index) || draft.index< -1 || draft.index>=draft.items.length ||
        learning.lessons.some(item=>item.session===draft.session)) return undefined
    return draft
  } catch { return undefined }
}
type LessonProps={requested:string;learning:Learning;progress:Progress;save:Save}
export function Lesson(props:LessonProps) {
  const draft=useLiveQuery(async()=>({value:(await db.drafts.get(checkpointKey))?.value}),[])
  return draft ? <LessonRun {...props} stored={draft.value}/> : <p role="status">학습 세션을 불러오는 중…</p>
}
function LessonRun({ requested, learning, progress, save, stored }:LessonProps & {stored?:unknown}) {
  const [restored]=useState(()=>readDraft(requested,learning,stored))
  const [plan,setPlan] = useState<SessionPlan>(() => restored
    ? {...restored,requestedCount:restored.requestedCount??restored.items.length,items:restored.items.map((id,index)=>
      ({...sessionPrompt(id)!,category:restored.categories?.[index]??'fresh'}))}
    : buildSession(learning,progress,requested,learning.sessionSize,new Set(),Date.now(),learning.sessionPreset==='30'))
  const [preset,setPreset]=useState(learning.sessionPreset)
  const [custom,setCustom]=useState(learning.sessionSize)
  const [preview,setPreview]=useState(plan.mode==='new')
  const [previewed,setPreviewed]=useState<string[]>(restored?.previewed??[])
  const [retired,setRetired]=useState<string[]>(restored?.retired??[])
  const [formulaShown,setFormulaShown]=useState(restored?.formulaShown??false)
  const [more,setMore]=useState(false)
  const [levels,setLevels] = useState(()=>restored?.levels??Object.fromEntries(plan.items.map(item=>[item.concept,exerciseLevel(learning,item.concept)])))
  const [session,setSession] = useState(() => restored?.session ?? crypto.randomUUID())
  const [index,setIndex] = useState(restored?.index ?? (plan.mode === 'diagnosis' ? 0 : -1))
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
  const [results,setResults]=useState<Result[]>(()=>[
    ...(restored?.results??restored?.scores?.map((correct,i)=>({id:restored.items[i],category:'fresh' as const,correct,assisted:false,formula:false,hint:false}))??[]),
    ...(recoveredAnswer?[{id:recoveredAnswer.key,category:plan.items[index].category,correct:recoveredAnswer.correct,assisted:recoveredAnswer.hinted,formula:false,hint:recoveredAnswer.hinted}]:[]),
  ])
  const [finished,setFinished] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(false)
  const locked = useRef(false)
  const current = plan.items[index]
  const concept = concepts.find(item => item.id === plan.id)!
  const substitution = formulaFor(concept.id)
  const formula = current && formulaFor(current.concept)
  const level=plan.mode==='review'&&current?.skill==='recall'?Math.max(4,levels[current.concept]??1):(levels[current?.concept]??1)
  const shape=current?.skill==='recall'&&level===2 ? formulaBlank(formula.rhs,formula) : undefined
  const recallOptions=current?.skill==='recall'&&level===1
    ? variedOrder([formula.rhs,'-('+formula.rhs+')','2('+formula.rhs+')','('+formula.rhs+')/2'],session+current.id):[]
  const independent=plan.mode==='diagnosis'||plan.mode==='review'||level>=4
  const guided=Boolean(current?.guided&&!independent)
  const helpers=[...new Set(plan.items.flatMap(item=>item.formulaIds))].slice(0,3)
    .map(id=>studyContent.formulas.find(item=>item.id===id)).filter(item=>item!==undefined)
  const graph = studyContent.diagrams.find(item => item.id === current?.graph)
  const diagram = studyContent.diagrams.find(item => item.id === concept.diagram)

  useLayoutEffect(() => {
    if (finished) {
      void trackStudyWrite(db.drafts.delete(checkpointKey)).catch(()=>undefined)
      try { localStorage.removeItem(checkpointKey) } catch { /* optional pointer */ }
      return
    }
    if(index<0&&!more)return
    const draft:Draft={
      requested,id:plan.id,mode:plan.mode,items:plan.items.map(item=>item.id),reason:plan.reason,phase:plan.phase,
      session,index,input,hinted,feedback,scores:[],levels,results,requestedCount:plan.requestedCount,
      categories:plan.items.map(item=>item.category),retired,previewed,formulaShown,
    }
    const write=()=>trackStudyWrite(db.drafts.put({key:checkpointKey,value:draft}))
    void write().catch(()=>setError(true))
    try { localStorage.setItem(checkpointKey,JSON.stringify({requested})) } catch { /* optional pointer */ }
    return registerUpdateCheckpoint(async()=>{
      if(locked.current)throw Error('submission in progress')
      await write()
    })
  },[requested,plan,session,index,input,hinted,feedback,results,finished,retired,previewed,more,formulaShown])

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
      const shown=guided||formulaShown||previewed.includes(formula.id)
      await save({ kind:'lesson-answer',key:current.id,concept:current.concept,skill:current.skill,session,lessonKey:plan.id,formulaId:formula.id,formulaShown:shown,hintUsed:hinted,
        correct,response:input,hinted:hinted || shown,format:current.skill==='recall' ? level===1?'selection':shape?'slots':'expression' : undefined,diagnosis:plan.mode === 'diagnosis',errorType })
      setFeedback({ correct,errorType })
      setResults(previous=>[...previous,{id:current.id,category:current.category,correct,assisted:hinted||shown,formula:formulaShown,hint:hinted}])
      if(!correct && current.category!=='retry' && plan.items.length-index>2 &&
        plan.items.filter(item=>item.category==='retry').length<5){
        const retry=retryCandidate(current,plan.items.map(item=>item.id),new Set(retired))
        if(retry)setPlan(previous=>({...previous,items:[...previous.items.slice(0,index+3),
          {...retry,category:'retry'},...previous.items.slice(index+3)]}))
      }
    })
  }
  function next() {
    if (index === plan.items.length - 1) {
      void record(async () => {
        await save({ kind:'lesson-complete',key:plan.id,session,mode:plan.mode,questionIds:plan.items.map(item=>item.id) })
        setFinished(true)
      })
      return
    }
    setInput('')
    setHinted(false)
    setFormulaShown(false)
    setFeedback(undefined)
    setIndex(index+1)
    window.scrollTo(0,0)
  }

  const baseCount=plan.items.filter(item=>item.category!=='retry').length
  const retryCount=plan.items.length-baseCount
  const freshCount=plan.items.filter(item=>item.category==='fresh').length
  const weaker=[...new Set(results.filter(item=>!item.correct).flatMap(item=>sessionPrompt(item.id)?.concept??[]))]
  const nextRecommendation=planLesson(learning,progress,'')
  const accuracy=(category:Category)=> {
    const items=results.filter(item=>item.category===category)
    return percent(items.filter(item=>item.correct).length,items.length)
  }
  function followUp(count:number) {
    const used=[...new Set([...retired,...plan.items.map(item=>item.id)])]
    const next=buildSession(learning,progress,requested.startsWith('diagnosis')?'':requested,count,new Set(used))
    if(!next.items.length){setMore(true);return}
    setMore(false);setRetired(used);setPlan(next);setLevels(Object.fromEntries(next.items.map(item=>[item.concept,exerciseLevel(learning,item.concept)])));setSession(crypto.randomUUID());setIndex(0);setFinished(false)
    setPreviewed([]);setInput('');setHinted(false);setFeedback(undefined);setFormulaShown(false);setResults([])
    window.scrollTo(0,0)
  }
  function changeSize(value:typeof preset,n:number) {
    setPreset(value);setCustom(n)
    if(!Number.isInteger(n)||n<5||n>50)return
    const next=buildSession(learning,progress,requested,n,new Set(),Date.now(),value==='30')
    setPlan(next)
    setLevels(Object.fromEntries(next.items.map(item=>[item.concept,exerciseLevel(learning,item.concept)])))
    void save({kind:'session-size',key:'training',count:n,preset:value}).catch(()=>setError(true))
  }
  return <>
    <div className="section-heading"><div><h1>{plan.mode === 'diagnosis' ? '초기 진단' : title(plan.id)}</h1>
      <p>{plan.mode === 'new' ? '신규 학습' : plan.mode === 'review' ? '복습' : plan.mode === 'practice' ? '실전 연습' : '선택 진단'} · {baseCount}문항</p>
    </div></div>
    <section className="card">
      <p>{plan.reason}</p>
      <p>기본 {baseCount}문항 · 오답 재도전 {retryCount}문항</p>
      {baseCount<plan.requestedCount && <p role="status">이 범위에서 중복 제한을 충족한 문항은 {baseCount}개입니다. 선택한 {plan.requestedCount}개까지 채울 수 없습니다.</p>}
      <p>{finished ? '완료' : index < 0 ? '공식 상기' : (index+1) + ' / ' + plan.items.length}</p>
      <progress max={plan.items.length} value={finished ? plan.items.length : Math.max(0,index+Number(Boolean(feedback)))} aria-label="레슨 진행률" />
    </section>
    {error && <p className="notice" role="alert">기록을 저장하지 못했습니다. 다시 눌러 주세요.</p>}
    {finished ? <section className="card">
      <h2>레슨 완료</h2><p>전체 {plan.items.length}문항 · 기본 {baseCount} · 재도전 {retryCount}</p>
      <p>최초 시도 정답률 {percent(results.filter(item=>item.correct).length,results.length)}</p>
      <p>신규 문제 {freshCount}개 · 응용 정답률 {accuracy('application')} · 복습 정답률 {accuracy('review')}</p>
      <p>공식 열기 {results.filter(item=>item.formula).length+(previewed.length?1:0)}회 · 힌트 {results.filter(item=>item.hint).length}회 · 도움 적용 {results.filter(item=>item.assisted).length}문항</p>
      <p>취약 개념 {weaker.map(title).join(' · ')||'이번 세션에서 확인된 취약 개념 없음'}</p>
      <p>다음 추천 {title(nextRecommendation.id)} · {nextRecommendation.reason}</p>
      {more&&<p role="status">이 범위에 중복 없이 추가할 문항이 없습니다. 다른 단원을 선택해 보세요.</p>}
      <div className="actions">
        <Button onClick={()=>followUp(5)}>5문항 더 풀기</Button><Button onClick={()=>followUp(10)}>10문항 더 풀기</Button>
        <a className="button outline" href="#home">학습 종료</a><a className="button outline" href="#lesson-picker">다른 레슨 선택</a>
      </div>
    </section> : index < 0 ? <section className="card">
      <h2>시작 전 공식 상기</h2>
      <label className="field">학습량<select value={preset} onChange={event=>{
        const value=event.target.value as typeof preset
        changeSize(value,value==='custom'?custom:Number(value))
      }}>
        <option value="5">빠른 학습 · 5문항</option><option value="15">일반 학습 · 15문항</option>
        <option value="30">집중 학습 · 30문항</option><option value="custom">사용자 지정 · 5~50문항</option>
      </select></label>
      {preset==='custom'&&<label className="field">사용자 지정 문항 수<input type="number" min={5} max={50} value={custom}
        onChange={event=>changeSize('custom',Number(event.target.value))}/></label>}
      {!preview && <Button variant="outline" onClick={()=>setPreview(true)}>공식·적용 조건 보기</Button>}
      {preview && <>
        <p>{concept.definition}</p>
        {diagram && <StudyDiagram diagram={diagram} />}
        {helpers.map(item=>{
          const owner=studyContent.concepts.find(link=>item.conceptIds.includes(link.id))
          const conversion=studyContent.questions.find(question=>owner?.questionIds.includes(question.id)&&question.type==='calculation')
          return <section key={item.id} className="recap-formula">
            <h3>{item.title}</h3><Equation value={item.latex}/>
            <p>{owner?.definition}</p><p>{item.symbols}{item.units?' · '+item.units:''}</p>
            <p>적용 조건 · {item.condition}</p><p>단위·표기 주의 · {conversion?.conversion??item.tip} {item.tip!==conversion?.conversion?item.tip:''}</p>
            {item.id===substitution.id && <p>예제 · {item.example}</p>}
          </section>
        })}
      </>}
      <div className="actions"><Button disabled={!plan.items.length||custom<5||custom>50} onClick={()=>{
        if(preview)setPreviewed(helpers.map(item=>item.id))
        next()
      }}>학습 시작</Button>
      <Button variant="outline" disabled={!plan.items.length||custom<5||custom>50} onClick={()=>{
        next()
      }}>건너뛰고 문제 풀기</Button></div>
    </section> : current && <section className="card">
      <h2>{skillLabels[current.skill]}</h2>{current.category==='retry'&&<p>오답 재도전 · 기본 문항 수에서 제외</p>}{current.skill!=='recall' && <p>{current.text}</p>}
      {current.skill === 'recall' && <>
        <p>공식 단계 {level} · {level===1?'올바른 식 선택':shape?'식의 일부 채우기':level===2?'오른쪽 빈칸 채우기':level===3?'기호로 조립':'수식 키보드로 작성'}</p>
        <Equation value={formula.lhs + '=' + (shape?.render('\\boxed{\\phantom{xxx}}') ?? '\\boxed{\\phantom{xxx}}')} />
      </>}
      {level===5 && current.skill==='application' && !current.guided && <p>공식 단계 5 · 필요한 식을 판단해 계산하세요.</p>}
      {guided && <><p>공식 제공 · 적용 계산</p><Equation value={formula.latex} /></>}
      {graph && <StudyDiagram diagram={graph} question />}
      <form onSubmit={submit} key={current.id}>
        {current.skill==='recall' && level===1 ? <div className="choices formula-options" role="group" aria-label="공식 선택">
          {recallOptions.map(option=><div key={option} className="formula-option" onClick={()=>{if(!busy&&!feedback)setInput(option)}}>
            <label><input type="radio" name="recall" checked={input===option} disabled={busy||Boolean(feedback)} onChange={()=>setInput(option)}/>
              <span className="sr-only">{option}</span></label><FormulaPreview value={option} />
          </div>)}
        </div> : current.skill==='recall' ? <FormulaInput key={current.id} rhs={shape?.expected??formula.rhs} spec={formula}
          value={input} disabled={busy||Boolean(feedback)} free={level>=4} onChange={setInput} /> :
        current.choices ? <div className="choices" role="group" aria-label="답안 선택">{variedOrder(current.choices,session+current.id).map(([label]) =>
          <Button key={label} type="button" variant="outline" disabled={busy || Boolean(feedback)} aria-pressed={input === label}
            onClick={() => setInput(label)}>{label}</Button>)}</div> :
          <label className="field">답 입력<input value={input} inputMode={current.numeric ? 'decimal' : 'text'}
            autoComplete="off" disabled={busy || Boolean(feedback)} onChange={event => setInput(event.target.value)} /></label>}
        {!feedback && <div className="actions">
          <Button type="submit" disabled={!input.trim() || busy}>제출</Button>
          {!independent && <Button type="button" variant="outline" aria-pressed={hinted} disabled={busy} onClick={() => setHinted(true)}>힌트</Button>}
          {!independent && !guided && current.skill!=='recall' && <Button type="button" variant="outline" aria-pressed={formulaShown}
            onClick={()=>setFormulaShown(true)}>관련 공식 확인</Button>}
        </div>}
      </form>
      {formulaShown&&!feedback&&<><Equation value={formula.latex}/><p>{formula.condition}</p></>}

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

export function LearningSummary({ learning, progress }: { learning: Learning; progress:Progress }) {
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
    <p>오늘 {learning.today}/{rules.dailyMinimum}레슨 · 연속 {progress.streak}일 · 최근 7일 목표 달성 {learning.week}/7일</p>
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
