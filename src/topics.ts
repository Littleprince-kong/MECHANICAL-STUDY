export const sources = [
  { id: 'qnet', title: 'Q-Net 일반기계기사 · 공식 범위 확인 대상', url: 'https://www.q-net.or.kr/crf005.do?id=crf00503&jmCd=1021' },
  { id: 'statics', title: 'Engineering Statics: Open & Interactive', url: 'https://engineeringstatics.org/' },
  { id: 'physics', title: 'OpenStax University Physics, Volumes 1–2', url: 'https://openstax.org/details/books/university-physics-volume-1' },
  { id: 'design', title: 'Shigley’s Mechanical Engineering Design, 11th ed.' },
  { id: 'materials', title: 'Callister & Rethwisch, Materials Science and Engineering, 10th ed.' },
  { id: 'manufacturing', title: 'Groover, Fundamentals of Modern Manufacturing, 7th ed.' },
  { id: 'thermal', title: 'Çengel et al., Thermodynamics: An Engineering Approach, 9th ed.' },
  { id: 'fluid', title: 'Çengel & Cimbala, Fluid Mechanics: Fundamentals and Applications, 4th ed.' },
]
export const subjects = [
  { id: 'design', title: '기계제도 및 설계', chapters: [
    { id: 'drawing', title: '기계제도', units: [{ id: 'fits', title: '치수와 끼워맞춤' }] },
    { id: 'elements', title: '기계요소설계', units: [{ id: 'drive', title: '동력 전달' }, { id: 'screw', title: '나사와 직선 구동' }] },
  ] },
  { id: 'materials', title: '기계재료 및 제작', chapters: [
    { id: 'material', title: '기계재료', units: [{ id: 'properties', title: '재료의 기계적 성질' }] },
    { id: 'production', title: '기계제작', units: [{ id: 'cutting', title: '절삭 가공' }, { id: 'forming', title: '소성 가공' }] },
  ] },
  { id: 'structure', title: '구조 해석', chapters: [
    { id: 'statics', title: '정역학', units: [{ id: 'balance', title: '힘과 평형' }] },
    { id: 'mechanics', title: '재료역학', units: [{ id: 'axial', title: '축하중' }, { id: 'beam', title: '굽힘' }, { id: 'twist', title: '비틀림' }, { id: 'vibration', title: '기계진동' }] },
  ] },
  { id: 'thermal', title: '열·유체 해석', chapters: [
    { id: 'heat', title: '열역학과 열전달', units: [{ id: 'energy', title: '상태와 에너지' }, { id: 'processes', title: '기체의 상태변화' }, { id: 'phase-change', title: '증기와 증기표' }, { id: 'thermo-cycles', title: '제2법칙과 사이클' }, { id: 'transfer', title: '열전달' }] },
    { id: 'fluids', title: '유체역학', units: [{ id: 'fluid-properties', title: '유체 물성' }, { id: 'flow', title: '유체 운동' }, { id: 'pressure', title: '압력과 수두' }, { id: 'losses', title: '관내 유동과 손실' }, { id: 'external-flow', title: '경계층과 외부 유동' }, { id: 'fluid-machines', title: '유체기계와 유량 측정' }] },
  ] },
]

