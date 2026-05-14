import {
  ArrowLeft,
  Clock,
  Pencil,
  Star,
  Trash2,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import { useDeleteRecipe, useRecipe } from '@/features/recipes/hooks'
import { Button } from '@/shared/components/ui/button'

export function RecipeDetailPage() {
  const { recipeId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const recipeQuery = useRecipe(recipeId ?? '')
  const deleteRecipeMutation = useDeleteRecipe()

  const onDelete = async () => {
    if (!recipeId) return
    if (!confirm('Delete this recipe?')) return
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

  if (recipeQuery.isError || !recipeQuery.data) {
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

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 pb-24 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between">
        <Link
          to="/recipes"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Recipes
        </Link>

        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              to={`/recipes/${recipe.id}/edit`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <Pencil size={14} />
              <span className="hidden sm:inline">Edit</span>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 px-3 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/50"
              onClick={onDelete}
              disabled={deleteRecipeMutation.isPending}
              aria-label="Delete recipe"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">
                {deleteRecipeMutation.isPending ? 'Deleting...' : 'Delete'}
              </span>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm">
        <div className="relative aspect-[16/9] w-full bg-muted">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <UtensilsCrossed size={36} />
            </div>
          )}
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {recipe.name}
            </h1>
            {recipe.description ? (
              <p className="text-sm text-muted-foreground">
                {recipe.description}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat
              icon={<Star size={14} />}
              label="Rating"
              value={recipe.rating.toFixed(1)}
            />
            <Stat
              icon={<Clock size={14} />}
              label="Prep"
              value={recipe.prepTime ? `${recipe.prepTime}m` : '—'}
            />
            <Stat
              icon={<Clock size={14} />}
              label="Cook"
              value={recipe.cookTime ? `${recipe.cookTime}m` : '—'}
            />
            <Stat
              icon={<Users size={14} />}
              label="Serves"
              value={recipe.servings ? String(recipe.servings) : '—'}
            />
          </div>

          {recipe.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recipe.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  )
}

type StatProps = {
  icon: React.ReactNode
  label: string
  value: string
}

function Stat({ icon, label, value }: StatProps) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border/60 bg-background/50 px-3 py-2">
      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  )
}
