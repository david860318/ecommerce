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


export async function ensurePointTransactionsTable(executor = pool) {
  await executor.query(`
    CREATE TABLE IF NOT EXISTS point_transactions (
      id SERIAL PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      order_id VARCHAR(64) DEFAULT NULL,
      points INTEGER NOT NULL,
      remaining_points INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `)
  await executor.query(`
    CREATE INDEX IF NOT EXISTS idx_point_tx_user_exp
    ON point_transactions (user_id, expires_at)
  `)
}

export async function grantUserPoints(executor, { userId, orderId = null, points }) {
  const pts = Math.max(0, Math.floor(Number(points || 0)))
  if (!userId || pts <= 0) return
  await ensurePointTransactionsTable(executor)
  await executor.query(
    `INSERT INTO point_transactions (user_id, order_id, points, remaining_points, expires_at)
     VALUES ($1, $2, $3, $3, NOW() + INTERVAL '1 year')`,
    [userId, orderId, pts]
  )
}

export async function consumeUserPoints(executor, { userId, points }) {
  let toDeduct = Math.max(0, Math.floor(Number(points || 0)))
  if (!userId || toDeduct <= 0) return
  await ensurePointTransactionsTable(executor)

  const { rows } = await executor.query(
    `SELECT id, remaining_points
     FROM point_transactions
     WHERE user_id = $1 AND remaining_points > 0 AND expires_at > NOW()
     ORDER BY expires_at ASC, id ASC
     FOR UPDATE`,
    [userId]
  )

  for (const row of rows) {
    if (toDeduct <= 0) break
    const avail = Number(row.remaining_points || 0)
    const take = Math.min(avail, toDeduct)
    await executor.query(
      `UPDATE point_transactions SET remaining_points = remaining_points - $2 WHERE id = $1`,
      [row.id, take]
    )
    toDeduct -= take
  }
}

export async function syncAndGetUserPointsSummary(executor, userId, fallbackUserPoints = 0) {
  if (!userId) {
    return { activePoints: 0, expiringPointsInMonth: 0, nearestExpiryDate: '' }
  }
  await ensurePointTransactionsTable(executor)

  const countRes = await executor.query(
    `SELECT COUNT(*)::int AS cnt FROM point_transactions WHERE user_id = $1`,
    [userId]
  )
  const legacyPts = Math.max(0, Math.floor(Number(fallbackUserPoints || 0)))
  if ((countRes.rows[0]?.cnt || 0) === 0 && legacyPts > 0) {
    await executor.query(
      `INSERT INTO point_transactions (user_id, order_id, points, remaining_points, expires_at)
       VALUES ($1, 'LEGACY_INIT', $2, $2, NOW() + INTERVAL '1 year')`,
      [userId, legacyPts]
    )
  }

  // 將已過期點數歸零
  await executor.query(
    `UPDATE point_transactions
     SET remaining_points = 0
     WHERE user_id = $1 AND remaining_points > 0 AND expires_at <= NOW()`,
    [userId]
  )

  const sumRes = await executor.query(
    `SELECT
       COALESCE(SUM(remaining_points) FILTER (WHERE expires_at > NOW()), 0)::int AS active_points,
       COALESCE(SUM(remaining_points) FILTER (WHERE expires_at > NOW() AND expires_at <= NOW() + INTERVAL '1 month'), 0)::int AS expiring_soon_points,
       MIN(expires_at) FILTER (WHERE expires_at > NOW() AND expires_at <= NOW() + INTERVAL '1 month') AS nearest_expiry_at
     FROM point_transactions
     WHERE user_id = $1 AND remaining_points > 0`,
    [userId]
  )

  const row = sumRes.rows[0] || {}
  const activePoints = Number(row.active_points || 0)
  const expiringPointsInMonth = Number(row.expiring_soon_points || 0)
  const nearestExpiryDate = row.nearest_expiry_at
    ? new Date(row.nearest_expiry_at).toISOString().slice(0, 10)
    : ''

  if (activePoints !== legacyPts) {
    await executor.query(`UPDATE users SET points = $2 WHERE id = $1`, [userId, activePoints])
  }

  return { activePoints, expiringPointsInMonth, nearestExpiryDate }
}

export function getCleanLinePaySite() {
  const raw = (process.env.LINE_PAY_SITE || 'https://sandbox-api-pay.line.me').trim()
  const match = raw.match(/https?:\/\/[a-zA-Z0-9.-]+/)
  return match ? match[0] : 'https://sandbox-api-pay.line.me'
}


