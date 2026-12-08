import { useId, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { Button } from './button'

export default function MathBlock({ value, zoom=false }: { value: string; zoom?:boolean }) {
  const html = useMemo(() => katex.renderToString(value,{ displayMode:true, throwOnError:false, trust:false }),[value])
  const modal=useRef<HTMLDialogElement>(null)
  const heading=useId()
  const [opened,setOpened]=useState(false)
  return <>
    <div className="math" role="region" aria-label="수식" tabIndex={0} dangerouslySetInnerHTML={{ __html: html }} />
    {zoom && <><Button type="button" variant="ghost" onClick={()=>{setOpened(true);modal.current?.showModal()}}>수식 확대</Button>
      <dialog ref={modal} className="diagram-dialog math-dialog" aria-labelledby={heading} onClose={()=>setOpened(false)}>
        <h2 id={heading}>수식 확대</h2>
        {opened && <div className="math" tabIndex={0} dangerouslySetInnerHTML={{ __html:html }} />}
        <Button type="button" onClick={()=>modal.current?.close()}>닫기</Button>
      </dialog></>}
  </>
}
