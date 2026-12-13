/**
 * Covers instructor lesson-authoring workflows and student execution/progress
 * across ordered content blocks, including pointer and accessible controls.
 */
import { expect, test } from '@playwright/test'

async function openInstructorModuleEditor(page) {
  await page.addInitScript(() => {
    window.sessionStorage.setItem(
      'aktibo.session',
      JSON.stringify({
        accessToken: 'e2e-token',
        tokenType: 'Bearer',
        role: 'INSTRUCTOR',
        user: { id: 8, firstName: 'Demo', lastName: 'Instructor' },
      }),
    )
  })
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Video</title>' }),
  )

  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const responses = {
      '/api/courses/manage/1': {
        id: 1,
        courseCode: 'CSIT003',
        courseTitle: 'Java Programming OOP',
        status: 'PUBLISHED',
      },
      '/api/courses/1/modules/manage': [
        { id: 10, moduleTitle: 'Objects and methods', sequenceOrder: 1, published: true },
      ],
      '/api/courses/1/modules/10/blocks/manage': [
        {
          id: 30,
          lessonId: 20,
          blockType: 'TEXT',
          title: 'Objects',
          content: 'Objects combine state and behavior.',
          sequenceOrder: 1,
          published: true,
        },
        {
          id: 31,
          lessonId: 20,
          blockType: 'IMAGE',
          title: 'Entity relationship diagram',
          content: 'http://127.0.0.1:5173/mock-diagram.png',
          sequenceOrder: 2,
          published: false,
        },
        {
          id: 32,
          lessonId: 20,
          blockType: 'VIDEO',
          title: 'Short explanation',
          content: 'https://youtu.be/abcdefghijk',
          sequenceOrder: 3,
          published: false,
        },
      ],
      '/api/courses/1/modules/10/quizzes/manage': [
        {
          id: 40,
          lessonId: 20,
          title: 'Recall check',
          questionsJson:
            '[{"prompt":"What defines an object?","options":["A class","A loop"],"correctIndex":0}]',
          passingScore: 70,
          sequenceOrder: 4,
          published: false,
        },
      ],
      '/api/courses/1/modules/10/lessons/manage': [
        {
          id: 20,
          title: 'Objects and methods',
          description: 'Short introduction',
          sequenceOrder: 1,
          published: false,
        },
      ],
    }

    await route.fulfill({
      status: responses[pathname] ? 200 : 404,
      contentType: 'application/json',
      body: JSON.stringify(responses[pathname] ?? { error: 'Unexpected test request' }),
    })
  })

  await page.goto('/instructor/courses/modules?courseId=1')
  await page.getByRole('button', { name: 'MANAGE LESSONS' }).click()
  await expect(page.getByLabel('Lesson to edit')).toBeVisible()
}

test('instructor previews ordered lesson content and recall questions', async ({ page }) => {
  await openInstructorModuleEditor(page)

  await page.getByRole('button', { name: 'PREVIEW' }).click()

  const preview = page.getByRole('region', { name: 'Learner preview: Objects and methods' })
  await expect(preview).toBeVisible()
  await expect(preview.getByText('Objects combine state and behavior.')).toBeVisible()
  await expect(preview.getByText('What defines an object?')).toBeVisible()
  await expect(preview).not.toContainText('correctIndex')
  await expect(preview.getByAltText('Entity relationship diagram')).toHaveAttribute(
    'src',
    'http://127.0.0.1:5173/mock-diagram.png',
  )
  await expect(preview.locator('iframe')).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/abcdefghijk',
  )
})

test('palette blocks can be dragged onto the lesson canvas and edited', async ({ page }) => {
  await openInstructorModuleEditor(page)

  await page
    .getByRole('button', { name: 'Code block' })
    .dragTo(
      page.getByRole('region', {
        name: 'Drop activity here to add it to this lesson',
      }),
    )

  const form = page.getByRole('heading', { name: 'Add activity to Objects and methods' })
  await expect(form).toBeVisible()
  await expect(page.getByLabel('Content type')).toHaveValue('CODE')
  await expect(page.getByLabel('Programming language')).toHaveValue('javascript')
})

