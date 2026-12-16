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
import {
  RecipeNotFoundError,
  useDeleteRecipe,
  useRecipe,
} from '@/features/recipes/hooks'
import { EmptyState } from '@/shared/components/EmptyState'
import { Badge } from '@/shared/components/ui/badge'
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
    return <RecipeNotFound />
  }

  if (recipeQuery.isLoading) {
    return (
      <p
        role="status"
        className="mx-auto mt-10 max-w-3xl px-6 text-center text-muted-foreground"
      >
        Getting the recipe ready...
      </p>
    )
  }

  if (recipeQuery.error instanceof RecipeNotFoundError) {
    return <RecipeNotFound />
  }

  if (recipeQuery.isError || !recipeQuery.data) {
    return <RecipeLoadFailed onRetry={() => void recipeQuery.refetch()} />
  }

  const recipe = recipeQuery.data

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between">
        <Link
          to="/recipes"
          className="inline-flex h-11 items-center gap-1.5 rounded-full border border-input bg-card px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Recipes
        </Link>

        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              to={`/recipes/${recipe.id}/edit`}
              aria-label="Edit recipe"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-input bg-background px-4 text-sm font-semibold hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Edit</span>
            </Link>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="gap-1.5 px-4"
              onClick={onDelete}
              disabled={deleteRecipeMutation.isPending}
              aria-label={
                deleteRecipeMutation.isPending ? 'Deleting...' : 'Delete recipe'
              }
            >
              <Trash2 size={16} aria-hidden="true" />
              <span className="hidden sm:inline">
                {deleteRecipeMutation.isPending ? 'Deleting...' : 'Delete'}
              </span>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card text-card-foreground shadow-sm [overflow-wrap:anywhere]">
        <div className="relative aspect-[4/3] w-full bg-accent">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-accent-foreground">
              <UtensilsCrossed size={48} aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {recipe.name}
            </h1>
            {recipe.description ? (
              <p className="text-muted-foreground">{recipe.description}</p>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 [&>div]:min-w-0">
            <Stat
              icon={<Star size={14} aria-hidden="true" />}
              label="Rating"
              value={recipe.rating > 0 ? recipe.rating.toFixed(1) : '—'}
            />
            <Stat
              icon={<Clock size={14} aria-hidden="true" />}
              label="Prep"
              value={recipe.prepTime ? `${recipe.prepTime}m` : '—'}
            />
            <Stat
              icon={<Clock size={14} aria-hidden="true" />}
              label="Cook"
              value={recipe.cookTime ? `${recipe.cookTime}m` : '—'}
            />
            <Stat
              icon={<Users size={14} aria-hidden="true" />}
              label="Serves"
              value={recipe.servings ? String(recipe.servings) : '—'}
            />
          </dl>

          {recipe.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recipe.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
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
    <div className="flex flex-col gap-0.5 rounded-xl border border-border/60 bg-background/50 px-3 py-2">
      <dt className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
}

function RecipeNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-10 sm:px-6">
      <EmptyState
        icon={UtensilsCrossed}
        title="We couldn't find that recipe"
        text="It may have been deleted, or the link is wrong."
      />
      <Link
        to="/recipes"
        className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to recipes
      </Link>
    </div>
  )
}

function RecipeLoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-10 sm:px-6">
      <EmptyState
        icon={UtensilsCrossed}
        title="We couldn't load that recipe"
        text="Check your connection and try again."
      />
      <Button
        type="button"
        onClick={onRetry}
        className="h-11 rounded-full px-5"
      >
        Try again
      </Button>
    </div>
  )
}
