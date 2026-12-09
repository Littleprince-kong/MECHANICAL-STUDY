export const thermodynamicsRows = String.raw`
boundary-work|energy|정압 경계일|58396|정압 과정에서 피스톤이 이동하며 전달하는 일|W|p\Delta V|p: 경계 압력(kPa), ΔV: 체적 변화(m³), W: 일(kJ)|준정적 과정이고 경계 압력이 일정하다. 계가 하는 일을 양으로 본다.|P–V 선도에서 이동 구간 아래 면적이다.|피스톤 실린더의 팽창일 산정|비준정적 과정에서 내부 기체 압력을 그대로 적분하지 않는다.|120 kPa에서 0.20 m³ 팽창한다. 경계일은?|24|kJ|120 × 0.20 = 24|150 kPa에서 0.40 m³에서 0.10 m³로 압축한다. 경계일은?|-45|150 × (0.10 − 0.40) = −45|pv
closed-first-law|energy|닫힌계 에너지 보존|58397|계가 받은 열과 계가 한 일의 차이가 내부에너지 변화가 된다.|\Delta U|Q-W|Q: 유입 열(kJ), W: 계가 외부에 한 일(kJ), ΔU: 내부에너지 변화(kJ)|질량 출입이 없고 운동·위치에너지 변화는 무시한다.|일과 열은 경계를 통과하는 에너지다.|밀폐 용기의 가열 및 교반 에너지 수지|교반기가 계에 한 일은 W가 음수다.|유입 열 90 kJ, 외부로 한 일 30 kJ일 때 내부에너지 변화는?|60|kJ|90 − 30 = 60|열 15 kJ를 방출하고 교반기가 계에 40 kJ의 일을 한다. 내부에너지 변화는?|25|−15 − (−40) = 25|piston
ideal-internal-energy|energy|이상기체의 내부에너지|58397|이상기체의 비내부에너지는 온도의 함수다.|\Delta u|c_v\Delta T|cᵥ: 정적 비열(kJ/kg·K), ΔT: 온도 변화(K), Δu: 비내부에너지 변화(kJ/kg)|이상기체이며 해당 온도 구간에서 cᵥ를 일정하게 근사한다.|체적이 변해도 이상기체의 내부에너지 변화에는 cᵥ를 쓴다.|압축 공기의 내부에너지 계산|열량과 내부에너지 변화가 일반 과정에서 항상 같지는 않다.|cᵥ=0.72 kJ/(kg·K), 온도 상승 50 K일 때 Δu는?|36|kJ/kg|0.72 × 50 = 36|같은 cᵥ에서 350 K에서 300 K로 냉각한다. Δu는?|-36|0.72 × (300 − 350) = −36|
specific-enthalpy|energy|비엔탈피|thermal|비내부에너지에 단위 질량의 유동 일을 더한 상태량|h|u+pv|u: 비내부에너지(kJ/kg), p: 압력(kPa), v: 비체적(m³/kg), h: 비엔탈피(kJ/kg)|같은 상태의 u, p, v를 사용한다.|엔탈피는 유동 경계에서 내부에너지와 유동 일을 함께 표현한다.|열교환기 입·출구 에너지 수지|v는 유속이 아니라 비체적이다.|u=250 kJ/kg, p=100 kPa, v=0.5 m³/kg이면 h는?|300|kJ/kg|250 + 100 × 0.5 = 300|h=420 kJ/kg, p=200 kPa, v=0.6 m³/kg일 때 u는?|300|420 − 200 × 0.6 = 300|
isothermal-pressure|processes|이상기체 등온 변화|58399|질량이 일정한 이상기체가 같은 온도에서 체적을 바꾸는 과정|p_2|p_1V_1/V_2|p₁,p₂: 절대압(kPa), V₁,V₂: 체적(m³)|닫힌 이상기체의 두 상태에서 온도가 같다.|P–V 선도에서 등온선은 p에 대한 V의 역비례 곡선이다.|기체 실린더의 느린 압축 비교|절대압을 써야 하고 정압과 등온은 서로 다르다.|초기 240 kPa, 0.5 m³인 기체가 1 m³로 등온 팽창한다. 최종 압력은?|120|kPa|240 × 0.5 ÷ 1 = 120|초기 100 kPa, 0.8 m³인 기체가 0.2 m³로 등온 압축된다. 최종 압력은?|400|100 × 0.8 ÷ 0.2 = 400|pv
isochoric-gas|processes|정적 이상기체 변화|58399|고정된 체적에서 기체의 절대압이 절대온도에 비례한다.|p_2|p_1T_2/T_1|p: 절대압(kPa), T: 절대온도(K)|질량과 체적이 일정한 이상기체에 적용한다.|강체 용기의 체적이 일정하므로 경계일은 0이다.|밀폐 탱크의 온도 상승에 따른 압력 평가|섭씨온도 비를 사용하지 않는다.|300 K에서 120 kPa인 기체가 정적 가열로 450 K가 된다. 최종 압력은?|180|kPa|120 × 450 ÷ 300 = 180|400 K에서 240 kPa인 기체가 정적 냉각으로 300 K가 된다. 최종 압력은?|180|240 × 300 ÷ 400 = 180|piston
entropy-transfer|thermo-cycles|가역 등온 열전달과 엔트로피|58407|가역 등온 과정의 엔트로피 변화는 받은 열을 절대온도로 나눈 값이다.|\Delta S|Q_{\mathrm{rev}}/T|Qrev: 가역 과정에 유입한 열(kJ), T: K, ΔS: kJ/K|가역 경로에서 계의 온도가 일정하다.|고립계의 엔트로피는 감소하지 않는다.|등온 열저장고의 엔트로피 변화 산정|비가역 과정의 실제 열을 항상 Qrev로 놓을 수 없다.|400 K에서 가역적으로 120 kJ를 흡수한다. 엔트로피 변화는?|0.3|kJ/K|120 ÷ 400 = 0.3|300 K에서 가역적으로 90 kJ를 방출한다. 엔트로피 변화는?|-0.3|−90 ÷ 300 = −0.3|ts
steam-quality|phase-change|습증기 건도와 비엔탈피|thermal|포화 액·증기 혼합물에서 증기의 질량 분율이 건도다.|h|h_f+x(h_g-h_f)|x: 건도(무차원), hf,hg,h: 비엔탈피(kJ/kg)|포화 액·증기 평형 혼합물이며 두 표 값은 같은 압력에서 취한다.|주어진 증기표의 포화액과 포화증기 엔탈피를 질량분율로 보간한다.|증기 배관과 터빈 배기의 수분 추정|과열증기에는 건도를 적용하지 않는다.|발췌 표 hf=500, hg=2700 kJ/kg에서 x=0.8이면 h는?|2260|kJ/kg|500 + 0.8 × (2700 − 500) = 2260|발췌 표 hf=600, hg=2600 kJ/kg에서 x=0.65이면 h는?|1900|600 + 0.65 × (2600 − 600) = 1900|rankine
carnot-efficiency|thermo-cycles|카르노 열기관 효율|58406|두 열저장고 사이에서 작동하는 가역 열기관의 효율|\eta|1-T_C/T_H|TC,TH: 저온·고온 열원(K), η: 무차원|두 일정한 절대온도의 저장고 사이에서 가역 운전한다.|실제 열기관의 효율 상한이다.|열원 온도 변경의 이상적 영향 비교|섭씨 비를 쓰지 않는다.|고온 600 K, 저온 300 K일 때 효율을 소수로 나타내면?|0.5|무차원|1 − 300 ÷ 600 = 0.5|고온 1000 K, 저온 400 K일 때 효율을 소수로 나타내면?|0.6|1 − 400 ÷ 1000 = 0.6|ts
otto-efficiency|thermo-cycles|공기표준 오토 사이클 효율|thermal|냉공기 표준 오토 모델에서 압축비와 비열비로 정해지는 효율|\eta|1-r^{1-\gamma}|r: 최대/최소 체적 비, γ: cp/cv, η: 무차원|이상 오토 사이클과 일정 비열을 가정한다.|압축비가 커지면 이 모델의 열효율은 증가한다.|불꽃점화 기관 압축비의 이론 영향 비교|실제 엔진 효율에는 열손실·마찰·노킹 제한이 있다.|r=8이고 r^(γ−1)=2.3으로 주어질 때 효율은? 소수 셋째 자리까지.|0.565|무차원|1 − 1 ÷ 2.3 ≈ 0.565|r^(γ−1)=2.5이면 효율을 소수로 구하시오.|0.6|1 − 1 ÷ 2.5 = 0.6|otto
rankine-efficiency|thermo-cycles|랭킨 사이클 열효율|thermal|보일러 공급열 중 펌프 일을 뺀 순터빈 일의 비율|\eta|(w_t-w_p)/q_{\mathrm{in}}|wt,wp: 터빈 일과 펌프 입력 일의 크기(kJ/kg), qin: 보일러 열(kJ/kg)|순환 전체의 일·열을 같은 질량 기준으로 비교한다.|펌프 → 보일러 → 터빈 → 응축기 순서로 순환한다.|증기 발전 사이클의 성능 산정|펌프 일을 터빈 일에 더하지 않는다.|터빈 일 900, 펌프 일 30, 공급열 2900 kJ/kg이면 효율은?|0.3|무차원|(900 − 30) ÷ 2900 = 0.3|터빈 일 1020, 펌프 일 20, 공급열 2500 kJ/kg이면 효율은?|0.4|(1020 − 20) ÷ 2500 = 0.4|rankine
refrigerator-cop|thermo-cycles|냉동기 성적계수|58653|소비 일에 대한 냉각 공간에서 제거한 열의 비율|\mathrm{COP}_R|Q_L/W_{\mathrm{in}}|QL: 저온부 제거 열(kJ), Win: 입력 일(kJ), COP: 무차원|냉동 사이클의 같은 기간 또는 같은 사이클의 열과 일을 사용한다.|성적계수는 열효율과 달리 1보다 클 수 있다.|냉동기 냉각량 대비 소비 전력 비교|히트펌프의 유용한 열은 고온부 방출량이다.|냉각량 360 kJ, 입력 일 120 kJ의 COP는?|3|무차원|360 ÷ 120 = 3|고온부에 500 kJ를 방출하고 100 kJ를 입력한다. 냉동 COP는?|4|(500 − 100) ÷ 100 = 4|rankine
convection-transfer|transfer|대류 열전달|58389|유체와 표면의 온도차에 따른 열전달을 대류 열전달계수로 모델링한다.|\dot Q|hA(T_s-T_\infty)|h: W/(m²·K), A: m², Ts,T∞: 온도(K 또는 ℃), 열전달률: W|주어진 평균 h와 비교할 벌크 유체 온도를 사용한다.|h는 유동과 형상에 의존한다.|방열판의 대류 방열량 추정|고체 내부 전도 열전도율 k와 구별한다.|h=25, A=2, 표면과 유체의 차가 20 K일 때 방열률은?|1000|W|25 × 2 × 20 = 1000|h=40, A=0.5, 표면 45℃와 유체 20℃일 때 방열률은?|500|40 × 0.5 × 25 = 500|wall
brayton-efficiency|thermo-cycles|이상 브레이턴 사이클 효율|thermal|냉공기 표준 브레이턴 모델의 열효율은 압력비와 비열비에 의해 정해진다.|\eta|1-r_p^{-(\gamma-1)/\gamma}|rp: 압축기 압력비, γ: 비열비, η: 무차원|이상 사이클의 압축·팽창이 등엔트로피이며 비열은 일정하다.|압축기와 터빈의 압력비가 같은 공기표준 모델이다.|가스터빈 압력비의 이상적 효과 비교|압력비를 오토 사이클의 체적비와 혼동하지 않는다.|압력비의 (γ−1)/γ 승이 2일 때 효율은?|0.5|무차원|1 − 1 ÷ 2 = 0.5|같은 모델에서 해당 압력비 거듭제곱이 2.5로 주어진다. 효율은?|0.6|1 − 1 ÷ 2.5 = 0.6|rankine
radiation-net|transfer|복사 열전달|58389|표면과 큰 등온 주변 사이에서 절대온도의 4제곱 차이에 따른 순열전달|\dot Q|\varepsilon\sigma A(T_s^4-T_{\mathrm{sur}}^4)|ε: 방사율, σ: W/(m²·K⁴), A: m², T: K, 열전달률: W|작은 회색 표면이 큰 등온 주변에 둘러싸이고 중간 매질의 참여를 무시한다.|두 표면의 복사 교환에서는 온도차의 4제곱이 아니라 4제곱의 차를 사용한다.|고온 표면의 복사 냉각 평가|섭씨를 직접 4제곱하지 않는다.|ε=0.8, A=2 m², σ(Ts⁴−Tsur⁴)=250 W/m²이면 순복사 열전달률은?|400|W|0.8 × 2 × 250 = 400|ε=0.5, A=3 m², σ(Ts⁴−Tsur⁴)=−120 W/m²이면 표면에서 나가는 순복사 열전달률은?|-180|0.5 × 3 × (−120) = −180|wall
`

