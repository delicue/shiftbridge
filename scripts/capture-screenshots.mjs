import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const base = process.env.APP_URL ?? 'http://127.0.0.1:5173'
const outDir = path.resolve('docs/screenshots')
await mkdir(outDir, { recursive: true })

const shots = [
  { name: 'schedule', view: 'Schedule' },
  { name: 'callout', view: 'Call-out', action: 'parse' },
  { name: 'swaps', view: 'Swaps' },
  { name: 'fairness', view: 'Fairness' },
  { name: 'data', view: 'Data' },
]

async function capture(width, height, suffix) {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Reset demo data' }).click()

  for (const shot of shots) {
    await page.getByRole('button', { name: shot.view, exact: true }).click()
    if (shot.action === 'parse') {
      await page.getByRole('button', { name: 'Parse message' }).click()
      await page.getByRole('heading', { name: 'Swap chains' }).waitFor()
    }
    await page.screenshot({
      path: path.join(outDir, `${shot.name}-${suffix}.png`),
      fullPage: true,
    })
  }

  await browser.close()
}

await capture(1280, 800, 'desktop')
await capture(390, 844, 'mobile')
console.log('Saved screenshots to docs/screenshots')
