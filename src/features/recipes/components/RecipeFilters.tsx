import { ChevronDown, FileDown, Search } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

type RecipeFiltersProps = {
  search: string
  onSearchChange: (search: string) => void
  tags: string[]
  selectedTags: string[]
  onToggleTag: (tag: string) => void
  onClear: () => void
  onExportPdf: () => void
  isExportingPdf: boolean
}

export function RecipeFilters({
  search,
  onSearchChange,
  tags,
  selectedTags,
  onToggleTag,
  onClear,
  onExportPdf,
  isExportingPdf,
}: RecipeFiltersProps) {
  const [isTagsExpanded, setIsTagsExpanded] = useState(false)
  const hasFilters = search !== '' || selectedTags.length > 0

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search recipes"
            aria-label="Search recipes"
            className="rounded-full pl-10"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onExportPdf}
          disabled={isExportingPdf}
          aria-label="Export all recipes to PDF"
          className="h-11 shrink-0 rounded-full px-3 sm:px-4"
        >
          <FileDown size={18} aria-hidden="true" />
          <span className="ml-1.5 hidden sm:inline">
            {isExportingPdf ? 'Exporting...' : 'Export PDF'}
          </span>
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsTagsExpanded((expanded) => !expanded)}
          aria-expanded={isTagsExpanded}
          aria-controls="recipes-tags-filter"
          className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={
              isTagsExpanded
                ? 'transition-transform'
                : 'rotate-[-90deg] transition-transform'
            }
          />
          Tags
        </button>
        {hasFilters ? (
          <Button type="button" variant="ghost" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {isTagsExpanded ? (
        <div id="recipes-tags-filter" className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge
              key={tag}
              selected={selectedTags.includes(tag)}
              onClick={() => onToggleTag(tag)}
            >
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  )
}