export const fluidRows = String.raw`
specific-gravity|fluid-properties|비중|58353|대상 유체와 기준 유체의 밀도 비|\mathrm{SG}|\rho/\rho_{\mathrm{ref}}|ρ,ρref: kg/m³, SG: 무차원|비교 기준 밀도와 그 온도 조건을 명시한다.|물 기준 비중 0.8이면 밀도가 기준 물의 80%다.|유압유 밀도를 이용한 탱크 질량 추정|비중량 ρg와 비중을 구분한다.|유체 850 kg/m³, 기준 물 1000 kg/m³일 때 비중은?|0.85|무차원|850 ÷ 1000 = 0.85|유체 1200 kg/m³, 기준 유체 1000 kg/m³인 경우 비중은?|1.2|1200 ÷ 1000 = 1.2|
dynamic-viscosity|fluid-properties|뉴턴 유체의 점성 전단응력|58359|뉴턴 유체의 전단응력은 법선방향 속도 기울기에 비례한다.|\tau|\mu\,du/dy|μ: Pa·s, du/dy: s⁻¹, τ: Pa|뉴턴 유체와 단순 전단 유동에서 크기를 구한다.|점도가 클수록 같은 속도 구배에서 전단응력이 크다.|평행판 사이 윤활막의 전단 저항 산정|동점성계수 ν=μ/ρ와 구분한다.|μ=0.08 Pa·s, 속도 기울기 50 s⁻¹이면 전단응력은?|4|Pa|0.08 × 50 = 4|간극 2 mm에서 속도차 0.6 m/s, μ=0.02 Pa·s인 선형 속도 분포의 전단응력은?|6|0.02 × 0.6 ÷ 0.002 = 6|
hydrostatic-pressure|pressure|정수압과 압력 측정|58354|정지 유체에서는 자유표면으로부터 깊어질수록 압력이 증가한다.|\Delta p|\rho g h|ρ: kg/m³, g: m/s², h: 수직 깊이(m), Δp: Pa|정지 유체이고 밀도와 중력가속도가 일정하다.|단일 유체 마노미터에서도 같은 높이차 원리를 사용한다.|탱크 수위와 게이지압 관계 추정|절대압은 자유표면의 절대압을 더한다.|물 밀도 1000, g=9.8, 수심 2 m에서 게이지압을 Pa로 구하라.|19600|Pa|1000 × 9.8 × 2 = 19600|물 밀도 1000, g=9.8, 수심 0.5 m에서 게이지압을 Pa로 구하라.|4900|1000 × 9.8 × 0.5 = 4900|tank
hydrostatic-force|pressure|평면의 정수력|58353|평면에 작용하는 차압을 면적에 적분한 합력|F|\rho g h_c A|hc: 면적 도심의 수직 깊이(m), A: 면적(m²), F: N|일정 밀도 정지 유체와 평면, 반대편은 자유표면과 같은 압력이다.|평면의 평균 게이지압은 도심 깊이의 압력과 같다.|잠긴 수문 패널의 합력 산정|합력의 작용점인 압력중심은 면적 도심과 같다고 가정하지 않는다.|ρ=1000, g=10, 도심 깊이 2 m, 면적 3 m²이면 정수력은?|60000|N|1000 × 10 × 2 × 3 = 60000|수직 직사각형 수문의 폭 2 m, 상·하단 깊이 1 m와 3 m, ρ=1000, g=10이면 정수력은?|80000|1000 × 10 × 2 × 4 = 80000|tank
buoyancy-force|pressure|아르키메데스 부력|58356|물체가 밀어낸 유체의 무게만큼 위로 작용하는 힘|F_B|\rho g V_d|ρ: 주변 유체 밀도(kg/m³), Vd: 잠긴 체적(m³), FB: N|정지 상태의 균질 유체에 대해 부력 크기를 구한다.|아래쪽 압력이 위쪽 압력보다 큰 효과다.|부표가 지탱하는 하중 평가|물체 전체 체적과 잠긴 체적을 구별한다.|ρ=1000, g=10, 잠긴 체적 0.03 m³이면 부력은?|300|N|1000 × 10 × 0.03 = 300|정지한 물에 떠 있는 물체 질량이 24 kg이고 g=10이면 부력은?|240|평형에서 부력 = 무게 = 24 × 10 = 240|tank
flow-area-ratio|flow|연속방정식과 단면 평균 유속|58357|일정 밀도·정상 조건에서 각 단면의 체적 통과율은 같다.|v_2|v_1A_1/A_2|v: 평균 유속(m/s), A: 단면적(m²)|정상 비압축성 단일 관로로 누설이나 분기가 없다.|원형 관 면적은 직경의 제곱에 비례한다.|리듀서 후 유속 계산|직경비를 면적비로 그대로 사용하지 않는다.|A₁=0.04 m², A₂=0.02 m², v₁=3 m/s이면 v₂는?|6|m/s|3 × 0.04 ÷ 0.02 = 6|내경이 100 mm에서 50 mm로 줄고 상류 속도가 2 m/s이다. 하류 속도는?|8|2 × (100 ÷ 50)² = 8|pipe
momentum-jet|flow|정상 유동의 운동량 수지|fluid|검사체적에 작용하는 외력은 운동량 유출입의 차이다.|F_x|\dot m(v_{2x}-v_{1x})|질량 유량: kg/s, 속도 성분: m/s, Fx: N|정상 단일 입·출구, 각 단면 속도는 균일한 1차원 모델이다.|검사체적 유체에 작용하는 힘으로 부호를 정의한다.|노즐과 유도판 반력 계산|유체가 벽에 주는 힘과 벽이 유체에 주는 힘은 방향이 반대다.|질량 유량 3 kg/s, x방향 유속 2에서 6 m/s로 변하면 외력 x성분은?|12|N|3 × (6 − 2) = 12|질량 유량 2 kg/s, 유입 x속도 +5, 유출 x속도 −1 m/s일 때 외력 x성분은?|-12|2 × (−1 − 5) = −12|pipe
reynolds-pipe|losses|관내 레이놀즈수|58359|관내 흐름에서 관성과 점성의 상대적 크기를 나타내는 무차원 수|\mathrm{Re}|vD/\nu|v: 평균 속도(m/s), D: 관 내경(m), ν: 동점성계수(m²/s)|원형 관의 대표 길이로 내경을 사용한다.|통상 Re 약 2300 미만은 층류, 4000 초과는 난류 영역이며 전이는 입구 교란 등에 좌우된다.|관마찰 상관식 선택|동점성계수 대신 점성계수를 넣으려면 밀도를 포함한다.|v=0.2 m/s, D=0.01 m, ν=10⁻⁶ m²/s이면 Re는?|2000|무차원|0.2 × 0.01 ÷ 10⁻⁶ = 2000|v=0.5 m/s, D=20 mm, ν=2×10⁻⁶ m²/s이면 Re는?|5000|0.5 × 0.020 ÷ (2 × 10⁻⁶) = 5000|pipe
reynolds-similarity|losses|레이놀즈 상사|fluid|점성 지배 모형의 동역학적 비교에는 관성 대 점성 비를 맞춘다.|v_m|v_pD_p\nu_m/(D_m\nu_p)|v: m/s, D: m, ν: m²/s, 아래첨자 m·p: 모형·원형|기하학적 상사이며 비교 대상에서 레이놀즈수가 지배적이다.|Re를 맞춰도 중력·압축성이 중요한 경우에는 추가 무차원수가 필요하다.|실험 모형의 유속 설정|자유수면에서 레이놀즈 상사만으로 충분하다고 가정하지 않는다.|동일 유체에서 모형 내경이 원형의 절반이고 원형 유속 2 m/s이다. 모형 유속은?|4|m/s|2 × 2 = 4|내경비 Dp/Dm=4, νm/νp=0.5, 원형 유속 3 m/s라면 모형 유속은?|6|3 × 4 × 0.5 = 6|
darcy-loss|losses|다르시 관마찰 수두손실|fluid|직관 벽면 마찰로 감소하는 단위 무게당 기계 에너지|h_f|f(L/D)v^2/(2g)|f: 다르시 마찰계수, L·D: m, v: m/s, g: m/s², hf: m|정상 관 유동에 적합한 다르시 계수를 사용한다.|난류의 계수는 Re와 상대 거칠기의 영향을 받는다.|펌프 선정용 직관 손실 추산|패닝 계수와 다르시 계수를 구별한다.|f=0.02, L/D=100, v=2 m/s, g=10이면 손실 수두는?|0.4|m|0.02 × 100 × 4 ÷ 20 = 0.4|f=0.04, L/D=50, v=3 m/s, g=10이면 손실 수두는?|0.9|0.04 × 50 × 9 ÷ 20 = 0.9|pipe
minor-loss|losses|밸브·이음의 국부손실|fluid|관 부속 형상의 흐름 교란으로 생기는 추가 수두손실|h_L|Kv^2/(2g)|K: 국부손실계수, v: 기준 평균속도(m/s), g: m/s², hL: m|해당 부속 K의 기준 단면 속도를 사용한다.|같은 기준 속도에 대해 독립 부속 손실을 합산할 수 있다.|밸브와 엘보 배관 손실 계산|국부손실이 항상 직관 손실보다 작은 것은 아니다.|K=2, v=2 m/s, g=10일 때 손실 수두는?|0.4|m|2 × 4 ÷ 20 = 0.4|같은 기준 속도 3 m/s에 K=1과 K=3의 두 부속이 있다. g=10에서 합산 손실은?|1.8|(1 + 3) × 9 ÷ 20 = 1.8|
drag-force|external-flow|경계층과 항력|fluid|항력은 상대 유동 방향의 힘 성분이며 점성과 압력 분포의 영향을 받는다.|F_D|C_D\rho v^2 A/2|CD: 항력계수, ρ: kg/m³, v: m/s, A: 기준 면적(m²), FD: N|형상과 Re에 맞는 계수 및 해당 기준 면적을 사용한다.|경계층 박리는 압력 항력에 영향을 준다.|외부 유동을 받는 케이스 하중 추정|유동에 수직인 힘 성분은 양력이다.|CD=1, ρ=1.2, v=10 m/s, A=0.5 m²이면 항력은?|30|N|1 × 1.2 × 100 × 0.5 ÷ 2 = 30|같은 밀도·계수·면적에서 유속이 20 m/s가 된다. 항력은?|120|1 × 1.2 × 400 × 0.5 ÷ 2 = 120|
pump-power|fluid-machines|펌프 수동력과 축동력|fluid|유체에 주는 동력을 효율로 나누면 필요한 펌프 입력 축동력이다.|P_{\mathrm{shaft}}|\rho gQH/\eta|ρ: kg/m³, g: m/s², Q: m³/s, H: 펌프 수두(m), η: 펌프 효율, P: W|정상 비압축성 유체에서 해당 운전점의 효율을 사용한다.|펌프 양정은 입출구의 총수두 증가다.|펌프 모터 용량 기초 선정|전동기 전력 소비량에는 모터 효율도 별도로 적용한다.|ρ=1000, g=10, Q=0.02 m³/s, H=10 m, η=0.8이면 축동력은?|2500|W|1000 × 10 × 0.02 × 10 ÷ 0.8 = 2500|ρ=1000, g=10, Q=15 L/s, H=12 m, η=0.6이면 축동력은?|3000|1000 × 10 × 0.015 × 12 ÷ 0.6 = 3000|
pitot-speed|fluid-machines|피토관 유속 측정|58358|정체압과 정압의 차이로 측정점 유속을 구한다.|v|\sqrt{2(p_0-p)/\rho}|p₀,p: Pa, ρ: kg/m³, v: m/s|정상 비압축성이고 같은 높이에서 정체점까지의 손실을 무시한다.|정체점에서는 국소 유속이 0이 된다.|풍동 시험의 기준 유속 측정|피토관 국소 유속을 관 평균으로 그대로 보지 않는다.|물 ρ=1000 kg/m³에서 정체압−정압이 2000 Pa면 유속은?|2|m/s|√(2 × 2000 ÷ 1000) = 2|같은 물에서 차압이 4.5 kPa이면 유속은?|3|√(2 × 4500 ÷ 1000) = 3|pipe
lift-force|external-flow|양력|fluid|상대 유동 방향에 수직인 공력 성분|F_L|C_L\rho v^2 A/2|CL: 양력계수, ρ: kg/m³, v: m/s, A: 기준 면적(m²), FL: N|해당 받음각·형상·레이놀즈수 및 기준 면적에 맞는 CL을 사용한다.|받음각이 바뀌면 양력계수도 달라지며 실속 이후 단순 비례를 가정할 수 없다.|날개형 부품의 횡방향 하중 산정|유동 방향 성분인 항력과 구분한다.|CL=0.5, ρ=1.2, v=20 m/s, A=2 m²일 때 양력은?|240|N|0.5 × 1.2 × 400 × 2 ÷ 2 = 240|같은 조건에서 CL이 0.75라면 양력은?|360|0.75 × 1.2 × 400 × 2 ÷ 2 = 360|
flow-pressure-coefficient|external-flow|유동 해석의 압력계수|fluid|외부 유동의 국소 압력 차를 기준 동압으로 나눈 값|C_p|(p-p_\infty)/(\rho v_\infty^2/2)|p,p∞: 압력(Pa), ρ: kg/m³, v∞: 기준 유속(m/s), Cp: 무차원|기준 압력과 속도, 밀도는 동일한 자유류 상태에서 취한다.|해석·시험 압력 분포를 무차원으로 비교한다.|익형 표면 압력 분포의 간단한 검산|압력계수 분포 계산이나 CFD 자체를 대신하는 식이 아니다.|p−p∞=−60 Pa, 자유류 동압 120 Pa일 때 Cp는?|-0.5|무차원|−60 ÷ 120 = −0.5|p−p∞=80 Pa, ρ=1 kg/m³, 자유류 속도 20 m/s에서 Cp는?|0.4|80 ÷ (1 × 20² ÷ 2) = 0.4|
`

