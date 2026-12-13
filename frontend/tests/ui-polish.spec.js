/** Checks responsive layout, navigation identity, keyboard access, and motion preferences. */
import { expect, test } from '@playwright/test'

test('signed-out course discovery links clearly require sign-in', async ({ page }) => {
  await page.goto('/')

  const courseLinks = page.getByRole('link', { name: 'Explore' })
  await expect(courseLinks).toHaveCount(4)
  for (const link of await courseLinks.all()) {
    await expect(link).toHaveAttribute('href', '/login')
  }
  await expect(page.locator('a[href="/courses"]')).toHaveCount(0)

  await courseLinks.first().click()
  await expect(page).toHaveURL(/\/login$/)
})

test('navbar uses the signed-in user identity instead of a raw role code', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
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

  await page.goto('/help')

  await expect(page.getByText('Demo Student', { exact: true })).toBeVisible()
  await expect(page.getByText('STUDENT', { exact: true })).toHaveCount(0)
})

test('navbar uses a readable workspace label when profile names are missing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => {
    window.sessionStorage.setItem(
      'aktibo.session',
      JSON.stringify({ accessToken: 'e2e-token', role: 'STUDENT', user: { id: 12 } }),
    )
  })

  await page.goto('/help')

  await expect(page.getByText('Student workspace', { exact: true })).toBeVisible()
  await expect(page.getByText('STUDENT', { exact: true })).toHaveCount(0)
})

test('mobile navigation fits a 320px viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/help')

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    brandRight: document.querySelector('.navbar-brand').getBoundingClientRect().right,
    menuRight: document.querySelector('.navbar-menu-toggle').getBoundingClientRect().right,
  }))

  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport)
  expect(dimensions.brandRight).toBeLessThanOrEqual(dimensions.viewport)
  expect(dimensions.menuRight).toBeLessThanOrEqual(dimensions.viewport)
})

test('logout dialog traps keyboard focus and restores it to its opener', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/overlays')

  const opener = page.getByRole('button', { name: 'Open confirm logout' })
  await opener.click()

  const dialog = page.getByRole('dialog', { name: 'Log out of AktiboLMS?' })
  const stayButton = page.getByRole('button', { name: 'STAY SIGNED IN' })
  const logoutButton = page.getByRole('button', { name: 'LOG OUT' })

  await expect(dialog).toBeVisible()
  await expect(dialog).toBeFocused()

  const dialogBounds = await dialog.boundingBox()
  const actionBounds = await Promise.all([stayButton.boundingBox(), logoutButton.boundingBox()])
  for (const bounds of actionBounds) {
    expect(bounds.x).toBeGreaterThanOrEqual(dialogBounds.x)
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(dialogBounds.x + dialogBounds.width)
  }

  await page.keyboard.press('Tab')
  await expect(stayButton).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(logoutButton).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(stayButton).toBeFocused()
  await page.keyboard.press('Escape')

  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
})

test('logout dialog keeps focus trapped when the parent re-renders while open', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })

  // Hold the course request so the parent re-render happens while the dialog is open.
  let heldRoute
  await page.route('http://localhost:8080/api/courses', async (route) => {
    heldRoute = route
  })

  await page.goto('/overlays')

  const opener = page.getByRole('button', { name: 'Open confirm logout' })
  await opener.click()

  const dialog = page.getByRole('dialog', { name: 'Log out of AktiboLMS?' })
  const stayButton = page.getByRole('button', { name: 'STAY SIGNED IN' })

  await expect(dialog).toBeVisible()
  await expect(dialog).toBeFocused()

  // Move focus onto an action inside the dialog.
  await page.keyboard.press('Tab')
  await expect(stayButton).toBeFocused()

  // Release the held course request, which makes the parent re-render while the
  // dialog is still open. Focus must remain trapped inside the dialog.
  await heldRoute.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ content: [] }),
  })

  await expect(stayButton).toBeFocused()
  await expect(dialog).toBeVisible()
  await expect(opener).not.toBeFocused()

  await page.keyboard.press('Escape')

  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
})

test('unavailable recovery and support actions do not collect unsent personal information', async ({ page }) => {
  await page.goto('/forgot-password')
  await expect(page.getByRole('status')).toContainText('Password reset is not currently available')
  await expect(page.getByLabel('Email address')).toHaveCount(0)

  await page.goto('/help')
  await expect(page.getByRole('link', { name: 'SIGN IN TO VIEW COURSES' })).toHaveAttribute(
    'href',
    '/login',
  )
  await page.getByRole('button', { name: 'How do I reset my password?' }).click()
  await expect(page.getByText(/Password resets are not currently available/)).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Support requests are not currently available')
  await expect(page.getByLabel('Your name')).toHaveCount(0)
  await expect(page.getByLabel('Email address')).toHaveCount(0)
  await expect(page.getByLabel('Message')).toHaveCount(0)
})

test('semantic article content does not inherit global entrance animation', async ({ page }) => {
  await page.goto('/')

  const animationName = await page.locator('article').first().evaluate((element) =>
    window.getComputedStyle(element).animationName,
  )

  expect(animationName).toBe('none')
})

test('page and control motion honor the reduced-motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const motion = await page.evaluate(() => ({
    pageAnimation: window.getComputedStyle(document.querySelector('.animate-page-fade')).animationName,
    controlTransition: window.getComputedStyle(document.querySelector('a[href="/register"]')).transitionDuration,
  }))

  expect(motion.pageAnimation).toBe('none')
  expect(motion.controlTransition).toBe('0s')
})

test('course modules page shows breadcrumb above course title with proper hierarchy', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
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

  // Mock backend responses so the page renders course data without a live backend.
  await page.route('http://localhost:8080/api/courses', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 3, courseCode: 'CSIT003', courseTitle: 'Java Programming OOP', units: 3 }]),
    })
  })

  await page.route('http://localhost:8080/api/courses/assignments', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ courseId: 3, section: 'A', instructorName: 'Demo Instructor', semester: 'First', academicYear: '2026-2027' }]),
    })
  })

  await page.route('http://localhost:8080/api/courses/3/modules', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 1, moduleTitle: 'Module 1', published: true, sequenceOrder: 1 }]),
    })
  })

  await page.route('**/api/courses/3/modules/1/lessons**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 1, title: 'Lesson 1' }]),
    })
  })

  await page.route('http://localhost:8080/api/students/12/progress', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    })
  })

  await page.goto('/courses/modules?courseId=3')

  // Bread crumb appears before the course title in the DOM/visual hierarchy.
  const breadcrumb = page.getByRole('link', { name: '← Courses' })
  await expect(breadcrumb).toBeVisible()

  const courseTitle = page.locator('h1')
  await expect(courseTitle).toBeVisible()
  await expect(courseTitle).toHaveText('Java Programming OOP')

  const breadcrumbBox = await breadcrumb.boundingBox()
  const titleBox = await courseTitle.boundingBox()
  expect(breadcrumbBox).not.toBeNull()
  expect(titleBox).not.toBeNull()
  expect(breadcrumbBox.y).toBeLessThan(titleBox.y)
})
