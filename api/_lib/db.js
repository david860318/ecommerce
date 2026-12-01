import pg from 'pg'
import jwt from 'jsonwebtoken'

const { Pool } = pg
const globalForPg = globalThis

export const pool =
  globalForPg.__mdPgPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('localhost')
      ? false
      : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 20000,
    keepAlive: true
  })

const JWT_SECRET = process.env.JWT_SECRET || 'md-select-dev-secret-change-in-prod'
const SESSION_TTL = '15m'

export const query = (text, params = []) => pool.query(text, params)

export async function withTransaction(callback) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: SESSION_TTL }
  )
}

export function verifyAuth(req) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!token) return null
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch {
    return null
  }
}

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || '127.0.0.1'
}

export async function writeAuditLog(executor, { operator = '系統自動', ip = '127.0.0.1', action, detail }) {
  const id = 'AUD-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 100)
  await executor.query(
    `INSERT INTO audit_logs (id, operator, ip, action, detail)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, operator, ip, action, detail]
  )
}

export async function ensureStoreSettingsTable(executor = pool) {
  await executor.query(`
    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      free_shipping_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      free_shipping_threshold INTEGER NOT NULL DEFAULT 1500,
      points_max_discount_percent INTEGER NOT NULL DEFAULT 50,
      points_eligible_categories JSONB DEFAULT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `)
  await executor.query(`
    INSERT INTO store_settings (id, free_shipping_enabled, free_shipping_threshold, points_max_discount_percent, points_eligible_categories)
    VALUES (1, TRUE, 1500, 50, NULL)
    ON CONFLICT (id) DO NOTHING
  `)
}

export async function getStoreSettings(executor = pool) {
  await ensureStoreSettingsTable(executor)
  const { rows } = await executor.query(`SELECT * FROM store_settings WHERE id = 1 LIMIT 1`)
  const row = rows[0] || {}
  return {
    freeShippingEnabled: row.free_shipping_enabled !== false,
    freeShippingThreshold: Number(row.free_shipping_threshold ?? 1500),
    pointsMaxDiscountPercent: Number(row.points_max_discount_percent ?? 50),
    pointsEligibleCategories: Array.isArray(row.points_eligible_categories)
      ? row.points_eligible_categories
      : null
  }
}

export async function ensureProductsSeasonColumn(executor = pool) {
  try {
    await executor.query(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS season_type VARCHAR(30) DEFAULT 'NEW',
      ADD COLUMN IF NOT EXISTS original_price INTEGER DEFAULT NULL
    `)
  } catch (err) {
    console.warn('[db] ensureProductsSeasonColumn skipped:', err.message)
  }
}

export function getCleanLinePaySite() {
  const raw = (process.env.LINE_PAY_SITE || 'https://sandbox-api-pay.line.me').trim()
  const match = raw.match(/https?:\/\/[a-zA-Z0-9.-]+/)
  return match ? match[0] : 'https://sandbox-api-pay.line.me'
}