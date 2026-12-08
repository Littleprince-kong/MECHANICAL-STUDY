export interface FormulaEntry {
  canonicalExpression?: string
  acceptedExpressions?: string[]
  symbolAliases?: Record<string,string>
  requiredTokens?: string[]
  distractorTokens?: string[]
  inputType?: 'expression' | 'selection' | 'slots'
  formulaSlots?: { numerator: string; denominator: string }
  difficulty?: number
}

const greek: Record<string,string> = { Delta:'Δ', sigma:'σ', varepsilon:'ε', epsilon:'ε', rho:'ρ', tau:'τ', eta:'η',
  mu:'μ', nu:'ν', alpha:'α', beta:'β', theta:'θ', lambda:'λ', phi:'φ', psi:'ψ', gamma:'γ', pi:'π', omega:'ω', delta:'δ', sum:'∑', dot:'dot', int:'∫', partial:'∂',
  infty:'∞', min:'min', max:'max', perp:'⊥' }
const sub = '₀₁₂₃₄₅₆₇₈₉'
const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'
export function plainExpression(source: string) {
  return source.replace(/[₀-₉]+/g,value=>'_'+[...value].map(char=>sub.indexOf(char)).join(''))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,value=>'^'+[...value].map(char=>sup.indexOf(char)).join(''))
    .normalize('NFKC').replace(/[−–]/g,'-').replace(/[·×⋅]/g,'*').replace(/÷/g,'/')
    .replace(/\\(?:left|right)\b/g,'').replace(/\\[,;! ]/g,'')
    .replace(/\\(mathrm|text|operatorname)\{([A-Za-z]+)\}/g,(_,kind:string,name:string)=>kind==='mathrm' ? '['+name+']' : '['+name+']')
    .replace(/\\(dot|bar)\{([A-Za-z])\}/g,(_,accent:string,letter:string)=>'['+accent+letter+']')
    .replace(/\\([a-zA-Z]+)/g,(token,name:string)=>greek[name]??token)
    .replace(/√/g,'\\sqrt').replace(/\s+/g,'').replace(/_\{([^{}]+)\}/g,'_$1')
}

type Token = string
type Poly = Map<string,bigint>
type Rational = { n:Poly; d:Poly; opaque?:boolean }
const constant = (n:bigint):Poly => n ? new Map([['',n]]) : new Map()
const add = (a:Poly,b:Poly,sign=1n):Poly => {
  const result = new Map(a)
  for (const [k,v] of b) {
    const n = (result.get(k)??0n)+v*sign
    if (n) result.set(k,n)
    else result.delete(k)
  }
  return result
}
const multiply = (a:Poly,b:Poly):Poly => {
  if (a.size*b.size > 1500) throw Error('complexity')
  const result:Poly = new Map()
  for (const [ak,av] of a) for (const [bk,bv] of b) {
    const key = [...ak.split('\u0001'),...bk.split('\u0001')].filter(Boolean).sort().join('\u0001')
    const n = (result.get(key)??0n)+av*bv
    if (n) result.set(key,n)
    else result.delete(key)
  }
  return result
}
const equal = (a:Poly,b:Poly) => a.size===b.size && [...a].every(([key,value])=>b.get(key)===value)
const proportional = (a:Poly,b:Poly) => {
  const pivot = [...a][0]
  if (!pivot || a.size!==b.size) return false
  const compare = b.get(pivot[0])
  return compare !== undefined && [...a].every(([key,value])=>value*compare===(b.get(key)??0n)*pivot[1])
}
const symbolPattern = /^(?:Δ[A-Za-z]|[A-Za-zΔδεσρτημναβθλφψγωπ∂]|∑|∫|\[[A-Za-z]+\])(?:_(?:[A-Za-z0-9∞⊥]+|\[[A-Za-z]+\]))?/
function tokenize(value:string, aliases:Record<string,string>={}) {
  let source = plainExpression(value)
  const keys = Object.keys(aliases).sort((a,b)=>b.length-a.length)
  const tokens:Token[] = []
  while (source.length) {
    const alias = keys.find(key=>source.startsWith(key) && !/[_0-9]/.test(source[key.length]??''))
    const token = /^\\(?:frac|sqrt)|^\d+(?:\.\d+)?|^\.\d+|^[()+*/^{}=-]/.exec(source)?.[0] ??
      alias ?? symbolPattern.exec(source)?.[0]
    if (!token || tokens.length>=128) throw Error('token')
    tokens.push(alias===token ? aliases[token] : token)
    source = source.slice(token.length)
  }
  return tokens
}
function parse(value:string, aliases?:Record<string,string>):Rational {
  if (value.length>512) throw Error('length')
  const tokens = tokenize(value,aliases)
  let i=0
  const one = ():Rational=>({n:constant(1n),d:constant(1n)})
  const symbol = (key:string,opaque=false):Rational=>({n:new Map([[key,1n]]),d:constant(1n),opaque})
  const product = (a:Rational,b:Rational,divide=false):Rational=>{
    if (divide && !b.n.size) throw Error('zero')
    return {n:multiply(a.n,divide?b.d:b.n),d:multiply(a.d,divide?b.n:b.d),opaque:a.opaque||b.opaque}
  }
  const group = ():Rational=>{
    const open=tokens[i++]
    if (open!=='(' && open!=='{') throw Error('group')
    const n=expression()
    if (tokens[i++]!==(open==='('?')':'}')) throw Error('group')
    return n
  }
  const primary = ():Rational=>{
    const token=tokens[i]
    if (token==='(' || token==='{') return group()
    i++
    if (token==='\\frac') return product(group(),group(),true)
    if (token==='\\sqrt') {
      const start=i
      group()
      return symbol('sqrt:'+tokens.slice(start,i).join(' '),true)
    }
    if (/^(?:\d|\.)/.test(token??'')) {
      const pieces=token.split('.')
      if (pieces.join('').length>14) throw Error('number')
      return {n:constant(BigInt(pieces.join(''))),d:constant(10n**BigInt(pieces[1]?.length??0))}
    }
    if (token && symbolPattern.test(token) && !['∑','∫'].some(char=>token.startsWith(char))) return symbol(token)
    throw Error('primary')
  }
  const power=():Rational=>{
    if (tokens[i]==='+' || tokens[i]==='-') {
      const negative=tokens[i++]==='-'
      const n=power()
      return negative?{...n,n:add(new Map(),n.n,-1n)}:n
    }
    const n=primary()
    if (tokens[i]!=='^') return n
    i++
    const wrapped=tokens[i]==='{'||tokens[i]==='('
    const end=tokens[i]==='{'?'}':')'
    if (wrapped) i++
    const negative=tokens[i]==='-'
    if (negative) i++
    const exponent=Number(tokens[i++])
    if (!Number.isInteger(exponent) || exponent<0 || exponent>8 || (wrapped && tokens[i++]!==end)) throw Error('exponent')
    if (tokens[i]==='^') throw Error('power chain')
    let result=one()
    for (let k=0;k<exponent;k++) result=product(result,n,negative)
    return result
  }
  const term=():Rational=>{
    let n=power()
    while (tokens[i] && ![')', '}', '+','-','='].includes(tokens[i])) {
      const operator=tokens[i]
      if (operator==='*'||operator==='/') i++
      const next=power()
      n=product(n,next,operator==='/')
    }
    return n
  }
  const expression=():Rational=>{
    let n=term()
    while (tokens[i]==='+'||tokens[i]==='-') {
      const sign=tokens[i++]==='-'?-1n:1n
      const b=term()
      n={n:add(multiply(n.n,b.d),multiply(b.n,n.d),sign),d:multiply(n.d,b.d),opaque:n.opaque||b.opaque}
    }
    return n
  }
  const result=expression()
  if (i!==tokens.length) throw Error('remainder')
  return result
}

