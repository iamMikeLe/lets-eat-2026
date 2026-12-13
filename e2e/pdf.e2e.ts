import { readFile } from 'node:fs/promises'

import type { Download } from '@playwright/test'

import { expect, test } from './support/test'

async function readPdfStart(download: Download): Promise<string> {
  const bytes = await readFile(await download.path())
  return bytes.subarray(0, 5).toString('latin1')
}

test('the recipe book downloads as a PDF', async ({ page }) => {
  await page.goto('/recipes')
  await expect(page.getByText('Tomato soup')).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export PDF of all recipes' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('recipes.pdf')
  expect(await readPdfStart(download)).toBe('%PDF-')
})

test('the menu downloads as a PDF', async ({ page }) => {
  await page.goto('/menu')
  await expect(page.getByRole('button', { name: 'Export PDF' })).toBeDisabled()

  await page.getByRole('button', { name: /Tomato soup/ }).click()
  await page.getByRole('button', { name: 'Empty slot 1' }).click()
  await expect(page.getByLabel(/^Tomato soup, slot 1/)).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export PDF' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toMatch(/^menu-.*\.pdf$/)
  expect(await readPdfStart(download)).toBe('%PDF-')
})
