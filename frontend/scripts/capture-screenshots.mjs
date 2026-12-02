// Captures one desktop screenshot per implemented Figma screen.
//
// Usage: npm run screenshots            (expects the dev server on :5173)
//        npm run screenshots -- --url http://127.0.0.1:4173
//
// The dev server must run with VITE_ENABLE_MOCK_DATA enabled so the course
// catalogue renders records; the screenshots are layout evidence, not a
// substitute for the Playwright assertions in tests/.

import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outputDir = resolve(here, '..', 'docs', 'screenshots')

const urlFlag = process.argv.indexOf('--url')
const baseUrl = urlFlag === -1 ? 'http://127.0.0.1:5173' : process.argv[urlFlag + 1]
const width = Number(process.env.SCREENSHOT_WIDTH ?? 1440)

/** @type {{ route: string, name: string, overlay?: string }[]} */
const SCREENS = [
  { route: '/courses', name: 'student-courses-109-4' },
  { route: '/courses/subjects', name: 'student-course-subjects-109-42' },
  { route: '/courses/subjects/modules', name: 'student-subject-modules-109-80' },
  { route: '/courses/enroll', name: 'student-enroll-course-109-813' },
  { route: '/courses/lessons', name: 'student-interactive-lesson-109-118' },
  { route: '/courses/lessons/multimedia', name: 'student-multimedia-lesson-140-128' },
  { route: '/courses/practice/feedback', name: 'student-practice-feedback-140-254' },
  { route: '/courses/modules/complete', name: 'student-module-complete-140-380' },
  { route: '/courses/progress', name: 'student-learning-progress-140-2' },
  { route: '/instructor/courses', name: 'instructor-courses-109-491' },
  { route: '/instructor/courses/subjects', name: 'instructor-course-subjects-109-620' },
  { route: '/instructor/courses/modules', name: 'instructor-subject-modules-109-714' },
  { route: '/instructor/courses/new', name: 'instructor-create-course-109-156' },
  { route: '/instructor/lessons/edit', name: 'instructor-lesson-editor-109-194' },
  { route: '/instructor/practice/edit', name: 'instructor-practice-editor-140-756' },
  { route: '/instructor/publish/review', name: 'instructor-publish-review-140-881' },
  { route: '/instructor/analytics', name: 'instructor-course-analytics-140-506' },
  { route: '/instructor/progress', name: 'instructor-learner-progress-140-631' },
  { route: '/practice/final-question', name: 'prototype-final-practice-142-3' },
  { route: '/practice/quick-check-results', name: 'prototype-quick-check-results-142-105' },
  { route: '/practice/loops', name: 'prototype-loops-iteration-142-207' },
  { route: '/enrollment/confirmed', name: 'prototype-enrollment-confirmed-142-387' },
  {
    route: '/overlays',
    name: 'overlay-form-validation-174-1469',
    overlay: 'Open form validation',
  },
  {
    route: '/overlays',
    name: 'overlay-confirm-logout-174-1478',
    overlay: 'Open confirm logout',
  },
  {
    route: '/overlays',
    name: 'overlay-select-option-174-1490',
    overlay: 'Open select an option',
  },
]

await mkdir(outputDir, { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width, height: 1220 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
})
const page = await context.newPage()

const problems = []
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console error: ${message.text()}`)
})
page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))

for (const screen of SCREENS) {
  await page.goto(`${baseUrl}${screen.route}`, { waitUntil: 'networkidle' })
  await page.evaluate(async () => {
    await document.fonts.ready
  })

  if (screen.overlay) {
    await page.getByRole('button', { name: screen.overlay }).click()
    await page.waitForTimeout(150)
  }

  const file = resolve(outputDir, `${screen.name}-${width}x1220.png`)
  await page.screenshot({ path: file, fullPage: !screen.overlay })
  console.log(`captured ${screen.name} -> ${file}`)
}

await browser.close()

if (problems.length > 0) {
  console.error(`\n${problems.length} console/page problems:`)
  for (const problem of problems) console.error(`- ${problem}`)
  process.exitCode = 1
}
