import type { Recipe, RecipePayload } from './types'

let recipeStore: Recipe[] = [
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

async function delay(ms = 200) {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

function toNotFoundError(id: string): Error {
  return new Error(`Recipe with id "${id}" was not found`)
}

export async function getRecipes(): Promise<Recipe[]> {
  await delay()
  return [...recipeStore]
}

export async function getRecipeById(id: string): Promise<Recipe> {
  await delay()
  const recipe = recipeStore.find((currentRecipe) => currentRecipe.id === id)

  if (!recipe) {
    throw toNotFoundError(id)
  }

  return recipe
}

export async function createRecipe(payload: RecipePayload): Promise<Recipe> {
  await delay()

  const nextRecipe: Recipe = {
    id: crypto.randomUUID(),
    ...payload,
  }

  recipeStore = [nextRecipe, ...recipeStore]
  return nextRecipe
}

export async function updateRecipe(id: string, payload: RecipePayload): Promise<Recipe> {
  await delay()
  const recipeIndex = recipeStore.findIndex((currentRecipe) => currentRecipe.id === id)

  if (recipeIndex < 0) {
    throw toNotFoundError(id)
  }

  const updatedRecipe: Recipe = {
    ...recipeStore[recipeIndex],
    ...payload,
  }

  recipeStore = [
    ...recipeStore.slice(0, recipeIndex),
    updatedRecipe,
    ...recipeStore.slice(recipeIndex + 1),
  ]

  return updatedRecipe
}

export async function deleteRecipe(id: string): Promise<void> {
  await delay()
  const exists = recipeStore.some((currentRecipe) => currentRecipe.id === id)

  if (!exists) {
    throw toNotFoundError(id)
  }

  recipeStore = recipeStore.filter((currentRecipe) => currentRecipe.id !== id)
}
