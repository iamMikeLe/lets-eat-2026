import { Link, useNavigate, useParams } from 'react-router-dom'

import { useDeleteRecipe, useRecipe } from '@/features/recipes/hooks'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'

export function RecipeDetailPage() {
  const { recipeId } = useParams()
  const navigate = useNavigate()

  const recipeQuery = useRecipe(recipeId ?? '')
  const deleteRecipeMutation = useDeleteRecipe()

  const onDelete = async () => {
    if (!recipeId) {
      return
    }

    await deleteRecipeMutation.mutateAsync(recipeId)
    navigate('/recipes')
  }

  if (!recipeId) {
    return <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-red-600">Missing recipe id.</p>
  }

  if (recipeQuery.isLoading) {
    return <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-muted-foreground">Loading...</p>
  }

  if (recipeQuery.isError) {
    return (
      <div className="mx-auto mt-10 max-w-3xl space-y-3 px-6">
        <p className="text-sm text-red-600">Recipe not found.</p>
        <Link to="/recipes" className="text-sm text-primary underline">
          Back to recipes
        </Link>
      </div>
    )
  }

  const recipe = recipeQuery.data

  if (!recipe) {
    return <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-red-600">Recipe not found.</p>
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Recipe details</h1>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{recipe.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{recipe.description}</p>

          <div className="flex gap-2">
            <Button onClick={() => navigate(`/recipes/${recipe.id}/edit`)}>Edit</Button>
            <Button variant="outline" onClick={() => navigate('/recipes')}>
              Back
            </Button>
            <Button variant="outline" onClick={onDelete} disabled={deleteRecipeMutation.isPending}>
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
