/** Covers student enrollment and course-card filtering for assigned sections. */
import { expect, test } from '@playwright/test'

test('student can enroll in a specific published course section', async ({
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
    route.fulfill({
      json: [
        {
          id: 81,
          courseId: 41,
          section: 'B',
          instructorName: 'Test Instructor',
          semester: 'First',
          academicYear: '2026-2027',
        },
      ],
    }),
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
  await page.route('**/api/students/12/enrollments', (route) =>
    route.fulfill({ json: [] }),
  )
  await page.route('**/api/enrollments', (route) =>
    route.fulfill({
      status: 201,
      json: {
        id: 51,
        courseId: 41,
        assignmentId: 81,
        section: 'B',
        studentId: 12,
        status: 'ENROLLED',
      },
    }),
  )

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/courses/enroll')

  await expect(page.getByRole('heading', { name: 'Information Management' })).toBeVisible()
  await expect(page.getByText('Section B')).toBeVisible()
  await expect(page.getByText('1 published course')).toBeVisible()
  await expect(page.getByRole('button', { name: 'ENROLL IN SECTION' })).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)

  await page
    .getByRole('heading', { name: 'Information Management' })
    .locator('xpath=../..')
    .getByRole('button', { name: 'ENROLL IN SECTION' })
    .click()

  await expect(page.getByRole('status')).toHaveText(
    'You are enrolled in Section B of “Information Management”.',
  )
})

test('student course cards only show active assignment enrollments', async ({ page }) => {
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

  await page.route('**/api/courses?*', (route) =>
    route.fulfill({
      json: {
        content: [
          {
            id: 41,
            courseCode: 'CSIT001',
            courseTitle: 'Enrolled Course',
            description: 'Enrolled sample',
            units: 3,
            status: 'PUBLISHED',
          },
          {
            id: 42,
            courseCode: 'CSIT002',
            courseTitle: 'Not Enrolled Course',
            description: 'Not enrolled sample',
            units: 3,
            status: 'PUBLISHED',
          },
        ],
      },
    }),
  )
  await page.route('**/api/courses/assignments', (route) =>
    route.fulfill({
      json: [
        { id: 81, courseId: 41, section: 'B', instructorName: 'Test Instructor' },
        { id: 82, courseId: 42, section: 'A', instructorName: 'Other Instructor' },
      ],
    }),
  )
  await page.route('**/api/students/12/enrollments', (route) =>
    route.fulfill({
      json: [{ id: 51, courseId: 41, assignmentId: 81, status: 'ENROLLED' }],
    }),
  )
  await page.route('**/api/courses/*/modules*', (route) => route.fulfill({ json: [] }))

  await page.goto('/courses')

  await expect(page.getByRole('heading', { name: 'Enrolled Course' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Not Enrolled Course' })).toHaveCount(0)
})
