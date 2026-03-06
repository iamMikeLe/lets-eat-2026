import type { Recipe } from './types'

const recipeSeed: Recipe[] = [
  {
    id: '1',
    title: 'Spaghetti Aglio e Olio',
    description: 'Pasta with garlic, olive oil, parsley, and chili flakes.',
  },
  {
    id: '2',
    title: 'Classic Omelette',
    description: 'Eggs, butter, and a pinch of salt.',
  },
]

export async function getRecipes(): Promise<Recipe[]> {
  await new Promise((resolve) => setTimeout(resolve, 250))
  return recipeSeed
}
