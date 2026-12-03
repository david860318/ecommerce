import { query } from './_lib/db.js'

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).send('Method Not Allowed')
  }

  try {
    const proto = req.headers['x-forwarded-proto'] || 'https'
    const host = req.headers.host || 'localhost:3000'
    const baseUrl = `${proto}://${host}`

    const { rows } = await query(
      `SELECT id, category
       FROM products
       WHERE is_published = TRUE
       ORDER BY id DESC`
    )

    const urls = [
      { loc: `${baseUrl}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/category`, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/policy`, changefreq: 'monthly', priority: '0.4' }
    ]

    const categories = new Set()
    for (const row of rows) {
      if (row.category) {
        categories.add(row.category)
      }
    }

    for (const cat of categories) {
      urls.push({
        loc: `${baseUrl}/category?cat=${encodeURIComponent(cat)}`,
        changefreq: 'daily',
        priority: '0.8'
      })
    }

    for (const row of rows) {
      urls.push({
        loc: `${baseUrl}/product/${row.id}`,
        changefreq: 'weekly',
        priority: '0.8'
      })
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
      ),
      '</urlset>'
    ].join('\n')

    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).send(xml)
  } catch (err) {
    console.error('[api/sitemap] error:', err)
    return res.status(500).send('Failed to generate sitemap')
  }
}