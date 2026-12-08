import { expect,it } from 'vitest'
import { compareExpression, tokenChoices } from './expression'

const strain={symbolAliases:{deltaL:'ΔL',L0:'L_0'}}
it('treats Unicode, TeX, aliases and grouping as equivalent while preserving physics notation',()=>{
  for (const answer of ['ΔL/L₀','ΔL/L_0','deltaL/L0','\\frac{\\Delta L}{L_{0}}','((ΔL))/((L₀))'])
    expect(compareExpression(answer,'\\Delta L/L_0',strain)).toBe('correct')
  for (const answer of ['-ΔL/L₀','ΔL/L','ΔL/L₁','ΔL/l₀','ΔL/(2L₀)'])
    expect(compareExpression(answer,'ΔL/L_0',strain)).toBe('incorrect')
  expect(tokenChoices('ΔL/L_0')).toContain('L_0')
})
it('accepts exact algebraic equivalence and defers ambiguous domains and syntax',()=>{
  expect(compareExpression('A*E/L','EA/L')).toBe('correct')
  expect(compareExpression('F(L+L)/(2AE)','FL/(AE)')).toBe('correct')
  expect(compareExpression('T**2','T^2')).toBe('review')
  expect(compareExpression('F/F','1')).toBe('review')
  expect(compareExpression('\\sqrt{2*(P1-P2)/ρ}','\\sqrt{2(P_1-P_2)/ρ}',{symbolAliases:{P1:'P_1',P2:'P_2'}})).toBe('review')
  expect(compareExpression('alert(1);','F/A')).toBe('review')
  expect(compareExpression('F/(A-A)','F/A')).toBe('review')
})
