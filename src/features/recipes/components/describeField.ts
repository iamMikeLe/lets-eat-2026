import type { FieldError } from 'react-hook-form'

export function errorId(id: string) {
  return `${id}-error`
}

// Links an invalid control to the error message RecipeFormField renders under it.
export function describeField(id: string, error: FieldError | undefined) {
  return error ? { 'aria-invalid': true, 'aria-describedby': errorId(id) } : {}
}
