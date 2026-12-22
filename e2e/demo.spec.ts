import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { BlobReader, BlobWriter, TextReader, ZipReader, ZipWriter } from '@zip.js/zip.js'
import { createDemoAnalysis } from '../src/domain/demo'
import { longNames } from '../src/test/recapFixtures'

const templates = [
  ['Design Signal Portrait', 'portrait'],
  ['Design Frequency', 'frequency'],
  ['Design Orbit', 'orbit'],
  ['Design Field Report', 'report'],
  ['Design On air', 'on-air'],
  ['Design Crew', 'crew'],
] as const

const sectionTitles = ['Your year on air', 'Volume', 'Places', 'Your people', 'Rhythm', 'On air', 'Habits', 'Moments', 'Emoji & reactions', 'Screen time', 'Achievements', 'Archetype']

const report = (page: Page) => page.getByRole('region', { name: 'Discord Rewind' })
const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Report sections' })
const tab = (page: Page, name: string) => tabBar(page).getByRole('button', { name, exact: true })

async function openDemo(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Launch demo' }).click()
  await expect(report(page)).toBeVisible()
}

async function expectNoSidewaysScroll(page: Page, where: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${where} scrolls sideways`).toBeLessThanOrEqual(0)
}

async function discordFixture(): Promise<Buffer> {
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  await writer.add('Account/user.json', new TextReader(JSON.stringify({ id: 'me', username: 'tester', global_name: 'Test Pilot', email: 'private@example.com' })))
  await writer.add('Messages/c123/channel.json', new TextReader(JSON.stringify({ id: '123', type: 0, name: 'general', guild: { id: 'g1', name: 'Night FM' } })))
  await writer.add('Messages/c123/messages.json', new TextReader(JSON.stringify([{ ID: '1', Timestamp: '2025-01-01T12:00:00Z', Contents: 'Private test content 🔥', Attachments: '' }])))
  const line = (event: Record<string, string>) => JSON.stringify({ timestamp: '2025-03-01T10:00:00.000Z', ...event })
  const quoted = JSON.stringify({ event_type: 'leave_voice_channel', channel_id: '123', guild_id: 'g1', timestamp: '"2025-03-01T11:30:00.000Z"' })
  const activity = [
    line({ event_type: 'join_voice_channel', channel_id: '123', guild_id: 'g1' }),
    quoted,
    line({ event_type: 'add_reaction', emoji_name: '🔥' }),
    line({ event_type: 'something_unrelated' }),
  ].join('\n')
  await writer.add('Discord Data/Actividad/analytics/events-2025-00000-of-00001.json', new TextReader(activity))
  return Buffer.from(await (await writer.close()).arrayBuffer())
}

async function downloadCurrentPng(page: Page, filename: string, width: number, height: number) {
  const waited = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const download = await waited
  expect(download.suggestedFilename()).toBe(filename)
  const path = await download.path()
  const png = await readFile(path!)
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect(png.readUInt32BE(16)).toBe(width)
  expect(png.readUInt32BE(20)).toBe(height)
}

test('complete offline demo journey exports a truthful PNG and desktop artwork', async ({ page }) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith('http://127.0.0.1:4173')) externalRequests.push(request.url())
  })
  await mkdir('artifacts', { recursive: true })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Your year/ })).toBeVisible()
  await page.screenshot({ path: 'artifacts/desktop-landing.png', fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: /Launch demo/ }).click()
  await expect(page.getByRole('region', { name: 'Discord Rewind' })).toBeVisible()
  await page.screenshot({ path: 'artifacts/desktop-report.png', fullPage: true, animations: 'disabled' })

  await page.context().setOffline(true)
  await tab(page, 'Archetype').click()
  await expect(page.getByRole('heading', { name: 'Night Owl' })).toBeInViewport()
  await page.getByRole('button', { name: 'Star eyes' }).click()
  await expect(page.locator('#report-archetype').getByTestId('mascot')).toHaveAttribute('data-eyes', 'star')
  await page.getByRole('button', { name: 'Color red' }).click()
  await page.screenshot({ path: 'artifacts/desktop-mascot.png', fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: 'Open Card Studio' }).click()

  for (const [label, template] of templates) {
    await page.getByRole('button', { name: label }).click()
    await expect(page.getByTestId('preview-card')).toHaveAttribute('data-template', template)
    await page.getByTestId('preview-card').screenshot({ path: `artifacts/card-${template}.png`, animations: 'disabled' })
  }
  for (const [label, format] of [['Post 4:5', 'portrait'], ['Square 1:1', 'square'], ['Story 9:16', 'story']] as const) {
    await page.getByRole('button', { name: label }).click()
    await expect(page.getByTestId('preview-card')).toHaveAttribute('data-format', format)
  }
  await page.getByRole('checkbox', { name: /Show names/ }).check()
  await expect(page.locator('[data-testid="preview-card"]')).toContainText('Night FM')
  await page.getByRole('checkbox', { name: /Show names/ }).uncheck()
  await expect(page.locator('[data-testid="preview-card"]')).not.toContainText('Night FM')

  await page.getByRole('button', { name: 'Design Signal Portrait' }).click()
  await downloadCurrentPng(page, 'rewind-2025-portrait-story.png', 1080, 1920)
  await page.getByRole('button', { name: 'Post 4:5' }).click()
  await downloadCurrentPng(page, 'rewind-2025-portrait-portrait.png', 1080, 1350)
  await page.getByRole('button', { name: 'Square 1:1' }).click()
  await downloadCurrentPng(page, 'rewind-2025-portrait-square.png', 1080, 1080)

  await page.getByRole('button', { name: 'Design Field Report' }).click()
  const reportMetrics = await page.getByTestId('preview-card').getByTestId('card-artwork').evaluate((card) => ({ clientHeight: card.clientHeight, scrollHeight: card.scrollHeight }))
  expect(reportMetrics.scrollHeight).toBeLessThanOrEqual(reportMetrics.clientHeight)
  const months = await page.getByTestId('preview-card').locator('.report-months > div').evaluateAll((columns) => columns.map((column) => column.querySelector('i')!.offsetHeight))
  const monthly = createDemoAnalysis().years[2025].monthly
  const tallest = Math.max(...months)
  months.forEach((height, month) => expect(Math.abs(height / tallest - monthly[month] / Math.max(...monthly)), `month ${month + 1} is drawn to scale`).toBeLessThan(.02))
  await page.getByTestId('preview-card').screenshot({ path: 'artifacts/card-report-square.png', animations: 'disabled' })
  for (const template of ['On air', 'Crew']) {
    await page.getByRole('button', { name: `Design ${template}` }).click()
    for (const format of ['Square 1:1', 'Story 9:16']) {
      await page.getByRole('button', { name: format }).click()
      const metrics = await page.getByTestId('preview-card').getByTestId('card-artwork').evaluate((card) => ({ clientHeight: card.clientHeight, scrollHeight: card.scrollHeight }))
      expect(metrics.scrollHeight, `${template} ${format} fits its card`).toBeLessThanOrEqual(metrics.clientHeight)
    }
  }
  await downloadCurrentPng(page, 'rewind-2025-crew-story.png', 1080, 1920)
  await page.getByRole('button', { name: 'Design On air' }).click()
  await downloadCurrentPng(page, 'rewind-2025-on-air-story.png', 1080, 1920)
  await page.getByRole('button', { name: 'Square 1:1' }).click()
  await downloadCurrentPng(page, 'rewind-2025-on-air-square.png', 1080, 1080)
  await page.getByRole('button', { name: 'Story 9:16' }).click()
  const zipWait = page.waitForEvent('download')
  await page.getByRole('button', { name: /Download all 6 cards/ }).click()
  const zipDownload = await zipWait
  expect(zipDownload.suggestedFilename()).toBe('rewind-2025-story-cards.zip')
  const zipBuffer = await readFile((await zipDownload.path())!)
  const zipBytes = zipBuffer.buffer.slice(zipBuffer.byteOffset, zipBuffer.byteOffset + zipBuffer.byteLength) as ArrayBuffer
  const zipReader = new ZipReader(new BlobReader(new Blob([zipBytes], { type: 'application/zip' })))
  const zipEntries = await zipReader.getEntries()
  expect(zipEntries.map((entry) => entry.filename)).toEqual(['rewind-2025-portrait-story.png', 'rewind-2025-frequency-story.png', 'rewind-2025-orbit-story.png', 'rewind-2025-report-story.png', 'rewind-2025-on-air-story.png', 'rewind-2025-crew-story.png'])
  await zipReader.close()
  await page.screenshot({ path: 'artifacts/desktop-studio.png', fullPage: true, animations: 'disabled' })
  expect(externalRequests).toEqual([])
})

for (const [device, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]] as const) {
  test(`report tabs lead to every section on ${device}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await openDemo(page)
    await expect(tabBar(page).getByRole('button')).toHaveText(sectionTitles)
    // Last to first and back, so that every tab has to scroll.
    for (const title of [...sectionTitles].reverse().concat(sectionTitles.slice(1))) {
      await tab(page, title).click()
      await expect(tab(page, title)).toHaveAttribute('aria-current', 'location')
      await expect(tab(page, title)).toBeInViewport({ ratio: 1 })
      await expect(page.getByRole('heading', { level: 2, name: title, exact: true })).toBeInViewport({ ratio: 1 })
      await expect(tabBar(page).locator('[aria-current]')).toHaveCount(1)
    }
    await expectNoSidewaysScroll(page, `the ${device} report`)
    await page.screenshot({ path: `artifacts/${device}-report-full.png`, fullPage: true, animations: 'disabled' })
  })
}

