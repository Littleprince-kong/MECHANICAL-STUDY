import { lazy, Suspense, useState } from 'react'
import { Button } from './button'
import { latexInput, tokenChoices, type FormulaEntry } from '../math/expression'

const MathBlock=lazy(()=>import('./math-block'))
export function FormulaPreview({value}:{value:string}) {
  return <Suspense fallback={<p>수식을 불러오는 중…</p>}><MathBlock value={latexInput(value)} /></Suspense>
}
type Part = string | { kind:'fraction'|'power'|'subscript'|'root'|'parentheses'; slots:Part[][] }
type Path = [number,number][]
const structures = {
  fraction:{label:'분수', slots:['분자','분모']},
  power:{label:'위첨자', slots:['지수']},
  subscript:{label:'아래첨자', slots:['첨자']},
  root:{label:'제곱근', slots:['근호 안']},
  parentheses:{label:'괄호', slots:['괄호 안']},
} as const
const keys: Record<string,string[]> = {
  '변수·숫자':[...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',...'0123456789'],
  '그리스 문자':[...'Δδεσρτημναγωπβλθφψ'],
  '연산자':['+','-','×','÷','/','=','.',',','∫','∂','d','∑','∞'],
  '공학 단위':['N','Pa','MPa','GPa','mm','m','s','kg','J','kJ','W','K','Hz','rad','L','kPa'],
}
const partLabel=(part:Part)=>typeof part==='string'?part:structures[part.kind].label
const empty='\\boxed{\\phantom{x}}'
function serialize(parts:Part[],preview=false):string {
  return parts.map(part=>{
    if (typeof part==='string') return part
    const [a,b]=part.slots.map(slot=>serialize(slot,preview)||(preview?empty:''))
    switch(part.kind) {
      case 'fraction':return '\\frac{'+a+'}{'+b+'}'
      case 'root':return '\\sqrt{'+a+'}'
      case 'power':return '^{'+a+'}'
      case 'subscript':return '_{'+a+'}'
      case 'parentheses':return '('+a+')'
    }
  }).join('')
}
function replaceAt(parts:Part[],path:Path,change:(parts:Part[])=>Part[]):Part[] {
  if (!path.length) return change(parts)
  const [[index,slot],...tail]=path
  const selected=parts[index]
  if (typeof selected==='string' || !selected) return parts
  return parts.map((part,i)=>i!==index?part:{...selected,slots:selected.slots.map((children,j)=>
    j===slot?replaceAt(children,tail,change):children)})
}
function getParts(parts:Part[],path:Path):Part[] {
  return path.reduce((level,[index,slot])=>{
    const part=level[index]
    return part&&typeof part!=='string'?part.slots[slot]:[]
  },parts)
}
const shuffle = (items:string[]) => {
  const result=[...items]
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[result[i],result[j]]=[result[j],result[i]]
  }
  return result
}
export function FormulaInput({ rhs,spec,value,onChange,disabled=false,free=false,label='답 입력' }:{
  rhs:string; spec?:FormulaEntry; value:string; onChange:(value:string)=>void; disabled?:boolean; free?:boolean; label?:string
}) {
  const [parts,setParts]=useState<Part[]>([])
  const [path,setPath]=useState<Path>([])
  const [selected,setSelected]=useState<number>()
  const [history,setHistory]=useState<{parts:Part[];value:string}[]>([])
  const [mode,setMode]=useState(free?'변수·숫자':'문제 기호')
  const [native,setNative]=useState(false)
  const [choices]=useState(()=>shuffle(tokenChoices(rhs,spec)))
  const typed=value!==serialize(parts)
  const tree=typed&&value?[value]:parts
  const active=getParts(tree,path)
  const insert=(part:Part)=>{
    const slot=replaceAt(tree,path,items=>[...items,part])
    const child=typeof part==='string'?path:[...path,[active.length,0] as [number,number]]
    commit(slot,child)
  }
  function commit(next:Part[],nextPath=path) {
    const text=serialize(next)
    if(text.length>512 || nextPath.length>8) return
    setHistory(previous=>[...previous.slice(-49),{parts,value}])
    setParts(next)
    setPath(nextPath)
    setSelected(undefined)
    onChange(text)
  }
  const change=(fn:(parts:Part[])=>Part[])=>commit(replaceAt(tree,path,fn))
  const move=(direction:number)=>{
    if(selected===undefined || !active[selected+direction])return
    const next=selected+direction
    change(items=>items.map((part,i)=>i===selected?items[next]:i===next?items[selected]:part))
    setSelected(next)
  }
  const controls=free&&mode==='문제 기호'?keys['변수·숫자']:mode==='문제 기호'?choices:keys[mode]
  return <fieldset className="formula-entry" disabled={disabled}>
    <label className="field formula-typed">{label}
      <input value={value} placeholder="아래 기호를 누르거나 키보드로 입력" maxLength={512} autoComplete="off" autoCapitalize="off" spellCheck={false}
        inputMode={native?'text':'none'} onChange={event=>{
          setHistory(previous=>[...previous.slice(-49),{parts,value}])
          setParts([]);setPath([]);setSelected(undefined);onChange(event.target.value)
        }} />
    </label>
    <Button type="button" variant="ghost" className="native-keyboard" aria-pressed={native} onClick={()=>setNative(!native)}>기기 키보드</Button>
    {value && <FormulaPreview value={typed?value:serialize(parts,true)} />}
    {path.length>0 && <div className="actions">
      <Button type="button" variant="outline" onClick={()=>{setPath(path.slice(0,-1));setSelected(undefined)}}>상위 입력칸</Button>
      {(() => {
        const [index,slot]=path.at(-1)!
        const node=getParts(tree,path.slice(0,-1))[index]
        return typeof node==='string'||!node?null:structures[node.kind].slots.map((name,i)=>
          <Button key={name} type="button" variant="outline" aria-pressed={i===slot} onClick={()=>{
            setPath([...path.slice(0,-1),[index,i]]);setSelected(undefined)
          }}>{name}</Button>)
      })()}
    </div>}
    {active.length>0 && <div className="token-grid" aria-label="입력한 기호">{active.map((part,index)=>
      <Button key={index} type="button" variant="outline" aria-pressed={selected===index}
        onClick={()=>setSelected(index)}>{partLabel(part)}</Button>)}</div>}
    {(value || history.length>0) && <div className="actions formula-edit">
      <Button type="button" variant="outline" disabled={selected===undefined || typeof active[selected]==='string'}
        onClick={()=>{if(selected!==undefined){setPath([...path,[selected,0]]);setSelected(undefined)}}}>안쪽 편집</Button>
      <Button type="button" variant="outline" aria-label="왼쪽으로 이동" disabled={selected===undefined||selected===0} onClick={()=>move(-1)}>←</Button>
      <Button type="button" variant="outline" aria-label="오른쪽으로 이동" disabled={selected===undefined||selected>=active.length-1} onClick={()=>move(1)}>→</Button>
      <Button type="button" variant="outline" disabled={!active.length} onClick={()=>change(items=>items.filter((_,i)=>i!==(selected??items.length-1)))}>삭제</Button>
      <Button type="button" variant="outline" disabled={!history.length} onClick={()=>{
        const previous=history.at(-1)
        if(!previous)return
        setParts(previous.parts);setPath([]);setSelected(undefined);onChange(previous.value)
        setHistory(history.slice(0,-1))
      }}>실행 취소</Button>
      <Button type="button" variant="outline" disabled={!value} onClick={()=>commit([],[])}>초기화</Button>
    </div>}
    <div className="token-grid">{Object.entries(structures).map(([kind,item])=>
      <Button type="button" key={kind} variant="outline" onClick={()=>insert({kind:kind as keyof typeof structures,slots:item.slots.map(()=>[])})}>{item.label}</Button>)}</div>
    <label className="field">기호 키보드
      <select value={mode} onChange={event=>setMode(event.target.value)}>
        {!free && <option>문제 기호</option>}
        {Object.keys(keys).map(key=><option key={key}>{key}</option>)}
      </select>
    </label>
    <div className="token-grid" aria-label="기호 선택">{controls.map(token=><Button key={token} type="button" variant="outline"
      onClick={()=>insert(token==='×'?'*':token==='÷'?'/':token)}>{token.startsWith('[')?token.slice(1,-1):token}</Button>)}</div>
  </fieldset>
}
