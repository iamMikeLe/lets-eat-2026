import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { errorId } from '@/features/recipes/components/describeField'

type RecipeFormFieldProps = {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

export function RecipeFormField({
  id,
  label,
  error,
  hint,
  children,
}: RecipeFormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
      {error ? (
        <p
          id={errorId(id)}
          className="flex items-center gap-1.5 text-sm text-destructive"
        >
          <CircleAlert size={16} aria-hidden="true" className="shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  )
}