export const structuralRows = String.raw`
thermal-stress|axial|완전 구속 봉의 열응력|58386|일축 봉의 자유 열변형이 지지점에 의해 억제될 때 생기는 응력|\sigma|-E\alpha\Delta T|E: 영률(MPa), α: 선팽창계수(K⁻¹), ΔT: K, σ: MPa|균일 온도 변화, 완전 축구속, 선형 탄성, 인장 양의 부호를 가정한다.|전체 변형률 0이므로 탄성 변형률은 자유 열변형률의 음수다.|고정 지지가 있는 배관 단순화 검토|가열 시 압축, 냉각 시 인장이며 지지 강성이나 좌굴은 별도 검토한다.|E=200 GPa, α=12×10⁻⁶ K⁻¹, 20 K 가열 시 응력은?|-48|MPa|−200000 × 12×10⁻⁶ × 20 = −48|E=100 GPa, α=10×10⁻⁶ K⁻¹, 30 K 냉각 시 응력은?|30|−100000 × 10×10⁻⁶ × (−30) = 30|axial
drawing-tolerance-span|fits|치수 공차 폭|design|허용 최대 치수와 허용 최소 치수의 차이|T|D_{\max}-D_{\min}|Dmax: 최대 허용치(mm), Dmin: 최소 허용치(mm), T: mm|같은 피처와 같은 치수 기준의 두 한계값을 사용한다.|공차는 허용 범위의 폭이며 끼워맞춤 틈새와 다르다.|도면의 축 직경 검사 기준 설정|± 편차를 공차 폭으로 그대로 읽지 않는다.|최대 25.05 mm, 최소 24.98 mm일 때 공차 폭은?|0.07|mm|25.05 − 24.98 = 0.07|20±0.03 mm 치수의 공차 폭은?|0.06|20.03 − 19.97 = 0.06|fit
gear-output-speed|drive|기어 감속 후 출력 회전수|design|맞물린 두 기어의 피치원 속도 크기가 같다는 조건으로 출력 회전수를 산정한다.|n_2|n_1z_1/z_2|n1,n2: rpm, z1,z2: 잇수|미끄럼이 없는 기어 한 쌍에서 회전수 크기를 비교한다.|종동 기어의 잇수가 커지면 출력 속도가 작아진다.|기계 이송축 감속비 선정|외접 기어에서는 회전 방향이 반대다.|입력 900 rpm, 구동 기어 20개, 종동 기어 60개면 출력은?|300|rpm|900 × 20 ÷ 60 = 300|1단 20→40개, 2단 15→45개 기어로 두 번 감속한다. 입력이 1800 rpm이면 최종 출력은?|300|1800 × (20 ÷ 40) × (15 ÷ 45) = 300|gears
engineering-strain-to-reduction|properties|인장 시편의 단면 수축률|materials|파단부 원래 단면에 대한 단면적 감소 비율|Z|100(A_0-A_f)/A_0|A0: 원래 단면적(mm²), Af: 파단 최소 단면적(mm²), Z: %|파단부와 대응하는 원래 단면적을 같은 단위로 비교한다.|단면 수축률은 표점 길이 연신율과 다른 연성 지표다.|인장 시험에서 파단부의 국부 변형량 비교|단면이 원형이면 면적비에 직경비의 제곱을 쓴다.|원래 80 mm², 파단부 50 mm²일 때 단면 수축률은?|37.5|%|100 × (80 − 50) ÷ 80 = 37.5|원형 시편의 지름이 파단 전 10 mm, 파단 최소부가 8 mm일 때 단면 수축률은?|36|100 × (1 − (8 ÷ 10)²) = 36|
turning-feed-speed|cutting|선삭의 축방향 이송 속도|manufacturing|회전당 이송량과 회전수로 공구의 축방향 이동률을 정한다.|v_f|fn|f: mm/rev, n: rpm, vf: mm/min|일정 이송과 일정 스핀들 속도로 움직이는 선삭 구간에 적용한다.|공구의 축방향 이송 속도와 원주 방향 절삭 속도는 다르다.|선삭 공정의 순수 가공 시간 추정|분당 회전수와 초당 회전수 단위를 혼용하지 않는다.|회전당 이송 0.2 mm와 500 rpm이면 축방향 이송 속도는?|100|mm/min|0.2 × 500 = 100|가속 시간을 무시하고 120 mm를 30초에 이송했다. 평균 축방향 이송 속도는?|240|120 ÷ (30 ÷ 60) = 240|lathe
undamped-natural-frequency|vibration|무감쇠 질량–스프링의 고유진동수|58361|질량과 스프링 강성으로 정해지는 작은 진동의 고유 주파수|f_n|\sqrt{k/m}/(2\pi)|k: N/m, m: kg, fn: Hz|선형 스프링, 1자유도, 무감쇠, 작은 진동을 가정한다.|강성이 커지면 빨라지고 질량이 커지면 느려진다.|장비 받침의 공진 주파수 추정|각진동수 rad/s를 주파수 Hz와 혼동하지 않는다.|k=400 N/m, m=1 kg, π=3.14일 때 고유진동수는? 소수 둘째 자리.|3.18|Hz|√400 ÷ 6.28 ≈ 3.18|기존 1 kg 장비를 같은 스프링으로 4 kg 장비로 바꿨다. 기존 고유진동수를 3.18 Hz로 근사할 때 새 고유진동수는?|1.59|강성 불변이므로 주파수비는 √(1 ÷ 4) = 1/2. 3.18 ÷ 2 = 1.59 Hz|
`

