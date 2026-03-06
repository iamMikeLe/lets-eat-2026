import type { Recipe, RecipePayload } from './types'

let recipeStore: Recipe[] = [
  {
    id: '1',
    name: 'Spaghetti Aglio e Olio',
    description: 'Pasta with garlic, olive oil, parsley, and chili flakes.',
    tags: ['Italian', 'Quick', 'Vegetarian'],
    rating: 4.6,
    isFavorite: true,
    imageUrl:
      'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=80',
    prepTime: 10,
    cookTime: 15,
    servings: 2,
    ingredients: [
      'Spaghetti',
      'Garlic',
      'Olive oil',
      'Parsley',
      'Chili flakes',
    ],
    instructions: ['Boil pasta', 'Saute garlic in olive oil', 'Toss and serve'],
  },
  {
    id: '2',
    name: 'Classic Omelette',
    description: 'Fluffy eggs folded with herbs and cheese.',
    tags: ['Breakfast', 'High Protein'],
    rating: 4.2,
    isFavorite: false,
    imageUrl:
      'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=1200&q=80',
    prepTime: 5,
    cookTime: 8,
    servings: 1,
    ingredients: ['Eggs', 'Butter', 'Parsley', 'Cheddar'],
    instructions: ['Whisk eggs', 'Cook gently', 'Fold and plate'],
  },
  {
    id: '3',
    name: 'Mediterranean Chicken Bowl',
    description:
      'Chicken, couscous, cucumber, tomato, feta, and lemon dressing.',
    tags: ['Balanced', 'Meal Prep'],
    rating: 4.8,
    isFavorite: true,
    imageUrl:
      'https://images.unsplash.com/photo-1543352634-a1c51d9f1fa7?auto=format&fit=crop&w=1200&q=80',
    prepTime: 20,
    cookTime: 20,
    servings: 3,
    ingredients: ['Chicken breast', 'Couscous', 'Cucumber', 'Tomato', 'Feta'],
    instructions: [
      'Season and cook chicken',
      'Prepare couscous',
      'Assemble bowl',
    ],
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
    description: '',
    tags: [],
    rating: 0,
    isFavorite: false,
    imageUrl: '',
    ingredients: [],
    instructions: [],
    ...payload,
  }

  recipeStore = [nextRecipe, ...recipeStore]
  return nextRecipe
}

export async function updateRecipe(
  id: string,
  payload: RecipePayload,
): Promise<Recipe> {
  await delay()
  const recipeIndex = recipeStore.findIndex(
    (currentRecipe) => currentRecipe.id === id,
  )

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
