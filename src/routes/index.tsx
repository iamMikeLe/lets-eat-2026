import { Navigate, Route, Routes } from 'react-router-dom'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { AuthPage } from '@/features/auth/pages/AuthPage'
import { FoodsPage } from '@/features/foods/pages/FoodsPage'
import { MenuBuilderPage } from '@/features/menu/pages/MenuBuilderPage'
import { PlaceDetailPage } from '@/features/places/pages/PlaceDetailPage'
import { PlaceFormPage } from '@/features/places/pages/PlaceFormPage'
import { PlacesPage } from '@/features/places/pages/PlacesPage'
import { RecipeDetailPage } from '@/features/recipes/pages/RecipeDetailPage'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { RecipesPage } from '@/features/recipes/pages/RecipesPage'
import { AppShell } from '@/shared/components/AppShell'

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/recipes" replace />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/recipes" element={<RecipesPage />} />
        <Route
          path="/recipes/new"
          element={
            <RequireAuth>
              <RecipeFormPage />
            </RequireAuth>
          }
        />
        <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
        <Route
          path="/recipes/:recipeId/edit"
          element={
            <RequireAuth>
              <RecipeFormPage />
            </RequireAuth>
          }
        />
        <Route path="/foods" element={<FoodsPage />} />
        <Route path="/menu" element={<MenuBuilderPage />} />
        <Route path="/places" element={<PlacesPage />} />
        <Route
          path="/places/new"
          element={
            <RequireAuth>
              <PlaceFormPage />
            </RequireAuth>
          }
        />
        <Route path="/places/:placeId" element={<PlaceDetailPage />} />
        <Route
          path="/places/:placeId/edit"
          element={
            <RequireAuth>
              <PlaceFormPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