test('instructor can reorder activities with accessible move controls', async ({ page }) => {
  const savedOrders = []
  await openInstructorModuleEditor(page)
  await page.route('**/api/courses/1/modules/10/**', async (route) => {
    const request = route.request()
    if (request.method() !== 'PUT') {
      await route.fallback()
      return
    }

    const id = Number(new URL(request.url()).pathname.split('/').pop())
    const body = request.postDataJSON()
    savedOrders.push({ id, sequenceOrder: body.sequenceOrder })
    await route.fulfill({ json: { ...body, id } })
  })

  await page.getByRole('button', { name: 'Move Objects down' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => savedOrders.length).toBe(8)
  await expect(page.getByRole('button', { name: 'Move Objects up' })).toBeEnabled()
  await expect(
    page.getByRole('list', { name: 'Lesson activity order' }).locator('li').first(),
  ).toContainText('Entity relationship diagram')
  expect(savedOrders.slice(-4)).toEqual([
    { id: 31, sequenceOrder: 1 },
    { id: 30, sequenceOrder: 2 },
    { id: 32, sequenceOrder: 3 },
    { id: 40, sequenceOrder: 4 },
  ])
})

test('course authoring fits common mobile and desktop widths', async ({ page }) => {
  await openInstructorModuleEditor(page)
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
})

test('palette blocks can be added without dragging', async ({ page }) => {
  await openInstructorModuleEditor(page)

  const quickCheck = page.getByRole('button', { name: 'Quick check' })
  await quickCheck.focus()
  await page.keyboard.press('Enter')

  await expect(page.getByLabel('Activity type')).toHaveValue('QUIZ')
  await expect(page.getByLabel('Question')).toBeVisible()
})

test('instructor can create a code block with Monaco editor content', async ({ page }) => {
  let createdBlock
  await openInstructorModuleEditor(page)
  await page.route('**/api/courses/1/modules/10/blocks', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }

    createdBlock = route.request().postDataJSON()
    await route.fulfill({
      json: {
        ...createdBlock,
        id: 33,
        lessonId: 20,
        published: false,
      },
    })
  })

  await page.getByRole('button', { name: 'Code block' }).click()
  await page.getByLabel('Activity title').fill('Practice code')
  await page.waitForFunction(() => !!window.__monacoEditor)
  await page.evaluate(() => {
    window.__monacoEditor.setValue('console.log("Instructor default")')
  })
  await page.getByRole('button', { name: 'SAVE ACTIVITY' }).click()

  await expect.poll(() => createdBlock?.content).toBe('console.log("Instructor default")')
  await expect(page.getByText('Practice code').first()).toBeVisible()
})

