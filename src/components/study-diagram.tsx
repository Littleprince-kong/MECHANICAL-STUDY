import { useId, useRef } from 'react'
import { Button } from './button'

type Diagram = { id:string; title:string; shapes:string[] }
const axes:Record<string,[string,string]> = {
  pv:['체적 V','압력 P'], otto:['체적 V','압력 P'], ts:['엔트로피 S','온도 T'], stress:['변형률 ε','응력 σ'],
}
export function StudyDiagram({ diagram, question=false }: {diagram:Diagram;question?:boolean}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const titleId=useId()
  const caption=question&&diagram.id==='pv'?'등온 P–V 선도':diagram.title
  const axis=axes[diagram.id]
  const drawing=()=> <svg viewBox="0 18 200 140" preserveAspectRatio="xMidYMid meet" role="img"
    aria-label={caption+(axis?' · 가로축 '+axis[0]+', 세로축 '+axis[1]:'')}>
    {diagram.shapes.map(path=><path key={path} d={path} fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinejoin="round" />)}
    {axis && <g fill="currentColor" fontSize="9"><text x="8" y="28">{axis[1]}</text>
      <text x="191" y="148" textAnchor="end">{axis[0]}</text></g>}
  </svg>
  return <figure className="diagram">
    {drawing()}
    <figcaption>{caption}{axis&&!question&&' · 축의 관계를 보여주는 개략도'}</figcaption>
    <Button type="button" variant="ghost" onClick={()=>dialog.current?.showModal()}>도식 확대</Button>
    <dialog ref={dialog} className="diagram-dialog" aria-labelledby={titleId}>
      <h2 id={titleId}>{caption}</h2>
      {drawing()}
      <Button type="button" onClick={()=>dialog.current?.close()}>닫기</Button>
    </dialog>
  </figure>
}