// Each topic supplies one concept, one formula, and two original practice questions.
type Topic = {
  id: string; unit: string; title: string; source: string;
  definition: string; simple: string; principle: string; condition: string; application: string; caution: string; confusion: string;
  latex: string; lhs: string; rhs: string; symbols: string; input: string; result: number; unitLabel: string;
  steps: string; conversion: string; diagram?: string;
}
const rows = String.raw`
clearance|fits|최소 틈새|design|구멍 최소 치수에서 축 최대 치수를 뺀 값|가장 작은 구멍과 가장 큰 축의 조합으로 구한다.|최악 조건은 작은 구멍과 큰 축의 조합이다.|동일 기준치와 단위의 한계 치수를 사용한다.|가이드 축 조립 가능 여부 확인|음수이면 해당 극한 조합은 죔새다.|최대 틈새는 구멍 최대와 축 최소를 사용한다.|C_{\min}|D_{\min}-d_{\max}|Dmin: 구멍 최소(mm), dmax: 축 최대(mm)|구멍 최소 20.03 mm, 축 최대 20.01 mm|0.02|mm|20.03 − 20.01 = 0.02|같은 mm 단위를 유지한다.|fit
gear|drive|기어 속도비|design|종동 기어 톱니 수를 구동 기어 톱니 수로 나눈 값|큰 종동 기어는 느리게 돈다.|맞물림에서 두 피치원의 접선 속도 크기는 같다.|평행축 외접 기어 한 쌍의 회전수 크기를 비교한다.|감속기 첫 단계 선정|외접 기어의 회전 방향은 서로 반대다.|속도비는 토크비와 정의를 섞지 않는다.|i|z_2/z_1|z₁: 구동 잇수, z₂: 종동 잇수(무차원)|구동 20개, 종동 60개|3|무차원|60 ÷ 20 = 3|잇수는 무차원이다.|gears
torque|drive|토크|statics|회전축에 대한 힘의 모멘트|같은 힘이라도 축에서 멀수록 잘 돌린다.|모멘트 크기는 힘과 회전축에서 작용선까지 수직거리의 곱이다.|한 축에 대한 힘의 모멘트 크기를 구한다.|볼트 체결용 렌치 길이 산정|힘의 작용선까지 수직거리를 사용한다.|에너지와 차원이 같지만 토크는 N·m로 적는다.|M|Fd_\perp|F: 힘(N), d⊥: 수직거리(m)|힘 40 N, 수직거리 0.25 m|10|N·m|40 × 0.25 = 10|거리 250 mm는 0.25 m다.|torque
shaft-power|drive|축 동력|design|회전축이 단위 시간에 전달하는 일|토크가 그대로면 빨리 돌수록 동력이 크다.|미소 회전에서 한 일은 토크와 회전각의 곱이다.|축과 같은 방향의 토크 성분을 사용한다.|모터의 정격 출력으로 축 토크 환산|rpm을 각속도 단위로 환산한다.|각속도와 분당 회전수를 구분한다.|P|T\omega|T: 토크(N·m), ω: 각속도(rad/s)|토크 10 N·m, 각속도 20 rad/s|200|W|10 × 20 = 200|rpm이 주어지면 2π/60을 곱한다.|
ballscrew|screw|볼스크류 이송|design|나사의 회전을 축 방향 이동으로 변환|한 바퀴 돌 때 리드만큼 이동한다.|회전수에 한 회전당 이송량을 곱하면 이동량이다.|스텝 손실과 백래시를 무시하고 운동학을 계산한다.|XY 스테이지 목표 이송 속도 계산|다줄 나사의 리드는 피치에 줄 수를 곱한다.|피치는 이웃한 나사산 사이 간격이다.|v|Ln|L: 리드(mm/rev), n: 회전수(rev/min)|리드 5 mm/rev, 회전수 120 rev/min|600|mm/min|5 × 120 = 600|m/s로 바꾸려면 60000으로 나눈다.|screw
density|properties|밀도|physics|부피당 질량|같은 부피라면 밀도가 큰 쪽의 질량이 크다.|균질한 시편에서 질량은 부피에 비례한다.|평균 밀도 또는 균질 재료의 밀도를 구한다.|플레이트의 중량과 관성 추정|속이 빈 부품의 재료 밀도에는 재료 부피를 사용한다.|비중은 기준 물질에 대한 밀도의 비다.|\rho|m/V|m: 질량(kg), V: 부피(m³)|질량 8 kg, 부피 0.001 m³|8000|kg/m³|8 ÷ 0.001 = 8000|1 L = 0.001 m³다.|
modulus|properties|영률|materials|일축 선형 탄성에서 응력과 변형률의 비|응력 대비 늘어남이 적을수록 영률이 크다.|응력–변형률 곡선의 선형 구간 기울기다.|일축 선형 탄성 구간을 사용한다.|재료를 바꿨을 때 지지대 처짐 비교|탄성계수와 항복강도는 독립적으로 검토한다.|강성은 재료와 부품 형상의 영향을 받는다.|E|\sigma/\varepsilon|σ: 응력(Pa), ε: 변형률(무차원)|응력 200 MPa, 변형률 0.001|200|GPa|200 MPa ÷ 0.001 = 200000 MPa = 200 GPa|1000 MPa = 1 GPa다.|stress
elongation|properties|파단 연신율|materials|인장 시험 후 표점 거리의 영구 증가율|파단될 때까지 얼마나 길어졌는지 나타낸다.|파단 후 맞댄 두 시험편의 표점 거리로 구한다.|시험 규격에 맞는 동일 초기 표점 길이 기준으로 비교한다.|굽힘 가공 소재의 연성 비교|표점 길이가 다른 시험 결과는 직접 비교에 주의한다.|단면 수축률은 면적 변화를 나타낸다.|A|100(L_f-L_0)/L_0|Lf: 최종 표점 거리(mm), L₀: 초기 표점 거리(mm)|초기 50 mm, 최종 60 mm|20|%|100 × (60 − 50) ÷ 50 = 20|두 길이에 같은 단위를 사용한다.|
cut-speed|cutting|선삭 절삭 속도|manufacturing|공작물 표면이 공구를 지나는 속도|지름이 크면 한 바퀴에 더 긴 거리를 지난다.|직경과 원주율로 구한 원주에 분당 회전수를 곱한다.|원통 선삭에서 공구 접촉부 직경을 사용한다.|공구 권장 절삭 속도에 맞춰 스핀들 설정|정면 선삭에서는 반경에 따라 속도가 바뀐다.|이송 속도는 공구의 이동 속도다.|v_c|\pi Dn/1000|D: 직경(mm), n: 회전수(rev/min)|직경 100 mm, 1000 rev/min (m/min 단위로 정수 반올림)|314|m/min|π × 100 × 1000 ÷ 1000 ≈ 314|1000 mm = 1 m다.|lathe
rolling|forming|압연 압하율|manufacturing|초기 두께 대비 두께 감소 비율|들어갈 때보다 얼마나 얇아졌는지 백분율로 본다.|두께 감소량을 입구 두께로 나눈다.|동일한 압연 패스의 입구와 출구 두께를 사용한다.|판재에 필요한 압연 패스 수 추정|절대 압하량과 백분율을 구분한다.|두께 증가 시에는 압하율로 해석하지 않는다.|r|100(h_0-h_1)/h_0|h₀: 입구 두께(mm), h₁: 출구 두께(mm)|입구 10 mm, 출구 8 mm|20|%|100 × (10 − 8) ÷ 10 = 20|두 두께에 같은 단위를 사용한다.|rolling
equilibrium|balance|단순 지지 보의 반력|statics|지점에서 보에 작용하는 지지력|가운데 하중은 양쪽 지점에서 반씩 부담한다.|A점에 대한 모멘트 평형에서 R_B L = Pa가 성립한다.|단순 지지 보에 수직 집중하중 하나, 자중 무시 조건이다.|두 지점에 걸친 상판 지지하중 계산|하중 위치는 A점에서 잰다.|고정단은 반력 모멘트도 생길 수 있다.|R_B|Pa/L|P: 하중(N), a: A에서 하중까지 거리(m), L: 지간(m)|하중 80 N, 위치 1 m, 지간 4 m|20|N|80 × 1 ÷ 4 = 20|거리 단위를 맞춘다.|beam
normal-stress|axial|평균 축응력|statics|단면에 수직인 힘을 면적으로 나눈 평균값|같은 하중이라도 가늘면 응력이 커진다.|단면 응력의 적분 합력이 축하중과 같다.|중심 축하중의 평균값을 구하고 국부 응력은 따로 검토한다.|타이로드 최소 단면 선정|구멍과 나사 골의 순단면에 주의한다.|전단응력은 단면에 평행하다.|\sigma|F/A|F: 축력(N), A: 단면적(mm²)|축력 1000 N, 단면적 20 mm²|50|MPa|1000 ÷ 20 = 50|1 N/mm² = 1 MPa다.|axial
extension|axial|축방향 탄성 변형|statics|축하중으로 인한 봉의 길이 변화|힘이 크거나 봉이 길수록 더 늘어난다.|일축 훅 법칙과 평균 축응력 식을 결합한다.|균일 단면과 일정한 E의 선형 탄성 봉에 적용한다.|액추에이터 로드 위치 오차 추정|단면이 달라지면 구간별 변형을 합산한다.|변형량은 길이이고 변형률은 무차원이다.|\delta|FL/(AE)|F: 축력(N), L: 길이(mm), A: 면적(mm²), E: 영률(N/mm²)|1000 N, 1000 mm, 100 mm², 200000 N/mm²|0.05|mm|1000 × 1000 ÷ (100 × 200000) = 0.05|200 GPa = 200000 N/mm²다.|
bending|beam|굽힘응력|statics|굽힘모멘트에 의해 발생하는 축 방향 정상응력|중립축에서 멀수록 응력 크기가 커진다.|탄성 굽힘에서 응력은 중립축으로부터 거리에 비례한다.|선형 탄성 보의 주축 굽힘에 크기식으로 적용한다.|브래킷 뿌리의 최대 굽힘응력 계산|최대 응력에는 가장 먼 표면의 거리를 넣는다.|단면 2차 모멘트는 질량 관성모멘트와 다르다.|\lvert\sigma\rvert|M\lvert y\rvert/I|M: 굽힘모멘트(N·mm), y: 중립축 거리(mm), I: 단면 2차 모멘트(mm⁴)|M = 2000 N·mm, y = 5 mm, I = 1000 mm⁴|10|MPa|2000 × 5 ÷ 1000 = 10|1 N/mm² = 1 MPa다.|bending
torsion|twist|원형축 비틀림 전단응력|design|토크에 의해 원형축 단면에 발생하는 전단응력|축 중심에서 멀수록 전단응력이 커진다.|원형축 비틀림에서 전단변형률은 반경에 비례한다.|균질한 원형축의 선형 탄성 비틀림을 가정한다.|감속기 출력축 표면 응력 검토|비원형축에 원형축의 식을 그대로 쓰지 않는다.|극관성모멘트와 굽힘용 단면 2차 모멘트를 구분한다.|\tau|Tr/J|T: 토크(N·mm), r: 반경 위치(mm), J: 극단면 2차 모멘트(mm⁴)|T = 3000 N·mm, r = 10 mm, J = 3000 mm⁴|10|MPa|3000 × 10 ÷ 3000 = 10|3 N·m = 3000 N·mm다.|torsion
gas|energy|이상기체 상태 방정식|thermal|기체 압력과 체적을 온도 및 질량에 연결하는 관계|같은 체적이면 온도가 올라갈수록 압력이 커진다.|이상기체의 압력과 체적의 곱은 질량과 절대온도에 비례한다.|실제 기체의 이상기체 근사가 적절할 때 사용한다.|공압 저장조의 내부 질량 추정|절대압과 K 온도를 사용한다.|게이지압에는 대기압을 더해야 한다.|pV|mRT|p: 절대압(Pa), V: 체적(m³), m: 질량(kg), R: 기체상수(J/kg·K), T: 절대온도(K)|m = 1 kg, R = 287 J/kg·K, T = 300 K에서 pV|86100|J|1 × 287 × 300 = 86100|1 Pa·m³ = 1 J다.|
heat|energy|현열|thermal|상변화 없이 온도 변화에 수반되는 에너지 전달|같은 물질이라면 양이 많을수록 데우는 데 더 많은 에너지가 든다.|작은 온도 구간에서 일정한 비열을 사용해 열량을 계산한다.|상변화가 없고 과정에 알맞은 일정 비열을 사용한다.|알루미늄 지그 예열 에너지 추정|기체는 정적 또는 정압 비열을 구분한다.|잠열은 상변화에 관련된다.|Q|mc\Delta T|m: 질량(kg), c: 비열(kJ/kg·K), ΔT: 온도차(K)|질량 2 kg, 비열 4.2 kJ/kg·K, 온도차 10 K|84|kJ|2 × 4.2 × 10 = 84|온도차는 ℃와 K의 수치가 같다.|
conduction|transfer|평판의 정상 열전도|thermal|온도차로 평판 내부를 통과하는 열전달|더 두껍거나 열전도율이 낮으면 열이 덜 흐른다.|푸리에 법칙을 일정 두께의 평판에 적분한다.|1차원 정상상태와 일정한 열전도율, 내부 발열 없음 조건이다.|제어함 단열판의 열 손실 추정|사용하는 온도는 판 양쪽 표면의 값이다.|대류의 열전달계수와 열전도율을 구분한다.|\dot Q|kA\Delta T/L|k: 열전도율(W/m·K), A: 면적(m²), ΔT: 표면 온도차(K), L: 두께(m)|k = 2 W/m·K, A = 1 m², ΔT = 10 K, L = 0.2 m|100|W|2 × 1 × 10 ÷ 0.2 = 100|200 mm = 0.2 m다.|wall
continuity|flow|체적 유량|fluid|단위 시간에 단면을 통과하는 유체 체적|같은 유량이면 좁은 곳에서 평균 유속이 빠르다.|단면 법선 속도의 면적 적분이 체적 유량이다.|단면 법선 방향 평균 유속을 사용한다.|배관 호칭경과 유속 검토|질량 유량에는 밀도를 곱한다.|압축 유동에서는 체적 유량이 구간별로 달라질 수 있다.|Q|A\bar v|A: 면적(m²), v̄: 단면 평균 유속(m/s)|A = 0.02 m², 평균 유속 3 m/s|0.06|m³/s|0.02 × 3 = 0.06|0.06 m³/s = 60 L/s다.|pipe
bernoulli|pressure|베르누이 방정식|fluid|유선을 따라 압력 수두, 속도 수두, 위치 수두의 합을 보존하는 관계|속도, 높이, 압력이 서로 바뀌며 총수두가 유지된다.|손실과 기계적 에너지 교환이 없는 유선에 적용한다.|정상 비압축성 유동에서 마찰 손실 및 펌프·터빈 일이 무시 가능하다.|피토관에서 정압과 정체압 차로 유속 추정|고저차와 손실을 무시 가능한지 먼저 확인한다.|속도 수두는 속도의 제곱에 비례한다.|H|p/(\rho g)+v^2/(2g)+z|p: 압력(Pa), ρ: 밀도(kg/m³), g: 중력가속도(m/s²), v: 유속(m/s), z: 높이(m)|압력 수두 5 m, 속도 수두 2 m, 위치 수두 3 m|10|m|5 + 2 + 3 = 10|모든 항은 길이 단위 m다.|
`.trim().split('\n')
export const topics: Topic[] = rows.map(row => {
  const [id, unit, title, source, definition, simple, principle, condition, application, caution, confusion,
    lhs, rhs, symbols, input, result, unitLabel, steps, conversion, diagram] = row.split('|')
  return { id, unit, title, source, definition, simple, principle, condition, application, caution, confusion,
    lhs, rhs, latex: lhs + '=' + rhs, symbols, input, result: Number(result), unitLabel, steps, conversion, diagram: diagram || undefined }
})
