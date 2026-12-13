/** Exercises instructor course-assignment creation against mocked catalog APIs. */
import { expect, test } from '@playwright/test'

test('instructor creates an assignment by choosing a catalog course and section', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem(
      'aktibo.session',
      JSON.stringify({
        accessToken: 'instructor-token',
        tokenType: 'Bearer',
        role: 'INSTRUCTOR',
        user: { id: 7, email: 'instructor@example.com', firstName: 'Demo', lastName: 'Instructor' },
      }),
    )
  })

  let assignmentRequest
  await page.route('**/api/courses/manage?*', (route) =>
    route.fulfill({ json: { content: [] } }),
  )
  await page.route('**/api/courses/assignments/mine', (route) =>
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
          },
        ],
      },
    }),
  )
  await page.route('**/api/courses/assignments', async (route) => {
    assignmentRequest = route.request().postDataJSON()
    await route.fulfill({
      status: 201,
      json: { id: 91, courseId: 41, section: 'B', semester: 'First', academicYear: '2026-2027' },
    })
  })

  await page.goto('/instructor/courses')
  await page.getByRole('link', { name: 'ADD COURSE' }).first().click()
  await page.getByLabel('Course').selectOption('41')
  await page.getByLabel('Section').selectOption('B')
  await page.getByLabel('Academic year').fill('2026-2027')
  await page.getByRole('button', { name: 'ADD COURSE' }).click()

  await expect(page).toHaveURL(/\/instructor\/courses$/)
  expect(assignmentRequest).toMatchObject({
    courseId: 41,
    section: 'B',
    semester: 'First',
    academicYear: '2026-2027',
  })
  expect(assignmentRequest).not.toHaveProperty('role')
  expect(assignmentRequest).not.toHaveProperty('instructorId')
})
