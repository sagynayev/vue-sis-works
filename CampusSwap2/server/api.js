import { randomBytes } from 'node:crypto'
import { openDatabase, passwordHash, validPassword } from './database.js'

const categories = ['Textbooks', 'Electronics', 'Stationery', 'Other']
const conditions = ['Like new', 'Good', 'Fair']
const maxImageBytes = 3 * 1024 * 1024
const sessionSeconds = 7 * 24 * 60 * 60

function allowedDomains() {
  return (process.env.CAMPUS_EMAIL_DOMAINS || 'kbtu.kz')
    .split(',').map(value => value.trim().toLowerCase()).filter(Boolean)
}

function send(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(data))
}

async function readBody(request) {
  request.setEncoding('utf8')
  let text = ''
  for await (const chunk of request) {
    text += chunk
    if (text.length > 4 * 1024 * 1024 + 16000) throw new Error('Request too large')
  }
  const body = JSON.parse(text || '{}')
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid body')
  return body
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function publicUser({ id, name, email, role, membership, created_at }) {
  return { id, name, email, role, membership, createdAt: created_at }
}

function currentUser(db, request) {
  const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
  if (!token) return {}
  const user = db.prepare(`
    SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE token = ? AND expires_at > unixepoch()
  `).get(token)
  return { token, user }
}

const itemSelect = `
  SELECT items.*, owner.name AS owner_name, owner.email AS owner_email,
         reserver.name AS reserver_name, reserver.email AS reserver_email,
         item_images.version AS image_version
  FROM items
  JOIN users AS owner ON owner.id = items.owner_id
  LEFT JOIN users AS reserver ON reserver.id = items.reserved_by
  LEFT JOIN item_images ON item_images.item_id = items.id
`

function publicItem(row, user, favorites) {
  const item = {
    id: row.id, title: row.title, category: row.category, condition: row.condition,
    description: row.description, pickup: row.pickup, status: row.status,
    ownerId: row.owner_id, ownerName: row.owner_name, reservedBy: row.reserved_by,
    imageUrl: row.image_version
      ? '/api/items/' + row.id + '/image?v=' + row.image_version : row.image_path || null,
    hidden: Boolean(row.hidden), createdAt: row.created_at,
    isFavorite: favorites.has(row.id),
  }
  if (user?.id === row.owner_id || user?.role === 'moderator') {
    item.hiddenReason = row.hidden_reason
  }
  if (user?.id === row.reserved_by) {
    item.contact = { name: row.owner_name, email: row.owner_email }
  } else if (user?.id === row.owner_id && row.reserved_by) {
    item.contact = { name: row.reserver_name, email: row.reserver_email }
  }
  return item
}

function findItem(db, id) {
  return db.prepare(itemSelect + ' WHERE items.id = ?').get(id)
}

function canView(row, user) {
  return !row.hidden || user?.id === row.owner_id ||
    user?.id === row.reserved_by || user?.role === 'moderator'
}

function validateListing(body) {
  const title = clean(body.title)
  const description = clean(body.description)
  const pickup = clean(body.pickup)
  const { category, condition } = body
  if (!title || title.length > 100 || !description || description.length > 1000 ||
      !pickup || pickup.length > 100 || !categories.includes(category) || !conditions.includes(condition)) {
    return null
  }
  return { title, category, condition, description, pickup }
}

function parseImage(value) {
  if (typeof value !== 'string') return null
  const match = value.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/)
  if (!match || match[2].length > Math.ceil(maxImageBytes / 3) * 4) return null
  const bytes = Buffer.from(match[2], 'base64')
  if (!bytes.length || bytes.length > maxImageBytes) return null
  const mime = match[1]
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const webp = bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP'
  if (!(mime === 'image/jpeg' && jpeg || mime === 'image/png' && png || mime === 'image/webp' && webp)) return null
  return { mime, bytes }
}

function saveImage(db, id, image) {
  db.prepare(`
    INSERT INTO item_images (item_id, mime, bytes, version) VALUES (?, ?, ?, ?)
    ON CONFLICT(item_id) DO UPDATE SET mime = excluded.mime, bytes = excluded.bytes, version = excluded.version
  `).run(id, image.mime, image.bytes, randomBytes(8).toString('hex'))
}

function transaction(db, action) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = action()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function profileStats(db, id) {
  return db.prepare(`
    SELECT
      (SELECT count(*) FROM items WHERE owner_id = ?) AS listings,
      (SELECT count(*) FROM items WHERE owner_id = ? AND status = 'collected') AS given,
      (SELECT count(*) FROM items WHERE reserved_by = ? AND status = 'collected') AS received,
      (SELECT count(*) FROM favorites WHERE user_id = ?) AS saved,
      (SELECT count(*) FROM items WHERE reserved_by = ? AND status = 'reserved') AS reservations
  `).get(id, id, id, id, id)
}

