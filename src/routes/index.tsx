import { Navigate, Route, Routes } from 'react-router-dom'

import { RecipeDetailPage } from '@/features/recipes/pages/RecipeDetailPage'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { RecipesPage } from '@/features/recipes/pages/RecipesPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/recipes" replace />} />
      <Route path="/recipes" element={<RecipesPage />} />
      <Route path="/recipes/new" element={<RecipeFormPage />} />
      <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
      <Route path="/recipes/:recipeId/edit" element={<RecipeFormPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
