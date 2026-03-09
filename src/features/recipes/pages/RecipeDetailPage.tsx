import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import { useDeleteRecipe, useRecipe } from '@/features/recipes/hooks'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

export function RecipeDetailPage() {
  const { recipeId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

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
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-red-600">
        Missing recipe id.
      </p>
    )
  }

  if (recipeQuery.isLoading) {
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-muted-foreground">
        Loading...
      </p>
    )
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
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-red-600">
        Recipe not found.
      </p>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Recipe details</h1>
      </header>

      <Card>
        {recipe.imageUrl ? (
          <div className="aspect-[16/9] w-full bg-muted">
            <img
              src={recipe.imageUrl}
              alt={recipe.name}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}
        <CardHeader>
          <CardTitle>{recipe.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{recipe.description}</p>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-1">
              Rating {recipe.rating.toFixed(1)}
            </span>
            <span className="rounded-md bg-muted px-2 py-1">
              Prep {recipe.prepTime ?? '—'} min
            </span>
            <span className="rounded-md bg-muted px-2 py-1">
              Cook {recipe.cookTime ?? '—'} min
            </span>
            <span className="rounded-md bg-muted px-2 py-1">
              Servings {recipe.servings ?? '—'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {recipe.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-input px-2 py-1 text-xs text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/recipes')}>
              Back
            </Button>
            {isAuthenticated ? (
              <>
                <Button onClick={() => navigate(`/recipes/${recipe.id}/edit`)}>
                  Edit
                </Button>
                <Button
                  variant="outline"
                  onClick={onDelete}
                  disabled={deleteRecipeMutation.isPending}
                >
                  Delete
                </Button>
              </>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
