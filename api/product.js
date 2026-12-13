// Server-render product metadata for crawlers and link previews.
const fs = require('fs');
const path = require('path');
const SITE_URL = 'https://orhano-git-staging-orhano-e295.vercel.app';
const SUPABASE_URL = 'https://nddcdquamdqfjmuoflim.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kZGNkcXVhbWRxZmptdW9mbGltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2MTk0MTAsImV4cCI6MjEwNzE5NTQxMH0.bl4Tgb4XNGENaXqtfFzF11RoXt8jI7aiE63nJdqvr5E';

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
function clean(value) {
  return String(value || '').replace(/\[\[ORHANO_IMAGES:.*?\]\]/g, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function setMeta(html, attr, key, value) {
  const tag = '<meta ' + attr + '="' + key + '" content="' + esc(value) + '">';
  const re = new RegExp('<meta\\b(?=[^>]*' + attr + '="' + key + '")[^>]*>', 'i');
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', tag + '\n</head>');
}
module.exports = async function handler(req, res) {
  const id = String((req.query && req.query.id) || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Invalid product ID');
  }
  let html;
  try {
    html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  } catch (error) {
    console.error('[ORHANO product SEO] index read failed:', error.message);
    res.statusCode = 500;
    return res.end('Storefront unavailable');
  }
  try {
    const endpoint = new URL(SUPABASE_URL + '/rest/v1/products');
    endpoint.searchParams.set('select', 'id,name,description,category,price,image_url,stock_quantity,review_status,is_active');
    endpoint.searchParams.set('id', 'eq.' + id);
    endpoint.searchParams.set('review_status', 'eq.approved');
    endpoint.searchParams.set('is_active', 'eq.true');
    endpoint.searchParams.set('limit', '1');
    const response = await fetch(endpoint, { headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY
    }});
    if (!response.ok) throw new Error('Product lookup failed: ' + response.status);
    const rows = await response.json();
    const product = Array.isArray(rows) ? rows[0] : null;
    if (!product) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      return res.end(html);
    }
    const name = clean(product.name) || 'Product';
    const rawDescription = clean(product.description);
    const categoryLabel = clean(product.category).replace(/[-_]+/g, ' ');
    const description = (rawDescription.length > name.length + 24
      ? rawDescription
      : 'Buy ' + name + (categoryLabel ? ' in ' + categoryLabel : '') +
        ' online in Bangladesh at ORHANO Seller Centre. Check product details, current price and availability.')
      .slice(0, 300);
    const canonical = SITE_URL + '/product/' + encodeURIComponent(String(product.id));
    const image = product.image_url || SITE_URL + '/orhano-original-logo.webp';
    const title = name + ' | Buy Online in Bangladesh | ORHANO Seller Centre';
    const schema = {
      '@context': 'https://schema.org', '@type': 'Product',
      name, description, image: [image], category: product.category || undefined,
      offers: {
        '@type': 'Offer', url: canonical, priceCurrency: 'BDT',
        price: Number(product.price || 0).toFixed(2),
        availability: Number(product.stock_quantity || 0) > 0
          ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
      }
    };
    html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + esc(title) + '</title>');
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'name', 'robots', 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1');
    html = setMeta(html, 'name', 'googlebot', 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1');
    html = setMeta(html, 'property', 'og:type', 'product');
    html = setMeta(html, 'property', 'og:title', title);
    html = setMeta(html, 'property', 'og:description', description);
    html = setMeta(html, 'property', 'og:url', canonical);
    html = setMeta(html, 'property', 'og:image', image);
    html = setMeta(html, 'name', 'twitter:title', title);
    html = setMeta(html, 'name', 'twitter:description', description);
    html = setMeta(html, 'name', 'twitter:image', image);
    const canonicalTag = '<link rel="canonical" href="' + esc(canonical) + '">';
    if (/<link\b[^>]*rel=["']canonical["'][^>]*>/i.test(html)) {
      html = html.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/i, canonicalTag);
    } else html = html.replace('</head>', canonicalTag + '\n</head>');
    const jsonLd = '<script id="orhano-server-product-jsonld" type="application/ld+json">' +
      JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>';
    html = html.replace('</head>', jsonLd + '\n</head>');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800');
    return res.end(html);
  } catch (error) {
    console.error('[ORHANO product SEO]', error.message);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(html);
  }
};
