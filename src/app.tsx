import { concepts as availableLessons } from './learning/bank'
import { diversePractice, sessionPrompt, variedOrder } from './learning/session'
import { StudyDiagram } from './components/study-diagram'
import { FormulaInput } from './components/formula-entry'
import { compareExpression } from './math/expression'
import { PhysicsModel } from "./components/physics-model"
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { runningRelease, useStudyPwa } from './pwa'
import {
  ArrowLeft, ArrowRight, BookOpen, Bookmark, CalendarDays, ChartNoAxesColumn, Check, ChevronRight,
  ClipboardList, Clock3, Cog, Flame, House, PanelRight, RotateCcw, Search, Settings,
  Sigma, Target, WifiOff, X,
} from 'lucide-react'
import { Button } from './components/button'
import { content as catalog, studyContent as content, difficultyLabel, examRules, units, type Formula, type Question } from './content'
import { add, backup, dayOffset, isDue, localDay, project, receive, studyRecords, prepareStudyUpdate, guest, legacyScopes, recoverScope, type Progress } from './store'
import { dueLessons, learningState, planLesson, type Learning } from './learning/engine'
import { ChooseLesson, LearningSummary, Lesson, resumeLessonHref } from './learning/ui'

const tabs = [
  { id: 'home', title: '홈', icon: House },
  { id: 'concept', title: '개념', icon: BookOpen },
  { id: 'formula', title: '공식', icon: Sigma },
  { id: 'problem', title: '문제', icon: ClipboardList },
  { id: 'review', title: '복습', icon: RotateCcw },
] as const
type Page = typeof tabs[number]['id'] | 'settings' | 'stats' | 'search' | 'lesson' | 'lesson-picker'
type Route = { page: Page; id: string }
const pages: Page[] = [...tabs.map(tab => tab.id),'settings','stats','search','lesson','lesson-picker']
function readRoute(): Route {
  const [page,id] = location.hash.slice(1).split('/')
  return { page: pages.includes(page as Page) ? page as Page : 'home', id: id ?? '' }
}
const href = (page: Page, id?: string) => '#' + page + (id ? '/' + id : '')
const go = (page: Page,id?: string) => { location.hash = href(page,id) }
const dateLabel = (date: number) => new Intl.DateTimeFormat('ko-KR',{ month:'short',day:'numeric',timeZone:'Asia/Seoul' }).format(date)
const pct = (value: number, whole: number) => whole ? Math.round(value * 100 / whole) : 0
const rate = (value: number, whole: number) => whole ? pct(value,whole) + '%' : '—'
const ratingLabels = ['모름','어려움','알고 있음','완벽히 암기']
const countKeys = ['concept','formula','problem'] as const
const countLabels = ['개념','공식','문제']
const icons = [BookOpen,Sigma,ClipboardList]
const getUnit = (id: string) => units.find(unit => unit.id === id)
const getSubject = (unit: string) => content.subjects.find(subject => subject.id === getUnit(unit)?.subject)
const getFormula = (id: string) => content.formulas.find(item => item.id === id)
const getConcept = (id: string) => content.concepts.find(item => item.id === id)
const getRecordedQuestion = (id: string) => catalog.questions.find(item => item.id === id)
const getQuestion = (id: string) => content.questions.find(item => item.id === id)

const RenderMath = lazy(() => import('./components/math-block'))
function MathBlock({ value, zoom }: { value: string; zoom?:boolean }) {
  return <Suspense fallback={<p className="math" role="status">수식을 불러오는 중…</p>}><RenderMath value={value} zoom={zoom} /></Suspense>
}
function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={'card ' + className}>{children}</section>
}
function Heading({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="section-heading"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{action}</div>
}
function Empty({ children }: { children: ReactNode }) { return <p className="empty">{children}</p> }
function Bar({ value, label }: { value: number; label: string }) {
  return <progress className="bar" max={100} value={Math.min(100,value)} aria-label={label} />
}
function Item({ page, id, title, sub }: { page: Page; id: string; title: string; sub?: string }) {
  return <a className="item" href={href(page,id)}><span><strong>{title}</strong>{sub && <small>{sub}</small>}</span><ChevronRight size={17} /></a>
}
function Source({ id }: { id: string }) {
  const source = content.sources.find(item => item.id === id)
  return <p className="source">참고 자료 · {source?.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> : source?.title}</p>
}
function BookmarkButton({ active, click }: { active: boolean; click: () => void }) {
  return <Button variant="outline" aria-label="즐겨찾기" aria-pressed={active} onClick={click}>
    <Bookmark size={18} fill={active ? 'currentColor' : 'none'} />
  </Button>
}
function sevenDays() { return Array.from({ length: 7 },(_,index) => dayOffset(Date.now(),index - 6)) }
function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return minutes >= 60 ? Math.floor(minutes / 60) + '시간 ' + minutes % 60 + '분' : minutes + '분'
}
function Week({ progress }: { progress: Progress }) {
  const rows = sevenDays().map(day => {
    const data = progress.activity.get(localDay(day))
    return { day, value: data?.total ?? 0 }
  })
  const max = Math.max(1,...rows.map(item => item.value))
  return <div className="week">{rows.map(({ day,value }) =>
    <div key={day}><strong>{value}</strong><div className="week-track"><i style={{ height: Math.max(4, value / max * 100) + '%' }} /></div>
      <small>{new Intl.DateTimeFormat('ko-KR',{ weekday:'short',timeZone:'Asia/Seoul' }).format(day)}</small></div>)}</div>
}
function Home({ progress, learning, now }: { progress: Progress; learning: Learning; now:number }) {
  const resume = resumeLessonHref()
  const recommended = planLesson(learning,progress,'')
  const today = progress.activity.get(localDay(now))
  const goal = learning.today ? 100 : 0
  const dueFormulas = content.formulas.filter(item => isDue(progress.formulas.get(item.id)?.due ?? Infinity,now)).length
  const dueQuestions = [...progress.answers].filter(([id,item]) => reviewEntry(id) && item.unresolved && isDue(item.due,now)).length
  const dayNumber = (date: string) => Date.parse(date + 'T00:00:00Z') / 86400000
  const days = progress.settings.date ? dayNumber(progress.settings.date) - dayNumber(localDay(now)) : undefined
  const position = progress.position
  const last = position && (getConcept(position.key) ?? getFormula(position.key) ?? getQuestion(position.key))
  return <>
    <Heading title="학습 대시보드" text={new Intl.DateTimeFormat('ko-KR',{ dateStyle:'full',timeZone:'Asia/Seoul' }).format(Date.now())}
      action={<Button asChild variant="outline"><a href={href('settings')}><Settings size={17} /> 설정</a></Button>} />
    <section className="hero">
      <div className="hero-copy"><span className="hero-label"><Target size={17} /> 오늘의 학습 목표</span>
        <h2>오늘의 추천 레슨</h2>
        <p>{recommended.reason}</p>
        <p>오늘 {learning.today}레슨 · 최소 목표 1레슨</p>
        <Button asChild className="hero-button"><a href={href('lesson')}>학습 시작 <ArrowRight size={17} /></a></Button>

      </div>
      <div className="goal-ring" style={{ '--goal': goal + '%' } as React.CSSProperties}><div><strong>{goal}%</strong><small>목표 달성률</small></div></div>
    </section>
    <div className="actions">
      <Button asChild variant="outline"><a href={href('lesson-picker')}>레슨 직접 선택</a></Button>
      {resume && <Button asChild variant="outline"><a href={resume}>진행 중인 레슨 이어서</a></Button>}
      {last && position && <Button asChild variant="outline"><a href={href(position.page,position.key)}>마지막 학습 · {last.title}</a></Button>}
    </div>
    <div className="summary-grid">
      {countKeys.map((key,index) => {
        const Icon = icons[index]
        return <a className="card metric" data-testid={'daily-'+key} href={href(key)} key={key}>
          <span className="metric-icon"><Icon size={19} /></span><div><p>{countLabels[index]}</p>
            <strong>{today?.[key] ?? 0}<small> / {progress.settings[key]}</small></strong></div>
          <Bar value={pct(today?.[key] ?? 0,progress.settings[key])} label={countLabels[index] + ' 목표'} />
        </a>
      })}
    </div>
    <div className="home-grid">
      <Card><div className="card-title"><h2>과목별 학습 진도</h2><a href={href('stats')}>상세 통계 <ChevronRight size={16} /></a></div>
        {subjectProgress(progress).map((subject,index) => (
          <div className="subject-progress" key={subject.id} data-testid={'subject-'+subject.id}><span>{String(index+1).padStart(2,'0')}</span>
            <div><div><strong>{subject.title}</strong><small>{subject.completed} / {subject.lessons}</small></div>
              <Bar value={pct(subject.completed,subject.lessons)} label={subject.title} /></div></div>
        ))}
      </Card>
      <Card><div className="card-title"><h2>최근 7일 학습량</h2><ChartNoAxesColumn size={20} /></div><Week progress={progress} /></Card>
      <Card><div className="card-title"><h2>오늘 복습</h2><RotateCcw size={19} /></div>
        <Item page="lesson" id="review" title={'레슨 복습 예정 ' + dueLessons(learning,now).length + '개'} />
        <Item page="review" id="formula" title={'복습 예정 공식 ' + dueFormulas + '개'} />
        <Item page="review" id="problem" title={'복습 예정 오답 ' + dueQuestions + '개'} /></Card>
      <Card><div className="card-title"><h2>학습 기록</h2><Clock3 size={19} /></div><div className="quick-stats">
        <span><Flame size={18} /> 연속 <strong>{progress.streak}일</strong></span><span><Clock3 size={18} /> 누적 <strong>{formatTime(progress.seconds)}</strong></span>
        <a href={href('settings')}><CalendarDays size={18} /> {days === undefined ? '시험일 설정' : days === 0 ? 'D-Day' : days > 0 ? 'D-' + days : 'D+' + -days}</a>
      </div></Card>
    </div>
  </>
}