const openStax = 'https://github.com/openstax/osbooks-university-physics-bundle/blob/2300d5b8ca2571dacc6ec25ebef56ba8d49000a2/modules/m'
const sections: Record<string,string> = {
  '58353':'Fluids, Density, and Pressure', '58354':'Measuring Pressure', '58356':'Archimedes’ Principle and Buoyancy',
  '58361':'Simple Harmonic Motion', '58357':'Fluid Dynamics', '58358':'Bernoulli’s Equation', '58359':'Viscosity and Turbulence', '58386':'Thermal Expansion',
  '58387':'Heat Transfer, Specific Heat, and Calorimetry', '58389':'Mechanisms of Heat Transfer',
  '58391':'Molecular Model of an Ideal Gas', '58396':'Work, Heat, and Internal Energy',
  '58397':'First Law of Thermodynamics', '58399':'Thermodynamic Processes',
  '58406':'The Carnot Cycle', '58407':'Entropy', '58653':'Refrigerators and Heat Pumps',
}
export const expansionSources = Object.entries(sections).map(([key,title]) =>
  ({ id:'os-'+key,title:'OpenStax University Physics · '+title,url:openStax+key+'/index.cnxml' }))
export const seedReferences: Record<string,string> = {
  gas:'os-58391',heat:'os-58387',conduction:'os-58389',continuity:'os-58357',bernoulli:'os-58358',
}
export const illustrations = [
  { id:'pv',title:'등온 P–V 선도 · 체적 증가에 따른 압력 감소',shapes:['M28 33v95h153','M47 41q10 62 115 69','M28 33l-5 8m5-8 5 8m148 87-8-5m8 5-8 5'] },
  { id:'ts',title:'가역 카르노 T–S 선도 · 등온 구간과 등엔트로피 구간',shapes:['M26 30v102h156','M58 47h92v64H58z','M92 47h18l-6-4m-12 68h18l-12 4M150 72v14l5-6M58 84V70l-5 6'] },
  { id:'piston',title:'피스톤과 실린더 · 움직이는 경계',shapes:['M54 35v89h88V35','M56 79h84v11H56zM91 79V36h13v43','M113 60V39m-4 5 4-5 4 5','M60 108q8-8 16 0t16 0t16 0t16 0'] },
  { id:'rankine',title:'사이클 경로 도식 · 오른쪽으로 진행하는 상부와 왼쪽으로 진행하는 하부',shapes:['M39 49h36v26H39zM123 49h36v26h-36zM123 101h36v26h-36zM39 101h36v26H39z','M75 62h48m-8-4 8 4-8 4M141 75v26m-4-8 4 8 4-8M123 114H75m8-4-8 4 8 4M57 101V75m-4 8 4-8 4 8'] },
  { id:'otto',title:'이상 오토 사이클의 P–V 선도 · 정적 열 공급 및 방출',shapes:['M28 29v100h150','M58 42v48q19 24 98 28v-22Q87 83 58 42z'] },
  { id:'tank',title:'수심이 깊어질수록 커지는 정수압',shapes:['M46 48v76h105V48','M47 59h103','M71 63v55m-4-6 4 6 4-6M77 70h17m-17 18h31m-31 18h45'] },
]

