import { useRecipes } from '@/features/recipes/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'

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
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
