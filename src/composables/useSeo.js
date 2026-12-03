const SITE_NAME = 'M & D | 品牌選物'
const DEFAULT_DESCRIPTION =
  'M & D 品牌選物｜嚴選正韓設計服飾、質感配件與日常穿搭單品，提供快速超商取貨、LINE Pay 線上付款與會員專屬 VIP 紅利回饋。'

const upsertMeta = (attrName, attrValue, content) => {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const upsertCanonical = (href) => {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

const updateJsonLd = (schema) => {
  if (typeof document === 'undefined') return
  const existing = document.getElementById('md-seo-jsonld')
  if (!schema) {
    if (existing) existing.remove()
    return
  }
  const scriptEl = existing || document.createElement('script')
  scriptEl.id = 'md-seo-jsonld'
  scriptEl.type = 'application/ld+json'
  scriptEl.textContent = JSON.stringify(schema)
  if (!existing) {
    document.head.appendChild(scriptEl)
  }
}

export function updatePageSeo({
  title = SITE_NAME,
  description = DEFAULT_DESCRIPTION,
  canonicalPath,
  image = '/logo.jpg',
  type = 'website',
  noindex = false,
  jsonLd = null
} = {}) {
  if (typeof document === 'undefined') return

  const origin = window.location.origin
  const fullCanonical = canonicalPath
    ? `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
    : `${origin}${window.location.pathname}${window.location.search}`

  const resolvedImage =
    image && (image.startsWith('http://') || image.startsWith('https://'))
      ? image
      : `${origin}${image?.startsWith('/') ? image : `/${image || 'logo.jpg'}`}`

  const cleanDesc = String(description || DEFAULT_DESCRIPTION)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)

  document.title = title
  upsertMeta('name', 'description', cleanDesc)
  upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
  upsertMeta('property', 'og:type', type)
  upsertMeta('property', 'og:title', title)
  upsertMeta('property', 'og:description', cleanDesc)
  upsertMeta('property', 'og:url', fullCanonical)
  upsertMeta('property', 'og:image', resolvedImage)
  upsertCanonical(fullCanonical)
  updateJsonLd(jsonLd)
}