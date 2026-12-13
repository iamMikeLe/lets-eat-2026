import { logIn } from './support/logIn'
import { expect, test } from './support/test'

test('login sends the user back to the page they asked for', async ({
  page,
}) => {
  await page.goto('/recipes/new')

  await expect(page).toHaveURL(/\/auth\?redirect=%2Frecipes%2Fnew$/)
  await logIn(page)

  await expect(page).toHaveURL(/\/recipes\/new$/)
  await expect(
    page.getByRole('heading', { name: 'Create recipe' }),
  ).toBeVisible()
})

test('a wrong password shows an error and stays on the login page', async ({
  page,
  api,
}) => {
  api.rejectLogin()
  await page.goto('/auth')
  await logIn(page)

  await expect(page.getByRole('alert')).toContainText('Authentication failed')
  await expect(page).toHaveURL(/\/auth$/)
})