function moderatorStats(db) {
  return db.prepare(`
    SELECT
      (SELECT count(*) FROM users WHERE role = 'student') AS students,
      (SELECT count(*) FROM users WHERE membership = 'pending') AS pending,
      (SELECT count(*) FROM items WHERE hidden = 0 AND status != 'collected') AS active,
      (SELECT count(*) FROM items WHERE status = 'collected') AS collected,
      (SELECT count(*) FROM items WHERE hidden = 1) AS hidden,
      (SELECT count(*) FROM reports WHERE status = 'open') AS reports
  `).get()
}

function handle(db, request, response, path, body) {
  const method = request.method
  const reply = (status, value) => send(response, status, value)
  const fail = (status, message) => reply(status, { message })
  const { token, user } = currentUser(db, request)
  const favoriteIds = new Set(user
    ? db.prepare('SELECT item_id FROM favorites WHERE user_id = ?').all(user.id).map(row => row.item_id) : [])
  const itemData = row => publicItem(row, user, favoriteIds)
  const verified = user?.membership === 'verified' || user?.role === 'moderator'

  if (method === 'GET' && path === '/config') {
    return reply(200, { emailDomains: allowedDomains() })
  }

  if (method === 'POST' && (path === '/login' || path === '/register')) {
    const email = clean(body.email).toLowerCase()
    const { password } = body
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return fail(400, 'Enter a valid email and a password of 6 to 128 characters.')
    }
    let account = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
    if (path === '/register') {
      const name = clean(body.name)
      if (!name || name.length > 60) return fail(400, 'Enter your name (up to 60 characters).')
      if (!allowedDomains().includes(email.split('@')[1])) {
        return fail(400, 'Use a university email: ' + allowedDomains().map(domain => '@' + domain).join(', ') + '.')
      }
      if (account) return fail(409, 'This email is already registered.')
      const { salt, hash } = passwordHash(password)
      const result = db.prepare(`
        INSERT INTO users (name, email, salt, hash, role, membership, created_at)
        VALUES (?, ?, ?, ?, 'student', 'pending', datetime('now'))
      `).run(name, email, salt, hash)
      account = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid))
    } else if (!account || !validPassword(password, account)) {
      return fail(401, 'Incorrect email or password.')
    }
    const session = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM sessions WHERE expires_at <= unixepoch()').run()
    db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
      session, account.id, Math.floor(Date.now() / 1000) + sessionSeconds,
    )
    return reply(path === '/register' ? 201 : 200, { token: session, user: publicUser(account) })
  }

  if (method === 'GET' && path === '/items') {
    const rows = db.prepare(itemSelect + " WHERE hidden = 0 AND status != 'collected' ORDER BY items.id DESC").all()
    return reply(200, rows.map(itemData))
  }

  const match = path.match(/^\/items\/(\d+)(?:\/(reservation|complete|favorite|image|report))?$/)
  if (method === 'GET' && match && (!match[2] || match[2] === 'image')) {
    const row = findItem(db, Number(match[1]))
    if (!row || !canView(row, user)) return fail(404, 'Listing not found.')
    if (!match[2]) return reply(200, itemData(row))
    const photo = db.prepare('SELECT mime, bytes FROM item_images WHERE item_id = ?').get(row.id)
    if (!photo) return fail(404, 'Photo not found.')
    response.writeHead(200, {
      'Content-Type': photo.mime,
      'Content-Length': photo.bytes.length,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    return response.end(photo.bytes)
  }

  if (!user) return fail(401, 'Sign in to continue.')

  if (method === 'GET' && path === '/me') return reply(200, publicUser(user))
  if (method === 'POST' && path === '/logout') {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return reply(200, { signedOut: true })
  }
  if (method === 'GET' && path === '/profile') {
    return reply(200, { user: publicUser(user), stats: profileStats(db, user.id) })
  }
  if (method === 'PATCH' && path === '/profile') {
    const name = clean(body.name)
    if (!name || name.length > 60) return fail(400, 'Enter a name of up to 60 characters.')
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, user.id)
    return reply(200, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)))
  }
  if (method === 'GET' && path === '/my-items') {
    return reply(200, db.prepare(itemSelect + ' WHERE owner_id = ? ORDER BY items.id DESC').all(user.id).map(itemData))
  }
  if (method === 'GET' && path === '/my-reservations') {
    return reply(200, db.prepare(itemSelect + ' WHERE reserved_by = ? ORDER BY items.id DESC').all(user.id).map(itemData))
  }
  if (method === 'GET' && path === '/favorites') {
    const rows = db.prepare(itemSelect + `
      JOIN favorites ON favorites.item_id = items.id
      WHERE favorites.user_id = ? AND items.hidden = 0
      ORDER BY favorites.created_at DESC, items.id DESC
    `).all(user.id)
    return reply(200, rows.map(itemData))
  }

  if (path.startsWith('/moderation')) {
    if (user.role !== 'moderator') return fail(403, 'Moderator access required.')
    if (method === 'GET' && path === '/moderation') {
      return reply(200, db.prepare(itemSelect + ' ORDER BY items.id DESC').all().map(itemData))
    }
    if (method === 'GET' && path === '/moderation/stats') return reply(200, moderatorStats(db))
    if (method === 'GET' && path === '/moderation/users') {
      return reply(200, db.prepare("SELECT * FROM users WHERE role = 'student' ORDER BY id DESC").all().map(publicUser))
    }
    if (method === 'GET' && path === '/moderation/reports') {
      return reply(200, db.prepare(`
        SELECT reports.id, reports.item_id AS itemId, items.title,
               users.name AS reporterName, reports.reason, reports.status,
               reports.created_at AS createdAt
        FROM reports JOIN items ON items.id = reports.item_id
        JOIN users ON users.id = reports.reporter_id
        ORDER BY (reports.status = 'open') DESC, reports.id DESC
      `).all())
    }
    const member = path.match(/^\/moderation\/users\/(\d+)\/membership$/)
    if (method === 'POST' && member) {
      if (!['verified', 'rejected'].includes(body.status)) return fail(400, 'Choose approve or reject.')
      const result = db.prepare("UPDATE users SET membership = ? WHERE id = ? AND role = 'student'")
        .run(body.status, Number(member[1]))
      if (!result.changes) return fail(404, 'Student not found.')
      return reply(200, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(Number(member[1]))))
    }
    const visibility = path.match(/^\/moderation\/items\/(\d+)\/visibility$/)
    if (method === 'POST' && visibility) {
      const id = Number(visibility[1])
      const reason = clean(body.reason)
      if (typeof body.hidden !== 'boolean' || (body.hidden && (!reason || reason.length > 250))) {
        return fail(400, 'Enter a reason of up to 250 characters to hide a listing.')
      }
      const result = db.prepare('UPDATE items SET hidden = ?, hidden_reason = ? WHERE id = ?')
        .run(Number(body.hidden), body.hidden ? reason : null, id)
      if (!result.changes) return fail(404, 'Listing not found.')
      return reply(200, itemData(findItem(db, id)))
    }
    const report = path.match(/^\/moderation\/reports\/(\d+)\/resolve$/)
    if (method === 'POST' && report) {
      const result = db.prepare("UPDATE reports SET status = 'resolved' WHERE id = ? AND status = 'open'").run(Number(report[1]))
      if (!result.changes) return fail(404, 'Open report not found.')
      return reply(200, { resolved: true })
    }
    return fail(404, 'Endpoint not found.')
  }

  if (method === 'POST' && path === '/items') {
    if (!verified) return fail(403, 'Your university membership must be approved first.')
    const listing = validateListing(body)
    if (!listing) return fail(400, 'Fill in all listing details and select a valid category and condition.')
    const photo = parseImage(body.image)
    if (!photo) return fail(400, 'Upload a JPEG, PNG or WebP photo up to 3 MB.')
    const id = transaction(db, () => {
      const result = db.prepare(`
        INSERT INTO items (owner_id, title, category, condition, description, pickup, created_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      `).run(user.id, listing.title, listing.category, listing.condition, listing.description, listing.pickup)
      const id = Number(result.lastInsertRowid)
      saveImage(db, id, photo)
      return id
    })
    return reply(201, itemData(findItem(db, id)))
  }

  if (!match) return fail(404, 'Endpoint not found.')
  const id = Number(match[1])
  const action = match[2]
  const item = findItem(db, id)
  if (!item || !canView(item, user)) return fail(404, 'Listing not found.')

  if (method === 'PATCH' && !action) {
    if (item.owner_id !== user.id) return fail(403, 'Only the owner can edit this listing.')
    if (!verified) return fail(403, 'Your university membership must be approved first.')
    if (item.status !== 'available' || item.hidden) return fail(409, 'Only visible, available listings can be edited.')
    const listing = validateListing(body)
    if (!listing) return fail(400, 'Fill in all listing details and select a valid category and condition.')
    const photo = body.image ? parseImage(body.image) : null
    if (body.image && !photo) return fail(400, 'Upload a JPEG, PNG or WebP photo up to 3 MB.')
    if (!photo && !item.image_path && !item.image_version) return fail(400, 'Upload a listing photo.')
    transaction(db, () => {
      db.prepare(`
        UPDATE items SET title = ?, category = ?, condition = ?, description = ?, pickup = ?
        WHERE id = ?
      `).run(listing.title, listing.category, listing.condition, listing.description, listing.pickup, id)
      if (photo) saveImage(db, id, photo)
    })
    return reply(200, itemData(findItem(db, id)))
  }

  if (method === 'POST' && action === 'favorite') {
    if (item.hidden || item.status === 'collected') return fail(409, 'This listing is no longer active.')
    db.prepare('INSERT OR IGNORE INTO favorites (user_id, item_id) VALUES (?, ?)').run(user.id, id)
    favoriteIds.add(id)
    return reply(200, itemData(item))
  }
  if (method === 'DELETE' && action === 'favorite') {
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND item_id = ?').run(user.id, id)
    favoriteIds.delete(id)
    return reply(200, itemData(item))
  }

  if (method === 'POST' && action === 'report') {
    if (!verified) return fail(403, 'Your university membership must be approved first.')
    if (item.owner_id === user.id) return fail(403, 'You cannot report your own listing.')
    const reason = clean(body.reason)
    if (!reason || reason.length > 250) return fail(400, 'Enter a report reason of up to 250 characters.')
    const result = db.prepare('INSERT OR IGNORE INTO reports (item_id, reporter_id, reason) VALUES (?, ?, ?)')
      .run(id, user.id, reason)
    if (!result.changes) return fail(409, 'You already have an open report for this listing.')
    return reply(201, { reported: true })
  }

  if (method === 'POST' && action === 'reservation') {
    if (!verified) return fail(403, 'Your university membership must be approved first.')
    if (item.hidden) return fail(409, 'This listing is hidden.')
    if (item.owner_id === user.id) return fail(403, 'You cannot reserve your own item.')
    const result = db.prepare(
      "UPDATE items SET status = 'reserved', reserved_by = ? WHERE id = ? AND status = 'available' AND hidden = 0",
    ).run(user.id, id)
    if (!result.changes) return fail(409, 'This item is no longer available.')
    return reply(200, itemData(findItem(db, id)))
  }
  if (method === 'DELETE' && action === 'reservation') {
    if (item.reserved_by !== user.id) return fail(403, 'You can only cancel your own reservation.')
    const result = db.prepare(
      "UPDATE items SET status = 'available', reserved_by = NULL WHERE id = ? AND status = 'reserved' AND reserved_by = ?",
    ).run(id, user.id)
    if (!result.changes) return fail(409, 'This reservation has already been completed.')
    return reply(200, itemData(findItem(db, id)))
  }
  if (method === 'POST' && action === 'complete') {
    if (item.owner_id !== user.id) return fail(403, 'Only the owner can confirm a handover.')
    const result = db.prepare(
      "UPDATE items SET status = 'collected' WHERE id = ? AND status = 'reserved' AND owner_id = ?",
    ).run(id, user.id)
    if (!result.changes) return fail(409, 'The item must be reserved first.')
    return reply(200, itemData(findItem(db, id)))
  }
  if (method === 'DELETE' && !action) {
    if (item.owner_id !== user.id && user.role !== 'moderator') return fail(403, 'Only the owner or a moderator can remove this listing.')
    db.prepare('DELETE FROM items WHERE id = ?').run(id)
    return reply(200, { id })
  }

  return fail(404, 'Endpoint not found.')
}

export function campusApi(options = {}) {
  function configure(server) {
    const db = openDatabase(options.dbPath)
    server.httpServer?.once('close', () => db.close())
    server.middlewares.use('/api', async (request, response) => {
      let body = {}
      if (['POST', 'PATCH', 'PUT'].includes(request.method)) {
        try {
          body = await readBody(request)
        } catch {
          return send(response, 400, { message: 'Invalid or oversized request body.' })
        }
      }
      try {
        const path = new URL(request.url, 'http://localhost').pathname
        handle(db, request, response, path, body)
      } catch (error) {
        console.error(error)
        if (!response.headersSent) send(response, 500, { message: 'Could not complete the request.' })
        else response.end()
      }
    })
  }
  return { name: 'campus-swap-api', configureServer: configure, configurePreviewServer: configure }
}
