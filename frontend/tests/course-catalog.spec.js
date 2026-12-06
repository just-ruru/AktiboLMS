import { expect, test } from '@playwright/test'

test('student can find and enroll in a published course without an instructor assignment', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem(
      'aktibo.session',
      JSON.stringify({
        accessToken: 'e2e-token',
        tokenType: 'Bearer',
        role: 'STUDENT',
        user: { id: 12, firstName: 'Demo', lastName: 'Student' },
      }),
    )
  })

  await page.route('**/api/courses/assignments', (route) =>
    route.fulfill({ json: [] }),
  )
  await page.route('**/api/courses?*', (route) =>
    route.fulfill({
      json: {
        content: [
          {
            id: 41,
            courseCode: 'CSIT001',
            courseTitle: 'Information Management',
            description: 'Sample course',
            units: 3,
            status: 'PUBLISHED',
            requireEnrollmentCode: false,
          },
        ],
      },
    }),
  )
  await page.route('**/api/enrollments', (route) =>
    route.fulfill({
      status: 201,
      json: { id: 51, courseId: 41, studentId: 12, status: 'ENROLLED' },
    }),
  )

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/courses/enroll')

  await expect(page.getByRole('heading', { name: 'Information Management' })).toBeVisible()
  await expect(page.getByText('No instructor assigned')).toBeVisible()
  await expect(page.getByText('1 published course')).toBeVisible()
  await expect(page.getByRole('button', { name: 'ENROLL IN COURSE' })).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)

  await page
    .getByRole('heading', { name: 'Information Management' })
    .locator('xpath=../..')
    .getByRole('button', { name: 'ENROLL IN COURSE' })
    .click()

  await expect(page.getByRole('status')).toHaveText(
    'You are enrolled in “Information Management”.',
  )
})
