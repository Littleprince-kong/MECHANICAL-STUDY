import { Slot } from '@radix-ui/react-slot'
import type { ButtonHTMLAttributes } from 'react'

const variants = { default: 'primary', outline: 'outline', ghost: 'ghost' }
export function Button({ className, variant = 'default', asChild, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
  asChild?: boolean
}) {
  const Component = asChild ? Slot : 'button'
  return <Component className={['button',variants[variant],className].filter(Boolean).join(' ')} {...props} />
}
