import type { Skill } from '../store'
import type { Prompt } from './bank'

type Case = [key:string,concept:string,skill:Skill,reason:string,text:string,answer:string,alternatives:string[],explanation:string]
const cases:Case[] = [
  ['stress-area-reverse','normal-stress','application','inverse','인장력 6 kN을 견디는 봉의 허용 평균응력이 100 MPa다. 필요한 최소 단면적은?','60 mm²',['0.06 mm²','600 mm²','6000 mm²'],'6 kN = 6000 N, 100 MPa = 100 N/mm². A ≥ F/σ = 60 mm².'],
  ['stress-load-path','normal-stress','selection','design','같은 힘을 전달하는 나사 체결부의 축응력을 평가할 때 어떤 면적을 먼저 확인하는가?','나사부의 유효 인장 단면적',['머리부의 외경 면적','접촉면 전체 면적','볼트 길이와 폭을 곱한 면적'],'나사부의 유효 인장 단면이 평활축의 총단면과 다를 수 있다.'],
  ['strain-original-gauge','axial-strain','concept','error-analysis','게이지 길이가 200 mm에서 201 mm로 변했다. (201−200)/201로 계산한 사람의 오류는?','변형 후 길이를 분모에 사용했다.',['변형 방향의 부호를 반대로 적용했다.','mm를 m로 바꾸지 않았다.','단면적을 빠뜨렸다.'],'공칭 변형률의 기준은 초기 표점 길이 200 mm다. 길이 단위는 약분된다.'],
  ['strain-compression-length','axial-strain','application','inverse','초기 표점 길이 250 mm인 봉의 공칭 변형률이 −800 με다. 최종 길이는?','249.8 mm',['250.2 mm','249.2 mm','250.8 mm'],'ΔL = −800×10⁻⁶×250 = −0.2 mm. 최종 길이는 249.8 mm다.'],
  ['extension-elastic-compare','extension','selection','comparison','같은 축력과 길이, 면적의 두 봉 중 영률이 두 배인 봉의 늘어남은 어떻게 변하는가?','절반이 된다.',['두 배가 된다.','같다.','네 배가 된다.'],'δ=FL/(AE)이므로 E만 두 배가 되면 변위는 절반이다.'],
  ['stiffness-series-vs-parallel','axial-stiffness','concept','comparison','같은 두 스프링을 강체 판 사이에 병렬로 둔다. 판의 축방향 등가 강성은?','스프링 한 개의 두 배',['스프링 한 개와 같다.','스프링 한 개의 절반','스프링 한 개의 네 배'],'병렬에서는 변위가 같고 힘이 합쳐지므로 강성을 더한다.'],
  ['thermal-free-end','thermal-stress','selection','conditions','한쪽 끝만 고정되고 다른 끝이 자유로운 균일 봉을 균일하게 가열한다. 마찰이 없을 때 열응력은?','0',['항상 압축','항상 인장','영률과 무관하게 항복응력과 같음'],'완전 축구속 식을 적용할 수 없다. 자유단이 이동해 열팽창을 수용한다.'],
  ['thermo-work-path','boundary-work','selection','graph','P–V 선도에서 같은 초기·최종 체적 사이를 팽창한다. 경로 A의 압력이 모든 중간 체적에서 B보다 높다면?','A의 경계일이 더 크다.',['B의 경계일이 더 크다.','두 경계일은 같다.','일은 체적 변화와 무관하다.'],'준정적 경계일은 압력을 체적에 대해 적분한 값이다. 경로 아래 면적을 비교한다.'],
  ['thermo-cycle-first-law','closed-first-law','selection','conditions','닫힌계가 한 사이클을 완료해 원래 상태로 돌아왔다. 다른 에너지 변화는 무시할 때 관계는?','순유입 열과 순출력 일이 같다.',['순유입 열만 항상 0이다.','순출력 일만 항상 0이다.','내부에너지가 순유입 열만큼 쌓인다.'],'내부에너지는 상태량이고 사이클의 ΔU는 0이다. 순열과 순일이 같다.'],
  ['thermo-compression-sign','closed-first-law','concept','error-analysis','단열 압축 중인 밀폐 용기에서 W를 계가 한 일로 정의한다. 내부에너지 증가를 설명하는 부호 조합은?','Q=0, W<0',['Q=0, W>0','Q>0, W=0','Q<0, W=0'],'외부가 계에 일을 하므로 W는 음수다. ΔU=Q−W는 양수다.'],
  ['gas-pressure-reference','gas','units','conversion','탱크 압력계가 200 kPa(게이지)를 읽고 대기압이 100 kPa다. 이상기체식에 넣을 압력은?','300 kPa(절대압)',['200 kPa(절대압)','100 kPa(절대압)','0 kPa(절대압)'],'절대압은 게이지압에 대기압을 더한 300 kPa다.'],
  ['gas-rigid-tank','isochoric-gas','selection','comparison','기체가 든 밀폐 강체 용기를 가열한다. 일정 질량 이상기체 모델에서 무엇이 유지되는가?','체적',['온도','압력','비내부에너지'],'강체 용기의 체적은 고정되고, 온도가 오르면 절대압은 상승한다.'],
  ['steam-quality-inverse','steam-quality','application','inverse','같은 압력의 포화 표에서 hf=500, hg=2500 kJ/kg이다. 혼합물 h=1700 kJ/kg의 건도는?','0.60',['0.40','0.68','0.85'],'x=(h−hf)/(hg−hf)=(1700−500)/2000=0.60.'],
  ['carnot-compare-reservoirs','carnot-efficiency','selection','comparison','열기관 A는 600/300 K, B는 900/450 K의 열원 사이에서 가역 운전한다. 카르노 효율 비교는?','두 효율이 같다.',['A가 더 높다.','B가 더 높다.','온도 차가 같은 경우에만 비교할 수 있다.'],'TC/TH가 모두 1/2이므로 각 효율은 50%다.'],
  ['refrigerator-heat-pump','refrigerator-cop','selection','comparison','한 냉동 사이클에서 냉동 COP가 3이다. 같은 사이클을 난방에 이용할 때 히트펌프 COP는?','4',['2','3','9'],'고온부 열 QH=QL+W이므로 COP_HP=COP_R+1=4.'],
  ['hydro-depth-inverse','hydrostatic-pressure','application','inverse','밀도 1000 kg/m³인 물에서 g=10 m/s²로 근사한다. 게이지압이 30 kPa인 수심은?','3 m',['0.003 m','0.3 m','30 m'],'30 kPa=30000 Pa. h=Δp/(ρg)=30000/10000=3 m.'],
  ['hydro-force-line','hydrostatic-force','concept','error-analysis','수직 직사각형 수문의 합력 작용점을 도심으로 둔 계산의 문제는?','깊어질수록 커지는 압력분포의 모멘트를 무시했다.',['일정 밀도의 가정을 사용했다.','면적을 사용해 힘을 구했다.','게이지압을 사용했다.'],'정수압은 깊이에 따라 증가한다. 합력 위치를 구할 때는 분포 하중의 모멘트를 반영한다.'],
  ['fluid-contraction-figure','flow-area-ratio','selection','diagram','그림과 같은 수평 수축관에서 일정 밀도의 정상 유량이 흐른다. 좁은 단면의 평균 유속은?','넓은 단면보다 빠르다.',['넓은 단면보다 느리다.','두 단면에서 같다.','밀도만 알면 같다고 결론 낼 수 있다.'],'누설과 분기가 없으므로 Q=Av가 일정하다. 단면적이 작을수록 평균 유속은 커진다.'],
  ['bernoulli-gradient','bernoulli','selection','conditions','수평 관로에 펌프와 마찰이 있다. 두 단면의 압력 차를 예측할 때 필요한 식은?','펌프 수두와 손실을 포함한 에너지식',['두 점의 속도만 같게 두는 연속식','정수압만 사용하는 식','손실이나 펌프를 제외한 베르누이식'],'펌프가 에너지를 공급하고 마찰이 손실을 만들므로 기계에너지식에 두 항이 들어간다.'],
  ['reynolds-viscosity-compare','reynolds-pipe','concept','proportionality','관 내경과 평균 유속이 같을 때 동점성계수가 두 배로 증가하면 Re는?','절반이 된다.',['두 배가 된다.','같다.','네 배가 된다.'],'Re=vD/ν이며 ν에 반비례한다.'],
  ['darcy-lab-curve','darcy-loss','selection','proportionality','관의 길이와 지름, 다르시 계수를 고정한다. 평균 유속이 두 배가 될 때 마찰 수두손실은?','네 배',['절반','두 배','여덟 배'],'고정된 계수 조건에서 hf∝v²이다. 실제 유동에서는 f가 변할 수 있다.'],
  ['pipe-total-loss','minor-loss','application','combined','수두손실이 1.2 m인 직관에 K=2인 밸브가 붙었다. v=3 m/s, g=10 m/s²일 때 총 손실은?','2.1 m',['0.9 m','1.5 m','3.0 m'],'밸브 손실은 2×9/20=0.9 m. 직관 손실과 합해 2.1 m다.'],
  ['pump-efficiency-reverse','pump-power','application','inverse','펌프가 물에 1.8 kW의 수동력을 주고 축에서 2.4 kW를 받는다. 효율은?','75%',['25%','60%','133%'],'η=수동력/축입력=1.8/2.4=0.75.'],
]
export const diversityPrompts:Prompt[]=cases.map(([id,concept,skill,reasoningType,text,answer,alternatives,explanation])=>({
  id,concept,skill,text,answer,reasoningType,problemFamilyId:concept+'/'+reasoningType,explanation,
  hint:'지문에서 고정된 조건과 구하려는 물리량을 먼저 구분하세요.',
  choices:[[answer,''],...alternatives.map(value=>[value,'조건·기호·단위 또는 계산 과정 확인'] as [string,string])],
  graph:id==='fluid-contraction-figure'?'pipe':undefined,
}))
