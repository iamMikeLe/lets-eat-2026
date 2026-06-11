import { jsPDF } from 'jspdf'

import { getRecipes } from './api'
import type { Recipe } from './types'

type LoadedImage = {
  dataUrl: string
  format: 'JPEG' | 'PNG'
  width: number
  height: number
}

// Iterate all paginated recipes
export async function fetchAllRecipes(): Promise<Recipe[]> {
  const pageSize = 100
  let page = 1
  let pageCount = 1
  const all: Recipe[] = []

  while (page <= pageCount) {
    const response = await getRecipes({ page, pageSize })
    all.push(...response.data)
    pageCount = response.meta.pagination.pageCount
    page += 1
  }

  return all
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function readImageDimensions(
  dataUrl: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('Failed to decode image'))
    img.src = dataUrl
  })
}

async function loadImage(url: string): Promise<LoadedImage | null> {
  try {
    const response = await fetch(url, { mode: 'cors' })
    if (!response.ok) return null
    const blob = await response.blob()
    const dataUrl = await blobToDataUrl(blob)
    const { width, height } = await readImageDimensions(dataUrl)
    const format: 'JPEG' | 'PNG' = blob.type.includes('png') ? 'PNG' : 'JPEG'
    return { dataUrl, format, width, height }
  } catch {
    return null
  }
}

// 1x2 grid: 2 recipes per page (stacked vertically)
const RECIPES_PER_PAGE = 2
const GRID_COLUMNS = 1
const GRID_ROWS = 2

async function renderRecipeCell(
  pdf: jsPDF,
  recipe: Recipe,
  cellX: number,
  cellY: number,
  cellWidth: number,
  cellHeight: number,
): Promise<void> {
  const nameBlockHeight = 56
  const imageAreaHeight = cellHeight - nameBlockHeight
  const image = recipe.imageUrl ? await loadImage(recipe.imageUrl) : null

  if (image) {
    const aspectRatio = image.height / image.width
    let targetWidth = cellWidth
    let targetHeight = targetWidth * aspectRatio

    if (targetHeight > imageAreaHeight) {
      targetHeight = imageAreaHeight
      targetWidth = targetHeight / aspectRatio
    }

    const offsetX = cellX + (cellWidth - targetWidth) / 2
    const offsetY = cellY + (imageAreaHeight - targetHeight) / 2
    pdf.addImage(
      image.dataUrl,
      image.format,
      offsetX,
      offsetY,
      targetWidth,
      targetHeight,
    )
  }

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(20)
  const nameLines = pdf.splitTextToSize(recipe.name, cellWidth) as string[]
  const visibleLines = nameLines.slice(0, 2)
  pdf.text(visibleLines, cellX + cellWidth / 2, cellY + imageAreaHeight + 26, {
    align: 'center',
  })
}

type RecipeSection = {
  title: string
  recipes: Recipe[]
}

function hasTag(recipe: Recipe, needle: string): boolean {
  return recipe.tags.some((tag) => tag.toLowerCase().includes(needle))
}

// Ordered sections: others first, grandma in the middle, desserts last.
// "dessert" takes precedence over "grandma" only at the section level
// (a grandma+dessert recipe goes to grandma section).
function groupRecipesIntoSections(recipes: Recipe[]): RecipeSection[] {
  const grandma: Recipe[] = []
  const desserts: Recipe[] = []
  const others: Recipe[] = []

  for (const recipe of recipes) {
    if (hasTag(recipe, 'grandma')) {
      grandma.push(recipe)
    } else if (hasTag(recipe, 'dessert')) {
      desserts.push(recipe)
    } else {
      others.push(recipe)
    }
  }

  return [
    { title: 'Recipes', recipes: others },
    { title: "Grandma's Recipes", recipes: grandma },
    { title: 'Desserts', recipes: desserts },
  ].filter((section) => section.recipes.length > 0)
}

function renderSectionTitlePage(
  pdf: jsPDF,
  title: string,
  recipeCount: number,
  pageWidth: number,
  pageHeight: number,
): void {
  pdf.addPage()
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(32)
  pdf.text(title, pageWidth / 2, pageHeight / 2 - 10, { align: 'center' })
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(13)
  pdf.text(
    `${recipeCount} recipe${recipeCount === 1 ? '' : 's'}`,
    pageWidth / 2,
    pageHeight / 2 + 18,
    { align: 'center' },
  )
}

async function renderSectionRecipes(
  pdf: jsPDF,
  sectionRecipes: Recipe[],
  layout: {
    margin: number
    gap: number
    cellWidth: number
    cellHeight: number
  },
): Promise<void> {
  const { margin, gap, cellWidth, cellHeight } = layout

  for (
    let index = 0;
    index < sectionRecipes.length;
    index += RECIPES_PER_PAGE
  ) {
    pdf.addPage()
    const pageRecipes = sectionRecipes.slice(index, index + RECIPES_PER_PAGE)

    for (let cellIndex = 0; cellIndex < pageRecipes.length; cellIndex += 1) {
      const column = cellIndex % GRID_COLUMNS
      const row = Math.floor(cellIndex / GRID_COLUMNS)
      const cellX = margin + column * (cellWidth + gap)
      const cellY = margin + row * (cellHeight + gap)
      await renderRecipeCell(
        pdf,
        pageRecipes[cellIndex],
        cellX,
        cellY,
        cellWidth,
        cellHeight,
      )
    }
  }
}

export async function exportRecipesToPdf(
  recipes: Recipe[],
  fileName = 'recipes.pdf',
): Promise<void> {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 40
  const gap = 24
  const contentWidth = pageWidth - margin * 2
  const contentHeight = pageHeight - margin * 2
  const cellWidth = (contentWidth - gap * (GRID_COLUMNS - 1)) / GRID_COLUMNS
  const cellHeight = (contentHeight - gap * (GRID_ROWS - 1)) / GRID_ROWS

  // Cover page
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(36)
  pdf.text('My Recipe Book', pageWidth / 2, pageHeight / 2 - 10, {
    align: 'center',
  })
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(14)
  pdf.text(`${recipes.length} recipes`, pageWidth / 2, pageHeight / 2 + 20, {
    align: 'center',
  })

  const sections = groupRecipesIntoSections(recipes)
  const layout = { margin, gap, cellWidth, cellHeight }

  for (const section of sections) {
    renderSectionTitlePage(
      pdf,
      section.title,
      section.recipes.length,
      pageWidth,
      pageHeight,
    )
    await renderSectionRecipes(pdf, section.recipes, layout)
  }

  pdf.save(fileName)
}
