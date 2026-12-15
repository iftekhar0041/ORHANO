// Server-render product metadata for crawlers and link previews.
const fs = require('fs');
const path = require('path');
const SITE_URL = String(process.env.ORHANO_SITE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = String(process.env.SUPABASE_ANON_KEY || '').trim();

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
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SITE_URL) throw new Error('Supabase environment configuration is incomplete');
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
    const title = name + ' | ORHANO BD';
    const price = Number(product.price || 0);
    const wasPrice = Number(product.was_price || 0);
    const stock = Number(product.stock_quantity || 0);
    const category = clean(product.category).replace(/[-_]+/g, ' ');
    const schema = {
      '@context': 'https://schema.org', '@type': 'Product',
      name, description, image: [image], category: product.category || undefined,
      offers: {
        '@type': 'Offer', url: canonical, priceCurrency: 'BDT',
        price: price.toFixed(2),
        availability: stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
      }
    };

    // Search/social crawlers receive a compact, product-specific HTML document.
    // Real browsers keep the original SPA shell and all existing interactions.
    const ua = String((req.headers && req.headers['user-agent']) || '');
    const browserNavigation = String((req.headers && req.headers['sec-fetch-mode']) || '').toLowerCase() === 'navigate';
    const crawlerRequest = /bot|crawler|spider|google-inspectiontool|facebookexternalhit|twitterbot|linkedinbot|slackbot|whatsapp/i.test(ua) ||
      (!browserNavigation && !/chrome|chromium|safari|firefox|edg\//i.test(ua));
    if (crawlerRequest) {
      const imageHtml = '<img class="product-image" src="' + esc(image) + '" alt="' + esc(name) + '" loading="eager">';
      const priceHtml = '<p class="price">৳' + price.toLocaleString('en-BD') +
        (wasPrice > price ? ' <del>৳' + wasPrice.toLocaleString('en-BD') + '</del>' : '') + '</p>';
      const stockHtml = '<p class="stock ' + (stock > 0 ? 'in-stock' : 'out-stock') + '">' +
        (stock > 0 ? 'In stock' : 'Out of stock') + '</p>';
      const weightKg = Number(product.weight_kg || 0);
      const detailRows = [
        '<tr><th>Product</th><td>' + esc(name) + '</td></tr>',
        '<tr><th>Category</th><td>' + esc(category || 'General') + '</td></tr>',
        '<tr><th>Current price</th><td>৳' + price.toLocaleString('en-BD') + '</td></tr>',
        wasPrice > price ? '<tr><th>Previous price</th><td>৳' + wasPrice.toLocaleString('en-BD') + '</td></tr>' : '',
        '<tr><th>Availability</th><td>' + (stock > 0 ? 'In stock (' + stock + ' available)' : 'Out of stock') + '</td></tr>',
        weightKg > 0 ? '<tr><th>Shipping weight</th><td>' + weightKg.toFixed(2) + ' kg</td></tr>' : ''
      ].filter(Boolean).join('');
      const productHtml = '<main id="product-content"><nav aria-label="Breadcrumb"><a href="/">Home</a>' +
        (category ? ' / <span>' + esc(category) + '</span>' : '') + ' / <span>' + esc(name) + '</span></nav>' +
        '<article class="product"><div>' + imageHtml + '</div><div><p class="eyebrow">ORHANO Seller Centre · Bangladesh online marketplace</p>' +
        '<h1>' + esc(name) + '</h1>' + priceHtml + stockHtml +
        '<p class="category">Explore this item in ' + esc(category || 'General') + ' at ORHANO Seller Centre.</p>' +
        '<h2>About this product</h2><p class="description">' + esc(description) + '</p>' +
        '<h2>Product information</h2><table class="details"><tbody>' + detailRows + '</tbody></table>' +
        '<h2>Before you order</h2><p>Check the product information and current stock shown on this page before placing an order. Product prices and availability can change as sellers update their listings.</p>' +
        '<p>Delivery options and any applicable delivery charges are shown during checkout according to the delivery address. You can return to the ORHANO storefront to continue browsing and add products to your cart.</p>' +
        '<p><a href="/">Continue shopping at ORHANO Seller Centre</a></p></div></article></main>';
      const standalone = '<!doctype html><html lang="en-BD"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + esc(name + ' | ORHANO BD') + '</title>' +
        '<meta name="description" content="' + esc(description) + '">' +
        '<meta name="robots" content="index,follow,max-image-preview:large">' +
        '<link rel="canonical" href="' + esc(canonical) + '">' +
        '<meta property="og:type" content="product"><meta property="og:title" content="' + esc(name + ' | ORHANO BD') + '">' +
        '<meta property="og:description" content="' + esc(description) + '"><meta property="og:url" content="' + esc(canonical) + '">' +
        '<meta property="og:image" content="' + esc(image) + '">' +
        '<meta name="twitter:card" content="summary_large_image">' +
        '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>' +
        '<style>body{margin:0;font:16px/1.6 Arial,sans-serif;color:#242424;background:#fff}header,main{max-width:1080px;margin:auto;padding:20px}header{border-bottom:1px solid #eee}header a,main a{color:#d95700}nav{font-size:14px;color:#666;margin:8px 0 24px}.product{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;align-items:start}.product-image{display:block;width:100%;max-height:560px;object-fit:contain;background:#fff7f0;border-radius:14px}.eyebrow,.category{color:#666;font-size:14px}h1{font-size:30px;line-height:1.25}.price{font-size:28px;font-weight:700;color:#d95700}.price del{font-size:17px;color:#888;font-weight:400}.stock{font-weight:700}.in-stock{color:#16834a}.out-stock{color:#b42318}.description{white-space:pre-line}.details{width:100%;border-collapse:collapse;margin:8px 0 20px}.details th,.details td{text-align:left;vertical-align:top;padding:9px 10px;border-bottom:1px solid #eee}.details th{width:42%;color:#555;font-weight:600}@media(max-width:680px){.product{grid-template-columns:1fr;gap:16px}header,main{padding:16px}h1{font-size:24px}}</style></head><body>' +
        '<header><a href="/"><strong>ORHANO Seller Centre</strong></a></header>' + productHtml + '</body></html>';
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Robots-Tag', 'index, follow');
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800');
      return res.end(standalone);
    }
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