test('keyboard users see where a tab took them, and another year starts at the top', async ({ page }) => {
  await openDemo(page)
  const habits = page.locator('#report-habits')
  await tab(page, 'Habits').click()
  await expect(habits).toBeFocused()
  await expect(habits).toHaveCSS('outline-style', 'none')

  await tab(page, 'Volume').focus()
  await page.keyboard.press('Tab')
  await expect(tab(page, 'Places')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#report-places')).toBeFocused()
  await expect(page.locator('#report-places')).toHaveCSS('outline-style', 'solid')

  await page.getByLabel('Choose year').selectOption('2024')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your 2024 is on the air.')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await expect(tab(page, 'Your year on air')).toHaveAttribute('aria-current', 'location')
  await expect(tab(page, 'On air')).toHaveCount(0)
})

for (const [device, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]] as const) {
  test(`Shift+Tab never leaves focus under the sticky bars on ${device}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openDemo(page)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.getByRole('button', { name: 'Open Card Studio' }).focus()
    const hidden: string[] = []
    let checked = 0
    for (;;) {
      await page.keyboard.press('Shift+Tab')
      const focused = await page.evaluate(() => {
        const element = document.activeElement!
        if (!element.closest('.report-body')) return null
        const box = element.getBoundingClientRect()
        const bars = document.querySelector('.report-tabs')!.getBoundingClientRect().bottom
        // A whole section may be taller than the screen: only its top has to clear the bars.
        const fits = element.classList.contains('report-section') || box.bottom <= window.innerHeight + 1
        return { name: element.getAttribute('aria-label') ?? element.textContent ?? element.tagName, visible: box.top >= bars - 1 && fits }
      })
      if (!focused) break
      checked += 1
      if (!focused.visible) hidden.push(focused.name)
    }
    expect(checked).toBeGreaterThan(30)
    expect(hidden).toEqual([])
    // The bars themselves take focus without moving the page.
    await page.evaluate(() => window.scrollTo(0, 600))
    await tab(page, 'Volume').focus()
    // Back through the tabs and into the masthead.
    for (let step = 0; step < 3; step += 1) await page.keyboard.press('Shift+Tab')
    expect(await page.evaluate(() => window.scrollY)).toBe(600)
  })
}

test('reduced motion jumps to a section at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openDemo(page)
  await expect(report(page)).toHaveAttribute('data-motion', 'reduced')
  // Click and measure in one step: a smooth scroll would not have moved yet.
  const top = await tab(page, 'Habits').evaluate((button: HTMLElement) => {
    button.click()
    return document.getElementById('report-habits')!.getBoundingClientRect().top
  })
  expect(top).toBeGreaterThanOrEqual(104)
  expect(top).toBeLessThan(140)
})

test('the archetype section opens a private screen that stays on screen', async ({ page }) => {
  await openDemo(page)
  await tab(page, 'Archetype').click()
  await page.getByRole('button', { name: 'What Discord knows' }).click()
  await expect(page.getByRole('heading', { name: 'What Discord knows' })).toBeInViewport()
  await expect(page.getByText('This section stays on your screen. It is never added to cards or downloads.')).toBeVisible()
  await expect(page.locator('body')).toContainText('59.88')
  await page.getByRole('button', { name: 'Back to recap' }).click()
  await expect(report(page)).toBeVisible()
})

test('landing, private screen and studio fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expectNoSidewaysScroll(page, 'the landing page')
  await page.screenshot({ path: 'artifacts/mobile-landing.png', fullPage: true, animations: 'disabled' })
  await openDemo(page)
  await tab(page, 'Archetype').click()
  await page.getByRole('button', { name: 'What Discord knows' }).click()
  await expect(page.getByRole('heading', { name: 'What Discord knows' })).toBeVisible()
  await expectNoSidewaysScroll(page, 'the private screen')
  await page.getByRole('button', { name: 'Open Card Studio' }).click()
  const [back, preview] = await Promise.all([page.getByRole('button', { name: 'Back to Rewind' }).boundingBox(), page.getByTestId('preview-card').boundingBox()])
  expect(back!.y + back!.height, 'the studio header stays above the card').toBeLessThan(preview!.y)
  await page.getByRole('button', { name: 'Design Frequency' }).click()
  await page.getByRole('button', { name: 'Square 1:1' }).click()
  await expect(page.getByTestId('preview-card')).toHaveAttribute('data-format', 'square')
  await expectNoSidewaysScroll(page, 'the studio')
  await page.screenshot({ path: 'artifacts/mobile-studio.png', fullPage: true, animations: 'disabled' })
})

test('the studio opens at phone size at once under reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openDemo(page)
  const widths = await page.getByRole('button', { name: 'Open Card Studio' }).evaluate(async (button: HTMLElement) => {
    button.click()
    const seen: number[] = []
    for (let frame = 0; frame < 5; frame += 1) {
      await new Promise(requestAnimationFrame)
      seen.push(document.documentElement.scrollWidth)
    }
    return seen
  })
  expect(widths).toEqual([390, 390, 390, 390, 390])
})

test('real ZIP fixture parses through the worker and a broken ZIP returns an actionable error', async ({ page }) => {
  await page.goto('/')
  const input = page.getByLabel('Discord Data Package')
  await input.setInputFiles({ name: 'broken.zip', mimeType: 'application/zip', buffer: Buffer.from('not a zip') })
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await input.setInputFiles({ name: 'package.zip', mimeType: 'application/zip', buffer: await discordFixture() })
  await expect(page.getByRole('region', { name: 'Discord Rewind' })).toBeVisible()
  await expect(page.locator('#report-opening .kpi-row > div').filter({ hasText: 'Messages' })).toHaveText(/^Messages\s*1$/)
  await expect(page.getByRole('region', { name: 'Discord Rewind' })).not.toContainText('private@example.com')
  await expect(page.locator('body')).not.toContainText('Private test content')
  await tab(page, 'On air').click()
  await expect(page.locator('#report-on-air')).toContainText('1.5 h')
})

type Names = Pick<typeof longNames, 'profile' | 'server' | 'unbroken' | 'sidekick' | 'crew'>

async function namedFixture(names: Names): Promise<Buffer> {
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  const add = (path: string, value: unknown) => writer.add(path, new TextReader(typeof value === 'string' ? value : JSON.stringify(value)))
  await add('Account/user.json', { id: 'me', username: 'tester', global_name: names.profile, relationships: [{ id: '900', type: 1, user: { id: '900', username: 'bart', global_name: names.sidekick } }] })
  const channels: Array<[string, object]> = [
    ...[names.server, names.unbroken, `${names.server} two`, `${names.unbroken}_two`, `${names.server} three`]
      .map((name, index): [string, object] => [`10${index}`, { type: 0, name: 'general', guild: { id: `g${index}`, name } }]),
    ['200', { type: 1, recipients: ['me', '900'] }],
    ['300', { type: 3, name: names.crew, recipients: ['me', '900', '901', '902', '903', '904', '905', '906', '907', '908'] }],
  ]
  for (const [rank, [id, channel]] of channels.entries()) {
    await add(`Messages/c${id}/channel.json`, { id, ...channel })
    await add(`Messages/c${id}/messages.json`, Array.from({ length: 12 - rank }, (_, index) => ({ ID: `${id}${index}`, Timestamp: `2025-0${index % 9 + 1}-11T${10 + index}:00:00Z`, Contents: 'Hello <@900>', Attachments: '' })))
  }
  const calls = channels.filter(([id]) => id !== '200').flatMap(([id], index) => ['join', 'leave'].map((action, end) => JSON.stringify({
    event_type: `${action}_voice_channel`, channel_id: id, ...(id === '300' ? {} : { guild_id: `g${index}` }), timestamp: `2025-03-0${index + 1}T1${end}:30:00.000Z`,
  })))
  await add('Activity/analytics/events-2025-00000-of-00001.json', calls.join('\n'))
  return Buffer.from(await (await writer.close()).arrayBuffer())
}

/** Imports a package with these names and calls back for every design in every format, names on. */
async function forEachNamedCard(page: Page, names: Names, check: (card: Locator, template: string, format: string) => Promise<void>) {
  await page.goto('/')
  await page.getByLabel('Discord Data Package').setInputFiles({ name: 'package.zip', mimeType: 'application/zip', buffer: await namedFixture(names) })
  await page.getByRole('button', { name: 'Open Card Studio' }).click()
  await page.getByRole('checkbox', { name: /Show names/ }).check()
  for (const [label, template] of templates) {
    await page.getByRole('button', { name: label }).click()
    for (const format of ['Story 9:16', 'Post 4:5', 'Square 1:1']) {
      await page.getByRole('button', { name: format }).click()
      await check(page.getByTestId('preview-card').getByTestId('card-artwork'), template, format)
    }
  }
}

test('names of 40 and more characters fit every card and format', async ({ page }) => {
  const visible: Record<string, string> = { portrait: longNames.profile, frequency: longNames.server, orbit: longNames.unbroken, report: longNames.profile, 'on-air': longNames.server, crew: longNames.crew }
  await forEachNamedCard(page, longNames, async (card, template, format) => {
    await expect(card).toContainText(visible[template])
    const problems = await card.evaluate((element) => {
      const found: string[] = []
      if (element.scrollHeight > element.clientHeight) found.push(`content is ${element.scrollHeight}px tall in ${element.clientHeight}px`)
      const frame = element.querySelector('.card-frame')!.getBoundingClientRect()
      const outside = (box: DOMRect) => box.width > 0 && (box.left < frame.left || box.right > frame.right || box.bottom > frame.bottom)
      for (const text of element.querySelectorAll('h1, strong, b, dt, dd, p, span')) if (outside(text.getBoundingClientRect())) found.push(`outside the frame: ${text.textContent}`)
      const blocks = [...element.children].map((block) => block.getBoundingClientRect()).filter((box, index) => index > 0 && box.height > 0)
      blocks.forEach((box, index) => { if (index > 0 && box.top < blocks[index - 1].bottom - 1) found.push(`block ${index} overlaps the one above`) })
      const map = [...element.querySelectorAll('.orbit-stop, .orbit-hub')].map((item) => ({ name: item.textContent || 'mascot', box: item.getBoundingClientRect() }))
      map.forEach((a, index) => {
        for (const b of map.slice(index + 1)) {
          if (a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom) found.push(`${a.name} overlaps ${b.name}`)
        }
      })
      return found
    })
    expect(problems, `${template} ${format}`).toEqual([])
    if (template === 'orbit') await expect(card.locator('.orbit-stop, .orbit-hub')).toHaveCount(6)
  })
})

test('single-word names of up to 16 characters are never split', async ({ page }) => {
  const names: Names = { profile: 'signal_seeker_99', server: 'midnight_society', unbroken: 'Minecraft_Movies', sidekick: 'signal_seeker_99', crew: 'weekend_warriors' }
  await forEachNamedCard(page, names, async (card, template, format) => {
    const split = await card.evaluate((element) => {
      const found: string[] = []
      const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      while (texts.nextNode()) {
        const text = texts.currentNode
        const range = document.createRange()
        for (const word of (text.textContent ?? '').matchAll(/[^\s-]+/g)) {
          if (word[0].length > 16) continue
          range.setStart(text, word.index)
          range.setEnd(text, word.index + word[0].length)
          const lines = new Set([...range.getClientRects()].map((box) => Math.round(box.top)))
          if (lines.size > 1) found.push(word[0])
        }
      }
      return found
    })
    expect.soft(split, `${template} ${format}`).toEqual([])
    if (template === 'crew') await card.screenshot({ path: `artifacts/card-crew-word-${format.split(' ')[0].toLowerCase()}.png`, animations: 'disabled' })
  })
})

test('a sidekick name of wide letters stays on one line on the Crew card', async ({ page }) => {
  const wide = 'W'.repeat(18)
  const names: Names = { profile: 'Alex', server: 'Night FM', unbroken: 'Side Quest', sidekick: wide, crew: 'Weekend Crew' }
  await forEachNamedCard(page, names, async (card, template, format) => {
    if (template !== 'crew') return
    const heading = card.locator('h1')
    await expect(heading).toHaveText(wide)
    const lines = await heading.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size
    })
    expect.soft(lines, format).toBe(1)
  })
})
