// Builds the assignment screenshot document (PDF) from assignment-content.json.
//
// Usage: node scripts/build-assignment-pdf.mjs
//
// The PDF is the format the assignment asks for; the DOCX build
// (scripts/build-assignment-docx.py) produces the same document as an
// editable Word file. Both read the same content mapping.

import { chromium } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const frontend = resolve(here, '..')
const workspace = resolve(frontend, '..', '..')
const contentPath = resolve(here, 'assignment-content.json')
const screenshotsDir = resolve(frontend, 'docs', 'screenshots')
const outputDir = resolve(workspace, 'assignment-pdf-assets')
const outputPath = resolve(workspace, 'AktiboLMS-Assignment-Screenshots.pdf')

const data = JSON.parse(await readFile(contentPath, 'utf8'))

const AMP = '&' + 'amp;'
const LT = '&' + 'lt;'
const GT = '&' + 'gt;'
const QUOT = '&' + 'quot;'

const escape = (value) =>
  value
    .replace(/&/g, AMP)
    .replace(/</g, LT)
    .replace(/>/g, GT)
    .replace(/"/g, QUOT)

await mkdir(outputDir, { recursive: true })

// Copy each screenshot next to the HTML so the PDF embeds it from a stable path.
const assets = []
for (const section of data.sections) {
  for (const shot of section.screenshots) {
    const target = resolve(outputDir, shot.file)
    await writeFile(target, await readFile(resolve(screenshotsDir, shot.file)))
    assets.push({ ...shot, src: `file:///${target.replace(/\\/g, '/')}` })
  }
}

const sections = data.sections
  .map((section) => {
    const shots = section.screenshots
      .map((shot, index) => {
        const asset = assets.find((a) => a.file === shot.file)
        return `
        <figure class="shot">
          <figcaption class="label">Screenshot ${index + 1} &mdash; ${escape(shot.title)}</figcaption>
          <img src="${asset.src}" alt="${escape(shot.title)}" />
          <p class="caption">${escape(shot.caption)}</p>
        </figure>`
      })
      .join('')
    return `
    <section class="requirement">
      <h1>${escape(section.label)}</h1>
      <p class="requirement-text">${escape(section.title)}</p>
      ${shots}
    </section>`
  })
  .join('')

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escape(data.title)}</title>
    <style>
      @page { size: Letter; margin: 0.9in 1in; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Calibri, 'Segoe UI', Arial, sans-serif;
        color: #22262e;
        font-size: 11pt;
        line-height: 1.45;
      }
      header { margin-bottom: 14px; }
      h1.document-title { margin: 0 0 3px; font-size: 19pt; color: #0b1f3f; }
      p.meta { margin: 0 0 3px; font-size: 8.5pt; color: #555f70; }
      p.note { margin: 0; font-size: 8.5pt; font-style: italic; color: #555f70; }
      section.requirement { break-before: page; }
      section.requirement:first-of-type { break-before: auto; }
      h1 { margin: 0 0 6px; font-size: 16pt; color: #0b1f3f; }
      p.requirement-text { margin: 0 0 16px; font-style: italic; }
      figure.shot { margin: 0 0 16px; break-inside: avoid; }
      figcaption.label { margin: 0 0 5px; font-weight: 700; font-size: 12pt; color: #0b1f3f; }
      figure.shot img { display: block; width: 100%; height: auto; border: 1px solid #d7dbe2; }
      p.caption { margin: 6px 0 0; font-style: italic; font-size: 9.5pt; color: #333b47; }
    </style>
  </head>
  <body>
    <header>
      <h1 class="document-title">${escape(data.title)}</h1>
      <p class="meta">${escape(data.meta)}</p>
      <p class="note">${escape(data.note)}</p>
    </header>
    ${sections}
  </body>
</html>`

const htmlPath = resolve(outputDir, 'assignment.html')
await writeFile(htmlPath, html, 'utf8')

const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`, { waitUntil: 'networkidle' })
await page.pdf({
  path: outputPath,
  format: 'Letter',
  printBackground: true,
  margin: { top: '0.9in', right: '1in', bottom: '0.9in', left: '1in' },
})
await browser.close()

console.log(`wrote ${outputPath}`)
