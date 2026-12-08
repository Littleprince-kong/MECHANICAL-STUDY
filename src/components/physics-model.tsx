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
  const top = Math.max(...points)
  const bottom = Math.min(0,...points)
  const plotY = (n: number) => 117 - 88 * (n-bottom)/(top-bottom || 1)
  const plotX = (n: number) => 32 + 190 * (n-model.x.min)/(model.x.max-model.x.min)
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
    <svg className="simulation-plot" viewBox="0 0 244 142" role="img" aria-label={model.title+' 변화 그래프'}>
      <path d="M32 24V117H226" fill="none" stroke="currentColor" />
      <polyline points={points.map((n,i)=>(32+i*190/24)+','+plotY(n)).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx={plotX(x)} cy={plotY(value)} fill="currentColor" r="4" />
      <text x="34" y="15" fill="currentColor" fontSize="10">{model.unit}</text>
      <text x="32" y="133" fill="currentColor" fontSize="10">{model.x.min}</text>
      <text x="222" y="133" textAnchor="end" fill="currentColor" fontSize="10">{model.x.max}</text>
    </svg>
  </section>
}
