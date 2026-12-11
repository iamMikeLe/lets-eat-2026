import { CircleAlert } from 'lucide-react'
import { useId, type ReactNode } from 'react'

type FieldControlProps = {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

type RecipeFormFieldProps = {
  label: string
  error?: string
  hint?: string
  children: (controlProps: FieldControlProps) => ReactNode
}

export function RecipeFormField({
  label,
  error,
  hint,
  children,
}: RecipeFormFieldProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
      })}
      {message ? (
        <p
          id={messageId}
          className={
            error
              ? 'flex items-center gap-1.5 text-sm text-destructive'
              : 'text-xs text-muted-foreground'
          }
        >
          {error ? (
            <CircleAlert size={16} aria-hidden="true" className="shrink-0" />
          ) : null}
          {message}
        </p>
      ) : null}
    </div>
  )
}
