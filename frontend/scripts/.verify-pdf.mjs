import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 816, height: 1056 } })
await page.goto(pathToFileURL('D:/Personal/Programming/Programming/Appdev Project/assignment-pdf-assets/assignment.html').href, { waitUntil: 'networkidle' })
await page.emulateMedia({ media: 'print' })
const out = 'D:/Personal/Programming/Programming/Appdev Project/assignment-pdf-assets/'
await page.screenshot({ path: out + 'check-top.png' })
const secs = await page.$$('section.requirement')
await secs[1].screenshot({ path: out + 'check-sec2.png' })
const figs = await page.$$('figure.shot')
await figs[8].screenshot({ path: out + 'check-fig.png' })
await browser.close()
console.log('ok')
