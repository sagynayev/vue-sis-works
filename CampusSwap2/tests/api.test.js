import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { campusApi } from '../server/api.js'

async function startServer(dbPath) {
  let middleware
  const server = createServer((request, response) => {
    request.url = request.url.replace(/^\/api/, '')
    middleware(request, response)
  })
  campusApi({ dbPath }).configureServer({
    httpServer: server,
    middlewares: { use: (_, callback) => { middleware = callback } },
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port + '/api'
  return {
    base,
    close: () => new Promise(resolve => server.close(resolve)),
  }
}

test('Campus Swap end-to-end API workflows', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'campus-swap-test-'))
  const dbPath = join(directory, 'test.sqlite')
  const previousDomains = process.env.CAMPUS_EMAIL_DOMAINS
  process.env.CAMPUS_EMAIL_DOMAINS = 'campus.example.edu'
  let server = await startServer(dbPath)
  let alimzhan, nurdos, moderator, student, studentId, listingId, reportId
  const imageBytes = await readFile(new URL('../public/images/calculus.webp', import.meta.url))
  const image = 'data:image/webp;base64,' + imageBytes.toString('base64')
  const values = { title: 'Test book', category: 'Textbooks', condition: 'Good', description: 'A used book.', pickup: 'Library', image }

  async function request(path, expected, { method = 'GET', token, body } = {}) {
    const response = await fetch(server.base + path, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const data = await response.json()
    assert.equal(response.status, expected, JSON.stringify(data))
    return data
  }
  const post = (path, expected, token, body) => request(path, expected, { method: 'POST', token, body })
  const patch = (path, expected, token, body) => request(path, expected, { method: 'PATCH', token, body })
  const remove = (path, expected, token) => request(path, expected, { method: 'DELETE', token })
  const get = (path, expected, token) => request(path, expected, { token })
  const itemPath = () => '/items/' + listingId
  async function login(email) {
    const result = await post('/login', 200, null, { email, password: 'campus123' })
    assert.ok(result.token)
    return result.token
  }

  try {
    await t.test('Catalog contains seven seeded listings with photos', async () => {
      const data = await get('/items', 200)
      assert.equal(data.length, 7)
      assert(data.some(item => item.title === 'Engineering calculator CROMEX CX-401BK'))
      assert(data.some(item => item.title === 'The Business School – Robert Kiyosaki'))
      assert.ok(data.every(item => item.imageUrl && !item.contact))
    })
    await t.test('Protected API rejects guests; invalid login rejected', async () => {
      await get('/my-items', 401)
      await post('/login', 401, null, { email: 'alimzhan@kbtu.kz', password: 'incorrect' })
    })
    await t.test('Demo roles authenticate and restore', async () => {
      alimzhan = await login('alimzhan@kbtu.kz')
      nurdos = await login('nurdos@kbtu.kz')
      moderator = await login('moderator@example.com')
      const alimzhanProfile = await get('/me', 200, alimzhan)
      const nurdosProfile = await get('/me', 200, nurdos)
      assert.equal(alimzhanProfile.role, 'student')
      assert.equal(alimzhanProfile.name, 'Alimzhan')
      assert.equal(nurdosProfile.role, 'student')
      assert.equal(nurdosProfile.name, 'Nurdos')
      assert.equal((await get('/me', 200, moderator)).role, 'moderator')
    })
    await t.test('Registration domain is configurable and enforced', async () => {
      assert.deepEqual((await get('/config', 200)).emailDomains, ['campus.example.edu'])
      await post('/register', 400, null, { name: 'Outside', email: 'x@outside.org', password: 'campus123' })
    })
    await t.test('Registration creates a pending student; role injection ignored', async () => {
      const data = await post('/register', 201, null, {
        name: 'New student', email: 'new@campus.example.edu', password: 'campus123', role: 'moderator',
      })
      student = data.token
      studentId = data.user.id
      assert.equal(data.user.role, 'student')
      assert.equal(data.user.membership, 'pending')
      await post('/register', 409, null, { name: 'Duplicate', email: 'new@campus.example.edu', password: 'campus123' })
    })
    await t.test('Pending membership cannot publish or reserve', async () => {
      await post('/items', 403, student, values)
      await post('/items/1/reservation', 403, student)
      await get('/moderation', 403, student)
      await post('/moderation/users/' + studentId + '/membership', 403, student, { status: 'verified' })
    })
    await t.test('Moderator approves student and dashboard count updates', async () => {
      assert.equal((await get('/moderation/stats', 200, moderator)).pending, 1)
      await post('/moderation/users/' + studentId + '/membership', 200, moderator, { status: 'verified' })
      assert.equal((await get('/me', 200, student)).membership, 'verified')
      assert.equal((await get('/moderation/stats', 200, moderator)).pending, 0)
    })
    await t.test('Listing and photo validation', async () => {
      await post('/items', 400, student, { ...values, title: '' })
      await post('/items', 400, student, { ...values, image: 'data:image/svg+xml;base64,AAAA' })
      await post('/items', 400, student, { ...values, image: 'data:image/png;base64,AAAA' })
      await post('/items', 400, student, { ...values, image: null })
    })
    await t.test('Create listing, upload actual image, read image and detail', async () => {
      const result = await post('/items', 201, student, values)
      listingId = result.id
      assert.equal(result.status, 'available')
      const response = await fetch(server.base + itemPath() + '/image')
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'image/webp')
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), imageBytes)
      assert.equal((await get(itemPath(), 200)).title, values.title)
    })
    await t.test('Only owner edits listing; existing image remains; new photo replaces it', async () => {
      await patch(itemPath(), 403, alimzhan, { ...values, title: 'Forbidden' })
      const edited = await patch(itemPath(), 200, student, { ...values, image: undefined, title: 'Updated book' })
      assert.equal(edited.title, 'Updated book')
      const originalUrl = edited.imageUrl
      assert.notEqual((await patch(itemPath(), 200, student, values)).imageUrl, originalUrl)
    })
    await t.test('Favorites persist, are personal and removable', async () => {
      assert.equal((await post(itemPath() + '/favorite', 200, nurdos)).isFavorite, true)
      await post(itemPath() + '/favorite', 200, nurdos)
      assert.equal((await get('/favorites', 200, nurdos)).length, 1)
      assert.equal((await get('/favorites', 200, alimzhan)).length, 0)
      assert.equal((await get(itemPath(), 200, nurdos)).isFavorite, true)
      await remove(itemPath() + '/favorite', 200, nurdos)
      assert.equal((await get('/favorites', 200, nurdos)).length, 0)
      await post(itemPath() + '/favorite', 200, nurdos)
    })
    await t.test('Students report listing, duplicate open reports rejected', async () => {
      await post(itemPath() + '/report', 403, student, { reason: 'Own item' })
      await post(itemPath() + '/report', 400, nurdos, { reason: '' })
      await post(itemPath() + '/report', 201, nurdos, { reason: 'Check description' })
      await post(itemPath() + '/report', 409, nurdos, { reason: 'Duplicate' })
      const reports = await get('/moderation/reports', 200, moderator)
      reportId = reports[0].id
      assert.equal(reports[0].status, 'open')
    })
    await t.test('Hide, restrict image and detail, restore listing; resolve report', async () => {
      const visibility = '/moderation/items/' + listingId + '/visibility'
      await post(visibility, 403, alimzhan, { hidden: true, reason: 'Test' })
      await post(visibility, 400, moderator, { hidden: true, reason: '' })
      await post(visibility, 200, moderator, { hidden: true, reason: 'Review' })
      assert.equal((await get('/items', 200)).some(item => item.id === listingId), false)
      await get(itemPath(), 404)
      await get(itemPath() + '/image', 404)
      assert.equal((await get(itemPath(), 200, student)).hidden, true)
      assert.equal((await fetch(server.base + itemPath() + '/image', { headers: { Authorization: 'Bearer ' + moderator } })).status, 200)
      await post(visibility, 200, moderator, { hidden: false })
      await get(itemPath(), 200)
      await post('/moderation/reports/' + reportId + '/resolve', 200, moderator)
      assert.equal((await get('/moderation/stats', 200, moderator)).reports, 0)
    })
    await t.test('Reserve, prevent conflicts and protect contact information', async () => {
      await post(itemPath() + '/reservation', 403, student)
      const reserved = await post(itemPath() + '/reservation', 200, nurdos)
      assert.equal(reserved.status, 'reserved')
      assert.ok(reserved.contact.email)
      assert.equal((await get(itemPath(), 200, alimzhan)).contact, undefined)
      await post(itemPath() + '/reservation', 409, alimzhan)
      await patch(itemPath(), 409, student, values)
      await remove(itemPath() + '/reservation', 403, alimzhan)
      await post(itemPath() + '/complete', 403, nurdos)
      await remove(itemPath() + '/reservation', 200, nurdos)
      await post(itemPath() + '/reservation', 200, nurdos)
    })
    await t.test('Data, favorites and sessions survive restart', async () => {
      await server.close()
      server = await startServer(dbPath)
      assert.equal((await get(itemPath(), 200, nurdos)).status, 'reserved')
      assert.equal((await get('/favorites', 200, nurdos)).length, 1)
      assert.equal((await get('/me', 200, student)).membership, 'verified')
    })
    await t.test('Handover updates public catalog and personal statistics', async () => {
      await post(itemPath() + '/complete', 200, student)
      assert.equal((await get('/items', 200)).some(item => item.id === listingId), false)
      assert.equal((await get('/profile', 200, student)).stats.given, 1)
      assert.equal((await get('/profile', 200, nurdos)).stats.received, 1)
      assert.equal((await get('/moderation/stats', 200, moderator)).collected, 1)
      await remove(itemPath() + '/reservation', 409, nurdos)
    })
    await t.test('Profile name editing and membership rejection', async () => {
      assert.equal((await patch('/profile', 200, student, { name: 'Updated name' })).name, 'Updated name')
      await patch('/profile', 400, student, { name: '' })
      await post('/moderation/users/' + studentId + '/membership', 200, moderator, { status: 'rejected' })
      await post('/items', 403, student, values)
    })
    await t.test('Moderation deletion, cascading photos and favorites', async () => {
      await remove(itemPath(), 403, alimzhan)
      await remove(itemPath(), 200, moderator)
      await get(itemPath(), 404)
      await get(itemPath() + '/image', 404)
      assert.equal((await get('/favorites', 200, nurdos)).length, 0)
    })
    await t.test('Sign out revokes token; expired sessions rejected', async () => {
      await post('/logout', 200, nurdos)
      await get('/me', 401, nurdos)
      const db = new DatabaseSync(dbPath)
      db.prepare('UPDATE sessions SET expires_at = 0 WHERE token = ?').run(alimzhan)
      db.close()
      await get('/me', 401, alimzhan)
    })
  } finally {
    await server.close()
    await rm(directory, { recursive: true, force: true })
    if (previousDomains === undefined) delete process.env.CAMPUS_EMAIL_DOMAINS
    else process.env.CAMPUS_EMAIL_DOMAINS = previousDomains
  }
})