const rows = [thermodynamicsRows,fluidRows,structuralRows].flatMap(text => text.trim().split('\n'))
export const expansion = rows.map((row,index) => {
  const [id,unit,title,reference,definition,lhs,rhs,symbols,condition,principle,application,caution,
    prompt,first,unitLabel,steps,advanced,second,advancedSteps,diagram] = row.split('|')
  const source = /^\d/.test(reference) ? 'os-'+reference : reference
  const base = { title,unit,source,status:'verified' }
  const formulaId = 'f-'+id
  const conceptId = id
  const questionIds = ['condition-'+id,'calc-'+id,'apply-'+id]
  const links = { conceptIds:[conceptId],formulaIds:[formulaId] }
  const numeric = (text: string,value: string,solution: string,hard: boolean) => {
    const n = Number(value)
    const correct = (index + (hard ? 2 : 1)) % 4
    const choices = [n*2,n/2,-n].map(answer => answer+' '+unitLabel)
    choices.splice(correct,0,n+' '+unitLabel)
    return {
      ...base,...links,id:questionIds[hard ? 2 : 1],title:title+(hard ? ' 응용' : ' 계산'),prompt:text,choices,correct,
      explanation:condition,steps:solution,conversion:'정답 단위는 '+unitLabel+'입니다.',
      trap:caution,type:'calculation',mental:!hard,difficulty:hard ? '심화' : '일반',
    }
  }
  const correct = index % 4
  const choices = ['측정값의 단위와 관계없이 사용할 수 있다.','적용 모델의 가정을 확인할 필요가 없다.','계의 경계와 기준 상태를 항상 생략해도 된다.']
  choices.splice(correct,0,condition)
  return {
    concept:{ ...base,id,definition,simple:principle,principle,condition,application,caution,confusion:caution,formulaIds:[formulaId],questionIds,diagram:diagram || undefined },
    formula:{ ...base,id:formulaId,lhs,rhs,latex:lhs+'='+rhs,symbols,condition,example:prompt+' '+steps+' '+unitLabel+'.',tip:caution,application,units:unitLabel,conceptIds:[conceptId] },
    questions:[
      { ...base,...links,id:questionIds[0],title:title+' 적용 조건',prompt:title+' 식을 적용할 때 확인해야 하는 조건은?',choices,correct,
        explanation:principle,steps:condition,conversion:'해당 식의 기호와 단위를 확인한다.',trap:caution,type:'concept',mental:true,difficulty:'기초' },
      numeric(prompt,first,steps,false),numeric(advanced,second,advancedSteps,true),
    ],
  }
})
