/** Verifies session-expiry recovery preserves the interrupted page after re-authentication. */
import { expect, test } from '@playwright/test'

test('an expired session requires sign-in and returns to the current page', async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem('aktibo.session')) {
      window.sessionStorage.setItem(
        'aktibo.session',
        JSON.stringify({
          accessToken: 'expired-token',
          tokenType: 'Bearer',
          role: 'STUDENT',
          user: { id: 12, email: 'student@example.com', firstName: 'Demo', lastName: 'Student' },
        }),
      )
    }
  })

  let courseRequests = 0
  let credentials
  await page.route('**/api/courses?*', async (route) => {
    courseRequests += 1
    if (courseRequests === 1) {
      await route.fulfill({ status: 401, json: { error: 'Token expired' } })
      return
    }

    await route.fulfill({ json: { content: [] } })
  })
  await page.route('**/api/courses/assignments', (route) => route.fulfill({ json: [] }))
  await page.route('**/api/auth/login', async (route) => {
    credentials = route.request().postDataJSON()
    await route.fulfill({
      json: {
        accessToken: 'renewed-token',
        tokenType: 'Bearer',
        role: 'STUDENT',
        user: { id: 12, email: 'student@example.com', firstName: 'Demo', lastName: 'Student' },
      },
    })
  })

  await page.goto('/courses')

  const dialog = page.getByRole('dialog', { name: 'Please sign in again' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Email address')).toHaveValue('student@example.com')
  await dialog.getByLabel('Password').fill('correct-password')
  await dialog.getByRole('button', { name: 'SIGN IN TO CONTINUE' }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Courses' })).toBeVisible()
  expect(credentials).toEqual({ email: 'student@example.com', password: 'correct-password' })
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(window.sessionStorage.getItem('aktibo.session')).accessToken),
    )
    .toBe('renewed-token')
})