export type Verdict = 'correct' | 'incorrect' | 'review'
export function compareExpression(input:string, fallback:string, spec:FormulaEntry={}):Verdict {
  if (!input.trim() || input.length>512) return 'review'
  const expected=[spec.canonicalExpression??fallback,...spec.acceptedExpressions??[]]
  // Exact normalized notation for constructs outside the algebra subset.
  if (expected.some(goal=>plainExpression(goal)===plainExpression(input))) return 'correct'
  let uncertain=false
  for (const goal of expected) {
    try {
      const actualTokens=tokenize(input,spec.symbolAliases)
      const goalTokens=tokenize(goal,spec.symbolAliases)
      // Supported matching notation is useful even for non-polynomial formulas.
      if (actualTokens.length===goalTokens.length && actualTokens.every((token,i)=>token===goalTokens[i])) return 'correct'
      const a=parse(input,spec.symbolAliases),b=parse(goal,spec.symbolAliases)
      if (equal(multiply(a.n,b.d),multiply(b.n,a.d))) {
        if (!proportional(a.d,b.d)) { uncertain=true; continue }
        return 'correct'
      }
      if (a.opaque||b.opaque) uncertain=true
    } catch { uncertain=true }
  }
  return uncertain?'review':'incorrect'
}
export function tokenChoices(rhs:string, spec:FormulaEntry={}) {
  let correct:string[]=[]
  try { correct=tokenize(rhs).filter(token=>!['(',')','{','}','^','\\frac','\\sqrt'].includes(token)) }
  catch { correct=plainExpression(rhs).match(/[A-Za-zΔδεσρτημναβθλφψγωπ][A-Za-z0-9_]*|[+*/-]|\d+/g)??[] }
  return [...new Set([...(spec.requiredTokens??correct),...(spec.distractorTokens??['+','-','t','A','m'])])]
}
export function latexInput(value:string) {
  const commands=new Set(['frac','sqrt','boxed','phantom','sum','int','partial','infty','perp','min','max','mathrm','dot','bar',...Object.keys(greek)])
  const reverse:Record<string,string>=Object.fromEntries(Object.entries(greek).map(([key,glyph])=>[glyph,key]))
  return value.slice(0,512).replace(/\[([a-z]+)\]/gi,'\\mathrm{$1}')
    .replace(/[Δδεσρτημναβθλφψγωπ∑∫∂∞⊥]/g,char=>'\\'+reverse[char]+' ')
    .replace(/\\([A-Za-z]+)/g,(command,name:string)=>commands.has(name)?command:'\\mathrm{'+name+'}')
    .replace(/[<>#$%&]/g,'')
}

export function formulaBlank(rhs:string,spec:FormulaEntry={}) {
  if(spec.formulaSlots)return {expected:spec.formulaSlots.denominator,
    render:(blank:string)=>'\\frac{'+spec.formulaSlots!.numerator+'}{'+blank+'}'}
  let depth=0
  let additive=-1
  let slash=-1
  for(let i=0;i<rhs.length;i++){
    const char=rhs[i]
    if(char==='('||char==='{') depth++
    else if(char===')'||char==='}') depth--
    else if(depth===0 && i>0 && (char==='+'||char==='-')) additive=i
    else if(depth===0 && char==='/') slash=i
  }
  const position=additive>=0?additive:slash
  if(position<0||position===rhs.length-1)return undefined
  return {expected:rhs.slice(position+1),render:(blank:string)=>rhs.slice(0,position+1)+blank}
}
