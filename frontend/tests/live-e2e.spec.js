import { expect, test } from '@playwright/test'

/**
 * Live end-to-end test against the real backend (http://localhost:8080).
 * No mocked API routes — every call hits the live server.
 *
 * Uses existing course 5 (CSIT002), module 2, lesson 2 ("Summarizing data")
 * which already has a text block and quiz seeded. Tests the full instructor
 * -> student flow.
 *
 * Flow:
 * 1. Instructor logs in, opens module editor for course 5 / module 2
 * 2. Instructor ensures module 2 and lesson 2 are published (idempotent)
 * 3. Instructor adds a code block via palette click and publishes it
 * 4. Instructor previews the lesson
 * 5. Student (fresh page) logs in, enrolls in course, views lesson, takes quiz, completes lesson
 */

const INSTRUCTOR_EMAIL = 'prof@aktibo.edu'
const INSTRUCTOR_PASSWORD = 'Instructor123!'
const STUDENT_EMAIL = 'alice@aktibo.edu'
const STUDENT_PASSWORD = 'Student123!'

const COURSE_ID = '5'
const MODULE_ID = '2'
const LESSON_ID = '2'
const STUDENT_ID = '75'

// Unique activity name to avoid conflicts with leftover data from prior runs
const ACTIVITY_TITLE = `Live code demo ${Date.now()}`

async function loginAsInstructor(page) {
  const response = await page.request.post('http://localhost:8080/api/auth/login', {
    data: { email: INSTRUCTOR_EMAIL, password: INSTRUCTOR_PASSWORD },
  })
  expect(response.ok()).toBeTruthy()
  const session = await response.json()
  await page.addInitScript((session) => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify(session))
  }, session)
  return session.accessToken
}

async function loginAsStudent(page) {
  const response = await page.request.post('http://localhost:8080/api/auth/login', {
    data: { email: STUDENT_EMAIL, password: STUDENT_PASSWORD },
  })
  expect(response.ok()).toBeTruthy()
  const session = await response.json()
  await page.addInitScript((session) => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify(session))
  }, session)
  return session.accessToken
}

