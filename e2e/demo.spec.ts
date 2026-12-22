import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { BlobReader, BlobWriter, TextReader, ZipReader, ZipWriter } from '@zip.js/zip.js'

const templates = [
  ['Design Signal Portrait', 'portrait'],
  ['Design Frequency', 'frequency'],
  ['Design Orbit', 'orbit'],
  ['Design Field Report', 'report'],
  ['Design On air', 'on-air'],
  ['Design Crew', 'crew'],
] as const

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
  await page.screenshot({ path: 'artifacts/desktop-recap.png', fullPage: true, animations: 'disabled' })

  await page.context().setOffline(true)
  await page.getByRole('region', { name: 'Discord Rewind' }).focus()
  await page.keyboard.press('End')
  await expect(page.getByRole('heading', { name: 'Night Owl' })).toBeVisible()
  await page.getByRole('button', { name: 'Star eyes' }).click()
  await expect(page.getByTestId('mascot')).toHaveAttribute('data-eyes', 'star')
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
  await page.getByRole('checkbox', { name: /Show server names/ }).check()
  await expect(page.locator('[data-testid="preview-card"]')).toContainText('Night FM')
  await page.getByRole('checkbox', { name: /Show server names/ }).uncheck()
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

test('desktop recap scenes do not add unnecessary document scrolling', async ({ page }) => {
  for (const height of [900, 1000]) {
    await page.setViewportSize({ width: 1440, height })
    await page.goto('/')
    await page.getByRole('button', { name: /demo/i }).click()
    const scenes = await page.locator('.recap-progress button').count()
    expect(scenes).toBeGreaterThanOrEqual(10)
    for (let scene = 0; scene < scenes; scene += 1) {
      await page.locator('.recap-progress button').nth(scene).click()
      const metrics = await page.evaluate(() => ({ height: window.innerHeight, documentHeight: document.documentElement.scrollHeight }))
      expect(metrics.documentHeight, `Recap scene ${scene + 1} fits the desktop viewport at ${height}px`).toBeLessThanOrEqual(metrics.height)
    }
  }
})

test('the archetype scene opens a private screen that stays on screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Launch demo/ }).click()
  await page.getByRole('region', { name: 'Discord Rewind' }).focus()
  await page.keyboard.press('End')
  await page.getByRole('button', { name: 'What Discord knows' }).click()
  await expect(page.getByRole('heading', { name: 'What Discord knows' })).toBeVisible()
  await expect(page.getByText('This section stays on your screen. It is never added to cards or downloads.')).toBeVisible()
  await expect(page.locator('body')).toContainText('59.88')
})

test('mobile layout stays within the viewport and honors reduced motion and keyboard navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: /Launch demo/ }).click()
  const recap = page.getByRole('region', { name: 'Discord Rewind' })
  await expect(recap).toHaveAttribute('data-motion', 'reduced')
  await recap.focus()
  await page.keyboard.press('End')
  await expect(page.getByRole('heading', { name: 'Night Owl' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.screenshot({ path: 'artifacts/mobile-mascot.png', fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: 'Open Card Studio' }).click()
  await page.getByRole('button', { name: 'Design Frequency' }).click()
  await page.getByRole('button', { name: 'Square 1:1' }).click()
  await expect(page.getByTestId('preview-card')).toHaveAttribute('data-format', 'square')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.screenshot({ path: 'artifacts/mobile-studio.png', fullPage: true, animations: 'disabled' })
})

test('real ZIP fixture parses through the worker and a broken ZIP returns an actionable error', async ({ page }) => {
  await page.goto('/')
  const input = page.getByLabel('Discord Data Package')
  await input.setInputFiles({ name: 'broken.zip', mimeType: 'application/zip', buffer: Buffer.from('not a zip') })
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await input.setInputFiles({ name: 'package.zip', mimeType: 'application/zip', buffer: await discordFixture() })
  await expect(page.getByRole('region', { name: 'Discord Rewind' })).toBeVisible()
  await expect(page.locator('.opening-signal')).toContainText('1 message')
  await expect(page.getByRole('region', { name: 'Discord Rewind' })).not.toContainText('private@example.com')
  await expect(page.locator('body')).not.toContainText('Private test content')
  await expect(page.getByRole('button', { name: /Scene \d+ of \d+: On air/ })).toBeVisible()
})

const longNames = {
  profile: 'Maximiliana Featherstonehaugh-Cholmondeley III',
  server: 'The Extraordinarily Long Winded Midnight Radio Society',
  unbroken: 'super_extremely_long_unbroken_server_name_without_breaks',
  sidekick: 'Bartholomew Montgomery-Fitzwilliam of Wolverhampton',
  crew: 'Wednesday Evening Board Games and Complaints Committee',
}

async function longNameFixture(): Promise<Buffer> {
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  const add = (path: string, value: unknown) => writer.add(path, new TextReader(typeof value === 'string' ? value : JSON.stringify(value)))
  await add('Account/user.json', { id: 'me', username: 'tester', global_name: longNames.profile, relationships: [{ id: '900', type: 1, user: { id: '900', username: 'bart', global_name: longNames.sidekick } }] })
  const channels: Array<[string, object]> = [
    ...[longNames.server, longNames.unbroken, `${longNames.server} two`, `${longNames.unbroken}_two`, `${longNames.server} three`]
      .map((name, index): [string, object] => [`10${index}`, { type: 0, name: 'general', guild: { id: `g${index}`, name } }]),
    ['200', { type: 1, recipients: ['me', '900'] }],
    ['300', { type: 3, name: longNames.crew, recipients: ['me', '900', '901', '902', '903', '904', '905', '906', '907', '908'] }],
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

test('names of 40 and more characters fit every card and format', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Discord Data Package').setInputFiles({ name: 'package.zip', mimeType: 'application/zip', buffer: await longNameFixture() })
  await page.getByRole('button', { name: 'Open Card Studio' }).click()
  await page.getByRole('checkbox', { name: /Show server names/ }).check()
  const card = page.getByTestId('preview-card').getByTestId('card-artwork')
  const visible: Record<string, string> = { portrait: longNames.profile, frequency: longNames.server, orbit: longNames.unbroken, report: longNames.profile, 'on-air': longNames.server, crew: longNames.crew }
  for (const [label, template] of templates) {
    await page.getByRole('button', { name: label }).click()
    for (const format of ['Story 9:16', 'Post 4:5', 'Square 1:1']) {
      await page.getByRole('button', { name: format }).click()
      await expect(card).toContainText(visible[template])
      const problems = await card.evaluate((element) => {
        const found: string[] = []
        if (element.scrollHeight > element.clientHeight) found.push(`content is ${element.scrollHeight}px tall in ${element.clientHeight}px`)
        const frame = element.querySelector('.card-frame')!.getBoundingClientRect()
        const outside = (box: DOMRect) => box.width > 0 && (box.left < frame.left || box.right > frame.right || box.bottom > frame.bottom)
        for (const text of element.querySelectorAll('h1, strong, b, dt, dd, p, span')) if (outside(text.getBoundingClientRect())) found.push(`outside the frame: ${text.textContent}`)
        const blocks = [...element.children].map((block) => block.getBoundingClientRect()).filter((box, index) => index > 0 && box.height > 0)
        blocks.forEach((box, index) => { if (index > 0 && box.top < blocks[index - 1].bottom - 1) found.push(`block ${index} overlaps the one above`) })
        return found
      })
      expect(problems, `${template} ${format}`).toEqual([])
    }
  }
})