test('student can pass a recall check and run lesson code with inline progress', async ({ page }) => {
  let quizPassed = false
  let codeCompleted = false
  let submittedSource
  await page.addInitScript(() => {
    window.sessionStorage.setItem(
      'aktibo.session',
      JSON.stringify({
        accessToken: 'e2e-token',
        tokenType: 'Bearer',
        role: 'STUDENT',
        user: { id: 14, firstName: 'Demo', lastName: 'Student' },
      }),
    )
  })

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    let response
    if (pathname === '/api/courses/1/modules') {
      response = [{ id: 10, moduleTitle: 'Objects and methods', sequenceOrder: 1, published: true }]
    } else if (pathname === '/api/courses/1/modules/10/lessons') {
      response = [
        {
          id: 20,
          title: 'Objects and methods',
          sequenceOrder: 1,
          published: true,
          locked: false,
        },
      ]
    } else if (pathname === '/api/courses/1/modules/10/lessons/20/blocks') {
      response = [
        {
          id: 30,
          lessonId: 20,
          blockType: 'CODE',
          title: 'Run a greeting',
          content: 'console.log("Hello, learner!")',
          language: 'javascript',
          sequenceOrder: 1,
          published: true,
        },
      ]
    } else if (pathname === '/api/courses/1/modules/10/lessons/20/quizzes') {
      response = [
        {
          id: 40,
          lessonId: 20,
          title: 'Recall check',
          questionsJson: '[{"prompt":"Which defines an object?","options":["A class","A loop"]}]',
          passingScore: 70,
          sequenceOrder: 2,
          published: true,
        },
      ]
    } else if (pathname === '/api/courses/1/modules/10/lessons/20/progress') {
      const completedActivities = Number(quizPassed) + Number(codeCompleted)
      response = {
        completed: completedActivities === 2,
        completedActivities,
        totalActivities: 2,
        activities: [
          ...(quizPassed
            ? [{ activityType: 'QUIZ', activityId: 40, completed: true }]
            : []),
          ...(codeCompleted
            ? [{ activityType: 'BLOCK', activityId: 30, completed: true }]
            : []),
        ],
      }
    } else if (pathname === '/api/quizzes/40/attempts' && request.method() === 'POST') {
      quizPassed = true
      response = { passed: true, score: 1, totalQuestions: 1, questionResults: [true] }
    } else if (
      pathname === '/api/courses/1/modules/10/submissions' &&
      request.method() === 'POST'
    ) {
      submittedSource = request.postDataJSON().sourceCode
      codeCompleted = true
      response = {
        status: 'COMPLETED',
        passed: true,
        stdout: 'Hello, learner!',
        stderr: '',
        exitCode: 0,
      }
    }

    await route.fulfill({
      status: response ? 200 : 404,
      contentType: 'application/json',
      body: JSON.stringify(response ?? { error: 'Unexpected test request' }),
    })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/courses/lessons?courseId=1&moduleId=10&lessonId=20')
  await expect(page.locator('h1', { hasText: 'Objects and methods' })).toBeVisible()
  await expect(page.getByText('correctIndex')).toHaveCount(0)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)
  await page.getByLabel('A class').check()
  await page.getByRole('button', { name: 'CHECK ANSWERS' }).click()
  await expect(page.getByText('Correct', { exact: true })).toBeVisible()

  await page.waitForFunction(() => !!window.__monacoEditor)
  await page.evaluate(() => {
    window.__monacoEditor.setValue('console.log("Student practice")')
  })
  await page.getByRole('button', { name: 'RUN CODE' }).click()
  await expect(page.getByText('Passed ✓')).toBeVisible()
  await expect(page.getByText('LESSON COMPLETED', { exact: true })).toBeVisible()
  await expect.poll(() => submittedSource).toBe('console.log("Student practice")')

  await page.reload()
  await page.waitForFunction(() => !!window.__monacoEditor)
  await expect
    .poll(() => page.evaluate(() => window.__monacoEditor.getValue()))
    .toBe('console.log("Hello, learner!")')
})

test('palette component buttons show icons', async ({ page }) => {
  await openInstructorModuleEditor(page)

  const palette = page.locator('aside')
  await expect(palette.getByText('Text block')).toBeVisible()
  await expect(palette.getByText('Image block')).toBeVisible()
  await expect(palette.getByText('Video block')).toBeVisible()
  await expect(palette.getByText('Code block')).toBeVisible()
  await expect(palette.getByText('Quick check')).toBeVisible()
  await expect(palette.locator('svg')).toHaveCount(5)
})

test('instructor can delete a content block from the lesson canvas', async ({ page }) => {
  await openInstructorModuleEditor(page)

  page.on('dialog', (dialog) => dialog.accept())

  await page.route('**/api/courses/1/modules/10/blocks/30', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Content block deleted', id: '30' }),
      })
      return
    }
    await route.fallback()
  })

  await page.getByRole('button', { name: 'Delete' }).first().click()
  await expect(page.getByText('Objects combine state and behavior.')).toHaveCount(0)
})

test('instructor can delete a quick check from the lesson canvas', async ({ page }) => {
  await openInstructorModuleEditor(page)

  page.on('dialog', (dialog) => dialog.accept())

  await page.route('**/api/courses/1/modules/10/quizzes/40', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Quiz deleted', id: '40' }),
      })
      return
    }
    await route.fallback()
  })

  await page.getByRole('button', { name: 'Delete' }).last().click()
  await expect(page.getByText('Recall check')).toHaveCount(0)
})
