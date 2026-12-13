/** Verifies that sign-in forms surface API validation failures rather than crashing. */
import { expect, test } from '@playwright/test'

test('login displays backend error when details are null', async ({ page }) => {
  await page.goto('/login')
  const allowedOrigin = new URL(page.url()).origin

  await page.route('http://localhost:8080/api/auth/login', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': allowedOrigin,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'content-type',
          'Access-Control-Allow-Credentials': 'true',
        },
      })
      return
    }

    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      headers: {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify({
        error: 'Invalid email or password',
        details: null,
      }),
    })
  })

  await page.goto('/login')
  await page.locator('#email').fill('student@example.test')
  await page.locator('#password').fill('invalid-password')
  await page.locator('button[type="submit"]').click()

  await expect(page.getByRole('alert')).toHaveText('Invalid email or password')
})