export async function ensureVipTierColumns(executor = pool) {
  try {
    await executor.query(`
      ALTER TABLE vip_tiers
      ADD COLUMN IF NOT EXISTS maintain_spend INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS validity_months INTEGER NOT NULL DEFAULT 12
    `)
    await executor.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS cycle_spent INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS vip_tier_started_at TIMESTAMPTZ DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS vip_tier_expires_at TIMESTAMPTZ DEFAULT NULL
    `)
  } catch (err) {
    console.warn('[db] ensureVipTierColumns skipped:', err.message)
  }
}

export function addMonthsToDate(date, months) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + Math.max(1, Number(months || 12)))
  return d
}

export async function syncUserVipTierCycle(executor, userId) {
  await ensureVipTierColumns(executor)
  if (!userId) {
    return { vipTierId: 'GENERAL', cycleSpent: 0, vipTierStartedAt: null, vipTierExpiresAt: null }
  }

  const [userRes, tiersRes] = await Promise.all([
    executor.query(
      `SELECT id, vip_tier_id, total_spent, cycle_spent, vip_tier_started_at, vip_tier_expires_at
       FROM users WHERE id = $1 LIMIT 1`,
      [userId]
    ),
    executor.query(`SELECT * FROM vip_tiers ORDER BY min_spend ASC`)
  ])

  const u = userRes.rows[0]
  const tiers = tiersRes.rows
  if (!u || tiers.length === 0) {
    return { vipTierId: u?.vip_tier_id || 'GENERAL', cycleSpent: Number(u?.cycle_spent || 0), vipTierStartedAt: null, vipTierExpiresAt: null }
  }

  let currentIdx = tiers.findIndex(t => t.id === u.vip_tier_id)
  if (currentIdx < 0) currentIdx = 0

  let cycleSpent = Math.max(0, Number(u.cycle_spent || 0))
  let startedAt = u.vip_tier_started_at ? new Date(u.vip_tier_started_at) : null
  let expiresAt = u.vip_tier_expires_at ? new Date(u.vip_tier_expires_at) : null
  let dirty = false
  const now = new Date()

  // 既有 VIP 會員若尚未記錄效期，補齊起始日與 1 年效期
  if (currentIdx > 0 && !expiresAt) {
    const months = Math.max(1, Number(tiers[currentIdx].validity_months || 12))
    startedAt = startedAt || now
    expiresAt = addMonthsToDate(startedAt, months)
    dirty = true
  }

  // 基礎一般會員若無維持門檻則不設到期日
  if (currentIdx === 0 && Number(tiers[0].maintain_spend || 0) === 0 && expiresAt) {
    startedAt = null
    expiresAt = null
    dirty = true
  }

  // 檢查是否已過期：已達維持門檻則續會並歸零週期消費；未達標則只降一階並歸零週期消費
  while (currentIdx > 0 && expiresAt && expiresAt.getTime() <= now.getTime()) {
    const tier = tiers[currentIdx]
    const maintainSpend = Math.max(0, Number(tier.maintain_spend || 0))
    const validityMonths = Math.max(1, Number(tier.validity_months || 12))

    if (cycleSpent >= maintainSpend) {
      startedAt = new Date(expiresAt)
      expiresAt = addMonthsToDate(expiresAt, validityMonths)
      cycleSpent = 0
    } else {
      currentIdx = Math.max(0, currentIdx - 1)
      cycleSpent = 0
      if (currentIdx === 0 && Number(tiers[0].maintain_spend || 0) === 0) {
        startedAt = null
        expiresAt = null
      } else {
        const downMonths = Math.max(1, Number(tiers[currentIdx].validity_months || 12))
        startedAt = new Date(expiresAt)
        expiresAt = addMonthsToDate(expiresAt, downMonths)
      }
    }
    dirty = true
  }

  const nextTierId = tiers[currentIdx].id
  if (dirty) {
    await executor.query(
      `UPDATE users
       SET vip_tier_id = $2,
           cycle_spent = $3,
           vip_tier_started_at = $4,
           vip_tier_expires_at = $5
       WHERE id = $1`,
      [userId, nextTierId, cycleSpent, startedAt, expiresAt]
    )
  }

  return {
    vipTierId: nextTierId,
    cycleSpent,
    vipTierStartedAt: startedAt,
    vipTierExpiresAt: expiresAt
  }
}