import { expect, test } from './support/test'

const DISH_COUNT = 30

const dishes = Array.from({ length: DISH_COUNT }, (_, index) => ({
  id: index + 1,
  documentId: `dish-${index + 1}`,
  name: `Dish ${index + 1}`,
  description: 'A dish',
  tags: [],
  rating: 4,
}))

test('library cards keep their full height with many dishes, and the list scrolls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.context().route('**://api.mike-le.info/api/meals?*', (route) => {
    const params = new URL(route.request().url()).searchParams
    const pageNumber = Number(params.get('pagination[page]') ?? 1)
    const pageSize = Number(params.get('pagination[pageSize]') ?? 12)
    const start = (pageNumber - 1) * pageSize
    return route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body: JSON.stringify({
        data: dishes.slice(start, start + pageSize),
        meta: {
          pagination: {
            page: pageNumber,
            pageSize,
            pageCount: Math.ceil(DISH_COUNT / pageSize),
            total: DISH_COUNT,
          },
        },
      }),
    })
  })

  await page.goto('/menu')
  const cards = page
    .getByRole('region', { name: 'Dish library' })
    .getByRole('button')
  await expect(cards.first()).toBeVisible()

  const heights = await cards.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().height),
  )
  for (const height of heights) expect(height).toBeGreaterThan(100)

  // The grid scrolls, and scrolling it to the end loads the next pages.
  const grid = cards.first().locator('..')
  await grid.evaluate((element) => element.scrollTo(0, element.scrollHeight))
  await expect(cards).toHaveCount(24)
  await grid.evaluate((element) => element.scrollTo(0, element.scrollHeight))
  await expect(cards).toHaveCount(DISH_COUNT)
})
