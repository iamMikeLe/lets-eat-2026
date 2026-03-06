import { useRecipes } from '@/features/recipes/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Link } from 'react-router-dom'

export function RecipeList() {
  const { data: recipes, isLoading, isError } = useRecipes()

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading recipes...</p>
  }

  if (isError) {
    return <p className="text-sm text-red-600">Could not load recipes.</p>
  }

  return (
    <div className="grid gap-3">
      {recipes?.map((recipe) => (
        <Card key={recipe.id}>
          <CardHeader>
            <CardTitle className="text-lg">{recipe.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{recipe.description}</p>
            <div className="mt-4 flex gap-2">
              <Link
                to={`/recipes/${recipe.id}`}
                className="inline-flex h-9 items-center justify-center rounded-md border border-input px-4 text-sm font-medium"
              >
                Open
              </Link>
              <Link
                to={`/recipes/${recipe.id}/edit`}
                className="inline-flex h-9 items-center justify-center rounded-md border border-input px-4 text-sm font-medium"
              >
                Edit
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
