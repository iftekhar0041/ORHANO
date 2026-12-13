// Public XML sitemap generated from approved, active storefront listings.
// Uses only the Supabase anon key; no service-role key or database changes.
const SITE_URL = 'https://orhano-git-staging-orhano-e295.vercel.app';
const SUPABASE_URL = 'https://nddcdquamdqfjmuoflim.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kZGNkcXVhbWRxZmptdW9mbGltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2MTk0MTAsImV4cCI6MjEwNzE5NTQxMH0.bl4Tgb4XNGENaXqtfFzF11RoXt8jI7aiE63nJdqvr5E';

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  }[ch]));
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  const urls = [{
    loc: SITE_URL + '/',
    lastmod: new Date().toISOString().slice(0, 10),
    changefreq: 'daily',
    priority: '1.0'
  }];

  try {
    const endpoint = new URL(SUPABASE_URL + '/rest/v1/products');
    endpoint.searchParams.set('select', 'id,slug,updated_at,created_at');
    endpoint.searchParams.set('review_status', 'eq.approved');
    endpoint.searchParams.set('is_active', 'eq.true');
    endpoint.searchParams.set('order', 'updated_at.desc.nullslast');
    endpoint.searchParams.set('limit', '50000');

    const response = await fetch(endpoint, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY
      }
    });
    if (!response.ok) throw new Error('Public product sitemap query failed');
    const products = await response.json();

    for (const product of products) {
      if (!product || product.id == null) continue;
      const key = product.slug || product.id;
      const lastmod = product.updated_at || product.created_at;
      urls.push({
        loc: SITE_URL + '/product/' + encodeURIComponent(String(key)),
        lastmod: lastmod ? new Date(lastmod).toISOString().slice(0, 10) : '',
        changefreq: 'weekly',
        priority: '0.8'
      });
    }
  } catch (error) {
    // Keep the public homepage discoverable if the catalog query is unavailable.
    console.error('[ORHANO sitemap]', error.message);
  }

  const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(item => '  <url>\n' +
      '    <loc>' + xmlEscape(item.loc) + '</loc>\n' +
      (item.lastmod ? '    <lastmod>' + xmlEscape(item.lastmod) + '</lastmod>\n' : '') +
      '    <changefreq>' + item.changefreq + '</changefreq>\n' +
      '    <priority>' + item.priority + '</priority>\n' +
      '  </url>').join('\n') +
    '\n</urlset>';

  res.statusCode = 200;
  res.end(body);
};
