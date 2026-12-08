import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export default function MathBlock({ value }: { value: string }) {
  const html = useMemo(() => katex.renderToString(value,{ displayMode:true, throwOnError:false, trust:false }),[value])
  return <div className="math" role="region" aria-label="수식" tabIndex={0} dangerouslySetInnerHTML={{ __html: html }} />
}
