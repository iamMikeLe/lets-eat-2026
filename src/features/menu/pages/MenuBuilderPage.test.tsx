import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppRouter } from '@/routes'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const exportMenuToPdf = vi.fn()
vi.mock('../pdf', () => ({
  exportMenuToPdf: (...args: unknown[]) => exportMenuToPdf(...args),
}))

const MEALS_URL = 'https://api.mike-le.info/api/meals'

function mealsResponse(names: string[]) {
  return HttpResponse.json({
    data: names.map((name, index) => ({
      id: index + 1,
      documentId: `r${index + 1}`,
      name,
      description: `About ${name}`,
      tags: [],
    })),
    meta: {
      pagination: { page: 1, pageSize: 12, pageCount: 1, total: names.length },
    },
  })
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

async function openMenu(names: string[]) {
  server.use(http.get(MEALS_URL, () => mealsResponse(names)))
  renderWithProviders(<AppRouter />, { route: '/menu' })
  await screen.findByRole('button', { name: new RegExp(`^${names[0]}`) })
  return userEvent.setup()
}

describe('MenuBuilderPage', () => {
  it('is public and links to Menu from the navigation', async () => {
    await openMenu(['Soup'])

    const links = screen.getAllByRole('link', { name: 'Menu' })
    expect(links[0]).toHaveAttribute('href', '/menu')
    expect(screen.getByRole('textbox', { name: 'Menu title' })).toHaveValue(
      'Menu',
    )
  })

  it('places a dish by tapping it and then a slot, and marks it in the library', async () => {
    const user = await openMenu(['Soup', 'Stew'])

    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))

    const page = screen.getByRole('region', { name: 'Menu page preview' })
    expect(within(page).getByText('Soup')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /^Soup\s*On the page/ }),
    ).toBeDisabled()
    expect(screen.getByText('On the page')).toBeInTheDocument()
  })

  it('selects a dish with Enter and places it with Enter on a slot', async () => {
    const user = await openMenu(['Soup'])

    screen.getByRole('button', { name: /^Soup/ }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: /^Soup/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    screen.getByRole('button', { name: 'Empty slot 1' }).focus()
    await user.keyboard('{Enter}')

    const page = screen.getByRole('region', { name: 'Menu page preview' })
    expect(within(page).getByText('Soup')).toBeInTheDocument()
  })

  it('replaces a placed dish with the selected one using Enter', async () => {
    const user = await openMenu(['Soup', 'Stew'])
    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))

    await user.click(screen.getByRole('button', { name: /^Stew/ }))
    screen.getByRole('button', { name: /^Soup, slot 1/ }).focus()
    await user.keyboard('{Enter}')

    const page = screen.getByRole('region', { name: 'Menu page preview' })
    expect(within(page).getByText('Stew')).toBeInTheDocument()
    expect(within(page).queryByText('Soup')).not.toBeInTheDocument()
  })

  it('forgets the selected dish when a drag starts', async () => {
    const user = await openMenu(['Soup', 'Stew'])
    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))
    await user.click(screen.getByRole('button', { name: /^Stew/ }))
    expect(screen.getByText(/Tap a slot to place Stew/)).toBeInTheDocument()

    screen.getByRole('button', { name: /^Soup, slot 1/ }).focus()
    await user.keyboard(' ')

    expect(screen.queryByText(/Tap a slot to place/)).not.toBeInTheDocument()
  })

  it('keeps the dish on the page when Space then Enter pick it up and drop it', async () => {
    const user = await openMenu(['Soup', 'Stew'])
    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))

    const soup = screen.getByRole('button', { name: /^Soup, slot 1/ })
    soup.focus()
    await user.keyboard(' ')
    // Selecting a dish while the drag is on, then dropping with Enter.
    fireEvent.click(screen.getByRole('button', { name: /^Stew/ }))
    soup.focus()
    await user.keyboard('{Enter}')

    const page = screen.getByRole('region', { name: 'Menu page preview' })
    expect(within(page).getByText('Soup')).toBeInTheDocument()
    expect(within(page).queryByText('Stew')).not.toBeInTheDocument()
  })

  it('removes a placed dish', async () => {
    const user = await openMenu(['Soup'])
    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))

    await user.click(screen.getByRole('button', { name: 'Remove Soup' }))

    expect(screen.getByRole('button', { name: /^Soup/ })).toBeEnabled()
    expect(
      screen.getByRole('button', { name: 'Empty slot 1' }),
    ).toBeInTheDocument()
  })

  it('tells which dishes left the page when switching to 3 slots', async () => {
    const names = ['A1', 'B2', 'C3', 'D4', 'E5']
    const user = await openMenu(names)
    for (const [index, name] of names.entries()) {
      await user.click(
        screen.getByRole('button', { name: new RegExp(`^${name}`) }),
      )
      await user.click(
        screen.getByRole('button', { name: `Empty slot ${index + 1}` }),
      )
    }

    await user.click(screen.getByRole('radio', { name: 'With descriptions' }))

    expect(screen.getByText('Taken off the page: D4, E5')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(3)
  })

  it('shows an error when the dishes fail to load', async () => {
    server.use(
      http.get(MEALS_URL, () =>
        HttpResponse.json({ error: 'boom' }, { status: 500 }),
      ),
    )
    renderWithProviders(<AppRouter />, { route: '/menu' })

    expect(
      await screen.findByText(/couldn't fetch the dishes/i),
    ).toBeInTheDocument()
  })

  it('exports the PDF only once a dish is on the page', async () => {
    exportMenuToPdf.mockResolvedValue({ missingPhotos: [] })
    const user = await openMenu(['Soup'])
    const button = screen.getByRole('button', { name: 'Export PDF' })
    expect(button).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))
    expect(button).toBeEnabled()
    await user.click(button)

    expect(exportMenuToPdf).toHaveBeenCalledWith(
      expect.objectContaining({ layout: 'pictures', title: 'Menu' }),
    )
  })

  it('shows a busy state while the PDF renders and names dishes without a photo', async () => {
    let finish: (result: { missingPhotos: string[] }) => void = () => {}
    exportMenuToPdf.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    const user = await openMenu(['Soup'])
    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))

    await user.click(screen.getByRole('button', { name: 'Export PDF' }))
    expect(screen.getByRole('button', { name: 'Exporting…' })).toBeDisabled()

    finish({ missingPhotos: ['Soup'] })
    expect(await screen.findByText(/No photo for: Soup/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export PDF' })).toBeEnabled()
  })

  it('tells the user when the PDF could not be made', async () => {
    exportMenuToPdf.mockRejectedValue(new Error('boom'))
    const user = await openMenu(['Soup'])
    await user.click(screen.getByRole('button', { name: /^Soup/ }))
    await user.click(screen.getByRole('button', { name: 'Empty slot 1' }))

    await user.click(screen.getByRole('button', { name: 'Export PDF' }))

    expect(
      await screen.findByText(/The PDF could not be created/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export PDF' })).toBeEnabled()
  })
})
