import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') }
}

export function validPassword(password, user) {
  return timingSafeEqual(
    scryptSync(password, user.salt, 64),
    Buffer.from(user.hash, 'hex'),
  )
}

function addColumn(db, table, column, definition) {
  const columns = db.prepare('PRAGMA table_info(' + table + ')').all()
  if (!columns.some(entry => entry.name === column)) {
    db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' ' + definition)
  }
}

const businessBook = [
  'The Business School – Robert Kiyosaki', 'Textbooks', 'Good',
  'Second edition in English. Finished reading it and can pass it on.',
  'Library entrance', '/images/business-school.webp',
]

const calculusDescription = 'Calculus by Leandro Luiz. Used last semester, with a few notes in pencil.'
const calculatorTitle = 'Engineering calculator CROMEX CX-401BK'
const calculatorDescription = 'Working scientific calculator, model CX-401BK. Includes the protective cover.'

function seed(db) {
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, salt, hash, role, membership, created_at)
    VALUES (?, ?, ?, ?, ?, 'verified', datetime('now'))
  `)
  const demoUsers = [
    ['Alimzhan', 'alimzhan@kbtu.kz', 'student'],
    ['Nurdos', 'nurdos@kbtu.kz', 'student'],
    ['Moderator', 'moderator@example.com', 'moderator'],
  ]
  const users = demoUsers.map(([name, email, role]) => {
    const { salt, hash } = passwordHash('campus123')
    return Number(insertUser.run(name, email, salt, hash, role).lastInsertRowid)
  })

  const insertItem = db.prepare(`
    INSERT INTO items
      (owner_id, title, category, condition, description, pickup, image_path, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `)
  const examples = [
    [users[0], 'Calculus textbook', 'Textbooks', 'Good', calculusDescription, 'Library entrance', '/images/calculus.webp'],
    [users[1], calculatorTitle, 'Electronics', 'Good', calculatorDescription, 'Main building lobby', '/images/calculator.webp'],
    [users[0], 'A4 notebooks', 'Stationery', 'Like new', 'Three unused notebooks for the next semester.', 'Library entrance', '/images/notebooks.webp'],
    [users[1], 'English grammar book', 'Textbooks', 'Fair', 'Used textbook with a few highlighted exercises.', 'Main building lobby', '/images/english.webp'],
    [users[0], 'Geometry set', 'Stationery', 'Good', 'Compass, ruler and two set squares.', 'Student lounge', '/images/geometry.webp'],
    [users[1], 'Canvas pencil case', 'Stationery', 'Like new', 'A simple pencil case with two spare pens.', 'Student lounge', '/images/pencil-case.webp'],
    [users[0], ...businessBook],
  ]
  for (const item of examples) insertItem.run(...item)
}

// Update the original demo catalog once, including databases created before this release.
function updateDemoCatalog(db) {
  if (db.prepare('PRAGMA user_version').get().user_version >= 1) return

  db.prepare(`
    UPDATE items SET description = ?
    WHERE image_path = '/images/calculus.webp' AND title = 'Calculus textbook'
      AND description = 'Used last semester. Some pages have notes in pencil.'
      AND owner_id = (SELECT id FROM users WHERE email = 'alex@example.com')
      AND NOT EXISTS (SELECT 1 FROM item_images WHERE item_id = items.id)
  `).run(calculusDescription)

  db.prepare(`
    UPDATE items SET title = ?, description = ?
    WHERE image_path = '/images/calculator.webp' AND title = 'Scientific calculator'
      AND description = 'Works perfectly. Includes the protective cover.'
      AND owner_id = (SELECT id FROM users WHERE email = 'dana@example.com')
      AND NOT EXISTS (SELECT 1 FROM item_images WHERE item_id = items.id)
  `).run(calculatorTitle, calculatorDescription)

  db.prepare(`
    INSERT INTO items
      (owner_id, title, category, condition, description, pickup, image_path, created_at)
    SELECT id, ?, ?, ?, ?, ?, ?, datetime('now') FROM users
    WHERE email = 'alex@example.com'
      AND NOT EXISTS (SELECT 1 FROM items WHERE image_path = '/images/business-school.webp')
  `).run(...businessBook)
  db.exec('PRAGMA user_version = 1')
}

// Keep the original student IDs so listings and reservations stay linked to their owners.
function updateDemoAccounts(db) {
  if (db.prepare('PRAGMA user_version').get().user_version >= 3) return

  const rename = db.prepare(`
    UPDATE users SET name = ?, email = ?
    WHERE email = ? AND role = 'student'
      AND NOT EXISTS (SELECT 1 FROM users WHERE email = ?)
  `)
  rename.run('Alimzhan', 'alimzhan@kbtu.kz', 'alex@example.com', 'alimzhan@kbtu.kz')
  rename.run('Alimzhan', 'alimzhan@kbtu.kz', 'sagynayev1@gmail.com', 'alimzhan@kbtu.kz')
  rename.run('Nurdos', 'nurdos@kbtu.kz', 'dana@example.com', 'nurdos@kbtu.kz')
  rename.run('Nurdos', 'nurdos@kbtu.kz', 'kanalbekovnurdos@gmail.com', 'nurdos@kbtu.kz')
  db.exec('PRAGMA user_version = 3')
}

export function openDatabase(path = process.env.CAMPUS_DB_PATH || resolve('data/campus-swap.sqlite')) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'moderator')),
      membership TEXT NOT NULL DEFAULT 'pending' CHECK(membership IN ('pending', 'verified', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      condition TEXT NOT NULL,
      description TEXT NOT NULL,
      pickup TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'reserved', 'collected')),
      reserved_by INTEGER REFERENCES users(id),
      image_path TEXT,
      hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0, 1)),
      hidden_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK((status = 'available' AND reserved_by IS NULL)
         OR (status IN ('reserved', 'collected') AND reserved_by IS NOT NULL)),
      CHECK(owner_id != reserved_by)
    );
  `)

  // Add new fields if an existing Campus Swap database is opened.
  addColumn(db, 'users', 'membership', "TEXT NOT NULL DEFAULT 'verified'")
  addColumn(db, 'users', 'created_at', 'TEXT')
  addColumn(db, 'sessions', 'expires_at', 'INTEGER NOT NULL DEFAULT 0')
  addColumn(db, 'items', 'image_path', 'TEXT')
  addColumn(db, 'items', 'hidden', 'INTEGER NOT NULL DEFAULT 0')
  addColumn(db, 'items', 'hidden_reason', 'TEXT')
  addColumn(db, 'items', 'created_at', 'TEXT')

  db.exec(`
    UPDATE users SET created_at = datetime('now') WHERE created_at IS NULL;
    UPDATE items SET created_at = datetime('now') WHERE created_at IS NULL;
    DELETE FROM sessions WHERE expires_at <= unixepoch();
    CREATE TABLE IF NOT EXISTS item_images (
      item_id INTEGER PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
      mime TEXT NOT NULL,
      bytes BLOB NOT NULL,
      version TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_open_report
      ON reports(item_id, reporter_id) WHERE status = 'open';
    CREATE INDEX IF NOT EXISTS items_owner_idx ON items(owner_id);
    CREATE INDEX IF NOT EXISTS items_reservation_idx ON items(reserved_by);
    CREATE INDEX IF NOT EXISTS reports_status_idx ON reports(status);
  `)

  db.exec('BEGIN IMMEDIATE')
  try {
    if (!db.prepare('SELECT id FROM users LIMIT 1').get()) seed(db)
    updateDemoCatalog(db)
    updateDemoAccounts(db)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    db.close()
    throw error
  }
  return db
}
