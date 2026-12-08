// SI inputs unless an output states otherwise.
const g = 9.81
const density = 1000
const area = (diameter: number) => Math.PI * diameter ** 2 / 4
export const speed = (diameter: number, flow: number) => flow / area(diameter)
export const gasPressure = (temperature: number,volume: number) => .000287 * temperature / volume
export const pressureAtDepth = (depth: number) => density * g * depth / 1000
export const reynolds = (velocity: number) => velocity * .02 / 1e-6
export const carnot = (hot: number,cold: number) => 1 - cold / hot
export const idealCop = (hot: number,cold: number) => cold / (hot - cold)
export const speedHead = (velocity: number) => velocity ** 2 / (2*g)
export const pipeLoss = (diameter: number,flow: number) => .025 * (10 / diameter) * density * speed(diameter,flow) ** 2 / 2000

type Control = { label: string; min: number; max: number; initial: number }
type Model = {
  title:string; x:Control; y?:Control; unit:string; condition:string;
  evaluate:(input:number,second:number)=>number; describe?:(value:number)=>string
}
const temperature: Control = { label:'절대온도 (K)',min:250,max:500,initial:300 }
const volume: Control = { label:'체적 (L)',min:200,max:1000,initial:500 }
const diameter: Control = { label:'관 내경 (mm)',min:20,max:80,initial:40 }
const flow: Control = { label:'유량 (L/min)',min:10,max:60,initial:30 }
export const models: Record<string,Model> = {
  gas: { title:'이상기체 압력',x:volume,y:temperature,unit:'kPa',evaluate:(v,t)=>gasPressure(t,v/1000),
    condition:'질량 1 g, 공기 근사 R=0.287 kJ/(kg·K). 절대압과 절대온도를 사용합니다.' },
  'isothermal-pressure': { title:'등온 P–V 선도',x:volume,unit:'kPa',evaluate:v=>gasPressure(300,v/1000),
    condition:'질량 1 g, T=300 K인 이상기체 모델입니다. 가로축은 체적, 세로축은 절대압입니다.' },
  'carnot-efficiency': { title:'이상 열기관 효율',x:{ label:'고온 열원 (K)',min:350,max:900,initial:600 },unit:'%',
    evaluate:t=>carnot(t,300)*100,condition:'저온 열원 300 K. 두 저장고 사이의 가역 열기관 효율입니다.' },
  'refrigerator-cop': { title:'가역 냉동기의 성적계수',x:{ label:'고온 열원 (K)',min:280,max:360,initial:310 },unit:'무차원',
    evaluate:t=>idealCop(t,270),condition:'저온 열원 270 K인 역카르노 한계입니다. 실제 냉동기의 성적계수는 더 낮습니다.' },
  'flow-area-ratio': { title:'직경과 평균 유속',x:diameter,y:flow,unit:'m/s',evaluate:(d,q)=>speed(d/1000,q/60000),
    condition:'단일 원형 관의 정상 비압축성 모델입니다. 표시한 체적 유량이 관 전체에서 일정합니다.' },
  'hydrostatic-pressure': { title:'수심에 따른 게이지압',x:{ label:'깊이 (cm)',min:0,max:500,initial:200 },unit:'kPa',
    evaluate:h=>pressureAtDepth(h/100),condition:'자유표면은 대기압, 물의 밀도는 1000 kg/m³, g=9.81 m/s²입니다.' },
  bernoulli: { title:'속도수두와 압력수두',x:{ label:'평균 유속 (m/s)',min:0,max:8,initial:4 },unit:'m',
    evaluate:v=>5-speedHead(v),describe:h=>'속도수두 '+(5-h).toFixed(2)+' m · 위치수두 2.00 m · 총수두 7.00 m',
    condition:'동일 높이의 정상 비압축·무손실 유동입니다. 세로축은 압력수두입니다.' },
  'reynolds-pipe': { title:'레이놀즈수와 유동 상태',x:{ label:'평균 유속 (mm/s)',min:25,max:500,initial:100 },unit:'무차원',
    evaluate:v=>reynolds(v/1000),describe:re=>re < 2300 ? '통상 층류' : re <= 4000 ? '전이 범위' : '통상 난류',
    condition:'관 내경 20 mm, 물의 동점성계수 10⁻⁶ m²/s를 가정합니다. 경계는 교란 조건에 따라 달라집니다.' },
  'darcy-loss': { title:'직경·유량과 관마찰 압력손실',x:diameter,y:flow,unit:'kPa',evaluate:(d,q)=>pipeLoss(d/1000,q/60000),
    condition:'길이 10 m, 물 밀도 1000 kg/m³, 다르시 계수 0.025 고정 비교입니다. 실제 계수는 레이놀즈수와 거칠기에 따라 달라집니다.' },
}
