'use client'

import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }

export const FormInput = forwardRef<HTMLInputElement, InputProps>(function FormInput(
  { label, error, className = '', id, ...props },
  ref,
) {
  const inputId = id ?? props.name
  const errorRing = error
    ? 'border-destructive/60 focus:ring-destructive/40 focus:border-destructive/60'
    : 'border-border focus:ring-primary/40 focus:border-primary/40'
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground block">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={!!error}
        className={`w-full px-3 py-2 bg-input-background border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-shadow ${errorRing} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
})

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
}

export const FormTextarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function FormTextarea(
  { label, error, className = '', id, ...props },
  ref,
) {
  const inputId = id ?? props.name
  const errorRing = error
    ? 'border-destructive/60 focus:ring-destructive/40 focus:border-destructive/60'
    : 'border-border focus:ring-primary/40 focus:border-primary/40'
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground block">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        aria-invalid={!!error}
        className={`w-full px-3 py-2 bg-input-background border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-shadow resize-none ${errorRing} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
})