// Ensure module 2 is published (idempotent across test runs)
async function ensureModulePublished(page, token) {
  const modulesResp = await page.request.get(
    `http://localhost:8080/api/courses/${COURSE_ID}/modules/manage`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  expect(modulesResp.ok()).toBeTruthy()
  const modules = await modulesResp.json()
  const module = modules.find((item) => item.id === Number(MODULE_ID))
  expect(module).toBeTruthy()
  if (module.published) return

  const publishResp = await page.request.put(
    `http://localhost:8080/api/courses/${COURSE_ID}/modules/${MODULE_ID}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        moduleTitle: module.moduleTitle,
        sequenceOrder: module.sequenceOrder,
        published: true,
      }),
    },
  )
  expect(publishResp.ok()).toBeTruthy()
}

// Ensure lesson 1 is published (idempotent across test runs)
async function ensureLessonPublished(page, token) {
  const lessonsResp = await page.request.get(
    `http://localhost:8080/api/courses/${COURSE_ID}/modules/${MODULE_ID}/lessons/manage`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  expect(lessonsResp.ok()).toBeTruthy()
  const lessons = await lessonsResp.json()
  const lesson = lessons.find((item) => item.id === Number(LESSON_ID))
  expect(lesson).toBeTruthy()
  if (lesson.published) return

  const publishResp = await page.request.put(
    `http://localhost:8080/api/courses/${COURSE_ID}/modules/${MODULE_ID}/lessons/${LESSON_ID}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: lesson.title,
        description: lesson.description,
        sequenceOrder: lesson.sequenceOrder,
        published: true,
      }),
    },
  )
  expect(publishResp.ok()).toBeTruthy()
}

test('instructor builds multi-block lesson and student completes it', async ({
  page,
  browser,
}) => {
  // ============ INSTRUCTOR FLOW ============
  const instructorToken = await loginAsInstructor(page)
  const assignmentsResp = await page.request.get(
    'http://localhost:8080/api/courses/assignments/mine',
    { headers: { Authorization: `Bearer ${instructorToken}` } },
  )
  expect(assignmentsResp.ok()).toBeTruthy()
  const instructorAssignments = await assignmentsResp.json()
  const courseAssignment = instructorAssignments.find(
    (assignment) => assignment.courseId === Number(COURSE_ID),
  )
  expect(courseAssignment).toBeTruthy()

  // Open the module editor for course 5
  await page.goto(`/instructor/courses/modules?courseId=${COURSE_ID}`)
  await expect(page.getByRole('heading', { name: 'Data Analytics' })).toBeVisible()

  // Manage lessons for module 2 (expands the module so its lessons are visible)
  await page.getByRole('button', { name: 'MANAGE LESSONS' }).first().click()

  // Ensure module 2 and lesson 2 are published so students can access them
  await ensureModulePublished(page, instructorToken)
  await ensureLessonPublished(page, instructorToken)

  // Verify existing blocks load (text block + quiz)
  await expect(page.getByText('Summarizing data').first()).toBeVisible()
  await expect(page.getByText('Compute a mean').first()).toBeVisible()

  // Add a code block via palette click
  await page.getByRole('button', { name: 'Code block' }).click()
  const form = page.getByRole('heading', { name: /Add activity to/ })
  await expect(form).toBeVisible({ timeout: 10000 })
  await expect(page.getByLabel('Content type')).toHaveValue('CODE')
  await page.getByLabel('Activity title').fill(ACTIVITY_TITLE)
  // Wait for Monaco editor to mount asynchronously, then set its value via
  // the exposed editor instance (contenteditable div can't be driven by
  // Playwright's fill()/click() due to Monaco's event interception).
  await page.waitForFunction(() => !!window.__monacoEditor, { timeout: 15000 })
  await page.evaluate((content) => {
    const ed = window.__monacoEditor
    if (!ed) throw new Error('No Monaco editor instance exposed on window')
    ed.setValue(content)
    ed.focus()
  }, 'console.log("Hello from live E2E!")')
  await page.getByRole('button', { name: 'SAVE ACTIVITY' }).click()
  await expect(page.getByText(ACTIVITY_TITLE).first()).toBeVisible()

  // Publish the new code block — scoped to the uniquely-named activity
  const newActivity = page.locator('li').filter({ hasText: ACTIVITY_TITLE }).first()
  await newActivity.getByRole('button', { name: 'PUBLISH' }).click()
  await expect(newActivity.getByRole('button', { name: 'UNPUBLISH' })).toBeVisible()

  // Preview the lesson
  await page.getByRole('button', { name: 'PREVIEW' }).click()
  const preview = page.getByRole('region', { name: 'Learner preview: Summarizing data' })
  await expect(preview).toBeVisible()
  await expect(preview.getByText('A useful summary starts with a clear question')).toBeVisible()
  await expect(preview.getByText('Which measure is the sum divided by the number of values?')).toBeVisible()
  await expect(preview).not.toContainText('correctIndex')

  // ============ STUDENT FLOW ============
  // Use a completely isolated browser context so no instructor cookies/localStorage leak in.
  const studentContext = await browser.newContext()
  const studentPage = await studentContext.newPage()

  // Log in as student and set the session via addInitScript (runs before page load).
  const studentToken = await loginAsStudent(studentPage)

  // Enroll the student in the instructor's specific section.
  const enrollResp = await studentPage.request.post('http://localhost:8080/api/enrollments', {
    data: {
      studentId: STUDENT_ID,
      courseId: COURSE_ID,
      assignmentId: courseAssignment.id,
    },
    headers: { Authorization: `Bearer ${studentToken}` },
  })
  // 201 = created, 409 = already enrolled (idempotent)
  expect([201, 409]).toContain(enrollResp.status())

  // Navigate to the student lesson page (enrollment is now active; init script sets session first)
  const lessonUrl = `/courses/lessons?courseId=${COURSE_ID}&moduleId=${MODULE_ID}&lessonId=${LESSON_ID}`

  async function waitForLessonApis() {
    const blocksResp = studentPage.waitForResponse(
      `**/api/courses/${COURSE_ID}/modules/${MODULE_ID}/lessons/${LESSON_ID}/blocks**`,
    )
    const quizzesResp = studentPage.waitForResponse(
      `**/api/courses/${COURSE_ID}/modules/${MODULE_ID}/lessons/${LESSON_ID}/quizzes**`,
    )
    const progressResp = studentPage.waitForResponse(
      `**/api/courses/${COURSE_ID}/modules/${MODULE_ID}/lessons/${LESSON_ID}/progress**`,
    )
    await studentPage.goto(lessonUrl)
    return Promise.all([blocksResp, quizzesResp, progressResp])
  }

  const lessonHeading = studentPage.getByRole('heading', { name: 'Summarizing data', level: 1 })

  let lessonLoaded = false
  for (let attempt = 0; attempt < 3; attempt++) {
    await waitForLessonApis()
    try {
      // toBeVisible retries internally, covering the gap between the API responses
      // resolving and React re-rendering the heading.
      await expect(lessonHeading).toBeVisible({ timeout: 8000 })
      lessonLoaded = true
      break
    } catch {
      // The lesson did not load yet (e.g. publish had not fully propagated).
      // Reload and retry.
      await studentPage.reload()
      await page.waitForTimeout(500)
    }
  }
  expect(lessonLoaded).toBeTruthy()

  // The lesson may already be completed from a prior test run (progress is
  // persisted in the backend). Handle both cases.
  const lessonCompleted = await studentPage
    .getByText('LESSON COMPLETED', { exact: true })
    .first()
    .isVisible()
    .catch(() => false)

  if (lessonCompleted) {
    // Already completed — just verify the completed state
    await expect(
      studentPage.getByText('Lesson completed. Your progress is saved.'),
    ).toBeVisible()
  } else {
    // Answer the quiz
    await studentPage.getByLabel('Mean').first().check()
    await studentPage.getByRole('button', { name: 'CHECK ANSWERS' }).first().click()
    await expect(studentPage.getByText('Correct', { exact: true }).first()).toBeVisible()

    // Mark a block complete
    await studentPage.getByRole('button', { name: 'MARK COMPLETE' }).first().click()
    await expect(studentPage.getByText('COMPLETED').first()).toBeVisible()

    // Lesson progress reflects completion
    await expect(studentPage.getByText('LESSON COMPLETED').first()).toBeVisible()
    await expect(
      studentPage.getByText('Lesson completed. Your progress is saved.'),
    ).toBeVisible()
  }

  await studentContext.close()
})