function Outline({ page, id }: Route) {
  const current = getConcept(id) ?? getFormula(id) ?? getQuestion(id)
  const subject = current && getSubject(current.unit)
  return <aside className="outline-panel">
    <span className="aside-title"><PanelRight size={17} /> {page === 'home' ? '학습 범위' : '과목 목차'}</span>
    {content.subjects.map(item => <details key={item.id} open={item.id === subject?.id ? true : undefined}>
      <summary>{item.title}</summary>
      {item.chapters.map(chapter => <div className="outline-chapter" key={chapter.id}><small>{chapter.title}</small>
        {chapter.units.map(unit => {
          const first = (page === 'formula' ? content.formulas : page === 'problem' ? content.questions : content.concepts).find(item => item.unit === unit.id)
          return first && <a key={unit.id} href={href(page === 'formula' || page === 'problem' ? page : 'concept',first.id)}>{unit.title}</a>
        })}</div>)}
    </details>)}
    <p className="source">공식 출제기준 대조 전 · 검토 필요</p>
  </aside>
}
type Save = (...args: Parameters<typeof add> extends [string,...infer Rest] ? Rest : never) => Promise<void>
function ConceptPage({ id, progress, save }: { id: string; progress: Progress; save: Save }) {
  const [filter,setFilter] = useState('all')
  const selected = getConcept(id)
  const diagram = content.diagrams.find(item => item.id === selected?.diagram)
  if (!selected) return <>
    <Heading title="개념 학습" text="핵심 개념을 읽고 공식과 연습문제로 연결하세요." />
    <label className="field">보기<select value={filter} onChange={event => setFilter(event.target.value)}>
      <option value="all">전체 개념</option><option value="thermo">열역학·열전달</option><option value="fluids">유체역학</option><option value="favorites">즐겨찾기</option><option value="again">다시 보기</option><option value="incomplete">미완료</option>
      {content.subjects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>
    {(() => {
      const items = content.concepts.filter(item =>
        filter === 'all' || (filter === 'favorites' && progress.favorites.has(item.id)) ||
        (filter === 'again' && progress.again.has(item.id)) || (filter === 'incomplete' && !progress.done.has(item.id)) ||
        getSubject(item.unit)?.id === filter ||
        (getSubject(item.unit)?.id === 'thermal' && (filter === 'fluids' ? getUnit(item.unit)?.chapter === '유체역학' :
          filter === 'thermo' && getUnit(item.unit)?.chapter !== '유체역학')))
      return items.length ? <div className="catalog">{items.map(item => <Card key={item.id}>
        <Item page="concept" id={item.id} title={item.title} sub={getUnit(item.unit)?.title + (progress.done.has(item.id) ? ' · 완료' : '')} /></Card>)}</div> : <Empty>해당하는 개념이 없습니다.</Empty>
    })()}
  </>
  return <>
    <a className="back" href={href('concept')}><ArrowLeft size={17} /> 개념 목록</a>
    <Heading title={selected.title} text={getSubject(selected.unit)?.title + ' · ' + getUnit(selected.unit)?.title}
      action={<BookmarkButton active={progress.favorites.has(id)} click={() => void save({ kind:'favorite',key:id,value:!progress.favorites.has(id) }).catch(() => undefined)} />} />
    <Card><h2>핵심 정의</h2><p>{selected.definition}</p><p>{selected.simple}</p>
      {diagram && <StudyDiagram diagram={diagram} />}
      <details className="study-details"><summary>상세 원리와 적용 조건</summary><p>{selected.principle}</p><p>{selected.condition}</p></details>
      <details className="study-details"><summary>실무 사례와 주의사항</summary><p>{selected.application}</p><p>{selected.caution}</p><p>{selected.confusion}</p></details>
      <Source id={selected.source} />
    </Card>
    <PhysicsModel id={id} />
    <Card><h2>관련 공식 및 연습문제</h2>{selected.formulaIds.filter(getFormula).map(key => {
      const formula = getFormula(key)!
      return <div key={key}><MathBlock value={formula.latex} zoom /><p>{formula.symbols}</p><Item page="formula" id={key} title={formula.title} /></div>
    })}{selected.questionIds.filter(getQuestion).map(key => <Item key={key} page="problem" id={key} title={getQuestion(key)!.title} />)}</Card>
    <div className="actions"><Button onClick={() => void save({ kind:'concept',key:id,done:!progress.done.has(id) }).catch(() => undefined)}><Check size={18} />
      {progress.done.has(id) ? '학습 완료 취소' : '학습 완료'}</Button>
      <Button variant="outline" aria-pressed={progress.again.has(id)} onClick={() => void save({ kind:'again',key:id,value:!progress.again.has(id) }).catch(() => undefined)}>
        {progress.again.has(id) ? '다시 보기 해제' : '다시 보기'}</Button></div>
  </>
}
function useHotkeys(handler: (event: KeyboardEvent) => void) {
  useEffect(() => {
    const callback = (event: KeyboardEvent) => {
      const target = event.target
      if (event.defaultPrevented || (target instanceof Element && target.closest('input,textarea,select,[contenteditable]'))) return
      handler(event)
    }
    window.addEventListener('keydown',callback)
    return () => window.removeEventListener('keydown',callback)
  },[handler])
}
function FormulaCard({ formula, progress, save }: { formula: Formula; progress: Progress; save: Save }) {
  const [flipped,setFlipped] = useState(false)
  const [mode,setMode] = useState(false)
  const [attempt,setAttempt] = useState('')
  const [blankResult,setBlankResult] = useState('')
  const [rating,setRating] = useState<number>()
  const ratingPending = useRef(false)
  const nextDue = content.formulas.filter(item => item.id !== formula.id &&
    isDue(progress.formulas.get(item.id)?.due ?? Infinity))
    .sort((a,b) => progress.formulas.get(a.id)!.due - progress.formulas.get(b.id)!.due)[0]
  const nextFormula = nextDue ?? content.formulas[content.formulas.findIndex(item => item.id === formula.id) + 1]
  const state = progress.formulas.get(formula.id)
  useHotkeys(event => {
    if (event.code === 'Space' && !event.ctrlKey && !event.metaKey && !mode &&
      !(event.target instanceof Element && event.target.closest('button,a,summary'))) {
      event.preventDefault()
      setFlipped(value => !value)
    }
  })
  return <>
    <a className="back" href={href('formula')}><ArrowLeft size={17} /> 공식 목록</a>
    <Heading title={formula.title} text={getUnit(formula.unit)?.title} action={<BookmarkButton
      active={progress.favorites.has(formula.id)} click={() => void save({ kind:'favorite',key:formula.id,value:!progress.favorites.has(formula.id) }).catch(() => undefined)} />} />
    <div className="actions">
      <Button variant={mode ? 'outline' : 'default'} onClick={() => setMode(false)}>플래시카드</Button>
      <Button variant={mode ? 'default' : 'outline'} onClick={() => { setMode(true); setFlipped(false); setBlankResult('') }}>빈칸 채우기</Button>
    </div>
    <Card className="flash">
      {mode && <form onSubmit={event => {
        event.preventDefault()
        const verdict=compareExpression(attempt,formula.rhs,formula)
        setBlankResult(verdict==='correct'?'정답입니다.':verdict==='incorrect'?'식이 다릅니다. 기호, 순서, 부호를 확인하세요.':'동치를 자동으로 확인할 수 없습니다. 아래 해설과 비교하세요.')
        setFlipped(true)
      }}>
        <MathBlock value={formula.lhs + '=\\boxed{\\phantom{xxx}}'} />
        <FormulaInput rhs={formula.rhs} spec={formula} label="등호 오른쪽 수식" value={attempt}
          onChange={value=>{setAttempt(value);setFlipped(false);setBlankResult('')}} />
        <Button type="submit" disabled={!attempt.trim()}>답 확인</Button>{blankResult && <p role="status">{blankResult}</p>}
      </form>}
      {flipped ? <><MathBlock value={formula.latex} zoom /><p>{formula.symbols}</p>{formula.units && <p>{formula.units}</p>}
        <dl><dt>적용 조건</dt><dd>{formula.condition}</dd><dt>계산 예제</dt><dd>{formula.example}</dd>{formula.application && <><dt>실무 적용</dt><dd>{formula.application}</dd></>}<dt>암기 팁</dt><dd>{formula.tip}</dd></dl>
        <Source id={formula.source} />
      </> : !mode && <><h2>공식과 적용 조건을 떠올려 보세요</h2><p className="keyboard-hint">Space 키로 정답 확인</p></>}
      {!mode && <Button variant="outline" onClick={() => setFlipped(value => !value)}>{flipped ? '앞면 보기' : '정답 확인'}</Button>}
    </Card>
    {flipped && <Card><h2>암기 평가</h2><div className="rating-grid">{ratingLabels.map((label,index) =>
      <Button key={label} variant="outline" aria-pressed={rating === index} disabled={rating !== undefined} onClick={() => {
        if (ratingPending.current) return
        ratingPending.current = true
        void save({ kind:'formula',key:formula.id,rating:index })
          .then(() => setRating(index)).catch(() => { ratingPending.current = false })
      }}>{label}</Button>)}</div>{rating !== undefined && <div className="actions">
        <p role="status">{ratingLabels[rating]} 평가를 저장했습니다.</p>
        <Button asChild><a href={nextFormula ? href('formula',nextFormula.id) : href('formula')}>
          {nextDue ? '다음 복습 공식' : nextFormula ? '다음 공식' : '공식 목록'} <ArrowRight size={17} />
        </a></Button>
      </div>}</Card>}
    {state && <p className="source">다음 복습 · {dateLabel(state.due)} · {state.source==='lesson'?'레슨 인출 평가':ratingLabels[state.rating]}</p>}
    <Card>{formula.conceptIds.filter(getConcept).map(id => <Item key={id} page="concept" id={id} title={getConcept(id)!.title} sub="관련 개념" />)}</Card>
  </>
}
function FormulaPage({ id, progress, save }: { id: string; progress: Progress; save: Save }) {
  const [query,setQuery] = useState('')
  const [mode,setMode] = useState('all')
  const formula = getFormula(id)
  if (formula) return <FormulaCard key={formula.id} formula={formula} progress={progress} save={save} />
  const items = content.formulas.filter(item => (mode === 'all' || progress.favorites.has(item.id)) &&
    (item.title + ' ' + item.symbols + ' ' + item.latex).toLowerCase().includes(query.trim().toLowerCase()))
  return <><Heading title="공식 암기" text="플래시카드와 빈칸 문제로 공식을 연습하세요." />
    <div className="controls"><label className="field">공식 검색<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="공식명, 기호 검색" /></label>
      <label className="field">보기<select value={mode} onChange={event => setMode(event.target.value)}><option value="all">전체 공식</option><option value="favorites">즐겨찾기</option></select></label></div>
    {items.length ? <div className="catalog">{items.map(item => <Card key={item.id}><Item page="formula" id={item.id} title={item.title}
      sub={progress.formulas.has(item.id) ? '다음 복습 · ' + dateLabel(progress.formulas.get(item.id)!.due) : getUnit(item.unit)?.title} /></Card>)}</div>
      : <Empty>공식을 찾지 못했습니다.</Empty>}</>
}

function QuestionFeedback({ question, choice }: { question: Question; choice?: number }) {
  return <Card className="feedback"><h2>{choice === undefined ? '미응답' : choice === question.correct ? '정답입니다' : '오답입니다'}</h2>
    <p><strong>정답 · {question.correct + 1}번</strong> {question.choices[question.correct]}</p>
    <dl><dt>해설</dt><dd>{question.explanation}</dd><dt>풀이 과정</dt><dd>{question.steps}</dd>
      <dt>단위 변환</dt><dd>{question.conversion}</dd><dt>틀리기 쉬운 이유</dt><dd>{question.trap}</dd></dl>
    {question.conceptIds.filter(getConcept).map(id => <Item key={id} page="concept" id={id} title={getConcept(id)!.title} sub="관련 개념" />)}
    {question.formulaIds.filter(getFormula).map(id => <Item key={id} page="formula" id={id} title={getFormula(id)!.title} sub="사용 공식" />)}
    <Source id={question.source} />
  </Card>
}

function shuffle<T>(items: T[]) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[result[index],result[other]] = [result[other],result[index]]
  }
  return result
}

