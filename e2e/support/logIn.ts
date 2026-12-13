import type { Page } from '@playwright/test'

// Fills in the login form; the mocked API decides whether the login is accepted.
export async function logIn(page: Page) {
  await page.getByLabel('Email or username').fill('mike')
  await page.getByLabel('Password').fill('not-a-real-password')
  await page.getByRole('button', { name: 'Login' }).click()
}
