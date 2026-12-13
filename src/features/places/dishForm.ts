import { z } from 'zod'

export const dishSchema = z.object({
  description: z.string().trim().min(1, 'Dish name is required.'),
  rating: z.string().refine((value) => {
    const rating = Number(value)
    return Number.isFinite(rating) && rating >= 1 && rating <= 5
  }, 'Rating must be between 1 and 5.'),
})

export type DishFormData = z.infer<typeof dishSchema>