function scoreExam(questions: Question[], choices: Record<string,number>) {
  const scores = content.subjects.map(subject => {
    const items = questions.filter(question => getSubject(question.unit)?.id === subject.id)
    const correct = items.filter(question => choices[question.id] === question.correct).length
    return { ...subject, correct, total: items.length, score: items.length ? correct * 100 / items.length : 0 }
  })
  const average = scores.reduce((sum,item) => sum + item.score,0) / scores.length
  const failed = scores.filter(item => item.score < examRules.passSubject)
  return { scores, average, failed, passed: average >= examRules.passAverage && failed.length === 0 }
}

function ProblemRun({ questions, exam, progress, save, leave, visit, onActive }: {
  questions: Question[]; exam: boolean; progress: Progress; save: Save; leave: () => void; visit: (id: string) => void; onActive:(active:boolean)=>void
}) {
  const [shuffleKey] = useState(()=>crypto.randomUUID())
  const [index,setIndex] = useState(0)
  const [choices,setChoices] = useState<Record<string,number>>({})
  const [submitted,setSubmitted] = useState(new Set<string>())
  const [marked,setMarked] = useState(new Set<string>())
  const [ended,setEnded] = useState(false)
  useEffect(()=>{onActive(!ended);return ()=>onActive(false)},[ended,onActive])
  const [memo,setMemo] = useState('')
  const [deadline] = useState(() => Date.now() + Math.ceil(questions.length * examRules.minutesPerSubject / examRules.itemsPerSubject) * 60000)
  const [now,setNow] = useState(Date.now)
  const [saving,setSaving] = useState(false)
  const [saveError,setSaveError] = useState(false)
  const lock = useRef(false)
  const feedback = useRef<HTMLDivElement>(null)
  const questionStart = useRef<HTMLHeadingElement>(null)
  const focusAfterChange = useRef<'question' | 'feedback'>(undefined)
  const question = questions[index]
  const chosen = choices[question.id]
  const questionDiagram=content.diagrams.find(item=>item.id===sessionPrompt(question.id)?.graph)
  const answered = submitted.has(question.id) || ended
  const display = exam || questions.length>1 ? variedOrder([0,1,2,3],shuffleKey+question.id) : [0,1,2,3]
  useLayoutEffect(() => {
    if (focusAfterChange.current === 'question') questionStart.current?.focus()
    if (focusAfterChange.current === 'feedback') feedback.current?.focus()
    focusAfterChange.current = undefined
  },[index,answered])
  const jump = (target: number) => {
    if (lock.current) return
    const next = Math.min(questions.length - 1,Math.max(0,target))
    if (next === index) return
    focusAfterChange.current = 'question'
    setIndex(next)
  }
  const pick = (choice: number) => {
    if (!answered && !lock.current && (!exam || Date.now() < deadline))
      setChoices(previous => ({ ...previous, [question.id]: choice }))
  }
  const submit = async () => {
    if (lock.current || ended || (!exam && (chosen === undefined || answered))) return
    lock.current = true
    setSaving(true)
    setSaveError(false)
    try {
      if (exam) {
        const answerEvents = questions.filter(item => choices[item.id] !== undefined).map(item =>
          ({ kind:'answer' as const,key:item.id,choice:choices[item.id],correct:choices[item.id] === item.correct }))
        await save({ kind:'exam',key:'practice',choices,questions:questions.map(item => item.id) },...answerEvents)
        setEnded(true)
      } else {
        await save({ kind:'answer',key:question.id,choice:chosen,correct:chosen === question.correct })
        focusAfterChange.current = 'feedback'
        setSubmitted(previous => new Set(previous).add(question.id))
      }
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
      lock.current = false
    }
  }
  useEffect(() => {
    if (!exam || ended) return
    const timer = setInterval(() => setNow(Date.now()),1000)
    return () => clearInterval(timer)
  },[exam,ended])
  useEffect(() => {
    if (exam && now >= deadline && !ended && !saveError) void submit()
  },[now,exam,deadline,ended,saveError])
  useEffect(() => { if (!exam) visit(question.id) },[question.id,exam])
  useHotkeys(event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    if (/^[1-4]$/.test(event.key)) { event.preventDefault(); pick(display[Number(event.key) - 1]) }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      jump(index + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  const remaining = Math.max(0,Math.ceil((deadline - now) / 1000))
  const score = ended ? scoreExam(questions,choices) : undefined
  return <>
    <Button variant="ghost" onClick={leave}><ArrowLeft size={17}/> 문제 설정</Button>
    <Heading title={exam ? '연습 모의고사' : 'CBT 문제풀이'}
      text={(index + 1) + ' / ' + questions.length + ' · ' + (question.mental ? '암산 가능' : '계산 필요')}
      action={exam && !ended ? <strong className="timer" aria-label="남은 시간">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2,'0')}</strong> : undefined} />
    {score && <Card><h2>{score.passed ? '연습 기준 합격' : '연습 기준 미달'} · 평균 {score.average.toFixed(1)}점</h2>
      {score.scores.map(item => <p key={item.id}>{item.title} · {item.score.toFixed(1)}점 ({item.correct}/{item.total}) {score.failed.includes(item) && '· 과락'}</p>)}</Card>}
    {exam && <Card><div className="card-title"><h2>문항 이동</h2><span>{Object.keys(choices).length}개 응답</span></div><div className="number-grid">
      {questions.map((item,i) => <Button type="button" key={item.id} variant={i === index ? 'default' : 'outline'}
        className={choices[item.id] !== undefined ? 'number-answered' : ''} aria-label={String(i+1) + '번' + (marked.has(item.id) ? ' 표시됨' : '')}
        aria-current={i === index ? 'step' : undefined} onClick={() => jump(i)}>{i+1}{marked.has(item.id) && '•'}</Button>)}
    </div></Card>}
    <div className="problem-grid"><Card><div className="card-title"><span className="tag">{getUnit(question.unit)?.title} · {difficultyLabel(question.difficulty)}</span>
      <BookmarkButton active={progress.favorites.has(question.id)}
        click={() => void save({ kind:'favorite',key:question.id,value:!progress.favorites.has(question.id) }).catch(() => undefined)} /></div>
      <h2 className="question-prompt" ref={questionStart} tabIndex={-1}>{question.prompt}</h2>
      {questionDiagram&&<StudyDiagram diagram={questionDiagram} question />}
      <div className="choices" role="group" aria-label="답안 선택">
        {display.map((i,position) => <Button key={i} variant="outline" aria-pressed={chosen === i}
          className={answered ? i === question.correct ? 'correct-choice' : chosen === i ? 'chosen-wrong' : 'answered-choice' : ''}
          disabled={answered || saving} onClick={() => pick(i)}><span>{position+1}</span>{question.choices[i]}{answered && i === question.correct && <span className="answer-mark">정답</span>}{answered && i === chosen && i !== question.correct && <span className="answer-mark">내 답</span>}</Button>)}
      </div>
      <div className="actions problem-actions"><Button variant="outline" disabled={index === 0} onClick={() => jump(index - 1)}>이전</Button>
        <Button variant="outline" disabled={index === questions.length - 1} onClick={() => jump(index + 1)}>다음</Button>
        {exam && !ended && <Button variant="outline" aria-pressed={marked.has(question.id)} onClick={() => setMarked(previous => {
          const next = new Set(previous)
          if (next.has(question.id)) next.delete(question.id)
          else next.add(question.id)
          return next
        })}>마킹</Button>}
        {!answered && <Button disabled={saving || (!exam && chosen === undefined)} onClick={() => void submit()}>{exam ? '시험 제출' : '정답 제출'}</Button>}
      </div>
      {saveError && <p role="alert">저장하지 못했습니다. 제출을 다시 누르세요.</p>}
    </Card>
    {answered && <div className="question-feedback" ref={feedback} tabIndex={-1} aria-label="풀이 결과">
      <QuestionFeedback question={question} choice={chosen} />
      {!exam && <Button className="continue-problem" onClick={index < questions.length - 1 ? () => jump(index + 1) : leave}>
        {index < questions.length - 1 ? '다음 문제' : '문제 설정으로'} <ArrowRight size={17} />
      </Button>}
    </div>}
    <Card className="problem-tools"><h2>풀이 도구</h2>
      {(!exam || ended) && <details className="study-details"><summary>관련 공식</summary>{question.formulaIds.filter(getFormula).map(id => {
        const formula = getFormula(id)!
        return <div key={id}><MathBlock value={formula.latex} zoom /><p>{formula.symbols}</p></div>
      })}</details>}
      <label className="field">계산 메모<textarea rows={5} value={memo} onChange={event => setMemo(event.target.value)} placeholder="계산 과정 기록" /></label>
      <p className="source keyboard-hint">1–4 답안 선택 · ← → 문항 이동</p>
    </Card></div>
  </>
}
const modes = [
  ['subject','과목별'],['unit','단원별'],['random','랜덤'],['wrong','오답'],
  ['favorite','즐겨찾기'],['calculation','계산'],['concept','개념'],['exam','모의고사'],
] as const
function Problems({ id, progress, learning, save, visit, onActive }: { id: string; progress: Progress; learning:Learning; save: Save; visit: (id: string) => void; onActive:(active:boolean)=>void }) {
  const [mode,setMode] = useState('random')
  const activeUnits = units.filter(unit => content.questions.some(item => item.unit === unit.id))
  const activeSubjects = content.subjects.filter(subject => activeUnits.some(unit => unit.subject === subject.id))
  const [subject,setSubject] = useState(activeSubjects[0]?.id ?? '')
  const [unit,setUnit] = useState(activeUnits[0]?.id ?? '')
  const [difficulty,setDifficulty] = useState('all')
  const [mental,setMental] = useState('all')
  const [count,setCount] = useState('5')
  const [run,setRun] = useState<{ questions: Question[]; exam: boolean; limit:number }>()
  const direct = getQuestion(id)
  const bank = content.questions.filter(item => {
    if (mode === 'exam') return true
    if (difficulty !== 'all' && difficultyLabel(item.difficulty) !== difficulty) return false
    if (mental === 'mental' && !item.mental || mental === 'calculator' && item.mental) return false
    switch (mode) {
      case 'subject': return getSubject(item.unit)?.id === subject
      case 'unit': return item.unit === unit
      case 'wrong': return (progress.answers.get(item.id)?.misses ?? 0) > 0
      case 'favorite': return progress.favorites.has(item.id)
      case 'calculation': case 'concept': return item.type === mode
      default: return true
    }
  })
  const resourceCount = Math.min(...content.subjects.map(item => bank.filter(question => getSubject(question.unit)?.id === item.id).length))
  const examCount = Math.min(examRules.practiceItemsPerSubject,resourceCount)
  if (direct || run) return <>
    {run && run.questions.length<run.limit && <p className="notice">이 조건에서 중복 제한을 충족한 {run.questions.length}/{run.limit}문항을 출제합니다.</p>}
    <ProblemRun key={direct?.id ?? 'session'} questions={direct ? [direct] : run!.questions}
    exam={direct ? false : run!.exam} progress={progress} save={save} visit={visit} onActive={onActive}
    leave={() => { setRun(undefined); go('problem') }} /></>
  return <>
    <Heading title="문제풀이" text="과목이나 유형을 선택해 4지선다 문제를 푸세요." />
    <Card><h2>학습 모드</h2><div className="actions">{modes.map(([key,title]) => <Button key={key}
      variant={mode === key ? 'default' : 'outline'} onClick={() => setMode(key)}>{title}</Button>)}</div>
      {mode === 'exam' ? examCount === 0 ? <p>모든 과목에 검증된 문제가 준비되면 모의고사를 시작할 수 있습니다.</p> : <p>과목당 {examCount}문항 · 총 {examCount * content.subjects.length}문항 · 연습용 기준으로 채점합니다.</p>
        : <div className="controls">
          {mode === 'subject' && <label className="field">과목<select value={subject} onChange={event => setSubject(event.target.value)}>
            {activeSubjects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
          {mode === 'unit' && <label className="field">단원<select value={unit} onChange={event => setUnit(event.target.value)}>
            {activeUnits.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
          <label className="field">난이도<select value={difficulty} onChange={event => setDifficulty(event.target.value)}>
            <option value="all">전체</option>{['기초','일반','심화'].map(level => <option key={level}>{level}</option>)}
          </select></label>
          <label className="field">문제 수<select value={count} onChange={event => setCount(event.target.value)}>
            {[5,10,20,'전체'].map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="field">계산 유형<select value={mental} onChange={event => setMental(event.target.value)}>
            <option value="all">모두</option><option value="mental">암산 가능</option><option value="calculator">계산 필요</option></select></label>
        </div>}
      <p>선택 가능한 문제 {bank.length}개 · 직접 제작 연습문제</p>
      <Button disabled={bank.length === 0 || (mode === 'exam' && examCount === 0)} onClick={() => {
        const limit = count === '전체' ? bank.length : Number(count)
        const questions = mode === 'exam' ? content.subjects.flatMap(item =>
          shuffle(bank.filter(question => getSubject(question.unit)?.id === item.id)).slice(0,examCount))
          : diversePractice(bank,limit,learning,progress,mode==='wrong')
        if(!questions.length)return
        setRun({ questions, exam: mode === 'exam', limit:mode==='exam'?questions.length:limit })
        void save({kind:'practice-set',key:crypto.randomUUID(),questionIds:questions.map(item=>item.id)}).catch(()=>undefined)
      }}>문제 시작 <ArrowRight size={17} /></Button>
    </Card>
  </>
}

function reviewEntry(id:string) {
  const question=getQuestion(id)
  if(question)return {...question,page:'problem' as const,routeId:id}
  const session=sessionPrompt(id)
  if(!session)return undefined
  const concept=getConcept(session.concept)
  if(!concept)return undefined
  return {id,title:session.text,unit:concept.unit,conceptIds:session.conceptIds,formulaIds:session.formulaIds,
    page:'lesson' as const,routeId:concept.id}
}

function subjectProgress(progress:Progress){
  return content.subjects.map(subject=>{
    const belongs=(unit:string)=>getUnit(unit)?.subject===subject.id
    const lessons=availableLessons.filter(item=>belongs(item.unit))
    return {...subject,lessons:lessons.length,completed:lessons.filter(item=>progress.completedLessons.has(item.id)).length,
      concepts:content.concepts.filter(item=>belongs(item.unit)).length,
      formulas:content.formulas.filter(item=>belongs(item.unit)).length,
      questions:content.questions.filter(item=>belongs(item.unit)).length}
  })
}
function Review({ id, progress }: { id: string; progress: Progress }) {
  const mode = id === 'problem' || id === 'concept' ? id : 'formula'
  const [dueOnly,setDueOnly] = useState(false)
  const now = Date.now()
  const wrong = [...progress.answers].flatMap(([key,state]) => {
    const item=reviewEntry(key)
    return item && state.misses && (!dueOnly || state.unresolved && isDue(state.due,now)) ? [item] : []
  })
  const formulas = content.formulas.filter(item => {
    const state = progress.formulas.get(item.id)
    return state && (!dueOnly || isDue(state.due,now))
  }).sort((a,b) => progress.formulas.get(a.id)!.due - progress.formulas.get(b.id)!.due)
  const concepts = content.concepts.filter(item => progress.again.has(item.id))
  const weak = units.map(unit => ({
    ...unit, misses: wrong.filter(question => question.unit === unit.id)
      .reduce((sum,question) => sum + (progress.answers.get(question.id)?.misses ?? 0),0),
  })).filter(unit => unit.misses).sort((a,b) => b.misses - a.misses)
  return <><Heading title="복습" text="공식 복습 일정과 오답 기록을 확인하세요." />
    <div className="actions">{[['formula','공식 복습'],['problem','오답노트'],['concept','다시 볼 개념']].map(([key,label]) =>
      <Button asChild key={key} variant={mode === key ? 'default' : 'outline'}><a href={href('review',key)}>{label}</a></Button>)}</div>
    {mode !== 'concept' && <label className="check"><input type="checkbox" checked={dueOnly} onChange={event => setDueOnly(event.target.checked)} /> 기한이 지난 항목만</label>}
    {mode === 'formula' && (formulas.length ? <Card>{formulas.map(item =>
      <Item key={item.id} page="formula" id={item.id} title={item.title} sub={'다음 복습 · ' + dateLabel(progress.formulas.get(item.id)!.due)} />)}</Card>
      : <Empty>표시할 공식이 없습니다. 공식 카드에서 암기 평가를 남겨 보세요.</Empty>)}
    {mode === 'problem' && (wrong.length ? <><Card><h2>취약 단원</h2><p>{weak.map(item => item.title + ' ' + item.misses + '회').join(' · ')}</p></Card>
      {wrong.map(item => {
        const state = progress.answers.get(item.id)!
        return <Card key={item.id}><Item page={item.page} id={item.routeId} title={item.title} sub={getUnit(item.unit)?.title + (item.page==='problem'?' · 다시 풀기':' · 관련 레슨 복습')} />
          <p>오답 {state.misses}회 · 마지막 오답 {dateLabel(state.lastMiss)} · 정답률 {rate(state.correct,state.attempts)}</p>
          <p>{state.unresolved ? '다음 복습 ' + dateLabel(state.due) : '최근 응답 정답'}</p>
          {item.conceptIds.filter(getConcept).map(id => <Item key={id} page="concept" id={id} title={getConcept(id)!.title} sub="관련 개념" />)}
          {item.formulaIds.filter(getFormula).map(id => <Item key={id} page="formula" id={id} title={getFormula(id)!.title} sub="관련 공식" />)}
        </Card>
      })}</> : <Empty>표시할 오답이 없습니다.</Empty>)}
    {mode === 'concept' && (concepts.length ? <Card>{concepts.map(item =>
      <Item key={item.id} page="concept" id={item.id} title={item.title} sub={getUnit(item.unit)?.title} />)}</Card> : <Empty>다시 보기로 표시한 개념이 없습니다.</Empty>)}
  </>
}

function Stats({ progress }: { progress: Progress }) {
  const questions = [...progress.answers.values()]
  const attempts = questions.reduce((sum,item) => sum + item.attempts,0)
  const correct = questions.reduce((sum,item) => sum + item.correct,0)
  const accuracy = (unitIds:string[]) => [...progress.answers].reduce((acc,[id,state]) => {
    const unit=getRecordedQuestion(id)?.unit??getConcept(state.concept??'')?.unit??sessionPrompt(id)?.unit
    if(!unit||!unitIds.includes(unit))return acc
    return { total: acc.total + (state?.attempts ?? 0), correct: acc.correct + (state?.correct ?? 0) }
  },{ total:0,correct:0 })
  const weakness = units.map(unit => ({ ...unit,...accuracy([unit.id]) }))
    .filter(item => item.total).sort((a,b) => a.correct / a.total - b.correct / b.total || b.total - a.total)
  const mastered = content.formulas.filter(item => progress.formulas.get(item.id)?.rating === 3).length
  const completed = content.concepts.filter(item => progress.done.has(item.id)).length
  return <>
    <Heading title="학습 통계" text="이 기기에 저장된 학습 기록에서 계산합니다." />
    <div className="summary-grid">
      <Card><h2>개념 완료율</h2><strong>{pct(completed,content.concepts.length)}%</strong></Card>
      <Card><h2>공식 암기율</h2><strong>{pct(mastered,content.formulas.length)}%</strong><p>완벽히 암기 평가 기준</p></Card>
      <Card><h2>누적 풀이</h2><strong>{attempts}회</strong><p>정답률 {rate(correct,attempts)}</p></Card>
    </div>
    <div className="home-grid"><Card><h2>과목별 정답률</h2>{content.subjects.map(subject => {
      const value = accuracy(units.filter(unit=>unit.subject===subject.id).map(unit=>unit.id))
      return <p key={subject.id}>{subject.title} · {rate(value.correct,value.total)} ({value.correct}/{value.total})</p>
    })}</Card><Card><h2>취약 단원 순위</h2>{weakness.length ? weakness.map(unit =>
      <p key={unit.id}>{unit.title} · {rate(unit.correct,unit.total)} ({unit.correct}/{unit.total})</p>) : <Empty>문제를 풀면 정답률을 표시합니다.</Empty>}</Card>
      <Card><h2>최근 7일 학습량</h2><Week progress={progress} /></Card>
      <Card><h2>최근 7일 정답률</h2>{sevenDays().map(at => {
        const day = progress.activity.get(localDay(at))
        return <p key={at}>{dateLabel(at)} · {rate(day?.correct ?? 0,day?.problem ?? 0)}</p>
      })}</Card></div>
    <Card><h2>과목별 공개 콘텐츠</h2>{subjectProgress(progress).map(subject=>
      <p key={subject.id}>{subject.title} · 개념 {subject.concepts} · 공식 {subject.formulas} · 객관식 {subject.questions} · 레슨 {subject.completed}/{subject.lessons}</p>)}
      <p className="source">Q-Net 공식 범위 대조 전입니다.</p></Card>
    <Card><h2>모의고사 기록</h2>{progress.exams.length ? progress.exams.map(event => {
      const score = scoreExam(event.questions.map(getRecordedQuestion).filter((item): item is Question => Boolean(item)),event.choices)
      return <details className="study-details" key={event.id}><summary>{dateLabel(event.at)} · {score.average.toFixed(1)}점 · {score.passed ? '합격' : '기준 미달'}</summary>
        {event.questions.map(getQuestion).filter((item): item is Question => Boolean(item)).map(item =>
          <QuestionFeedback key={item.id} question={item} choice={event.choices[item.id]} />)}</details>
    }) : <Empty>아직 모의고사 기록이 없습니다.</Empty>}</Card>
  </>
}

function SearchPage() {
  const [query,setQuery] = useState('')
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => { field.current?.focus() },[])
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const groups = [
    { page:'concept' as const, name:'개념', items:content.concepts },
    { page:'formula' as const, name:'공식', items:content.formulas },
    { page:'problem' as const, name:'문제', items:content.questions },
  ].map(group => ({ ...group, items: words.length ? group.items.filter(item => {
    const linked = 'conceptIds' in item ? item.conceptIds.map(id => getConcept(id)?.title).join(' ') : ''
    const text = [Object.values(item).join(' '),linked,getUnit(item.unit)?.title,getUnit(item.unit)?.chapter,getSubject(item.unit)?.title].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  }) : [] }))
  return <><Heading title="통합 검색" text="개념, 공식, 과목, 단원, 문제를 함께 검색하세요." />
    <label className="field">검색어<input ref={field} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="예: 볼스크류, 굽힘응력, 베르누이" /></label>
    {words.length > 0 && (groups.some(group => group.items.length) ? groups.filter(group => group.items.length).map(group =>
      <Card key={group.page}><h2>{group.name} · {group.items.length}개</h2>{group.items.map(item =>
        <Item key={item.id} page={group.page} id={item.id} title={item.title} sub={getUnit(item.unit)?.title} />)}</Card>) : <Empty>검색 결과가 없습니다.</Empty>)}
  </>
}

const releaseDate=(date:string|number)=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(new Date(date))
function SettingsPage({ progress, save, pwa }: { progress: Progress; save: Save; pwa:ReturnType<typeof useStudyPwa> }) {
  const scopes = useLiveQuery(legacyScopes) ?? []
  const [message,setMessage] = useState('')
  const notify = async (action: () => Promise<void>, success: string) => {
    setMessage('')
    try { await action(); setMessage(success) }
    catch { setMessage('작업에 실패했습니다. 입력값과 연결 상태를 확인해 주세요.') }
  }
  const handleSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const theme = form.get('theme') as Progress['settings']['theme']
    const value = { theme, date: String(form.get('date')), concept: Number(form.get('concept')),
      formula: Number(form.get('formula')), problem: Number(form.get('problem')) }
    void notify(() => save({ kind:'settings',key:'preferences',value }),'설정을 저장했습니다.')
  }
  return <><Heading title="설정" text="학습 목표, 화면 및 백업을 관리하세요." />
    {scopes.length > 0 && <Card><h2>이 기기의 이전 기록</h2>
      <p>이전에 연결된 학습 기록을 선택해 현재 로컬 기록에 합칠 수 있습니다.</p>
      {scopes.map(([scope,count]) => <Button key={scope} variant="outline" onClick={() =>
        void notify(() => recoverScope(scope),'이전 기록을 합쳤습니다.')}>이전 기록 {scope.slice(-6)} · {count}건 가져오기</Button>)}
    </Card>}
    <Card><h2>학습 목표 및 화면</h2><form onSubmit={handleSettings} key={JSON.stringify(progress.settings)}>
      <div className="settings-grid"><label className="field">시험일<input name="date" type="date" defaultValue={progress.settings.date} /></label>
        <label className="field">화면 테마<select name="theme" defaultValue={progress.settings.theme}>
          <option value="system">기기 설정</option><option value="light">라이트</option><option value="dark">다크</option></select></label>
        {countKeys.map((key,index) => <label key={key} className="field">{countLabels[index]} 일일 목표<input min={1} max={100}
          required name={key} type="number" defaultValue={progress.settings[key]} /></label>)}</div>
      <Button type="submit">설정 저장</Button>
    </form></Card>
    <Card><h2>앱 버전과 업데이트</h2>
      <dl>
        <dt>접속 주소</dt><dd>{location.origin}</dd>
        <dt>실행 모드</dt><dd>{matchMedia('(display-mode: standalone)').matches ||
          (navigator as Navigator & {standalone?:boolean}).standalone ? '홈 화면 앱' : '브라우저'}</dd>
        <dt>현재 실행 버전</dt><dd data-testid="running-release">{runningRelease.commit.slice(0,12)}</dd>
        <dt>최신 배포 버전</dt><dd data-testid="latest-release">{pwa.latest?.commit.slice(0,12)??'확인 전'}</dd>
        <dt>빌드 시간 (한국시간)</dt><dd>{releaseDate(runningRelease.builtAt)}</dd>
        <dt>학습 콘텐츠 버전</dt><dd>{runningRelease.contentVersion}</dd>
        <dt>마지막 업데이트 확인 (한국시간)</dt><dd>{pwa.lastChecked?releaseDate(pwa.lastChecked):'확인 전'}</dd>
      </dl>
      {pwa.checkError&&<p role="status">최신 버전을 확인하거나 내려받지 못했습니다. 현재 버전을 계속 사용할 수 있습니다.</p>}
      {pwa.latest&&pwa.latest.id!==runningRelease.id&&!pwa.ready&&!pwa.checkError&&
        <p role="status">새 버전 리소스를 준비하는 중입니다.</p>}
      <Button disabled={pwa.checking||pwa.applying} variant="outline" onClick={pwa.checkForUpdate}>
        {pwa.checking?'확인 중…':'업데이트 확인'}
      </Button>
    </Card>
    <Card><h2>앱 설치와 오프라인 학습</h2><p>iPhone Safari에서 공유 메뉴를 열고 홈 화면에 추가를 선택하세요.</p>
      <p>처음 온라인에서 앱을 열고 오프라인 준비 안내가 표시되면 연결 없이 학습할 수 있습니다.</p></Card>
    <Card><h2>학습 기록 백업</h2><div className="actions">
      <Button variant="outline" onClick={() => void notify(async () => {
        const events = await studyRecords(guest)
        const url = URL.createObjectURL(new Blob([JSON.stringify({ version:1,events },null,2)],{ type:'application/json' }))
        const link = document.createElement('a')
        link.href = url; link.download = 'mechanical-study-' + localDay() + '.json'; link.click()
        setTimeout(() => URL.revokeObjectURL(url),1000)
      },'백업 파일을 만들었습니다.')}>JSON 내보내기</Button>
      <label className="button outline file-label">JSON 가져오기<input type="file" accept=".json,application/json" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (!file) return
        void notify(async () => {
          const records = backup.parse(JSON.parse(await file.text()))
          await receive(guest,records.events)
        },'백업을 병합했습니다.')
      }} /></label></div>
    </Card>
    {message && <p role="status">{message}</p>}
  </>
}

export function App() {
  const [route,setRoute] = useState(readRoute)
  const [error,setError] = useState('')
  const [online,setOnline] = useState(navigator.onLine)
  const [clock,setClock]=useState(Date.now)
  useEffect(()=>{
    const update=()=>setClock(Date.now())
    const timer=setInterval(update,15000)
    document.addEventListener('visibilitychange',update)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online',update)
    window.addEventListener('offline',update)
    return () => {
      window.removeEventListener('online',update)
      window.removeEventListener('offline',update)
    }
  },[])
  const events = useLiveQuery(() => studyRecords(guest),[])
  const now=Math.max(clock,Date.now())
  const learning = useMemo(() => learningState(events ?? [],now),[events,clock])
  const progress = useMemo(() => project(events ?? [],now),[events,clock])
  const pwa=useStudyPwa()
  const {needsRefresh,offlineReady,setOfflineReady,applyUpdate,applying,updateError}=pwa
  const [problemActive,setProblemActive]=useState(false)
  const save: Save = async (...items) => {
    try {
      await add(guest,...items)
      setError('')
    } catch (error) {
      setError('학습 기록을 저장하지 못했습니다. 다시 시도해 주세요.')
      throw error
    }
  }
  const visit = (page: 'concept' | 'formula' | 'problem',key: string) =>
    void save({ kind:'position',page,key }).catch(() => undefined)
  useEffect(() => {
    const update = () => { setRoute(readRoute()); window.scrollTo(0,0) }
    window.addEventListener('hashchange',update)
    return () => window.removeEventListener('hashchange',update)
  },[])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = progress.settings.theme === 'dark' || progress.settings.theme === 'system' && media.matches
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark ? '#141c18' : '#f6f8f7')
    }
    apply()
    media.addEventListener('change',apply)
    return () => media.removeEventListener('change',apply)
  },[progress.settings.theme])
  useEffect(() => {
    if (route.page === 'concept' && getConcept(route.id)) visit('concept',route.id)
    if (route.page === 'formula' && getFormula(route.id)) visit('formula',route.id)
  },[route.page,route.id])
  useEffect(() => {
    if (!['concept','formula','problem','review','lesson'].includes(route.page)) return
    let started = document.visibilityState === 'visible' ? Date.now() : undefined
    const checkpoint = () => {
      if (started === undefined) return
      const now = Date.now()
      const seconds = Math.min(90,Math.floor((now - started) / 1000))
      if (!seconds) return
      started = now
      void save({ kind:'time',key:'study',seconds }).catch(() => undefined)
    }
    const visibility = () => {
      if (document.visibilityState === 'hidden') {
        checkpoint()
        started = undefined
      } else {
        started = Date.now()
      }
    }
    const timer = setInterval(checkpoint,30000)
    document.addEventListener('visibilitychange',visibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange',visibility)
      checkpoint()
    }
  },[route.page])
  useHotkeys(event => {
    if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') || event.key === '/') {
      event.preventDefault()
      if (route.page === 'search') document.querySelector<HTMLInputElement>('main input[type="search"]')?.focus()
      else go('search')
    }
  })
  const page = route.page
  return <div className="shell">
    <div className="sidebar"><a className="brand" href={href('home')}><span><Cog size={22} /></span>
      <div><strong>기계기사 학습</strong><small>일반기계기사</small></div></a>
      <nav className="nav" aria-label="주 메뉴">{tabs.map(tab => <a key={tab.id} href={href(tab.id)}
        aria-current={page === tab.id ? 'page' : undefined}><tab.icon size={21} /><span>{tab.title}</span></a>)}</nav>
      <div className="sidebar-foot"><a href={href('settings')}><Settings size={19} /> <span>설정</span></a></div>
    </div>
    <div className="workspace">
      <header className="topbar">
        <a className="mobile-brand" href={href('home')}><Cog size={21} /> 기계기사 학습</a>
        <span className="local-status">{online ? <span className="status-dot" /> : <WifiOff size={16} />}
          {online ? '로컬 학습' : '오프라인'}</span>
        <Button asChild variant="outline" className="search-trigger"><a href={href('search')} aria-label="통합 검색">
          <Search size={18} /><span>통합 검색</span><kbd>⌘ / Ctrl K</kbd></a></Button>
      </header>
      <div className="layout">
        <main id="main">
          {error && <p role="alert" className="notice">{error}</p>}
          {needsRefresh && <div className="notice"><span role="status">
            {updateError?'업데이트를 적용하지 못했습니다. 학습 기록 저장 또는 연결 상태를 확인한 후 다시 시도하세요.':'새로운 학습 콘텐츠 및 앱 업데이트가 준비되었습니다.'}
            {problemActive&&page==='problem'&&' 문제풀이를 마치거나 나간 뒤 적용할 수 있습니다.'}
          </span><div className="actions">
            <Button disabled={applying||(problemActive&&page==='problem')} onClick={()=>void applyUpdate(prepareStudyUpdate)}>
              {applying?'업데이트 중…':'업데이트하기'}
            </Button>
            <Button variant="outline" disabled={applying} onClick={pwa.defer}>나중에</Button>
          </div></div>}
          {offlineReady && !needsRefresh && page === 'home' && <div className="notice" role="status"><span>오프라인 학습 준비가 완료되었습니다.</span>
            <Button variant="ghost" aria-label="안내 닫기" onClick={() => setOfflineReady(false)}><X size={16} /></Button></div>}
          {!events ? <p role="status">학습 기록을 불러오는 중…</p> : <>
            {page === 'home' && <Home progress={progress} learning={learning} now={now} />}
            {page === 'concept' && <ConceptPage id={route.id} progress={progress} save={save} />}
            {page === 'formula' && <FormulaPage id={route.id} progress={progress} save={save} />}
            {page === 'problem' && <Problems key={route.id} id={route.id} progress={progress} learning={learning} save={save} visit={id => visit('problem',id)} onActive={setProblemActive} />}
            {page === 'review' && <><Button asChild variant="outline"><a href={href('lesson','review')}>추천 레슨 복습 · {dueLessons(learning,now).length}개 예정</a></Button><Review id={route.id} progress={progress} /></>}
            {page === 'settings' && <SettingsPage progress={progress} save={save} pwa={pwa} />}
            {page === 'stats' && <><LearningSummary learning={learning} progress={progress} /><Stats progress={progress} /></>}
            {page === 'lesson' && <Lesson key={route.id} requested={route.id} learning={learning} progress={progress} save={save} />}
            {page === 'lesson-picker' && <ChooseLesson />}
            {page === 'search' && <SearchPage />}
          </>}
        </main>
        <Outline {...route} />
      </div>
    </div>
  </div>
}
