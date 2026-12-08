import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { books } from './books.js'

const dataFile = fileURLToPath(new URL('../.library-data.json', import.meta.url))
const statuses = ['To read', 'Reading', 'Finished']

function makeUser(email, password, role = 'reader') {
  const salt = randomBytes(16).toString('hex')
  return { email, role, salt, hash: scryptSync(password, salt, 64).toString('hex'), shelf: {} }
}

function loadData() {
  try {
    const data = JSON.parse(readFileSync(dataFile, 'utf8'))
    for (const book of data.books) {
      const original = books.find(({ id }) => id === book.id)
      if (original && !book.readingUrl) book.readingUrl = original.readingUrl
    }
    return data
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return {
      books: structuredClone(books),
      users: [makeUser('reader@example.com', 'library123'), makeUser('admin@example.com', 'library123', 'admin')],
      sessions: {},
    }
  }
}

function saveData(data) {
  writeFileSync(dataFile + '.tmp', JSON.stringify(data, null, 2), { mode: 0o600 })
  renameSync(dataFile + '.tmp', dataFile)
}

function send(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

async function readBody(request) {
  request.setEncoding('utf8')
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 16000) throw new Error('Request body is too large.')
  }
  const value = JSON.parse(body)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid JSON body.')
  return value
}

function publicUser({ email, role }) {
  return { email, role }
}

function handle(data, request, response, path, body) {
  const reply = (status, value) => send(response, status, value)
  const fail = (status, message) => reply(status, { message })
  const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
  const user = token ? data.users.find(({ email }) => email === data.sessions[token]) : undefined
  const method = request.method
  const bookMatch = path.match(/^\/books\/(\d+)$/)
  const book = bookMatch && data.books.find(({ id }) => id === Number(bookMatch[1]))

  if (method === 'GET' && path === '/books') return reply(200, data.books)
  if (method === 'GET' && bookMatch) return book ? reply(200, book) : fail(404, 'Book not found.')

  if (method === 'POST' && ['/login', '/register'].includes(path)) {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const { password } = body
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return fail(400, 'Enter a valid email and a password of 6–128 characters.')
    }
    let account = data.users.find((entry) => entry.email === email)
    if (path === '/register') {
      if (account) return fail(409, 'This email is already registered.')
      account = makeUser(email, password)
      data.users.push(account)
    } else if (!account || !timingSafeEqual(scryptSync(password, account.salt, 64), Buffer.from(account.hash, 'hex'))) {
      return fail(401, 'Incorrect email or password.')
    }
    const sessionToken = randomBytes(32).toString('hex')
    data.sessions[sessionToken] = email
    saveData(data)
    return reply(path === '/register' ? 201 : 200, { token: sessionToken, user: publicUser(account) })
  }

  if (!user) return fail(401, 'Sign in to continue.')
  if (method === 'GET' && path === '/me') return reply(200, publicUser(user))
  if (method === 'GET' && path === '/shelf') return reply(200, user.shelf)
  if (method === 'POST' && path === '/shelf') {
    const { bookId, favorite, status } = body
    if (!data.books.some(({ id }) => id === bookId)) return fail(404, 'Book not found.')
    if (typeof favorite !== 'boolean' || (status !== null && !statuses.includes(status))) {
      return fail(400, 'Invalid shelf entry.')
    }
    if (favorite || status) user.shelf[bookId] = { favorite, status }
    else delete user.shelf[bookId]
    saveData(data)
    return reply(200, user.shelf)
  }
  if (method === 'POST' && path === '/books') {
    if (user.role !== 'admin') return fail(403, 'Only administrators can add books.')
    const fields = ['title', 'author', 'category', 'description']
    const newBook = Object.fromEntries(fields.map((field) => [field, typeof body[field] === 'string' ? body[field].trim() : '']))
    if (fields.some((field) => !newBook[field]) || !Number.isInteger(body.year) || body.year < 1 || body.year > 9999) {
      return fail(400, 'Fill in all book details and enter a valid year.')
    }
    newBook.id = Math.max(...data.books.map(({ id }) => id)) + 1
    newBook.year = body.year
    data.books.push(newBook)
    saveData(data)
    return reply(201, newBook)
  }
  if (method === 'POST' && path === '/logout') {
    delete data.sessions[token]
    saveData(data)
    return reply(200, { signedOut: true })
  }
  return fail(404, 'Endpoint not found.')
}

export function libraryApi() {
  function configure(server) {
    let data = loadData()
    server.middlewares.use('/api', async (request, response) => {
      let body
      if (request.method === 'POST') {
        try {
          body = await readBody(request)
        } catch {
          return send(response, 400, { message: 'Invalid request body.' })
        }
      }
      try {
        handle(data, request, response, new URL(request.url, 'http://localhost').pathname, body)
      } catch (error) {
        console.error(error)
        data = loadData()
        send(response, 500, { message: 'Could not complete the request.' })
      }
    })
  }
  return { name: 'online-library-api', configureServer: configure, configurePreviewServer: configure }
}
