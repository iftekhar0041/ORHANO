// Server-render homepage SEO metadata for crawlers and normal visitors.
// Reads the existing admin-only platform_settings row; no schema or RLS changes.
const fs = require('fs');
const path = require('path');

const SITE_URL = String(process.env.ORHANO_SITE_URL || '').trim().replace(/\\/+$/, '');
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim().replace(/\\/+$/, '');

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function setMeta(html, attr, key, value) {
  const tag = '<meta ' + attr + '="' + key + '" content="' + esc(value) + '">';
  const re = new RegExp('<meta\\b(?=[^>]*' + attr + '="' + key + '")[^>]*>', 'i');
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', tag + '\n</head>');
}

module.exports = async function handler(req, res) {
  let html;
  try {
    html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  } catch (error) {
    console.error('[ORHANO homepage SEO] index read failed:', error.message);
    res.statusCode = 500;
    return res.end('Storefront unavailable');
  }

  try {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey || !SUPABASE_URL || !SITE_URL) throw new Error('SEO environment configuration is incomplete');

    const endpoint = new URL(SUPABASE_URL + '/rest/v1/platform_settings');
    endpoint.searchParams.set('select', 'value');
    endpoint.searchParams.set('key', 'eq.seo_management_config');
    endpoint.searchParams.set('limit', '1');

    const response = await fetch(endpoint, {
      headers: {
        apikey: serviceKey,
        Authorization: 'Bearer ' + serviceKey
      }
    });
    if (!response.ok) throw new Error('SEO settings lookup failed: ' + response.status);
    const rows = await response.json();
    const raw = Array.isArray(rows) && rows[0] ? rows[0].value : null;
    const config = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});

    const title = String(config.title || 'ORHANO Seller Centre | Bangladesh Marketplace').trim();
    const description = String(config.description || 'Shop products from trusted sellers across Bangladesh at ORHANO Seller Centre. Discover products, compare prices and enjoy convenient online shopping.').trim().slice(0, 300);
    const siteName = String(config.siteName || 'ORHANO Seller Centre').trim();
    const canonical = String(config.canonical || SITE_URL + '/').trim();
    const robots = String(config.robots || 'index,follow,max-image-preview:large').trim();
    const image = String(config.image || SITE_URL + '/orhano-original-logo.webp').trim();

    html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + esc(title) + '</title>');
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'name', 'robots', robots);
    html = setMeta(html, 'name', 'googlebot', robots);
    html = setMeta(html, 'property', 'og:type', 'website');
    html = setMeta(html, 'property', 'og:site_name', siteName);
    html = setMeta(html, 'property', 'og:title', title);
    html = setMeta(html, 'property', 'og:description', description);
    html = setMeta(html, 'property', 'og:url', canonical);
    html = setMeta(html, 'property', 'og:image', image);
    html = setMeta(html, 'name', 'twitter:card', 'summary_large_image');
    html = setMeta(html, 'name', 'twitter:title', title);
    html = setMeta(html, 'name', 'twitter:description', description);
    html = setMeta(html, 'name', 'twitter:image', image);

    const canonicalTag = '<link rel="canonical" href="' + esc(canonical) + '">';
    if (/<link\b[^>]*rel=["']canonical["'][^>]*>/i.test(html)) {
      html = html.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/i, canonicalTag);
    } else {
      html = html.replace('</head>', canonicalTag + '\n</head>');
    }
  } catch (error) {
    // Keep the storefront available with its committed fallback metadata.
    console.error('[ORHANO homepage SEO]', error.message);
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'index, follow');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800');
  return res.end(html);
};
