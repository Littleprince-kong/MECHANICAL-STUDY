import { useState } from 'react'
import { models } from '../units/physics'

export function PhysicsModel({ id }: { id: string }) {
  const model = models[id]
  return model ? <Simulation key={id} model={model} /> : null
}
function Simulation({ model }: { model: (typeof models)[string] }) {
  const [x,setX] = useState(model.x.initial)
  const [y,setY] = useState(model.y?.initial ?? 0)
  const value = model.evaluate(x,y)
  const points = Array.from({length:25},(_,i) => model.evaluate(model.x.min + (model.x.max-model.x.min)*i/24,y))
  // Preserve the same scale across both controls. Current models are monotonic in each input.
  const extrema=[model.x.min,model.x.max].flatMap(n=>
    [model.y?.min??0,model.y?.max??0].map(second=>model.evaluate(n,second)))
  const top = Math.max(...extrema)
  const bottom = Math.min(0,...extrema)
  const marks=[bottom,(top+bottom)/2,top]
  const plotY = (n: number) => 117 - 88 * (n-bottom)/(top-bottom || 1)
  const plotX = (n: number) => 47 + 180 * (n-model.x.min)/(model.x.max-model.x.min)
  return <section className="card">
    <h2>{model.title} 실험</h2>
    <p>{model.condition}</p>
    <label className="field">{model.x.label} · {x}
      <input type="range" min={model.x.min} max={model.x.max} value={x} onChange={event=>setX(+event.target.value)} />
    </label>
    {model.y && <label className="field">{model.y.label} · {y}
      <input type="range" min={model.y.min} max={model.y.max} value={y} onChange={event=>setY(+event.target.value)} />
    </label>}
    <output aria-live="polite">{Number(value.toPrecision(4))} {model.unit}{model.describe && ' · ' + model.describe(value)}</output>
    <svg className="simulation-plot" viewBox="0 0 250 157" preserveAspectRatio="xMidYMid meet" role="img"
      aria-label={model.title+' 변화 그래프 · 가로축 '+model.x.label+' · 세로축 '+model.unit}>
      <path d="M47 24V117H231" fill="none" stroke="currentColor" />
      <polyline points={points.map((n,i)=>(47+i*180/24)+','+plotY(n)).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx={plotX(x)} cy={plotY(value)} fill="currentColor" r="4" />
      {marks.map(n=><g key={n}><path d={'M43 '+plotY(n)+'h4'} stroke="currentColor" />
        <text x="41" y={plotY(n)+3} textAnchor="end" fill="currentColor" fontSize="9">{Number(n.toPrecision(3))}</text></g>)}
      <text x="49" y="15" fill="currentColor" fontSize="10">{model.title} ({model.unit})</text>
      <text x="47" y="133" fill="currentColor" fontSize="10">{model.x.min}</text>
      <text x="227" y="133" textAnchor="end" fill="currentColor" fontSize="10">{model.x.max}</text>
      <text x="137" y="149" textAnchor="middle" fill="currentColor" fontSize="10">{model.x.label}</text>
    </svg>
  </section>
}
