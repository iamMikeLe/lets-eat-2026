import { logIn } from './support/logIn'
import { expect, test } from './support/test'

test('a 401 on submit keeps the draft and restores it after login', async ({
  page,
  api,
}) => {
  await page.goto('/auth?redirect=%2Frecipes%2Fnew')
  await logIn(page)
  await expect(page).toHaveURL(/\/recipes\/new$/)

  await page.getByLabel('Name').fill('Plain rice')
  await page.getByLabel('Description').fill('Short grain, rinsed twice')
  api.expireSessionOnSave()
  await page.getByRole('button', { name: 'Create recipe' }).click()

  await expect(page).toHaveURL(/\/auth\?redirect=%2Frecipes%2Fnew$/)

  await logIn(page)

  await expect(page).toHaveURL(/\/recipes\/new$/)
  await expect(page.getByLabel('Name')).toHaveValue('Plain rice')
  await expect(page.getByLabel('Description')).toHaveValue(
    'Short grain, rinsed twice',
  )
  await expect(
    page.getByText('Your draft was restored, please submit again.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Create recipe' }).click()
  await expect(page.getByRole('heading', { name: 'Plain rice' })).toBeVisible()
})
