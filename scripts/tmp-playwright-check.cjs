const { chromium } = require('playwright')

async function run() {
  const browser = await chromium.launch({ headless: true, channel: 'msedge' })
  const page = await browser.newPage()

  const urls = [
    'http://127.0.0.1:4173/login',
    'http://127.0.0.1:4173/register',
    'http://127.0.0.1:4173/login?redirect=/dynamics',
  ]

  page.on('pageerror', error => {
    console.log('PAGEERROR:', error.message)
    if (error.stack) {
      console.log(error.stack)
    }
  })

  page.on('console', message => {
    if (message.type() === 'error') {
      console.log('CONSOLE_ERROR:', message.text())
    }
  })

  page.on('response', response => {
    if (response.status() >= 400) {
      console.log('HTTP_ERROR:', response.status(), response.url())
    }
  })

  for (const url of urls) {
    console.log('VISIT', url)
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.waitForTimeout(1500)
  }

  await browser.close()
}

run().catch(error => {
  console.error('SCRIPT_ERROR', error)
  process.exit(1)
})
