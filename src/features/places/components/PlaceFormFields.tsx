import type { UseFormReturn } from 'react-hook-form'

import { PlaceFormField } from '@/features/places/components/PlaceFormField'
import type { PlaceFormData } from '@/features/places/placeForm'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'

type PlaceFormFieldsProps = {
  form: UseFormReturn<PlaceFormData>
}

export function PlaceFormFields({ form }: PlaceFormFieldsProps) {
  const { register, formState } = form
  const { errors } = formState

  return (
    <>
      <PlaceFormField label="Name" error={errors.name?.message}>
        {(control) => (
          <Input autoComplete="off" {...control} {...register('name')} />
        )}
      </PlaceFormField>

      <PlaceFormField label="Address" error={errors.address?.message}>
        {(control) => (
          <Input
            autoComplete="street-address"
            {...control}
            {...register('address')}
          />
        )}
      </PlaceFormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <PlaceFormField label="City" error={errors.city?.message}>
          {(control) => (
            <Input
              autoComplete="address-level2"
              {...control}
              {...register('city')}
            />
          )}
        </PlaceFormField>
        <PlaceFormField label="Country" error={errors.country?.message}>
          {(control) => (
            <Input
              autoComplete="country-name"
              {...control}
              {...register('country')}
            />
          )}
        </PlaceFormField>
      </div>

      <PlaceFormField
        label="Tags"
        hint="Separate tags with commas."
        error={errors.tags?.message}
      >
        {(control) => <Input {...control} {...register('tags')} />}
      </PlaceFormField>

      <div className="grid gap-4 sm:grid-cols-3">
        <PlaceFormField label="Rating (0-5)" error={errors.rating?.message}>
          {(control) => (
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={5}
              {...control}
              {...register('rating')}
            />
          )}
        </PlaceFormField>
        <PlaceFormField
          label="Price level (1-4)"
          error={errors.priceLevel?.message}
        >
          {(control) => (
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={4}
              {...control}
              {...register('priceLevel')}
            />
          )}
        </PlaceFormField>
        <PlaceFormField label="Visited on" error={errors.visitedAt?.message}>
          {(control) => (
            <Input type="date" {...control} {...register('visitedAt')} />
          )}
        </PlaceFormField>
      </div>

      <PlaceFormField label="Review" error={errors.description?.message}>
        {(control) => (
          <Textarea rows={4} {...control} {...register('description')} />
        )}
      </PlaceFormField>
    </>
  )
}
