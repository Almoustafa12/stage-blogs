const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const base = 'http://127.0.0.1:3100'

async function verify(browser) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(12000)
  try {
  await page.goto(base + '/over')
  const photo = page.locator('.about-photo img')
  await photo.evaluate(image => image.decode())
  await page.evaluate(() => document.fonts.ready)
  console.log('Foto', await photo.evaluate(image => image.currentSrc))
  assert.equal(await page.locator('main dt').count(), 4)
  assert.equal(await page.locator('main section').count(), 4)
  for (const width of [320, 390, 640, 641, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: width === 768 ? 'dark' : 'light' })
    await photo.evaluate(image => image.decode())
    const layout = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const title = box('h1'), image = box('.about-photo'), intro = box('.about-intro')
      return {
        width: document.documentElement.scrollWidth,
        lines: Math.round(title.height / parseFloat(getComputedStyle(document.querySelector('h1')).lineHeight)),
        portrait: Math.round(image.width),
        fits: image.left >= 0 && image.right <= innerWidth,
        overlap: title.right > image.left && title.bottom > image.top && title.left < image.right,
        textClear: intro.right <= image.left || intro.top >= image.bottom
      }
    })
    console.log(width, layout)
    await page.screenshot({path: 'screens/profiel-' + width + '.png',fullPage: true})
    assert(layout.width <= width && layout.fits && !layout.overlap && layout.textClear)
  }

  await page.locator('.about-link').click()
  await page.waitForURL(base + '/#inhoud')
  await page.waitForSelector('html.mag-ready')
  assert.equal(await page.locator('.rack-item').count(), 14)
  assert.equal(await page.locator('.toc-a').count(), 14)
  const tags = await page.locator('.tags a[href^="/tags/"]').evaluateAll(links => links.map(a => a.href))
  assert.equal(tags.length, 23)
  for (const url of tags) {
    const response = await page.request.get(url)
    assert.equal(response.status(), 200)
    assert.match(await response.text(), /toc-a/)
  }
  console.log('23 tagpagina’s OK')
  await page.locator('[data-rack-next]').click()
  await page.waitForFunction(() => document.querySelector('[data-rack]').scrollLeft > 0)
  await page.locator('.toc-a').first().click()
  await page.waitForURL(base + '/blog/week-1')
  await page.waitForSelector('html.mag-ready')
  await page.waitForFunction(() => {
    const hint = document.querySelector('[data-open]')
    const box = hint.getBoundingClientRect()
    return hint.contains(document.elementFromPoint(box.x + box.width/2, box.y + box.height/2))
  }, null, {timeout: 10000})
  await page.screenshot({path:'screens/voor-openen.png'})
  await page.locator('[data-open]').click()
  await page.waitForSelector('.op.is-open')
  await page.waitForFunction(() => Number(document.querySelector('.op').style.getPropertyValue('--open')) > 0.9)
  assert(await page.locator('.ft-body').innerText())
  console.log('Openen via de knop OK')
  await page.goto(base + '/blog/week-2')
  await page.waitForSelector('html.mag-ready')
  await page.mouse.wheel(0, 1100)
  await page.waitForSelector('.op.is-open')
  await page.waitForFunction(() => Number(document.querySelector('.op').style.getPropertyValue('--open')) > 0.9)
  console.log('Openen door te scrollen OK')
  await page.goto(base + '/blog')
  await page.waitForSelector('html.mag-ready')
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('html.mag-ready:not(.motion)')
  await page.goto(base + '/blog/week-14')
  await page.waitForSelector('html.mag-ready:not(.motion)')
  assert(await page.locator('.ft-body').innerText())
  await page.goto(base + '/admin')
  await page.waitForURL(base + '/admin/login')
  assert.equal(await page.locator('h1').innerText(),'Beheer')
  } catch (error) {
    console.log(page.url(), errors)
    await page.screenshot({path:'screens/diagnose.png'})
    console.log(await page.evaluate(()=>[scrollY,document.querySelector('.op')?.className,document.querySelector('.op')?.style.cssText, document.querySelector('[data-open]')?.getBoundingClientRect().toJSON()]))
    throw error
  }
  assert.deepEqual(errors,[])
  console.log('Navigatie, animatie, minder beweging en afgeschermd beheer OK')
}

chromium.launch({channel:'chrome'}).then(async browser => {
  try { await verify(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
