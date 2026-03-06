import { Navigate, Route, Routes } from 'react-router-dom'

import { RecipesPage } from '@/features/recipes/pages/RecipesPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RecipesPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
